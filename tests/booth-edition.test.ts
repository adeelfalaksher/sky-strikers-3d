import {describe,it,expect} from 'vitest';
import { Match, boostCharge,DT } from '../src/engine';
import { cohortRows,upsertSession,sessionCsv,type Entry,type Session } from '../src/booth';
describe('booth competition and operational integrity',()=>{
 it('exposes actual cooldown and clamps overdrive charge',()=>{
  const m=new Match('duel'); expect(m.snapshot().charges).toEqual([1,1]);
  m.step([{x:1,z:0,boost:true},{x:0,z:0,boost:false}]);
  expect(m.snapshot().charges[0]).toBe(0);expect(m.snapshot().charges[1]).toBe(1);
  for(let i=0;i<30;i++)m.step();expect(m.snapshot().charges[0]).toBeGreaterThan(.35);
  expect(boostCharge(3,'TURBO OVERCLOCK')).toBe(0);
  expect(boostCharge(0,'TURBO OVERCLOCK')).toBe(1);
 });
 it('exposes the real kickoff countdown',()=>{
  const m=new Match('duel');m.balls[0].body.position.set(13.4,.8,0);m.step();
  expect(m.snapshot().resetIn).toBeCloseTo(1.5);m.step();expect(m.snapshot().resetIn).toBeCloseTo(1.5-DT);
 });
 it('ranks only like-for-like matches, excluding legacy rows of unknown duration',()=>{
  const e:Entry={id:'1',day:'2026-12-30',initials:'AAA',score:5,goals:4,banks:1,hat:null,speed:50,time:1,mode:'solo',duration:60,skill:'Pro'};
  const rows=[e,{...e,id:'2',duration:90},{...e,id:'3',skill:'Easy' as const},{...e,id:'4',mode:'duel'},{...e,id:'5',duration:undefined}];
  expect(cohortRows(rows,{mode:'solo',duration:60,skill:'Pro'}).map(r=>r.id)).toEqual(['1']);
  expect(cohortRows(rows,{mode:'duel',duration:60,skill:'Easy'}).map(r=>r.id)).toEqual(['4']);
 });
 it('counts starts and completions independently of saving a leaderboard score',()=>{
  const a:Session={id:'a',day:'2026-12-30',mode:'solo',duration:60,skill:'Pro',started:1,status:'started'};
  let rows=upsertSession([],a);rows=upsertSession(rows,{...a,status:'completed',ended:2,blue:3,orange:2});
  rows=upsertSession(rows,{...a,id:'b',status:'abandoned',ended:3,blue:0,orange:0});
  expect(rows).toHaveLength(2);expect(sessionCsv(rows)).toContain('completed,3,2');expect(sessionCsv(rows)).toContain('abandoned,0,0');
 });
});
