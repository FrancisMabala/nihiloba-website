"use client";

import {useRef, useSyncExternalStore, type ReactNode} from "react";
import {SpaceIcon} from "./account-space-icon";
import {compactMarketplaceCopy} from "../../lib/compact-marketplace-copy";

const subscribe = () => () => {};
const closeLabel = {fr:"Fermer",en:"Close",ln:"Kanga",sw:"Funga"};

export function JobFilterSheet({locale, submit, children}: {
  locale: keyof typeof closeLabel;
  submit: string;
  children: ReactNode;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const before = useRef<string[]>([]);
  function fields() {
    return Array.from(dialog.current?.querySelectorAll<HTMLInputElement | HTMLSelectElement>("input, select") ?? []);
  }
  const hydrated = useSyncExternalStore(subscribe, () => true, () => false);
  const label = compactMarketplaceCopy[locale].filters;
  const trigger = <><SpaceIcon name="filters"/>{label}</>;
  // Keep the native GET form usable before hydration and without JavaScript.
  if (!hydrated) return <details><summary>{trigger}</summary>{children}</details>;

  return <>
    <button className="job-filter-trigger" type="button" aria-haspopup="dialog"
      onClick={() => { before.current = fields().map(field => field.value); dialog.current?.showModal(); }}>{trigger}</button>
    <dialog ref={dialog} onClose={() => fields().forEach((field, i) => { field.value = before.current[i] ?? ""; })} className="job-filter-sheet" aria-label={label}>
      <header><strong>{label}</strong>
        <button type="button" aria-label={closeLabel[locale]} onClick={() => dialog.current?.close()}>×</button>
      </header>
      {children}
      <button type="submit" className="button button-primary">{submit}</button>
    </dialog>
  </>;
}
