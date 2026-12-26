"use client";

import {HorizontalFilterBar} from "./management-ui";
import "./management-secondary-tabs.css";

export type ManagementSecondaryTab<Key extends string>={key:Key;label:string;disabled?:boolean};

export function ManagementSecondaryTabs<Key extends string>({label,tabs,active,onNavigate,className=""}:{label:string;tabs:readonly ManagementSecondaryTab<Key>[];active:Key;onNavigate:(key:Key)=>void;className?:string}){
 return <HorizontalFilterBar mode="navigation" label={label} items={tabs} value={active} onChange={onNavigate} className={`shida-secondary-tabs ${className}`}/>;
}
