"use client";

import {useEffect,useState,type ReactNode} from "react";
import {ShopIcon} from "./wenze-shop-icons";
import "./management-search-field.css";

export function useDebouncedSearch(value:string,delay=400){
 const [debounced,setDebounced]=useState(value);
 useEffect(()=>{const timer=setTimeout(()=>setDebounced(value),delay);return()=>clearTimeout(timer);},[value,delay]);
 return debounced;
}

export function ManagementSearchField({icon,label,clearLabel,value,onChange,onClear,onSubmit,className="",disabled=false}:{icon?:ReactNode;label:string;clearLabel:string;value:string;onChange:(value:string)=>void;onClear:()=>void;onSubmit?:()=>void;className?:string;disabled?:boolean}){
 return <form className={`management-search-field ${className}`} role="search" onSubmit={event=>{event.preventDefault();if(!disabled)onSubmit?.();}}>{icon??<ShopIcon name="search"/>}<input type="search" aria-label={label} placeholder={label} value={value} disabled={disabled} onChange={event=>onChange(event.target.value)}/>{value&&<button type="button" aria-label={clearLabel} disabled={disabled} onClick={onClear}><ShopIcon name="close"/></button>}</form>;
}
