import {expect,it} from 'vitest';
import {wenzeOrderReturnHref} from '../app/lib/wenze-order-return';

it.each(['en','fr','ln','sw'] as const)('returns to the filtered unified view in %s',locale=>{
 const prefix=locale==='en'?'':`/${locale}`;
 expect(wenzeOrderReturnHref(locale)).toBe(`${prefix}/shida/space?view=customer-activity&module=wenze&type=orders`);
 expect(wenzeOrderReturnHref(locale,'view=customer-activity&module=restaurants&type=requests&status=finished&sort=oldest&page=3'))
  .toBe(`${prefix}/shida/space?view=customer-activity&module=restaurants&type=requests&status=finished&sort=oldest&page=3`);
});

it('ignores injected or duplicate filter parameters',()=>{
 const safe='/shida/space?view=customer-activity&module=wenze&type=orders';
 expect(wenzeOrderReturnHref('en','view=customer-activity&module=wenze&module=all')).toBe(safe);
 expect(wenzeOrderReturnHref('en','view=customer-activity&module=https%3A%2F%2Fevil.example')).toBe(safe);
 expect(wenzeOrderReturnHref('en','view=customer-activity&unexpected=1')).toBe(safe);
});
