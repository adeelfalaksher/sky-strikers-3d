import type {State,Event,Skill} from './engine';
export type Entry={id:string;day:string;initials:string;score:number;goals:number;banks:number;hat:number|null;speed:number;time:number;mode:string;duration?:number;skill?:Skill};
export type Settings={duration:number;skill:Skill;sound:boolean;music:boolean;reducedMotion?:boolean};
export type Cohort={mode:"solo"|"duel";duration:number;skill:Skill};
export type Session={id:string;day:string;mode:"solo"|"duel";duration:number;skill:Skill;started:number;ended?:number;status:"started"|"completed"|"abandoned";blue?:number;orange?:number};
export function cohortRows(rows:Entry[],c:Cohort){return rows.filter(r=>r.mode===c.mode&&r.duration===c.duration&&(c.mode==="duel"||r.skill===c.skill))}
export const upsertSession=(rows:Session[],entry:Session)=>[...rows.filter(r=>r.id!==entry.id),entry].slice(-5000);
export function sessionCsv(rows:Session[]){return ["date,match_id,mode,duration_seconds,bot_skill,status,blue_points,orange_points",...rows.map(r=>[r.day,r.id,r.mode,r.duration,r.mode==="solo"?r.skill:"",r.status,r.blue??"",r.orange??""].join(","))].join("\n")}
export const day=()=>new Date().toLocaleDateString('en-CA');
export const best=(rows:Entry[],date=day())=>rows.filter(r=>r.day===date).sort((a,b)=>b.score-a.score||b.goals-a.goals||a.time-b.time).slice(0,10);
export const hats=(rows:Entry[],date=day())=>rows.filter(r=>r.day===date&&r.hat!==null).sort((a,b)=>a.hat!-b.hat!).slice(0,10);
export const addEntry=(rows:Entry[],entry:Entry)=>[...rows.filter(r=>r.id!==entry.id),entry].slice(-5000);
export function read<T>(key:string,fallback:T):T{try{return JSON.parse(localStorage.getItem('sky3d:'+key)??'null')??fallback}catch{return fallback}}
export function write<T>(key:string,v:T){try{localStorage.setItem('sky3d:'+key,JSON.stringify(v))}catch{/* private-mode storage limits */}}
export type Packet={kind:'match';state:State;events:Event[];stamp:number;title:boolean;result:boolean}|{kind:'leaders'}|{kind:'request'};
export class BoothBus{
 channel:BroadcastChannel|null;last=0;private handler:(p:Packet)=>void;
 constructor(handler:(p:Packet)=>void){this.handler=handler;this.channel=typeof BroadcastChannel!=='undefined'?new BroadcastChannel('sky_strikers_booth_v1'):null;if(this.channel)this.channel.onmessage=e=>this.handler(e.data as Packet);window.addEventListener('storage',e=>{if(!this.channel&&e.key==='sky3d:bus'&&e.newValue){try{this.handler(JSON.parse(e.newValue))}catch{}}});}
 send(p:Packet){this.channel?.postMessage(p);if(p.kind!=='match'||Date.now()-this.last>250){this.last=Date.now();write('bus',p)}}
}
export function csv(rows:Entry[]){return ['date,initials,mode,points,goals,bank_shots,hat_trick_seconds,top_speed_kph',...rows.map(r=>[r.day,r.initials,r.mode,r.score,r.goals,r.banks,r.hat?.toFixed(2)??'',r.speed.toFixed(1)].join(','))].join('\n')}
