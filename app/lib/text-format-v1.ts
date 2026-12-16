// SHIDA offer-text-v1, reused from the Admin offer editor.
export type OfferFormat = 'bold' | 'italic' | 'bullets' | 'numbers' | 'heading';
export function formatOfferSelection(value: string, start: number, end: number, format: OfferFormat, placeholder: string, italicMarker:"_"|"*"="_") {
  if (format === 'bold' || format === 'italic') {
    const marker = format === 'bold' ? '**' : italicMarker, selected = value.slice(start, end) || placeholder;
    // Legacy candidate documents use stars. Keep their surrounding space outside the marker.
    function wrap(content:string){
      if(marker!=='*')return marker+content+marker;
      const text=content.trim();
      return text?content.replace(text,()=>marker+text+marker):content;
    }
    if (selected.includes('\n')) {
      const replacement=selected.split('\n').map(line=>{
        if (!line.trim()) return line;
        const prefix=/^(\s*(?:###|[-*•]|\d+[.)])\s+)(.*)$/.exec(line);
        const content=prefix?.[2] || line;
        const wrapped=content.startsWith(marker) && content.endsWith(marker) && content.length>marker.length*2;
        return (prefix?.[1] || '')+(wrapped?content.slice(marker.length,-marker.length):wrap(content));
      }).join('\n');
      return {value:value.slice(0,start)+replacement+value.slice(end),start,end:start+replacement.length};
    }
    const adjacent = end > start && start >= marker.length &&
      value.slice(start-marker.length,start) === marker && value.slice(end,end+marker.length) === marker;
    if (adjacent) return {
      value:value.slice(0,start-marker.length)+value.slice(start,end)+value.slice(end+marker.length),
      start:start-marker.length,end:end-marker.length,
    };
    const wrapped = selected.startsWith(marker) && selected.endsWith(marker) && selected.length > marker.length*2;
    const replacement = wrapped ? selected.slice(marker.length, -marker.length) : wrap(selected);
    return {value:value.slice(0,start)+replacement+value.slice(end), start:start+(wrapped?0:marker.length), end:start+replacement.length-(wrapped?0:marker.length)};
  }
  const from = start === 0 ? 0 : value.lastIndexOf('\n', start-1)+1;
  const last = end > start && value[end-1] === '\n' ? end-1 : end;
  const next = value.indexOf('\n',last), to = next === -1 ? value.length : next;
  let number = 0;
  const replacement = (value.slice(from,to) || placeholder).split('\n').map(line => {
    if (!line.trim()) return line;
    const text = line.replace(/^\s*(?:###|[-*•]|\d+[.)])\s+/, '');
    return (format === 'bullets' ? '- ' : format === 'numbers' ? `${++number}. ` : '### ')+text;
  }).join('\n');
  return {value:value.slice(0,from)+replacement+value.slice(to),start:from,end:from+replacement.length};
}
