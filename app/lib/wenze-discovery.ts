export const wenzeDiscoveryKeys = ["query","city","area","category","store","condition","availability","currency","min_price","max_price","price_type","seller_type","variant_type","variant_option","sort","rotation_window","rotation_ceiling","cursor"] as const;
export type WenzeDiscoverySearch = Partial<Record<typeof wenzeDiscoveryKeys[number], string>>;
export function parseWenzeDiscovery(raw: Record<string, string | string[] | undefined>): WenzeDiscoverySearch {
  const result: WenzeDiscoverySearch = {};
  for (const key of wenzeDiscoveryKeys) {
    const value = raw[key];
    if (typeof value === "string" && value.trim()) result[key] = value.trim().slice(0,key==="cursor"?512:120);
  }
  if (!result.currency) {
    if (result.sort === "price_asc" || result.sort === "price_desc") delete result.sort;
    delete result.min_price;
    delete result.max_price;
  }
  if(result.rotation_window&&result.rotation_ceiling&&!result.sort)result.sort='discover';
  return result;
}
export function wenzeDiscoveryQuery(search: WenzeDiscoverySearch, cursor?: string | null) {
  const params = new URLSearchParams();
  for (const key of wenzeDiscoveryKeys) if (key !== "cursor" && search[key] &&
    !(key === "sort" && !search.currency && (search.sort === "price_asc" || search.sort === "price_desc")) &&
    !((key === "min_price" || key === "max_price") && !search.currency)) params.set(key,search[key]!);
  const next = cursor === undefined ? search.cursor : cursor;
  if (next) params.set("cursor",next);
  return params.toString();
}
