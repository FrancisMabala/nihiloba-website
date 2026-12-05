/** Same native form submission on every public marketplace, compact on phones. */
export function MarketplaceSearchSubmit({label}:{label:string}){
 return <button className="button button-primary marketplace-search-submit" type="submit" aria-label={label}><span>{label}</span><svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><circle cx="10.8" cy="10.8" r="6.4"/><path d="m15.6 15.6 4.5 4.5"/></svg></button>;
}
