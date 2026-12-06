type Locale = "en" | "fr" | "ln" | "sw";
import './wenze-order-timeline.css';
const labels: Record<string, readonly string[]> = {
  progress: ["Order progress", "Suivi de commande", "Bolandi ya komande", "Maendeleo ya agizo"],
  processing: ["Order received", "Commande reçue", "Komande eyambami", "Agizo limepokelewa"],
  preparing: ["Preparing", "En préparation", "Bazali kobongisa", "Linaandaliwa"],
  ready: ["Ready for pickup", "Prête à retirer", "Ebongi mpo na kozwa", "Tayari kuchukuliwa"],
  out_for_delivery: ["Out for delivery", "En livraison", "Ezali koya", "Liko njiani"],
  collected: ["Collected", "Retirée", "Ezwami", "Limechukuliwa"],
  delivered: ["Delivered", "Livrée", "Epesami", "Limefikishwa"],
  awaiting_agreement: ["Waiting for agreement", "En attente d’accord", "Kozela boyokani", "Linasubiri makubaliano"],
  cancelled: ["Cancelled", "Annulée", "Elongolami", "Limeghairiwa"],
  declined: ["Declined", "Refusée", "Eboyami", "Limekataliwa"],
  rejected: ["Declined", "Refusée", "Eboyami", "Limekataliwa"],
  expired: ["Expired", "Expirée", "Ntango esili", "Muda umeisha"],
};
export function progressText(locale: Locale, key: string) {
  return labels[key]?.[["en", "fr", "ln", "sw"].indexOf(locale)] ?? labels.progress[0];
}
export type Timeline = {current: string; steps: string[]};
export function WenzeOrderTimeline({locale, timeline}: {locale: Locale; timeline?: Timeline}) {
  if (!timeline) return null;
  const terminal=new Set(['cancelled','declined','rejected','expired','disputed']);
  const active=!terminal.has(timeline.current)&&timeline.steps.includes(timeline.current);
  const current=timeline.steps.indexOf(timeline.current);
  return <section className="wenze-progress" aria-label={progressText(locale, "progress")}>
    <h3>{progressText(locale, "progress")}</h3>
    <p role="status"><strong>{progressText(locale, timeline.current)}</strong></p>
    {active&&<ol>{timeline.steps.map((step,index)=><li key={step} data-state={index<current?'complete':index===current?'current':'pending'} aria-current={index===current?'step':undefined}>{progressText(locale,step)}</li>)}</ol>}
  </section>;
}
