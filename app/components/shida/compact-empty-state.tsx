import type {ReactNode} from 'react';
import './compact-empty-state.css';

/** A compact, centered state for empty management lists. */
export function CompactEmptyState({icon,title,description,action,className=''}:{icon:ReactNode;title:string;description?:string;action?:ReactNode;className?:string}){
 return <div className={`shida-compact-empty ${className}`.trim()}>
  <span className="shida-compact-empty-icon" aria-hidden="true">{icon}</span>
  <h3>{title}</h3>
  {description&&<p>{description}</p>}
  {action&&<div className="shida-compact-empty-action">{action}</div>}
 </div>;
}
