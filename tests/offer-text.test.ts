import * as React from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {expect,it} from 'vitest';
import {OfferText,plainOfferText} from '../app/components/shida/offer-text';
const render=(value:string)=>renderToStaticMarkup(React.createElement(OfferText,{value}));

it('renders explicit bold, italic, headings and mixed long lists without guessing prose',()=>{
  const html=render('### Gestion\n- **Préparer** les comptes.\n- '+ 'Longue mission. '.repeat(50)+'\n\n1. _Expérience_\n2. Diplôme\n\nPhrase courte\nAutre phrase');
  expect(html).toContain('<h3>Gestion</h3>'); expect(html).toContain('<ul><li><strong>Préparer</strong>');
  expect(html).toContain('<ol start="1"><li><em>Expérience</em>');
  expect(html).toContain('<p>Phrase courte<br/>Autre phrase</p>');
  expect(html.match(/<li>/g)).toHaveLength(4);
  expect(render('**Gras _et italique_**')).toContain('<strong>Gras <em>et italique</em></strong>');
});
it('keeps HTML, links and images inert, and retains malformed markers as text',()=>{
  const html=render('<script>alert(1)</script>\n<img src=x onerror=alert(1)>\n[ouvrir](javascript:alert(1))\n![image](https://example.com/a.png)\n**incomplet');
  for(const tag of ['<script','<img','<a ','onerror="']) expect(html).not.toContain(tag);
  expect(html).toContain('&lt;script&gt;'); expect(html).toContain('**incomplet');
});
it('renders whitespace-only heading markers literally and continues parsing',()=>{
  const html=render('Avant\n### \n### \t\nAprès\n### Titre');
  expect(html).toContain('<p>Avant<br/>### <br/>### \t<br/>Après</p>');
  expect(html).toContain('<h3>Titre</h3>');
});

it('uses explicit markers for numbered and pasted bullet lists and preserves blank paragraphs',()=>{
  expect(render('• Première\n• Deuxième')).toContain('<ul><li>Première</li><li>Deuxième</li></ul>');
  expect(render('3. Trois\n4. Quatre')).toContain('<ol start="3">');
  expect(render('Une\n\nDeux')).toContain('<p>Une</p><p>Deux</p>');
  expect(plainOfferText('### Titre\n- **Gestion** _quotidienne_')).toBe('Titre\nGestion quotidienne');
});

it('preserves literal email characters alongside formatted application instructions',()=>{
  const text='Écrivez à recrutement_rdc_est@example.org et indiquez **votre ville**.';
  expect(render(text)).toContain('recrutement_rdc_est@example.org et indiquez <strong>votre ville</strong>');
  expect(plainOfferText(text)).toContain('recrutement_rdc_est@example.org');
});
it('preserves underscores inside existing identifiers',()=>{
  const text='Managed work_item_v2 and field_ops IDs; _separate emphasis_ remains.';
  expect(render(text)).toContain('work_item_v2 and field_ops IDs; <em>separate emphasis</em>');
  expect(plainOfferText(text)).toContain('work_item_v2 and field_ops IDs; separate emphasis');
});
it('keeps existing bold selections and renders italic selections without changing identifiers',()=>{
  expect(render('pré**sélection**')).toContain('pré<strong>sélection</strong>');
  expect(render('** coordination **')).toContain('<strong> coordination </strong>');
  expect(render('A *partial* selection and _whole word_.')).toContain('<em>partial</em> selection and <em>whole word</em>');
  expect(render('work_item_v2')).toContain('work_item_v2');
  expect(render('2 * 3 * 4 units')).toContain('2 * 3 * 4 units');
  expect(render('2*3*4 units')).toContain('2*3*4 units');
});

it('matches printed line boundaries and explicit list numbering only for documents',()=>{
 const value='A;;B\nC\n3. Three\n7. Seven';
 const html=renderToStaticMarkup(React.createElement(OfferText,{value,documentLines:true}));
 expect(html).toContain('<p>A;;B</p><p>C</p>');
 expect(html).toContain('<li value="7">Seven</li>');
 expect(render(value)).toContain('<p>A</p><p>B<br/>C</p>');
});
