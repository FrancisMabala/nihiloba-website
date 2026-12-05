type Kind='vegetable'|'meat'|'fish'|'side'|'combo'|'drink'|'dish';

function categoryKind(name:string):Kind{
 const value=name.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
 if(/legum|veget|pondu|mboga|greens/.test(value))return 'vegetable';
 if(/poisson|fish|samaki/.test(value))return 'fish';
 if(/viande|meat|nyama|poulet|chicken/.test(value))return 'meat';
 if(/boisson|drink|beverage|juice|jus|masanga|kinywaji/.test(value))return 'drink';
 if(/accompagn|side|fufu|riz|rice|wali/.test(value))return 'side';
 if(/plat|combo|meal|menu/.test(value))return 'combo';
 return 'dish';
}

export function RestaurantMenuCategoryArt({category}:{category:string}){
 const kind=categoryKind(category);
 return <svg viewBox="0 0 48 48" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
  {kind==='vegetable'&&<><path d="M24 37V20M24 28C12 28 9 20 9 13c10 0 15 4 15 15ZM24 23c0-10 5-15 15-15 0 8-4 15-15 15Z"/><path d="M16 20 24 28M32 16l-8 7"/></>}
  {kind==='fish'&&<><path d="M8 24c6-8 15-12 25-8l7-6v10l-4 4 4 4v10l-7-6C23 36 14 32 8 24Z"/><circle cx="28" cy="21" r="1" fill="currentColor"/><path d="M12 24h9M23 18l-3 6 3 6"/></>}
  {kind==='meat'&&<><path d="M30 11c8 1 11 7 9 14-2 7-11 11-18 7-5-3-7-10-4-15 2-4 7-7 13-6ZM17 29l-7 7M10 36l-3-2-3 3 3 3 3-3 3 2 7-7"/><path d="M25 16c5-2 9 0 10 5"/></>}
  {kind==='drink'&&<><path d="M12 12h24l-3 27H15L12 12ZM9 12h30M24 12l5-8M17 23h17"/><path d="M20 30h8"/></>}
  {kind==='side'&&<><path d="M8 23h32c-1 10-7 15-16 15S9 33 8 23ZM11 21c3-8 8-11 13-11s10 3 13 11M19 11l-2-4M28 11l3-4"/></>}
  {kind==='combo'&&<><circle cx="24" cy="24" r="17"/><circle cx="24" cy="24" r="12"/><path d="M24 12v24M12 24h24"/><circle cx="18" cy="18" r="2"/><path d="M29 17h4M16 30h5M28 30l3 2"/></>}
  {kind==='dish'&&<><circle cx="24" cy="24" r="17"/><circle cx="24" cy="24" r="11"/><path d="M17 28c3-4 6-4 9 0 3-4 6-4 9 0"/></>}
 </svg>;
}
