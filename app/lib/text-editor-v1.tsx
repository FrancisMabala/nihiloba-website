"use client";

// SHIDA text editor v1. The Business source is distributed unchanged to Website.
import {useEffect,useLayoutEffect,useId,useRef,useState,type ReactNode} from "react";
import {formatOfferSelection,type OfferFormat} from "./text-format-v1";

export const editorCopy = {
  fr: {toolbar:"Mise en forme du texte",placeholder:"Votre texte",bold:"Gras",italic:"Italique",heading:"Intertitre",bullets:"Liste à puces",numbers:"Liste numérotée",undo:"Annuler la dernière modification",redo:"Rétablir",limit:"Raccourcissez le texte pour appliquer cette mise en forme."},
  en: {toolbar:"Text formatting",placeholder:"Your text",bold:"Bold",italic:"Italic",heading:"Subheading",bullets:"Bulleted list",numbers:"Numbered list",undo:"Undo",redo:"Redo",limit:"Shorten the text to apply this formatting."},
  ln: {toolbar:"Kobongisa ndenge ya kokoma",placeholder:"Mokanda na yo",bold:"Makomi ya moindo makasi",italic:"Makomi egumbami",heading:"Motó ya eteni",bullets:"Liste ya bapwɛ",numbers:"Liste ya banimero",undo:"Zongisa nsima",redo:"Zongisa lisusu",limit:"Kómisa makomi mokuse mpo na kobongisa yango."},
  sw: {toolbar:"Uumbizaji wa maandishi",placeholder:"Maandishi yako",bold:"Herufi nzito",italic:"Herufi za italiki",heading:"Kichwa kidogo",bullets:"Orodha yenye vitone",numbers:"Orodha yenye nambari",undo:"Tengua",redo:"Rudia",limit:"Fupisha maandishi ili kutumia uumbizaji huu."},
} as const;

const defaultFormats: OfferFormat[] = ["bold", "italic", "heading", "bullets", "numbers"];
type Action=OfferFormat|"undo"|"redo";
export type TextEditorProps={
  locale: keyof typeof editorCopy;
  label: string;
  value: string;
  maxLength: number;
  placeholder?: string;
  disabled: boolean;
  onValue: (value: string) => void;
  formats?:readonly OfferFormat[];
  insertions?: {label:string;searchLabel:string;options:{label:string;value:string}[]};
  inputId?:string;
  rows?:number;
  italicMarker?:"_"|"*";
  icons?:Record<Action,ReactNode>;
  count?:boolean;
};
const symbols:Record<Action,ReactNode>={bold:<strong>B</strong>,italic:<em>I</em>,heading:"H",bullets:"• ☰",numbers:"1. ☰",undo:"↶",redo:"↷"};
export function TextEditor({locale,label,value,maxLength,placeholder,disabled,onValue,insertions,formats=defaultFormats,inputId:providedId,rows=6,italicMarker="_",icons=symbols,count=false}:TextEditorProps) {
  const copy = editorCopy[locale];
  const input = useRef<HTMLTextAreaElement>(null);
  const pasteCaret = useRef<{text:string;offset:number}|null>(null);
  useLayoutEffect(() => {
    const caret = pasteCaret.current;
    pasteCaret.current = null;
    // Restore the insertion point in this commit, before a later user gesture.
    if (caret && value === caret.text && input.current?.value === value)
      input.current.setSelectionRange(caret.offset,caret.offset);
  },[value]);
  const generatedId = useId();
  const inputId = providedId ?? generatedId;
  const [limitReached, setLimitReached] = useState(false);
  const history = useRef<{undo:string[];redo:string[]}>({undo:[],redo:[]});
  const [canTravel,setCanTravel] = useState({undo:false,redo:false});
  const expectedValue = useRef(value);
  const highlight=useRef<HTMLDivElement>(null);
  function range(start:number,end:number){
    if(insertions)for(const match of value.matchAll(/⟦[^⟦⟧\n]+⟧/g)){
      const left=match.index,right=left+match[0].length;
      if(start>left&&start<right)start=left;
      if(end>left&&end<right)end=right;
    }
    return [start,end];
  }
  function change(next:string){
    if(insertions&&value.includes("⟦")){
      let start=0,end=value.length,tail=next.length;
      while(start<Math.min(end,tail)&&value[start]===next[start])start++;
      while(end>start&&tail>start&&value[end-1]===next[tail-1]){end--;tail--;}
      const [left,right]=range(start,end);
      if(left!==start||right!==end){
        next=value.slice(0,left)+next.slice(start,tail)+value.slice(right);
        pasteCaret.current={text:next,offset:left+tail-start};
      }
    }
    commit(next);
  }
  const insertionMenu=useRef<HTMLDetailsElement>(null);
  const [query,setQuery]=useState("");
  useEffect(() => {
    if (expectedValue.current === value) return;
    expectedValue.current = value;
    setLimitReached(false);
    history.current = {undo:[],redo:[]};
    setCanTravel({undo:false,redo:false});
  },[value]);

  function commit(next:string) {
    if (next === value) return false;
    if (next.length > maxLength) { setLimitReached(true); return false; }
    history.current.undo.push(value);
    if (history.current.undo.length > 100) history.current.undo.shift();
    history.current.redo = [];
    expectedValue.current = next;
    setCanTravel({undo:true,redo:false});
    setLimitReached(false);
    onValue(next);
    return true;
  }

  function travel(direction:"undo"|"redo") {
    const from = history.current[direction], next = from.pop();
    if (next === undefined) return;
    history.current[direction === "undo" ? "redo" : "undo"].push(value);
    expectedValue.current = next;
    setCanTravel({undo:history.current.undo.length>0,redo:history.current.redo.length>0});
    setLimitReached(false);
    onValue(next);
    requestAnimationFrame(() => input.current?.focus());
  }

  function plainPaste(data:DataTransfer) {
    const text = data.getData("text/plain");
    if (text) return text;
    // Keep HTML-only clipboard content inert. Never attach the fragment to the page.
    const template = document.createElement("template");
    template.innerHTML = data.getData("text/html");
    const fragment = template.content;
    fragment.querySelectorAll("script,style,iframe,object,embed,noscript,head,title,template,svg,math").forEach(node => node.remove());
    fragment.querySelectorAll("br").forEach(node => node.replaceWith("\n"));
    fragment.querySelectorAll("p,div,li,h1,h2,h3,h4").forEach(node => node.append("\n"));
    return (fragment.textContent || "").replace(/\n{3,}/g,"\n\n").trim();
  }

  function apply(format: OfferFormat) {
    const textarea = input.current;
    if (!textarea || disabled) return;
    if (placeholder && (!value.trim() ||
      ((format === "bold" || format === "italic") && textarea.selectionStart === textarea.selectionEnd))) {
      textarea.focus();
      return;
    }
    const result = formatOfferSelection(value, textarea.selectionStart, textarea.selectionEnd, format, placeholder === undefined ? copy.placeholder : "",italicMarker);
    if (result.value.length > maxLength && result.value.length >= value.length) {
      setLimitReached(true);
      return;
    }
    if (!commit(result.value)) return;
    requestAnimationFrame(() => {
      if (input.current !== textarea) return;
      textarea.focus();
      textarea.setSelectionRange(result.start, result.end);
    });
  }

  function insert(text:string) {
    const textarea=input.current;
    if(!textarea||disabled)return;
    const [start,end]=range(textarea.selectionStart,textarea.selectionEnd);
    if(!commit(value.slice(0,start)+text+value.slice(end)))return;
    if(insertionMenu.current)insertionMenu.current.open=false;
    setQuery("");
    requestAnimationFrame(()=>{
      if(input.current!==textarea)return;
      textarea.focus();
      textarea.setSelectionRange(start+text.length,start+text.length);
    });
  }

  const field=<textarea id={inputId} ref={input} value={value} rows={rows} placeholder={placeholder} disabled={disabled} maxLength={maxLength}
      onChange={event => change(event.target.value)}
      onScroll={event=>{if(highlight.current)highlight.current.scrollTop=event.currentTarget.scrollTop;}}
      onSelect={event=>{
        if(!insertions)return;
        const field=event.currentTarget;
        const [start,end]=range(field.selectionStart,field.selectionEnd);
        if(start!==field.selectionStart||end!==field.selectionEnd)field.setSelectionRange(start,end);
      }}
      onPaste={event => {
        event.preventDefault();
        const plain = plainPaste(event.clipboardData).replace(/\r\n?/g,"\n");
        const textarea = event.currentTarget;
        const [start,end]=range(textarea.selectionStart,textarea.selectionEnd);
        const next = value.slice(0,start) + plain + value.slice(end);
        pasteCaret.current = {text:next,offset:start+plain.length};
        if (!commit(next)) pasteCaret.current = null;
      }}
      onKeyDown={event => {
        if (!(event.ctrlKey || event.metaKey) || event.altKey || event.nativeEvent.isComposing) return;
        const key = event.key.toLowerCase();
        if (key === "z" || key === "y") {
          event.preventDefault();travel(key === "y" || event.shiftKey ? "redo" : "undo");return;
        }
        if (key !== "b" && key !== "i") return;
        event.preventDefault();
        const action=key === "b" ? "bold" : "italic";
        if(formats.includes(action))apply(action);
      }}/>;

  return <div className="offer-text-editor">
    <label htmlFor={inputId}>{label}</label>
    <div className="offer-format-tools" role="group" aria-label={copy.toolbar}>
      {formats.map(format => {
        return <button key={format} type="button" aria-label={copy[format]} title={copy[format]} disabled={disabled}
          onMouseDown={event => event.preventDefault()} onClick={() => apply(format)}>
          <span aria-hidden="true">{icons[format]}</span>
        </button>;
      })}
      <button type="button" aria-label={copy.undo} title={copy.undo} disabled={disabled || !canTravel.undo}
        onMouseDown={event => event.preventDefault()} onClick={() => travel("undo")}><span aria-hidden="true">{icons.undo}</span></button>
      <button type="button" aria-label={copy.redo} title={copy.redo} disabled={disabled || !canTravel.redo}
        onMouseDown={event => event.preventDefault()} onClick={() => travel("redo")}><span aria-hidden="true">{icons.redo}</span></button>
    {!disabled&&insertions&&insertions.options.length>0&&<details ref={insertionMenu} className="offer-information-menu"
      onBlur={event=>{if(!event.currentTarget.contains(event.relatedTarget))event.currentTarget.open=false;}}
      onKeyDown={event=>{if(event.key==="Escape"){event.preventDefault();event.currentTarget.open=false;input.current?.focus();}}}>
      <summary>{insertions.label}</summary>
      <input type="search" aria-label={insertions.searchLabel} value={query} onChange={event=>setQuery(event.target.value)}/>
      <div>{insertions.options.filter(item=>item.label.toLocaleLowerCase(locale).includes(query.trim().toLocaleLowerCase(locale)))
        .map(item=><button type="button" className="button button-secondary" key={item.value} onClick={()=>insert(item.value)}>{item.label}</button>)}</div>
    </details>}
    </div>
    {!insertions?field:<div className="offer-token-field">
    <div aria-hidden="true" ref={highlight} className="offer-token-highlight">
      {value.split(/(⟦[^⟦⟧\n]+⟧)/g).map((part,i)=>i%2?<mark key={i}>{part}</mark>:part)}{"\n"}
    </div>
    {field}
    </div>}
    {count&&<small className="editor-count">{value.length} / {maxLength}</small>}
    {limitReached && <p role="status">{copy.limit}</p>}
  </div>;
}
