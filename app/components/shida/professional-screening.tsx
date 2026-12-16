'use client';
import type {ServiceLocale as Locale} from '../../lib/services-i18n';
import {professionalApplicationCopy} from '../../lib/professional-application-copy';
import './professional-screening.css';

import {ScreeningFields,type ScreeningQuestion,type ScreeningAnswers,type ScreeningAnswer} from '../../lib/screening-fields';
export type {ScreeningQuestion,ScreeningAnswers,ScreeningAnswer} from '../../lib/screening-fields';

export function ProfessionalScreening({locale,questions,answers,onChange,disabled}:{locale:Locale;questions:ScreeningQuestion[];answers:ScreeningAnswers;onChange:(key:string,value:ScreeningAnswer|undefined)=>void;disabled:boolean}){
 return <ScreeningFields labels={professionalApplicationCopy[locale]} questions={questions} answers={answers} onChange={onChange} disabled={disabled}/>;
}
