import {PublicProfileSettings} from "./public-profile-settings";
import type {PublicProfileOwner} from "../../lib/public-profile-browser";
import type {PublicProfileLocale} from "../../lib/public-profile-copy";

type Props = {
  locale: PublicProfileLocale;
  binding: string;
  owner: PublicProfileOwner;
  busy: boolean;
  onComplete: (owner: PublicProfileOwner) => void;
  onVerify: (accountRef: string) => void;
  onCancel: () => void;
  onPrepareDraft?: () => void;
  onUnauthorized: () => void;
};

export function PublicProfileOnboarding({locale, binding, owner, busy, onComplete, onVerify, onCancel, onPrepareDraft, onUnauthorized}: Props) {
  return <PublicProfileSettings
    locale={locale} binding={binding} privateName="" verificationAccount={owner.account_ref}
    verificationCompleted={false} onVerify={onVerify} onResume={onCancel} onUnauthorized={onUnauthorized}
    completion={{initialOwner: owner, busy, onComplete, onCancel, onPrepareDraft}}
  />;
}
