import type { ReactNode } from "react";
import "../globals.css";

// Private invitations have no tracking, account hooks, or marketing previews.
export default function Layout({children}: {children: ReactNode}) {
  return <html lang="fr"><body className="shida-ui">{children}</body></html>;
}
