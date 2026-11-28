import {useEffect, useRef, useState, type FormEvent} from "react";
import {publicProfileCopy, type PublicProfileLocale} from "../../lib/public-profile-copy";
import {sellProfileCopy} from "../../lib/quick-sell-copy";
import {
  PUBLIC_PROFILE_CONSENT, PUBLIC_PROFILE_IMAGE_LIMIT, PUBLIC_PROFILE_IMAGE_TYPES,
  PublicProfileError, publicProfileRequest, type PublicProfileOwner,
} from "../../lib/public-profile-browser";
import {SpaceIcon} from "./account-space-icon";
import "./public-profile-settings.css";

type Draft = {
  name: string;
  introduction: string;
  city: string;
  file: File | null;
  remove: boolean;
  confirmed: boolean;
  consent: boolean;
};
type Props = {
  binding: string;
  locale: PublicProfileLocale;
  privateName: string;
  verificationAccount: string | null;
  verificationCompleted: boolean;
  onVerify: (accountRef: string) => void;
  onResume: () => void;
  onUnauthorized: () => void;
  completion?: {
    initialOwner?: PublicProfileOwner;
    busy?: boolean;
    onComplete: (owner: PublicProfileOwner) => void;
    onCancel: () => void;
    onPrepareDraft?: () => void;
  };
};
type CopyKey = keyof typeof publicProfileCopy.en;
const errors: Record<string, CopyKey> = {
  public_profile_session_required: "session",
  public_profile_stale: "stale",
  public_profile_name_invalid: "badName",
  public_profile_name_reserved: "reserved",
  public_profile_invalid_input: "invalid",
  public_profile_consent_required: "consentRequired",
  public_profile_avatar_too_large: "photoSize",
  public_profile_avatar_type_invalid: "photoType",
  public_profile_avatar_invalid: "photoError",
  public_profile_avatar_unavailable: "photoError",
  public_profile_avatar_rate_limited: "rate",
  public_profile_avatar_retry: "photoRetry",
  public_profile_avatar_removal_confirmation_required: "confirmRemovePhoto",
};

function memberDate(value: string, locale: PublicProfileLocale) {
  return new Intl.DateTimeFormat(locale, {month: "long", year: "numeric", timeZone: "UTC"})
    .format(new Date(value + "-01T00:00:00Z"));
}

function ownerDraft(owner: PublicProfileOwner): Draft {
  return {
    name: owner.display_name ?? "", introduction: owner.introduction ?? "", city: owner.public_city ?? "",
    file: null, remove: false, confirmed: false, consent: false,
  };
}

function Avatar({blob, label}: {blob: Blob | null; label: string}) {
  const image = useRef<HTMLImageElement>(null);
  useEffect(() => {
    const element = image.current;
    if (!blob || !element) return;
    const url = URL.createObjectURL(blob);
    element.src = url;
    return () => {
      element.removeAttribute("src");
      URL.revokeObjectURL(url);
    };
  }, [blob]);
  return <div className="public-profile-avatar">
    {/* Private images are fetched with their session binding and displayed as short-lived local blobs. */}
    {/* eslint-disable-next-line @next/next/no-img-element */}
    {blob ? <img ref={image} alt={label} width={64} height={64}/> : <SpaceIcon name="people"/>}
  </div>;
}

export function PublicProfileSettings({
  binding, locale, privateName, verificationAccount, verificationCompleted, onVerify, onResume, onUnauthorized, completion,
}: Props) {
  const t = publicProfileCopy[locale];
  const sell = sellProfileCopy[locale];
  const initialOwner = completion?.initialOwner;
  const [owner, setOwner] = useState<PublicProfileOwner | null>(initialOwner ?? null);
  const [draft, setDraft] = useState<Draft | null>(() =>
    initialOwner?.missing_requirements.some(key => key === "display_name" || key === "avatar") ? ownerDraft(initialOwner) : null);
  const [image, setImage] = useState<{asset: string; blob: Blob} | null>(null);
  const [confirmWithdraw, setConfirmWithdraw] = useState(false);
  const [problem, setProblem] = useState<CopyKey | null>(null);
  const [notice, setNotice] = useState<CopyKey | null>(null);
  const [busy, setBusy] = useState(false);
  const [refresh, setRefresh] = useState(0);
  const [avatarError, setAvatarError] = useState(false);
  const operation = useRef<AbortController | null>(null);
  const staged = useRef<string | null>(null);
  const unauthorized = useRef(onUnauthorized);
  const changedAccount = Boolean(owner && verificationAccount && verificationAccount !== owner.account_ref);
  const avatar = changedAccount ? null : owner?.avatar;
  const savedPhoto = image?.asset === avatar?.asset_ref ? image?.blob ?? null : null;
  const form = useRef<HTMLFormElement>(null);
  const edit = useRef<HTMLButtonElement>(null);
  const section = useRef<HTMLElement>(null);
  const isEditing = draft !== null;
  const needsName = !completion || owner?.missing_requirements.includes("display_name");
  const needsPhoto = !completion || owner?.missing_requirements.includes("avatar");
  const hasContentToComplete = needsName || needsPhoto;

  useEffect(() => { unauthorized.current = onUnauthorized; }, [onUnauthorized]);
  useEffect(() => () => operation.current?.abort(), []);
  useEffect(() => {
    if (initialOwner || window.location.hash === "#public-profile") section.current?.scrollIntoView();
  }, [initialOwner]);
  useEffect(() => {
    if (initialOwner && !refresh) return;
    const controller = new AbortController();
    publicProfileRequest(binding, "", {signal: controller.signal})
      .then(response => response.json())
      .then((value: PublicProfileOwner) => {
        if (!controller.signal.aborted) setOwner(value);
      }).catch(error => {
        if (controller.signal.aborted) return;
        setProblem(error instanceof PublicProfileError ? errors[error.code] ?? "loadError" : "loadError");
        if (error instanceof PublicProfileError && error.status === 401) unauthorized.current();
      });
    return () => controller.abort();
  }, [binding, initialOwner, refresh]);

  useEffect(() => {
    if (!avatar) return;
    const controller = new AbortController();
    publicProfileRequest(binding, `/avatar/${avatar.asset_ref}`, {signal: controller.signal})
      .then(response => response.blob())
      .then(blob => { if (!controller.signal.aborted) setImage({asset: avatar.asset_ref, blob}); })
      .catch(() => { if (!controller.signal.aborted) setAvatarError(true); });
    return () => controller.abort();
  }, [binding, avatar, refresh]);

  useEffect(() => {
    if (isEditing) form.current?.querySelector<HTMLInputElement>("input")?.focus();
    else if (initialOwner) section.current?.focus({preventScroll: true});
  }, [isEditing, initialOwner]);

  function patchDraft(update: Partial<Draft>) {
    setDraft(value => value ? {...value, ...update, consent: update.consent ?? false} : value);
  }
  function startEditing() {
    if (!owner) return;
    setNotice(null);
    setProblem(null);
    staged.current = null;
    setDraft(ownerDraft(owner));
  }
  function cancel() {
    setDraft(null);
    setConfirmWithdraw(false);
    setProblem(value => value === "stale" ? value : null);
    setNotice(null);
    staged.current = null;
    requestAnimationFrame(() => edit.current?.focus());
  }
  function reload() {
    cancel();
    setProblem(null);
    setOwner(null);
    setImage(null);
    setAvatarError(false);
    setRefresh(value => value + 1);
  }
  function pickPhoto(file?: File) {
    if (!file) return;
    if (!PUBLIC_PROFILE_IMAGE_TYPES.includes(file.type)) { setProblem("photoType"); return; }
    if (file.size > PUBLIC_PROFILE_IMAGE_LIMIT) { setProblem("photoSize"); return; }
    if (!file.size) { setProblem("photoError"); return; }
    setProblem(null);
    staged.current = null;
    patchDraft({file, remove: false, confirmed: false});
  }
  async function run(action: (signal: AbortSignal) => Promise<void>) {
    if (operation.current || changedAccount) return;
    const controller = new AbortController();
    operation.current = controller;
    setBusy(true);
    setProblem(null);
    setNotice(null);
    try { await action(controller.signal); }
    catch (error) {
      if (controller.signal.aborted) return;
      const key = error instanceof PublicProfileError ? errors[error.code] : undefined;
      setProblem(key ?? "unavailable");
      if (key === "photoError") staged.current = null;
      if (error instanceof PublicProfileError && error.status === 401) unauthorized.current();
    } finally {
      operation.current = null;
      if (!controller.signal.aborted) setBusy(false);
    }
  }
  function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!owner || !draft || !draft.consent || (draft.remove && !draft.confirmed) || problem === "stale") return;
    if (completion && needsPhoto && !draft.file) { setProblem("photoError"); return; }
    const name = draft.name.trim();
    const introduction = draft.introduction.trim();
    const city = draft.city.trim();
    if (!name || Array.from(name).length > 80) { setProblem("badName"); return; }
    if (Array.from(introduction).length > 320 || Array.from(city).length > 100) { setProblem("invalid"); return; }
    void run(async signal => {
      if (draft.file && !staged.current) {
        const query = new URLSearchParams({expected_revision: String(owner.revision)});
        if (owner.profile_ref) query.set("expected_profile_ref", owner.profile_ref);
        const result = await publicProfileRequest(binding, `/avatar?${query}`, {
          method: "POST", headers: {"Content-Type": draft.file.type}, body: draft.file, signal,
        });
        const value = await result.json();
        signal.throwIfAborted();
        staged.current = value.asset_ref;
      }
      const result = await publicProfileRequest(binding, "", {
        method: "PUT", headers: {"Content-Type": "application/json"}, signal,
        body: JSON.stringify({
          expected_profile_ref: owner.profile_ref, expected_revision: owner.revision,
          display_name: name, introduction: introduction || null, public_city: city || null,
          consent_version: PUBLIC_PROFILE_CONSENT, consent_accepted: true,
          ...(draft.remove ? {avatar_asset_ref: null, confirm_avatar_removal: true}
            : staged.current ? {avatar_asset_ref: staged.current} : {}),
        }),
      });
      const value: PublicProfileOwner = await result.json();
      signal.throwIfAborted();
      if (value.account_ref !== owner.account_ref) throw new PublicProfileError("public_profile_session_required", 401);
      if (value.avatar?.asset_ref !== owner.avatar?.asset_ref) {
        setImage(null);
        setAvatarError(false);
      }
      setOwner(value);
      staged.current = null;
      setDraft(null);
      setNotice("saved");
      if (!value.missing_requirements.length) completion?.onComplete(value);
      requestAnimationFrame(() => edit.current?.focus());
    });
  }

  function withdraw() {
    if (!owner?.profile_ref || !confirmWithdraw || problem === "stale") return;
    void run(async signal => {
      await publicProfileRequest(binding, "", {
        method: "DELETE", headers: {"If-Match": `"${owner.profile_ref}:${owner.revision}"`}, signal,
      });
      signal.throwIfAborted();
      reload();
      setNotice("withdrawn");
    });
  }

  const preview = owner?.preview;
  return <section ref={section} id="public-profile" tabIndex={-1} className="space-security public-profile-settings" aria-labelledby="public-profile-title">
    <h2 id="public-profile-title">{completion ? owner?.profile_ref ? sell.complete : sell.create : t.title}</h2>
    <p>{completion ? sell.intro : t.description}</p>
    {notice && <p role="status">{t[notice]}</p>}
    {problem && <p role="alert">{t[problem]}</p>}
    {problem === "stale" && <button type="button" onClick={reload}>{t.reload}</button>}
    {!owner && (problem ? <button type="button" onClick={reload}>{t.retry}</button> : <p role="status">{t.loading}</p>)}
    {changedAccount && <><p role="alert">{t.changed}</p><button type="button" onClick={onResume}>{t.openProfile}</button></>}
    {owner && !changedAccount && <>
      {(!completion || owner.avatar || owner.display_name) &&
      <div className="public-profile-summary">
        <Avatar blob={savedPhoto} label={t.avatar}/>
        <div>
          {owner.display_name && <strong>{owner.display_name}</strong>}
          <p>{owner.missing_requirements.length ? t.incomplete : t.complete}</p>
          {owner.missing_requirements.length > 0 && <p>{t.missing} · {owner.missing_requirements.map(key => t[key]).join(" · ")}</p>}
        </div>
      </div>}
      {completion && !owner.avatar && !owner.display_name && owner.missing_requirements.length > 0 &&
        <p>{t.missing} · {owner.missing_requirements.map(key => t[key]).join(" · ")}</p>}
      {avatar && avatarError && <p role="status">{t.photoRetry}</p>}
      <ul className="public-profile-signals">
        {owner.phone_verified && <li>{t.phone}</li>}
        {!completion && owner.email_verified && <li>{t.email}</li>}
        {!completion && owner.member_since && <li>{t.member} {memberDate(owner.member_since, locale)}</li>}
      </ul>
      {verificationCompleted && !owner.phone_verified && <p role="status">{t.verifyAgain}</p>}
      {!isEditing && !confirmWithdraw && <div className="public-profile-actions">
        {hasContentToComplete && <button type="button" ref={edit} disabled={problem === "stale" || completion?.busy} onClick={startEditing}>{t.edit}</button>}
        {!owner.phone_verified && (!completion || !hasContentToComplete) &&
          <button type="button" disabled={completion?.busy} onClick={() => onVerify(owner.account_ref)}>{t.verify}</button>}
        {completion && !owner.missing_requirements.length &&
          <button type="button" className="button-primary" disabled={completion.busy} onClick={() => completion.onComplete(owner)}>{sell.continue}</button>}
      </div>}
      {!completion && !isEditing && <details className="public-profile-preview">
        <summary>{t.preview}</summary>
        {preview ? <div className="public-profile-summary">
          <Avatar blob={preview.avatar ? savedPhoto : null} label={t.avatar}/>
          <div>
            <strong>{preview.display_name}</strong>
            {preview.introduction && <p>{preview.introduction}</p>}
            {preview.public_city && <p>{preview.public_city}</p>}
            {preview.verification.phone_verified && <p>{t.phone}</p>}
            {preview.verification.email_verified && <p>{t.email}</p>}
            {preview.member_since && <p>{t.member} {memberDate(preview.member_since, locale)}</p>}
          </div>
        </div> : <p>{t.previewEmpty}</p>}
      </details>}
      {draft && <form ref={form} onSubmit={save} className="public-profile-form">
        <fieldset disabled={busy || problem === "stale"}>
          {needsName && <>
            <label>{t.display_name}<input required value={draft.name} onChange={event => patchDraft({name: event.target.value})}/></label>
            {privateName && privateName !== draft.name && <button className="public-profile-secondary" type="button" onClick={() => patchDraft({name: privateName})}>{t.useName}</button>}
            <label>{t.introduction}<textarea rows={3} value={draft.introduction} onChange={event => patchDraft({introduction: event.target.value})}/></label>
          </>}
          {!completion && <>
            <label>{t.city}<input aria-describedby="public-profile-city-help" value={draft.city} onChange={event => patchDraft({city: event.target.value})}/></label>
            <p id="public-profile-city-help">{t.cityHelp}</p>
          </>}
          {needsPhoto && <div className="public-profile-photo">
            <Avatar blob={draft.remove ? null : draft.file ?? savedPhoto} label={t.avatar}/>
            <div className="public-profile-photo-controls">
              <label>{t.gallery}<input aria-describedby="public-profile-photo-help" type="file" accept={PUBLIC_PROFILE_IMAGE_TYPES.join(",")} onChange={event => {
                pickPhoto(event.target.files?.[0]); event.target.value = "";
              }}/></label>
              <label>{t.camera}<input aria-describedby="public-profile-photo-help" type="file" accept={PUBLIC_PROFILE_IMAGE_TYPES.join(",")} capture="user" onChange={event => {
                pickPhoto(event.target.files?.[0]); event.target.value = "";
              }}/></label>
              <p id="public-profile-photo-help">{t.photoHelp}</p>
              {draft.file && <button type="button" className="public-profile-secondary" onClick={() => {
                staged.current = null; patchDraft({file: null});
              }}>{t.cancel} · {t.avatar}</button>}
              {!completion && avatar && !draft.file && !draft.remove && <button type="button" className="public-profile-secondary" onClick={() => patchDraft({remove: true})}>{t.removePhoto}</button>}
            </div>
          </div>}
          {draft.remove && <>
            <p>{t.removePhotoHelp}</p>
            <label className="public-profile-check"><input type="checkbox" required checked={draft.confirmed} onChange={event => patchDraft({confirmed: event.target.checked})}/><span>{t.confirmRemovePhoto}</span></label>
            <button type="button" className="public-profile-secondary" onClick={() => patchDraft({remove: false, confirmed: false})}>{t.cancel} · {t.removePhoto}</button>
          </>}
          <p>{t.consent} {t.consentHelp}</p>
          <label className="public-profile-check"><input type="checkbox" required checked={draft.consent} onChange={event => patchDraft({consent: event.target.checked})}/><span>{t.accept}</span></label>
          <button type="submit" className={completion ? "button-primary" : undefined}>{busy ? t.saving : completion ? sell.saveContinue : t.save}</button>
        </fieldset>
        {!completion && <button type="button" className="public-profile-secondary" onClick={cancel} disabled={busy}>{t.cancel}</button>}
      </form>}
      {!completion && owner.profile_ref && !isEditing && <div className="public-profile-withdraw">
        {confirmWithdraw ? <>
          <p>{t.withdrawHelp}</p>
          <div className="public-profile-actions">
            <button type="button" disabled={busy || problem === "stale"} onClick={withdraw}>{t.confirmWithdraw}</button>
            <button type="button" disabled={busy} className="public-profile-secondary" onClick={cancel}>{t.cancel}</button>
          </div>
        </> : <button type="button" className="public-profile-secondary" disabled={problem === "stale"} onClick={() => setConfirmWithdraw(true)}>{t.withdraw}</button>}
      </div>}
      {completion && <div className="public-profile-actions">
        {completion.onPrepareDraft && <button type="button" className="public-profile-secondary" disabled={busy || completion.busy} onClick={completion.onPrepareDraft}>{sell.draftOnly}</button>}
        <button type="button" className="public-profile-secondary" disabled={busy || completion.busy} onClick={completion.onCancel}>{sell.back}</button>
      </div>}
    </>}
  </section>;
}
