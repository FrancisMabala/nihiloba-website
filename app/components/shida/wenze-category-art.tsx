/** Decorative fallback for a Wenze category. It never represents the actual item. */
export function WenzeCategoryArt({category}:{category:string}){
 const family=category.split(':',1)[0];
 return <svg className="wenze-category-art" viewBox="0 0 120 90" fill="none" aria-hidden="true">
  <ellipse cx="60" cy="79" rx="44" ry="6" fill="#d9d8c8"/>
  <circle cx="60" cy="43" r="39" fill="#eff2e7"/>
  <g stroke="#284f42" strokeWidth="1.8" strokeLinejoin="round" strokeLinecap="round">
   {family==='fashion_clothing'?<><path d="m43 27 9-5 8 7 8-7 9 5 10 16-10 6-5-7v30H48V42l-5 7-10-6Z" fill="#c68c69"/><path d="M52 22q8 11 16 0M48 51h24"/></>:
   family==='shoes_accessories'?<><path d="M23 56q11-1 20-12l8 3 8 13 27 4q6 2 6 8H23q-6-8 0-16Z" fill="#ca9d70"/><path d="M28 66h61M44 51l8 4m-3-8 8 4"/></>:
   family==='phones_electronics'?<><rect x="27" y="23" width="64" height="42" rx="4" fill="#7fa9a9"/><rect x="33" y="29" width="52" height="29" rx="2" fill="#e9f2ee"/><path d="M21 71h76l-6-6H27Z" fill="#a8b8ae"/></>:
   family==='furniture_decor'||family==='home_equipment'?<><path d="M32 38q0-9 10-9h36q10 0 10 9v20H32Z" fill="#bd9374"/><rect x="27" y="49" width="66" height="20" rx="4" fill="#d3ab8b"/><path d="M35 69v8m50-8v8M40 43h14m13 0h14"/></>:
   family==='beauty_cosmetics'||family==='health_hygiene'?<><rect x="38" y="36" width="23" height="39" rx="4" fill="#d8aac0"/><path d="M43 36v-9h13v9"/><rect x="68" y="45" width="16" height="30" rx="3" fill="#9a779d"/><path d="M72 45V31h8v14M46 52h7"/></>:
   family==='food_drinks'?<><path d="M39 32h42l-6 42H45Z" fill="#d6b87e"/><path d="M44 42h32M53 32V22h14v10"/><circle cx="59" cy="55" r="8" fill="#a7bd92"/></>:
   <><rect x="28" y="36" width="64" height="39" rx="4" fill="#d3ad79"/><path d="m28 46 32 17 32-17M60 63v12M28 36l32 17 32-17"/><path d="M48 41l32 17" stroke="#e9d8b8" strokeWidth="5"/></>}
  </g>
 </svg>;
}
