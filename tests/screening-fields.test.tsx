import {renderToStaticMarkup} from 'react-dom/server';
import {expect,it} from 'vitest';
import {ProfessionalScreening,type ScreeningQuestion} from '../app/components/shida/professional-screening';

it.each(['fr','en','ln','sw'] as const)('renders all seven screening answers from a restored draft in %s',locale=>{
 const types:ScreeningQuestion['type'][]=['yes_no','short_text','long_text','number','date','single_choice','multiple_choice'];
 const questions=types.map(type=>({type,key:type,prompt:'<b>'+type+'</b>',required:true,
  ...(type.endsWith('_choice')?{options:[{key:'a',label:'Alpha'},{key:'b',label:'Beta'}]}:{})}));
 const html=renderToStaticMarkup(<ProfessionalScreening locale={locale} questions={questions} disabled={false} onChange={()=>{throw Error('unexpected write')}}
  answers={{yes_no:false,short_text:'abc',long_text:'xyz',number:0,date:'2027-01-02',single_choice:'b',multiple_choice:['a','b']}}/>);
 expect(html).toContain('&lt;b&gt;single_choice');
 expect(html).toContain('value="0"');
 expect(html).toContain('2027-01-02');
 expect(html).toContain('xyz');
 expect(html).toContain('value="false" selected');
 expect(html.match(/checked=""/g)).toHaveLength(3);
 expect(html.match(/type="radio"/g)).toHaveLength(3);
 expect(html.match(/type="checkbox"/g)).toHaveLength(2);
});
