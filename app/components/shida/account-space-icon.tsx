export type SpaceIconName='qr'|'meda'|'luggage'|'plane'|'container'|'grid'|'pin'|'filters'|'bell'|'send'|'bookmark'|'home'|'orders'|'requests'|'messages'|'receipts'|'settings'|'management'|'menu'|'restaurant'|'shop'|'key'|'email'|'phone'|'lock'|'shield'|'whatsapp'|'monitor'|'trash'|'warning'|'edit'|'check'|'search'|'business'|'tool'|'people';
const paths:Record<SpaceIconName,string>={
 qr:'M3 3h7v7H3Zm2 2v3h3V5Zm9-2h7v7h-7Zm2 2v3h3V5ZM3 14h7v7H3Zm2 2v3h3v-3Zm9-2h3m4 0v3h-3v4h3m-7-3h2m2-2h3m-7 5h3',
 meda:'m2 6 6-3 6 3v10l-6 3-6-3Zm0 0 6 3 6-3M8 9v10M16 11h7m-3-3 3 3-3 3',
 luggage:'M4 7h16v14H4ZM8 7V3h8v4M7 7v4m10-4v4',
 plane:'m2 12 8-2 6-7 3 1-4 7 6 4-1 2-7-2-4 6-2-1 1-7-5 1Z',
 container:'M2 5h20v14H2ZM6 8v8m4-8v8m4-8v8m4-8v8',
 grid:'M3 3h6v6H3Zm12 0h6v6h-6ZM3 15h6v6H3Zm12 0h6v6h-6Z',
 pin:'M19 10c0 5-7 12-7 12S5 15 5 10a7 7 0 1 1 14 0Zm-4 0a3 3 0 1 0-6 0 3 3 0 0 0 6 0',
 filters:'M3 6h5m4 0h9M3 12h11m4 0h3M3 18h3m4 0h11M8 3v6m6 0v6M6 15v6',
 send:'M2 10 22 2l-8 20-4-8-8-4Zm8 4L22 2',bookmark:'M5 3h14v19l-7-5-7 5Z',search:'M21 21l-6-6M17 10a7 7 0 1 1-14 0 7 7 0 0 1 14 0',business:'M5 22V2h14v20M9 6h1m4 0h1M9 10h1m4 0h1M9 14h1m4 0h1M10 22v-4h4v4',tool:'m14 3-3 3 3 4 4-3a6 6 0 0 1-7 7l-6 7-3-3 7-7a6 6 0 0 1 5-8Z',people:'M8 10a3 3 0 1 0 0-6 3 3 0 0 0 0 6Zm8-1a3 3 0 1 0 0-6M2 21v-5a6 6 0 0 1 12 0v5Zm15-7a5 5 0 0 1 5 5v2h-5',
 key:'M14 3a6 6 0 1 1-3 11L5 20H2v-3l6-6a6 6 0 0 1 6-8Zm2 3h.01',email:'M3 5h18v14H3Zm0 1 9 7 9-7',phone:'M7 3H4c-3 8 9 20 17 17v-3l-5-2-2 2-7-7 2-2Z',lock:'M5 10h14v11H5Zm3 0V6a4 4 0 0 1 8 0v4M12 14v3',shield:'m12 2 8 4v6c0 5-8 10-8 10S4 17 4 12V6Zm-4 10 3 3 5-6',whatsapp:'M21 11a9 9 0 0 1-14 8l-5 2 2-5A9 9 0 1 1 21 11ZM8 7c-1 4 2 7 6 8l2-2-3-1-1 1-2-2 1-1-1-3Z',monitor:'M2 3h20v14H2ZM8 21h8M12 17v4',trash:'M3 6h18M9 6V3h6v3M6 6l1 15h10l1-15M10 10v7M14 10v7',warning:'m12 3 10 18H2Zm0 6v5M12 17h.01',edit:'m4 16 12-12 4 4L8 20H4Zm9-9 4 4',check:'m5 12 4 4L19 6',
 bell:'M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9M10 21h4',home:'m3 10 9-7 9 7v11h-6v-7H9v7H3Z',orders:'m3 6 9-4 9 4v12l-9 4-9-4Zm0 0 9 5 9-5M12 11v11',requests:'M6 3h9l4 4v14H6ZM14 3v5h5M9 12h7M9 16h5',messages:'M4 3h16v14H9l-5 4Zm4 5h8M8 12h6',receipts:'M5 2h14v20l-3-2-4 2-4-2-3 2ZM8 7h8M8 11h8M8 15h5',settings:'m9 3 1-2h4l1 2 3 2 3 1v4l-2 2 2 2v4l-3 1-3 2-1 2h-4l-1-2-3-2-3-1v-4l2-2-2-2V6l3-1Zm-1 9a4 4 0 1 0 8 0 4 4 0 0 0-8 0',management:'M3 7h18v14H3ZM8 7V3h8v4M3 12h18M10 12v3h4v-3',menu:'M3 5h18M3 12h18M3 19h18',restaurant:'M4 2v7a3 3 0 0 0 6 0V2M7 2v20M18 2v20M18 2c-4 4-4 10 0 10',shop:'M3 9v12h18V9M2 9l3-6h14l3 6ZM8 21v-8h8v8'};
export function SpaceIcon({name}:{name:SpaceIconName}){return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={paths[name]}/></svg>;}
