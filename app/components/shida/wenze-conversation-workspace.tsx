import type {ReactNode} from 'react';
import type {WenzeLocale} from '../../lib/wenze-copy';
import {wenzeConversationCopy} from '../../lib/wenze-conversation-copy';
import './wenze-conversation.css';

type WorkspaceProps={
 locale:WenzeLocale;
 selected:boolean;
 list:ReactNode;
 detail:ReactNode;
};
export function WenzeConversationWorkspace({locale,selected,list,detail}:WorkspaceProps){
 const t=wenzeConversationCopy[locale];
 return <div className="wzc-workspace" data-selected={selected}>
  <div className="wzc-list">{list}</div>
  {selected?detail:<p className="wzc-empty">{t.choose}</p>}
 </div>;
}
