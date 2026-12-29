import Image from "next/image";
import type {ReactNode} from 'react';
import './illustrated-marketplace-hero.css';
import './marketplace-mobile.css';

/** Presentation only: each marketplace retains its own data and journeys. */
export function IllustratedMarketplaceHero({title,slogan,intro,art,tone,className='',sloganClassName=''}:{title:string;slogan:string;intro:string;art:ReactNode;tone:'meda'|'shop'|'food'|'services'|'jobs'|'apartments'|'hotels'|'transport';className?:string;sloganClassName?:string}) {
 return <header className={`illustrated-marketplace-hero illustrated-${tone} ${className}`}><div><h1>{title}</h1><p className={`marketplace-permanent-slogan ${sloganClassName}`} lang="ln">{slogan}</p><p className="marketplace-hero-description">{intro}</p></div><div className="marketplace-hero-art" aria-hidden="true">{art}</div></header>;
}

export function StorefrontIllustration(){return <svg viewBox="0 0 300 180" fill="none" aria-hidden="true"><path d="M8 160V95h28V64h30v35h25V42h38v65h35V30h28v35h30V52h33v51h28v57" fill="#e0eee3"/><path d="M25 160h260" stroke="#5d9676" strokeWidth="2"/><path d="M83 78h145v83H83z" fill="#fffdf0" stroke="#28604b" strokeWidth="2"/><path d="m74 75 18-45h128l20 45" fill="#1b6047"/><path d="m105 30-9 45h24l4-45m24 0v45h24l-4-45m24 0 9 45h25l-16-45" fill="#a6c8ac"/><path d="M74 75q0 22 24 0 0 22 24 0 0 22 24 0 0 22 24 0 0 22 24 0 0 22 24 0 0 22 22 0" fill="#28604b"/><path d="M101 99h40v35h-40zM165 100h39v61h-39z" fill="#c9ddd0" stroke="#28604b" strokeWidth="3"/><path d="M121 100v34m-20-17h40" stroke="#28604b" strokeWidth="2"/><path d="M52 160v-47m-12 27c-22-31 19-64 25-30 29 24 2 49-25 30M259 159v-44m-11 24c-23-29 17-64 25-27 20 23 4 44-25 27" fill="#4e9972" stroke="#28604b" strokeWidth="2"/><path d="M64 133h28l3 28H61z" fill="#e6ac54"/><path d="M71 135v-9a7 7 0 0 1 14 0v9" stroke="#8b5c29" strokeWidth="2"/><path d="M17 47q3-13 14-9 6-16 19-5 13-2 16 14" fill="#a0cfb9"/></svg>}

export function MarketArtwork({file,className}:{file:string;className?:string}) {
 return <Image className={className} src={`/shida/${file}.svg`} alt="" width={360} height={200} unoptimized loading="eager"/>;
}
