import type { Metadata } from "next";
import type { ReactNode } from "react";
import "../globals.css";

export const metadata: Metadata = {
  robots: { index: false, follow: false, noarchive: true, nosnippet: true },
};

// Draft data arrives only in memory from the authenticated Business editor.
// This root document deliberately has no public analytics or account chrome.
export default function PreviewLayout({children}:{children:ReactNode}){
  return <html lang="en"><body className="shida-ui">{children}</body></html>;
}
