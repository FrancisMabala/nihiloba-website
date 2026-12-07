export function PersonalListingStatus({status,label}:{status:string;label:string}) {
 return <span className="listing-status" data-status={status}><span className="listing-status-dot" aria-hidden="true"/>{label}</span>;
}
