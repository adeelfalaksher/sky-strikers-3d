import { describe,it,expect } from 'vitest';
import { Match,DT,goalSide,goalPoints,chooseModifier } from '../src/engine';
import {addEntry,best,hats,csv,type Entry} from '../src/booth';
const idle={x:0,z:0,boost:false};
describe('stadium physics and scoring',()=>{
 it('only scores inside open goal and beyond line',()=>{expect(goalSide(13.3,0)).toBe(0);expect(goalSide(-13.3,0)).toBe(1);expect(goalSide(13.3,3)).toBeNull();expect(goalSide(12.8,0)).toBeNull()});
 it('advances physical rigid bodies using fixed steps',()=>{const m=new Match('duel');for(let i=0;i<40;i++)m.step([{x:1,z:0,boost:i===0},idle]);expect(m.crafts[0].body.position.x).toBeGreaterThan(-3);expect(m.speeds[0]).toBeGreaterThan(10)});
 it('goal crossing increments once then returns ball to center',()=>{const m=new Match('duel');m.balls[0].body.position.set(13.4,.8,0);m.step([idle,idle]);expect(m.scores).toEqual([1,0]);expect(m.phase).toBe('kickoff');for(let i=0;i<95;i++)m.step([idle,idle]);expect(m.scores[0]).toBe(1);expect(m.phase).toBe('play');expect(Math.abs(m.balls[0].body.position.x)).toBeLessThan(1)});
 it('bank and gold goals award double, not stacking',()=>{expect(goalPoints(true,false)).toBe(2);expect(goalPoints(false,true)).toBe(2);expect(goalPoints(true,true)).toBe(2);expect(goalPoints(false,false)).toBe(1);const m=new Match('duel');m.balls[0].bank=true;m.balls[0].last=0;m.balls[0].body.position.set(13.4,.8,0);m.step();expect(m.scores[0]).toBe(2);expect(m.banks[0]).toBe(1)});
 it('deterministically triggers a modifier and bonus balls once',()=>{let seed='';for(let i=0;i<100;i++){if(chooseModifier('seed'+i)==='GOLDEN MULTI-BALL'){seed='seed'+i;break}}expect(seed).not.toBe('');const m=new Match('duel',45,'Pro',seed);m.time=15+DT/2;m.step();expect(m.modifier).toBe('GOLDEN MULTI-BALL');expect(m.balls.length).toBe(3);m.step();expect(m.balls.length).toBe(3)});
 it('identical fixed-tick player inputs give identical snapshots',()=>{const a=new Match('duel',60,'Pro','fair'),b=new Match('duel',60,'Pro','fair');for(let i=0;i<360;i++){const input={x:i%60<30?1:-1,z:.1,boost:i%60===0};a.step([input,idle]);b.step([input,idle])}expect(a.snapshot()).toEqual(b.snapshot())});
 it('ends at zero without negative time',()=>{const m=new Match('duel');m.time=DT/2;m.step();expect(m.phase).toBe('result');expect(m.time).toBe(0)});
});
describe('offline daily leaderboards',()=>{const e=(id:string,score:number,hat:number|null,date='2027-01-01'):Entry=>({id,score,hat,day:date,initials:'ADE',goals:3,banks:1,speed:50,time:1,mode:'solo'});
it('keeps only day scores, deduplicates, ranks scores and hats',()=>{let rows=[e('a',8,23),e('b',6,16),e('c',100,1,'2027-01-02')];rows=addEntry(rows,e('a',9,21));expect(rows.length).toBe(3);expect(best(rows,'2027-01-01').map(x=>x.id)).toEqual(['a','b']);expect(hats(rows,'2027-01-01').map(x=>x.id)).toEqual(['b','a']);expect(csv(rows)).toContain('hat_trick_seconds')})});
