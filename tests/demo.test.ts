import {it,expect} from 'vitest';
import {Match} from '../src/engine';
it('attract mode advances with two autonomous hovercrafts and reaches a result',()=>{const m=new Match('demo',60,'Pro','booth');for(let i=0;i<3610;i++)m.step();expect(m.phase).toBe('result');expect(m.speeds.every(x=>x>0)).toBe(true);expect(m.goals[0]+m.goals[1]).toBeGreaterThan(0)})
