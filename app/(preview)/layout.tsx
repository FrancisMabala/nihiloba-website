import type { ReactNode } from "react";
import "../globals.css";

// Draft data arrives only in memory from the authenticated Business editor.
// This root document deliberately has no public analytics or account chrome.
export default function PreviewLayout({children}:{children:ReactNode}){
  return <html lang="en"><body className="shida-ui">{children}</body></html>;
}
