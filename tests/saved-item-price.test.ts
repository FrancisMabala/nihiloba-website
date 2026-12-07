import {describe,expect,it} from 'vitest';
import {savedItemPrice} from '../app/lib/saved-item-price';

describe('saved item price display',()=>{
 it('groups whole CDF without decimal zeros',()=>{expect(savedItemPrice('45000.00','CDF','fr')?.replace(/\s/g,' ')).toBe('45 000 CDF');});
 it('keeps fractional precision and rejects malformed data',()=>{
  expect(savedItemPrice('45.25','USD','en')).toBe('$45.25');
  expect(savedItemPrice('bad','CDF','fr')).toBeNull();
 });
});
