// Same bounded Markdown subset used by SHIDA Admin's offer editor.
// Keep this pure so candidate and future Website editors share one selection rule.
export type OfferFormat = 'bold' | 'italic' | 'bullets' | 'numbers' | 'heading';
export function formatOfferSelection(value: string, start: number, end: number, format: OfferFormat, placeholder: string) {
  if (format === 'bold' || format === 'italic') {
    const marker = format === 'bold' ? '**' : '*', selected = value.slice(start, end) || placeholder;
    const wrap = (text: string) => {
      if (format !== 'italic') return marker+text+marker;
      const leading=text.match(/^\s*/)?.[0] || '';
      const trailing=text.match(/\s*$/)?.[0] || '';
      const content=text.slice(leading.length,text.length-trailing.length);
      return content ? leading+marker+content+marker+trailing : text;
    };
    if (selected.includes('\n')) {
      const replacement=selected.split('\n').map(line=>{
        if (!line.trim()) return line;
        const prefix=/^(\s*(?:###|[-*•]|\d+[.)])\s+)(.*)$/.exec(line);
        return (prefix?.[1] || '')+wrap(prefix?.[2] || line);
      }).join('\n');
      return {value:value.slice(0,start)+replacement+value.slice(end),start,end:start+replacement.length};
    }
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
