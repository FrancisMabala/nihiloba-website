export type SpaceView='children'|'profiles'|'manage'|'overview'|'orders'|'requests'|'messages'|'receipts'|'settings'|'management'|'questions'|'support'|'recovery'|'transactions'|'customer-activity'|'listings'|'favourites'|'candidate'|'job-offer'|'job-search';
export function resolveSpaceView(value?:string,inbox=false):SpaceView{
 if(inbox||value==='inbox')return 'messages';
 return ['children','profiles','manage','overview','orders','requests','messages','receipts','settings','management','questions','support','recovery','transactions','customer-activity','listings','favourites','candidate','job-offer','job-search'].includes(value??'')?value as SpaceView:'overview';
}
