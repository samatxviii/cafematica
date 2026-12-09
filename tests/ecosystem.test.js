import {describe,it,expect} from 'vitest';
import {calculate} from '../src/lib/ecosystem.mjs';
describe('Ferramentas gratuitas do ecossistema',()=>{
 it('calcula porcentagem e regra de três',()=>{expect(calculate('porcentagem',[10,200])).toBe('Resultado: 20');expect(calculate('regra-de-tres',[2,10,6])).toBe('Resultado: 30');});
 it('simplifica frações com sinal e zero',()=>{expect(calculate('fracoes',[12,18])).toContain('2/3');expect(calculate('fracoes',[2,-4])).toContain('-1/2');expect(calculate('fracoes',[0,4])).toContain('0/1');});
 it('rejeita entradas inválidas',()=>{expect(()=>calculate('fracoes',[1,0])).toThrow();expect(()=>calculate('fracoes',[1.5,2])).toThrow();expect(()=>calculate('regra-de-tres',[0,2,3])).toThrow();expect(()=>calculate('porcentagem',[NaN,2])).toThrow();});
});
