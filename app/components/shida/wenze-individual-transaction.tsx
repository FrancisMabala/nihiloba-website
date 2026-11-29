"use client";

import Link from "next/link";
import Image from "next/image";
import {useCallback, useEffect, useId, useRef, useState, type ReactNode} from "react";
import {WenzeBuyerProvider, useWenzeBuyer} from "./wenze-buyer";
import {orderConversationHref, paymentReceiptFragment} from "../../lib/wenze-conversation";
import {transactionCopy, transactionReference, wenzeTransactionHref, wenzeTransactionScanHref} from "../../lib/wenze-individual-transaction-copy";
import {transactionScannerCopy} from "../../lib/wenze-transaction-scanner-copy";
import type {WenzeLocale} from "../../lib/wenze-copy";
import styles from "./wenze-individual-transaction.module.css";

type Action = "confirm_cash" | "confirm_article" | "cancel" | "report_issue";
type Transaction = {
  order_reference: string;
  role: "buyer" | "seller";
  articles: {product_name: string; variant_label: string | null; quantity: number}[];
  amount: string | null;
  currency: "USD" | "CDF";
  status: string;
  payment_status: "pending" | "confirmed" | "cancelled" | "unrecorded";
  fulfillment_status: "pending" | "received" | "cancelled" | "disputed" | "unrecorded";
  allowed_actions: Action[];
  qr_url: string | null;
  payment_receipt: {receipt_ref: string} | null;
  transaction_summary: {completed_at: string} | null;
};
type DocumentKind = "order-confirmation" | "payment-receipt" | "transaction-summary";
type Copy = (typeof transactionCopy)[WenzeLocale];

export function WenzeIndividualTransaction({locale, reference}: {locale: WenzeLocale; reference: string}) {
  return <WenzeBuyerProvider locale={locale} loginMessage={transactionCopy[locale].signIn}>
    <TransactionPage locale={locale} reference={reference}/>
  </WenzeBuyerProvider>;
}

function TransactionPage({locale, reference}: {locale: WenzeLocale; reference: string}) {
  const {checking, binding, login} = useWenzeBuyer();
  const t = transactionCopy[locale];
  const valid = transactionReference.test(reference);
  if (valid && !checking && binding) {
    return <TransactionDetail key={binding + ":" + reference} {...{locale, reference, binding, t}}/>;
  }
  return <TransactionFrame locale={locale} t={t}>
    {valid && checking && <p role="status">{t.loading}</p>}
    {valid && !checking && !binding && <button type="button" onClick={login}>{t.signIn}</button>}
    {!valid && reference && <p role="alert">{t.denied}</p>}
    {!valid && <><a href={wenzeTransactionScanHref(locale)}>{transactionScannerCopy[locale].title}</a>
      <WenzeTransactionManualAccess locale={locale}/></>}
  </TransactionFrame>;
}

function TransactionFrame({locale, t, role, children}: {locale: WenzeLocale; t: Copy; role?: Transaction["role"]; children: ReactNode}) {
  const history = `${locale === "en" ? "" : "/" + locale}/shida/space/?view=customer-activity&module=wenze&type=orders`;
  return <main className={`container ${styles.page}`}>
    <Link href={role === "seller" ? `${locale === "en" ? "" : "/" + locale}/shida/space/?view=transactions&role=seller` : history}>← {t.back}</Link>
    <h1>{t.title}</h1>
    {children}
  </main>;
}

export function WenzeTransactionManualAccess({locale}: {locale: WenzeLocale}) {
  const t = transactionCopy[locale];
  const [value, setValue] = useState("");
  return <form onSubmit={event => {
    event.preventDefault();
    const reference = value.trim().toUpperCase();
    if (transactionReference.test(reference)) window.location.assign(wenzeTransactionHref(locale, reference));
  }}>
    <label>{t.orderRef} <input required value={value} maxLength={16} pattern="[Ss][Hh]-[Ss][Oo]-[0-9A-Fa-f]{10}" onChange={event => setValue(event.target.value)}/></label>
    <button type="submit">{t.open}</button>
  </form>;
}

function TransactionDetail({locale, reference, binding, t}: {locale: WenzeLocale; reference: string; binding: string; t: Copy}) {
  const [view, setView] = useState<Transaction | null>(null);
  const [error, setError] = useState<"denied" | "failed" | null>(null);
  const [revision, setRevision] = useState(0);
  const [action, setAction] = useState<Action | null>(null);
  const [reason, setReason] = useState("");
  const [saved, setSaved] = useState(false);
  const [busy, setBusy] = useState(false);
  const lock = useRef(false);
  const [showQr, setShowQr] = useState(false);
  const [qr, setQr] = useState<string | null>(null);
  const [qrError, setQrError] = useState(false);
  const mutation = useRef<AbortController | null>(null);
  const path = `/api/shida/personal/wenze-buyer/transactions/${reference}/`;
  const qrEnabled = Boolean(view?.qr_url);
  const receipt = view?.payment_receipt;
  const headers = {"X-Shida-Session": binding};
  const active = useRef(true);
  const denyAccess = useCallback(() => {
    mutation.current?.abort();
    setView(null);
    setAction(null);
    setQr(null);
    setShowQr(false);
    setError("denied");
  }, []);

  useEffect(() => {
    active.current = true;
    return () => {active.current = false; mutation.current?.abort();};
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    void fetch(path, {headers: {"X-Shida-Session": binding}, cache: "no-store", signal: controller.signal})
      .then(async response => {
        if (!response.ok) throw response.status;
        const data: Transaction = await response.json();
        if (data.order_reference !== reference) throw 502;
        if (!controller.signal.aborted) setView(data);
      })
      .catch(status => {
        if (!controller.signal.aborted) {
          if ([401, 403, 404].includes(status)) denyAccess();
          else {setView(null); setError("failed");}
        }
      });
    return () => controller.abort();
  }, [binding, denyAccess, path, reference, revision]);

  useEffect(() => {
    if (!showQr || !qrEnabled) return;
    const controller = new AbortController();
    let objectUrl: string | undefined;
    void fetch(path + "qr/", {headers: {"X-Shida-Session": binding}, cache: "no-store", signal: controller.signal})
      .then(async response => {
        if (!response.ok) throw response.status;
        if (response.headers.get("content-type") !== "image/png") throw Error();
        const image = await response.blob();
        if (controller.signal.aborted) return;
        objectUrl = URL.createObjectURL(image);
        setQr(objectUrl);
      })
      .catch(status => {
        if (!controller.signal.aborted) {
          if (status === 401 || status === 403) denyAccess();
          else setQrError(true);
        }
      });
    return () => {
      controller.abort();
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [binding, denyAccess, path, qrEnabled, showQr]);

  function refresh() {
    setAction(null);
    setError(null);
    setView(null);
    setShowQr(false);
    setQr(null);
    setQrError(false);
    setRevision(value => value + 1);
  }

  async function submit() {
    if (!view || !action || lock.current || !view.allowed_actions.includes(action)) return;
    const body = action === "confirm_cash" ? {action, amount: view.amount, currency: view.currency}
      : action === "confirm_article" ? {action}
      : {action, reason};
    lock.current = true;
    setBusy(true);
    setSaved(false);
    const controller = new AbortController();
    mutation.current = controller;
    try {
      const result = await fetch(path + "actions/", {
        method: "POST", headers: {...headers, "Content-Type": "application/json"},
        body: JSON.stringify(body), cache: "no-store", signal: controller.signal,
      });
      if (!result.ok) throw result.status;
      const data: Transaction = await result.json();
      if (data.order_reference !== reference) throw 502;
      if (active.current) {
        setView(data);
        setAction(null);
        setSaved(action === "confirm_cash" || action === "confirm_article");
      }
    } catch (status) {
      if (active.current && !controller.signal.aborted) {
        setView(null);
        setAction(null);
        setError(typeof status === "number" && [401, 403, 404].includes(status) ? "denied" : "failed");
      }
    } finally {
      lock.current = false;
      if (active.current) setBusy(false);
    }
  }

  if (error) return <TransactionFrame locale={locale} t={t}>
    <p role="alert">{t[error]}</p><button type="button" onClick={refresh}>{t.refresh}</button>
  </TransactionFrame>;
  if (!view) return <TransactionFrame locale={locale} t={t}><p role="status">{t.loading}</p></TransactionFrame>;

  const amount = view.amount === null ? t.unknown
    : new Intl.NumberFormat(locale === "ln" ? "fr-CD" : locale, {style: "currency", currency: view.currency, currencyDisplay: "code"}).format(Number(view.amount));
  const labels = {confirm_cash: t.pay.replace("{amount}", amount), confirm_article: t.receive, cancel: t.cancel, report_issue: t.report};
  const primary = view.allowed_actions.filter(value => value === "confirm_cash" || value === "confirm_article");
  const secondary = view.allowed_actions.filter(value => value === "cancel" || value === "report_issue");
  const requiresReason = action === "cancel" || action === "report_issue";
  const select = (next: Action) => {setReason(""); setAction(next); setSaved(false);};
  const {status, payment_status: paymentStatus, fulfillment_status: fulfillmentStatus} = view;
  const terminalLabel = status === "completed"
    ? (paymentStatus === "unrecorded" || fulfillmentStatus === "unrecorded" ? t.historicalCompletion : t.completed)
    : status === "cancelled" || status === "disputed" || status === "expired" || status === "rejected"
      ? t[status] : null;
  const summary = status === "completed" && paymentStatus === "confirmed" && fulfillmentStatus === "received"
    ? view.transaction_summary : null;

  return <TransactionFrame locale={locale} t={t} role={view.role}><div className={styles.grid}>
    <section className={styles.card}>
      <p className={styles.reference}>{view.order_reference} · {t[view.role]}</p>
      <ul>{view.articles.map((item, index) => <li key={index}>{item.product_name}{item.variant_label ? " · " + item.variant_label : ""}{item.quantity > 1 ? " × " + item.quantity : ""}</li>)}</ul>
      <strong className={styles.amount}>{amount}</strong>
      <p>{t.cash}</p>
    </section>
    <section className={styles.card}>
      {terminalLabel && <h2>{terminalLabel}</h2>}
      {saved && <p role="status">{t.saved}</p>}
      {!action && primary.map(value => <button type="button" key={value} onClick={() => select(value)}>{labels[value]}</button>)}
      {action && <form onSubmit={event => {event.preventDefault(); void submit();}}>
        <h2>{labels[action]}</h2>
        {action === "confirm_cash" && <p>{t.payWarning}</p>}
        {action === "confirm_article" && <p>{t.receiveWarning}</p>}
        {requiresReason && <label>{t.reason}
          <select required value={reason} disabled={busy} onChange={event => setReason(event.currentTarget.value)}>
            <option value="">{t.reason}</option>
            {Object.entries(t.reasons).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
          </select>
        </label>}
        <div className={styles.controls}>
          <button type="submit" disabled={busy || (requiresReason && !reason)}>{t.confirm}</button>
          <button type="button" disabled={busy} onClick={() => setAction(null)}>{t.back}</button>
        </div>
      </form>}
      {!action && <div className={styles.controls}>{secondary.map(value =>
        <button type="button" key={value} onClick={() => select(value)}>{labels[value]}</button>
      )}</div>}
      {!action && !primary.length && !secondary.length && !terminalLabel && <p>{t.pending}</p>}
    </section>
    {qrEnabled && <section className={styles.card}>
      <h2>{t.qr}</h2>
      <p>{t.qrHelp}</p>
      <button type="button" aria-expanded={showQr} onClick={() => {
        setQr(null); setQrError(false); setShowQr(!showQr);
      }}>{showQr ? t.hide : t.show}</button>
      {showQr && (qrError ? <p role="alert">{t.failed}</p> : qr
        ? <Image unoptimized className={styles.qr} src={qr} width={192} height={192} alt={t.qr}/>
        : <p role="status">{t.loading}</p>)}
      <p>{t.scanGuide}</p>
      <a href={wenzeTransactionScanHref(locale, reference)}>{transactionScannerCopy[locale].title}</a>
        <WenzeTransactionManualAccess locale={locale}/>
    </section>}
    <section className={styles.card}>
      <h2>{t.status}</h2>
      <ol>
        <li>{t.order}</li>
        <li>{t.payment} · {t[paymentStatus]}</li>
        <li>{t.article} · {t[fulfillmentStatus]}</li>
      </ol>
      {status !== "completed" && status !== "cancelled" && status !== "disputed" &&
       status !== "expired" && status !== "rejected" && <>
        {paymentStatus === "pending" && view.amount !== null && <p>{t.remindCash}</p>}
        {fulfillmentStatus === "pending" && <p>{t.remindArticle}</p>}
      </>}
    </section>
    <section className={styles.card}>
      <Link href={orderConversationHref(locale, view.role, reference)}>{t.chat}</Link>
    </section>
    <section className={styles.card}>
      <h2>{t.documents}</h2>
      <TransactionDocument key={locale + ":order"} kind="order-confirmation" label={t.orderConfirmation}
        {...{locale, reference, binding, path, t, onAccessDenied: denyAccess}}>
        <p>{t.orderDocumentNotice}</p>
      </TransactionDocument>
      {receipt && <TransactionDocument key={locale + ":receipt"} kind="payment-receipt" label={t.receipt}
        {...{locale, reference, binding, path, t, onAccessDenied: denyAccess}}>
        <p>{receipt.receipt_ref}</p>
      </TransactionDocument>}
      {summary && <TransactionDocument key={locale + ":summary"} kind="transaction-summary" label={t.summary}
        {...{locale, reference, binding, path, t, onAccessDenied: denyAccess}}>
        <p><time dateTime={summary.completed_at}>
          {new Intl.DateTimeFormat(locale === "ln" ? "fr-CD" : locale, {dateStyle: "medium"}).format(new Date(summary.completed_at))}
        </time></p>
      </TransactionDocument>}
    </section>
  </div></TransactionFrame>;
}

function focusReceiptFragment(target: HTMLElement | null) {
  if (target && window.location.hash === "#" + paymentReceiptFragment) target.focus();
}

function TransactionDocument({kind, label, locale, reference, binding, path, t, onAccessDenied, children}: {
  kind: DocumentKind; label: string; locale: WenzeLocale; reference: string;
  binding: string; path: string; t: Copy; onAccessDenied: () => void; children: ReactNode;
}) {
  const panel = useId();
  const [open, setOpen] = useState(false);
  const receipt = kind === "payment-receipt";
  return <section className={styles.document} id={receipt ? paymentReceiptFragment : undefined}
    ref={receipt ? focusReceiptFragment : undefined} tabIndex={receipt ? -1 : undefined}
    aria-labelledby={receipt ? panel + "-title" : undefined}>
    <h3 id={receipt ? panel + "-title" : undefined}>{label}</h3>
    {children}
    <button type="button" aria-expanded={open} aria-controls={panel}
      aria-label={(open ? t.closePdf : t.preparePdf) + ": " + label} onClick={() => setOpen(!open)}>
      {open ? t.closePdf : t.preparePdf}
    </button>
    <div id={panel} hidden={!open}>
      {open && <DocumentLinks {...{kind, label, locale, reference, binding, path, t, onAccessDenied}}/>}
    </div>
  </section>;
}

function DocumentLinks({kind, label, locale, reference, binding, path, t, onAccessDenied}: {
  kind: DocumentKind; label: string; locale: WenzeLocale; reference: string;
  binding: string; path: string; t: Copy; onAccessDenied: () => void;
}) {
  const [result, setResult] = useState<{url: string} | "failed" | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    let objectUrl: string | undefined;
    const query = new URLSearchParams({language: locale, disposition: "inline"});
    void fetch(path + "documents/" + kind + "/?" + query, {
      headers: {"X-Shida-Session": binding}, credentials: "same-origin", cache: "no-store",
      redirect: "error", signal: controller.signal,
    }).then(async response => {
      if (!response.ok) throw response.status;
      if (response.headers.get("content-type") !== "application/pdf") throw Error();
      const blob = await response.blob();
      if (controller.signal.aborted) return;
      objectUrl = URL.createObjectURL(blob);
      setResult({url: objectUrl});
    }).catch(status => {
      if (!controller.signal.aborted) {
        if (status === 401 || status === 403) onAccessDenied();
        else setResult("failed");
      }
    });
    return () => {
      controller.abort();
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [binding, kind, locale, onAccessDenied, path]);

  if (result === "failed") return <p role="alert">{t.failedPdf}</p>;
  if (!result) return <p role="status">{t.loadingPdf}</p>;
  const filename = ["wenze", kind, reference, locale].join("-") + ".pdf";
  return <div className={styles.controls}>
    <a className={styles.documentLink} href={result.url} target="_blank" rel="noopener noreferrer"
      aria-label={t.previewPdf + ": " + label}>{t.previewPdf}</a>
    <a className={styles.documentLink} href={result.url} download={filename}
      aria-label={t.downloadPdf + ": " + label}>{t.downloadPdf}</a>
  </div>;
}
