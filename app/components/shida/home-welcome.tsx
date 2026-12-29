'use client';
import {useLayoutEffect} from 'react';
import type {MarketplaceLocale} from './marketplace-account-copy';

const greetings={
 en:['Good morning','Good afternoon','Good evening','Choose a city'],
 fr:['Bonjour','Bonjour','Bonsoir','Choisir une ville'],
 ln:['Mbote','Mbote','Mbote','Poná engumba'],
 sw:['Habari za asubuhi','Habari za mchana','Habari za jioni','Chagua mji'],
};

// Only render inside the current public home. The header owns session restoration and logout.
export function HomeWelcome({locale,name}:{locale:MarketplaceLocale;name:string}){
 useLayoutEffect(()=>{
   const title=document.getElementById('personal-welcome');
   const city=document.querySelector<HTMLElement>('#welcome-city span');
   const input=document.querySelector<HTMLInputElement>('#home-city');
   if(!title||!city||!input)return;
   const t=greetings[locale],first=name.trim().split(/\s+/)[0];
   const updateCity=()=>{city.textContent=input.value.trim()||t[3]};
   const greet=()=>{
     const hour=new Date().getHours();
     title.textContent=t[hour<12?0:hour<18?1:2]+(first?', '+first:'');
   };
   greet();updateCity();
   input.addEventListener('input',updateCity);
   window.addEventListener('focus',greet);
   return ()=>{
     title.textContent='';
     city.textContent='';
     input.removeEventListener('input',updateCity);
     window.removeEventListener('focus',greet);
   };
 },[locale,name]);
 return null;
}
