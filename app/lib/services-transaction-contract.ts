import {proposalPath, proposalQuery} from "./services-proposal-routing";
// Channel routing only. Authorization and transitions stay in the Services backend.
export function transactionPath(parts: string[], method: string): string | null {
  if (parts[0] !== 'transactions') return null;
  if (parts[1] === 'competition') return proposalPath(parts.slice(2), method);
  if (parts[1] === 'reports' && parts.length === 5 && parts[3] === 'local' && method === 'GET'
      && ['financial','operational'].includes(parts[2]) && ['pdf','xlsx','csv'].includes(parts[4]))
    return 'services/reports/' + parts.slice(2).join('/');
  if (parts[1] === 'reports' && parts.length === 3 && method === 'GET' && /^(operational|financial)(\.csv)?$/.test(parts[2])) return `services/reports/${parts[2]}`;
  if (parts[1] === 'bill-presentation' && parts.length === 2 && ['GET', 'PATCH'].includes(method)) return 'services/bill-presentation';
  if (parts[1] === 'templates') {
    const reference = parts[2];
    if (parts.length === 2 && ['GET', 'POST'].includes(method)) return 'services/templates';
    if (!/^SDT_[A-Za-z0-9_-]+$/.test(reference ?? '')) return null;
    if (parts.length === 3 && ['GET', 'PATCH'].includes(method)) return `services/templates/${reference}`;
    if (parts.length === 4 && method === 'POST' && ['archive', 'apply'].includes(parts[3]))
      return `services/templates/${reference}/${parts[3]}`;
    return null;
  }
  if (parts[1] === 'finance') {
    if(parts[2]==='retail'&&/^SVC_[A-Za-z0-9_-]+$/.test(parts[3]??'')){
      if(parts.length===4&&['GET','POST'].includes(method))return 'services/finance/retail/'+parts[3];
      if(parts.length===5&&method==='GET'&&['appointments','wenze-targets'].includes(parts[4]))return 'services/finance/retail/'+parts[3]+'/'+parts[4];
    }
    if(parts[2]==='counter'&&parts.length===5&&/^SCS_[A-Za-z0-9_-]+$/.test(parts[3])&&parts[4]==='reversal'&&method==='POST')return 'services/finance/counter/'+parts[3]+'/reversal';
    if(parts.length===3 && parts[2]==='workspace' && ['GET','POST'].includes(method))return 'services/finance/workspace';
    if(parts[2]==='counter'&&parts.length===5&&/^SCS_[A-Za-z0-9_-]+$/.test(parts[3])&&parts[4]==='document.pdf'&&method==='GET')return `services/finance/counter/${parts[3]}/document.pdf`;
    if(parts[2]==='counter'&&parts.length===4&&/^SCS_[A-Za-z0-9_-]+$/.test(parts[3])&&method==='GET')return 'services/finance/counter/'+parts[3];
    if(parts[2]==='counter'&&parts.length===3&&['GET','POST'].includes(method))return 'services/finance/counter';
    if(parts[2]==='counter'&&parts.length===5&&/^SCS_[A-Za-z0-9_-]+$/.test(parts[3])&&['payments','adjustments'].includes(parts[4])&&method==='POST')return `services/finance/counter/${parts[3]}/${parts[4]}`;
    if (parts.length === 3 && parts[2] === 'totals' && method === 'GET') return 'services/finance/totals';
    if (parts.length === 5 && parts[2] === 'reservations' && /^RSV_[A-Za-z0-9_-]+$/.test(parts[3]) && parts[4] === 'totals' && method === 'GET') return `services/finance/reservations/${parts[3]}/totals`;
    if (parts.length === 3 && parts[2] === 'entries' && ['GET','POST'].includes(method)) return 'services/finance/entries';
    if (parts.length === 5 && parts[2] === 'entries' && /^(FEN|PSE)_[A-Za-z0-9_-]+$/.test(parts[3]) && parts[4] === 'corrections' && method === 'POST') return `services/finance/entries/${parts[3]}/corrections`;
    return null;
  }
  if(parts[1]==='customer'&&parts[2]==='bill-notices'&&parts.length===3&&method==='GET')return 'services/customer/bill-notices';
  const reservation = /^RSV_[A-Za-z0-9_-]+$/;
  if (parts[1] === 'reservations' && reservation.test(parts[2] ?? '') && parts[3] === 'customer-history' && parts.length === 4 && method === 'GET')
    return `service-reservations/${parts[2]}/customer-history`;
  const bill = /^SBF_[A-Za-z0-9_-]+$/;
  if (parts[1] === 'customer' && parts[2] === 'reservations' && reservation.test(parts[3] ?? '')
      && parts[4] === 'bills' && parts.length === 5 && method === 'GET')
    return `services/customer/reservations/${parts[3]}/bills`;
  if (parts[1] === 'bills' && bill.test(parts[2] ?? '') && ['history','deliveries'].includes(parts[3])
      && parts.length === 4 && method === 'GET') return `services/bills/${parts[2]}/${parts[3]}`;
  if (parts[1] === 'reservations' && reservation.test(parts[2] ?? '') && parts[3] === 'bills') {
    if (parts.length === 4 && ['GET','POST'].includes(method))
      return `services/reservations/${parts[2]}/bills`;
    if (bill.test(parts[4] ?? '')) {
      if (parts.length === 5 && method === 'PATCH')
        return `services/reservations/${parts[2]}/bills/${parts[4]}`;
      if (parts.length === 6 && ['issue','replace','void','send','retry','reminder'].includes(parts[5]) && method === 'POST')
        return `services/reservations/${parts[2]}/bills/${parts[4]}/${parts[5]}`;
    }
  }
  const [kind, ref, action, proposal, decision] = parts.slice(1);
  const roots: Record<string, string> = {requests:'service-requests', quotes:'service-quotes', reservations:'service-reservations', messages:'service-messages'};
  const root = roots[kind];
  if (!root || parts.length > 6) return null;
  const prefixes: Record<string,string> = {requests:'SWR',quotes:'SQT',reservations:'RSV',messages:'MSG'};
  if (!ref) return parts.length === 2 && method === 'GET' && kind !== 'quotes' ? root : null;
  if (!new RegExp(`^${prefixes[kind]}_[A-Za-z0-9_-]+$`).test(ref)) return null;
  if (parts.length === 3) return method === 'GET' || kind === 'quotes' && method === 'PATCH' ? `${root}/${ref}` : null;
  if (parts.length === 4) {
    const permitted = kind === 'requests' ? action === 'quotes' ? ['GET','POST'].includes(method) : ['review','decline'].includes(action) && method === 'POST'
      : kind === 'quotes' ? ['send','withdraw'].includes(action) && method === 'POST'
      : kind === 'messages' ? ['actions','follow-up'].includes(action) && method === 'POST'
      : action === 'lifecycle' ? method === 'GET' : ['decision','reschedule-proposals'].includes(action) && method === 'POST';
    return permitted ? `${root}/${ref}/${action}` : null;
  }
  if (kind === 'reservations' && action === 'lifecycle' && parts.length === 5 && method === 'POST'
      && ['start','complete','cancel','requester_no_show','dispute'].includes(proposal)) return `${root}/${ref}/${action}/${proposal}`;
  if (kind === 'reservations' && action === 'reschedule-proposals' && parts.length === 6 && method === 'POST'
      && /^SRP_[A-Za-z0-9_-]+$/.test(proposal) && decision === 'decision') return `${root}/${ref}/${action}/${proposal}/decision`;
  return null;
}
export function transactionQuery(parts:string[], query:URLSearchParams, method:string): boolean {
  if(parts[1]==='finance'&&parts[2]==='retail'){
    if(parts.length!==5||method!=='GET')return ![...query].length;
    const booking=parts[4]==='appointments';
    return (!booking||query.has('currency'))&&[...query].every(([k,v])=>query.getAll(k).length===1&&(
      k==='offset'?/^\d{1,6}$/.test(v):booking&&k==='currency'&&['CDF','USD'].includes(v)));
  }
  if(parts[1]==='competition')return proposalQuery(parts.slice(2),query,method);
  if(parts[1]==='customer'&&parts[2]==='bill-notices'&&parts.length===3&&method==='GET')return [...query].every(([key,value])=>key==='offset'&&query.getAll(key).length===1&&/^\d{1,6}$/.test(value));
  if (parts[1] === 'reports' && parts[3] === 'local') {
    const money = parts[2] === 'financial', day = /^\d{4}-\d{2}-\d{2}$/;
    return !!transactionPath(parts,method) && query.has('start_date') && query.has('end_date')
      && query.has('currency') === money && [...query].every(([key,v]) => query.getAll(key).length===1 && (
        (key==='start_date'||key==='end_date'||money&&key==='previous') && day.test(v)
        || key==='currency' && ['CDF','USD'].includes(v)
        || key==='offering_ref' && /^SVC_[A-Za-z0-9_-]{1,28}$/.test(v)
        || key==='language' && ['fr','en'].includes(v)
        || key==='separator' && parts[4]==='csv' && ['semicolon','comma'].includes(v)
      ));
  }
  if(parts[1]==='reports'&&parts.length===3&&method==='GET')return ['start_date','end_date'].every(key=>query.getAll(key).length===1&&/^\d{4}-\d{2}-\d{2}$/.test(query.get(key)??''))&&[...query].every(([key,value])=>query.getAll(key).length===1&&(['start_date','end_date'].includes(key)||key==='offering_ref'&&parts[2].startsWith('operational')&&/^SVC_[A-Za-z0-9_-]+$/.test(value)||key==='currency'&&parts[2].startsWith('financial')&&['CDF','USD'].includes(value)));
  if(parts[1]==='templates'&&parts.length===2&&method==='GET')
    return [...query].every(([key,value])=>key==='kind'&&['quote','bill'].includes(value)&&query.getAll(key).length===1);
  if(parts.length===3 && parts[1]==='finance' && parts[2]==='workspace') {
    if(method!=='GET')return query.size===0;
    const date=/^\d{4}-\d{2}-\d{2}$/;
    return ['start_date','end_date','currency'].every(k=>query.has(k)) && [...query].every(([k,v])=>
      query.getAll(k).length===1 && (['start_date','end_date','previous'].includes(k)?date.test(v):
        k==='currency'?['CDF','USD'].includes(v):k==='offering_ref' && /^SVC_[A-Za-z0-9_-]+$/.test(v)));
  }
  // Organization/provider scope cannot be injected through query parameters.
  if(parts[1]==='finance'&&method==='GET'&&(parts[2]==='totals'||parts[2]==='reservations'&&parts[4]==='totals')){
    const period=parts[2]==='totals', keys=period?['start_date','end_date','as_of']:['as_of'];
    return [...query].length===keys.length&&keys.every(key=>query.getAll(key).length===1&&(
      key==='as_of'?/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,6})?(?:Z|[+-]\d{2}:\d{2})$/.test(query.get(key)??''):/^\d{4}-\d{2}-\d{2}$/.test(query.get(key)??'')));
  }
  if(parts[1]==='finance'&&parts[2]==='counter'&&method==='GET'){
    if(parts[4]==='document.pdf')return [...query].every(([key,value])=>query.getAll(key).length===1&&(key==='language'?['en','fr','ln','sw'].includes(value):key==='document'&&/^(current|original|(?:SCR|SCA)_[A-Za-z0-9_-]+)$/.test(value)));
    if(parts.length===3)return [...query].every(([key,value])=>query.getAll(key).length===1&&(key==='outstanding_only'?value==='true':key==='offset'&&/^\d{1,6}$/.test(value)));
  }
  if(parts[1]==='finance'&&parts[2]==='entries'&&parts.length===3&&method==='GET')
    return [...query].every(([key,value])=>query.getAll(key).length===1&&(key==='offset'?/^\d{1,6}$/.test(value):key==='reservation_ref'&&/^RSV_[A-Za-z0-9_-]+$/.test(value)));
  if(parts.length===2 && parts[1]==='requests' && method==='GET')
    return [...query].every(([key,value])=>query.getAll(key).length===1 && (key==='offering_ref' ? /^SVC_[A-Za-z0-9_-]{1,28}$/.test(value) : key==='offset' && /^\d{1,6}$/.test(value)));
  return [...query].every(([key,value]) => method === 'GET' && key === 'offset' && query.getAll(key).length === 1
    && /^\d{1,6}$/.test(value) && (parts.length === 2 && ['requests','reservations','messages'].includes(parts[1]) || parts[1] === 'requests' && parts[3] === 'quotes' || parts[1] === 'messages' && parts.length === 3 || parts[1] === 'reservations' && parts[3] === 'customer-history' && parts.length === 4));
}
export function transactionSearch(parts:string[], query:URLSearchParams): URLSearchParams {
  const result = new URLSearchParams(query);
  if (parts.length === 2 && ['requests','messages'].includes(parts[1])) result.set('provider','true');
  return result;
}
