import * as C from 'cannon-es';
import priors from './data/comeback_modifiers.json';
export type Side=0|1;
export type Mode='demo'|'solo'|'duel';
export type Modifier='GOLDEN MULTI-BALL'|'MEGA PINBALL ARENA'|'TURBO OVERCLOCK';
export type Skill='Easy'|'Pro'|'Unfair';
export type Phase='play'|'kickoff'|'result';
export type Command={x:number;z:number;boost:boolean;target?:[number,number]};
export type Event={kind:'goal'|'bank'|'boost'|'tackle'|'overdrive'|'finish'|'kickoff'|'hit';side?:Side;points?:number;bank?:boolean;modifier?:Modifier;x?:number;z?:number};
export type ObjectState={x:number;y:number;z:number;angle:number;boost:number;stun:number};
export type State={mode:Mode;skill:Skill;phase:Phase;time:number;duration:number;resetIn:number;charges:[number,number];scores:[number,number];goals:[number,number];banks:[number,number];speeds:[number,number];crafts:ObjectState[];balls:{x:number;y:number;z:number;gold:boolean;bank:boolean}[];bumpers:{x:number;z:number;pulse:number}[];modifier:Modifier|null;hat:[number|null,number|null];seq:number};
export const DT=1/60, W=13, D=8, GOAL=3.15;
const mods:Modifier[]=['GOLDEN MULTI-BALL','MEGA PINBALL ARENA','TURBO OVERCLOCK'];
export function hash(s:string){let h=2166136261;for(const c of s)h=Math.imul(h^c.charCodeAt(0),16777619);return h>>>0}
export function random(seed:number){return()=>{let t=seed+=0x6D2B79F5;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return ((t^t>>>14)>>>0)/4294967296}}
export function chooseModifier(seed:string):Modifier{const r=random(hash(seed))();const weights=priors.weights;let v=r*weights.reduce((a,b)=>a+b,0);for(let i=0;i<weights.length;i++){v-=weights[i];if(v<0)return mods[i]}return mods[2]}
export function goalSide(x:number,z:number):Side|null{return Math.abs(z)<GOAL-.64&&Math.abs(x)>W+.15?(x>0?0:1):null}
export function goalPoints(bank:boolean,gold:boolean){return bank||gold?2:1}
export function boostCharge(cooldown:number,modifier:Modifier|null){return Math.max(0,Math.min(1,1-cooldown/(modifier===mods[2]?.2:1.25)))}
type Craft={body:C.Body;angle:number;cooldown:number;dash:number;stun:number};
type Ball={body:C.Body;last:Side|null;bank:boolean;gold:boolean;scored:boolean};
type Bumper={body:C.Body;pulse:number;extra:boolean};
const mute:Command={x:0,z:0,boost:false};
const clamp=(v:number,a:number,b:number)=>Math.max(a,Math.min(b,v));
class Match {
 world=new C.World({gravity:new C.Vec3(0,0,0),allowSleep:false});
 mode:Mode; skill:Skill; phase:Phase='play';time:number;duration:number; seed:string; modifier:Modifier|null=null;
 scores:[number,number]=[0,0];goals:[number,number]=[0,0];banks:[number,number]=[0,0];speeds:[number,number]=[0,0];hat:[number|null,number|null]=[null,null];
 crafts:Craft[]=[];balls:Ball[]=[];bumpers:Bumper[]=[];events:Event[]=[];seq=0;reset=0;
 private bumperMat=new C.Material('bumper');
 private orbMat=new C.Material('orb');
 private craftMat=new C.Material('craft');
 private wallMat=new C.Material('wall');
 constructor(mode:Mode='demo',duration=60,skill:Skill='Pro',seed='C9-SKY-STRIKERS'){this.mode=mode;this.time=this.duration=duration;this.skill=skill;this.seed=seed;
 this.world.defaultContactMaterial.friction=.02;this.world.defaultContactMaterial.restitution=.82;
 this.world.addContactMaterial(new C.ContactMaterial(this.orbMat,this.bumperMat,{friction:0,restitution:1.08}));
 this.world.addContactMaterial(new C.ContactMaterial(this.orbMat,this.wallMat,{friction:0,restitution:.92}));
 this.world.addContactMaterial(new C.ContactMaterial(this.orbMat,this.craftMat,{friction:.01,restitution:.94}));
 this.world.addContactMaterial(new C.ContactMaterial(this.craftMat,this.craftMat,{friction:.05,restitution:.68}));
 this.world.broadphase=new C.SAPBroadphase(this.world);
 const wall=(x:number,z:number,hx:number,hz:number)=>{const b=new C.Body({mass:0,material:this.wallMat,shape:new C.Box(new C.Vec3(hx,1.4,hz)),position:new C.Vec3(x,.8,z)});this.world.addBody(b)};
 wall(0,-D-.35,W+.7,.35);wall(0,D+.35,W+.7,.35);
 for(const sign of [-1,1]){for(const z of [-1,1])wall(sign*(W+.35),z*(GOAL+(D-GOAL)/2),.35,(D-GOAL)/2);wall(sign*(W+2.6),0,.35,GOAL);wall(sign*(W+1.3),-GOAL,1.3,.17);wall(sign*(W+1.3),GOAL,1.3,.17)}
 for(let i=0;i<2;i++){const body=this.dynamic(3,1.02,this.craftMat);const c={body,angle:i?Math.PI:0,cooldown:0,dash:0,stun:0}; this.crafts.push(c)}
 this.crafts[0].body.addEventListener('collide',(e:{body:C.Body})=>{if(e.body===this.crafts[1].body)this.tackle()});
 for(const x of [-5.9,5.9])for(const z of [-5.9,5.9])this.addBumper(x,z,false);
 this.kickoff();
 }
 private dynamic(mass:number,r:number,material:C.Material){const b=new C.Body({mass,material,shape:new C.Sphere(r),linearDamping:.085,angularDamping:.8,position:new C.Vec3(0,.8,0)});b.linearFactor.set(1,0,1);b.angularFactor.set(0,0,0);this.world.addBody(b);return b}
 private addBumper(x:number,z:number,extra:boolean){const body=new C.Body({mass:0,material:this.bumperMat,shape:new C.Sphere(extra?.98:1.02),position:new C.Vec3(x,.8,z)});this.world.addBody(body);this.bumpers.push({body,pulse:0,extra})}
 private addBall(x:number,z:number,gold=false){const body=this.dynamic(.85,.7,this.orbMat);body.linearDamping=.055;body.position.set(x,.8,z);const ball:Ball={body,last:null,bank:false,gold,scored:false};this.balls.push(ball);
 body.addEventListener('collide',(e:{body:C.Body})=>{const i=this.crafts.findIndex(c=>c.body===e.body);if(i>=0){if(ball.last!==i)ball.bank=false;ball.last=i as Side;this.events.push({kind:'hit',side:i as Side,x:body.position.x,z:body.position.z});const c=this.crafts[i];if(c.dash>0){const diff=body.position.vsub(c.body.position);diff.y=0;diff.normalize();body.applyImpulse(diff.scale(3.8));}}
 const bump=this.bumpers.find(b=>b.body===e.body);if(bump&&bump.pulse<=.03){bump.pulse=.35;const diff=body.position.vsub(bump.body.position);diff.y=0;diff.normalize();body.applyImpulse(diff.scale(3.2));if(ball.last!==null){ball.bank=true;this.events.push({kind:'bank',side:ball.last,x:body.position.x,z:body.position.z})}}
 });return ball}
 private tackle(){for(let i=0;i<2;i++){const a=this.crafts[i],b=this.crafts[1-i];if(a.dash>0&&b.stun<=0){b.stun=.6;const d=b.body.position.vsub(a.body.position);d.y=0;d.normalize();b.body.applyImpulse(d.scale(16));this.events.push({kind:'tackle',side:i as Side,x:b.body.position.x,z:b.body.position.z});a.dash=0}}}
 kickoff(){this.crafts.forEach((c,i)=>{c.body.position.set(i?7:-7,.8,0);c.body.velocity.setZero();c.angle=i?Math.PI:0;c.dash=c.cooldown=c.stun=0});for(const b of this.balls)this.world.removeBody(b.body);this.balls=[];this.addBall(0,0);if(this.modifier===mods[0]){this.addBall(-1,3.1,true);this.addBall(1,-3.1,true)}this.phase='play';this.events.push({kind:'kickoff'});}
 private bot(i:Side):Command{const c=this.crafts[i],p=c.body.position;const b=this.balls.filter(x=>!x.scored).sort((a,b)=>a.body.position.distanceSquared(p)-b.body.position.distanceSquared(p))[0];if(!b)return mute;const q=b.body.position;const attack=i===0?1:-1;const dist=Math.hypot(q.x-p.x,q.z-p.z);const behind=(q.x-p.x)*attack>-.4;const swing=Math.sin(this.seq*.028+i*2.17);const contested=this.crafts[1-i].body.position.distanceSquared(q)<8;const flank=contested&&dist<5?(i===0?1:-1)*(.8+.7*swing):0;const destX=behind?q.x:q.x-attack*2.4;const destZ=behind?q.z+flank:q.z+(q.z>0?-1.15:1.15)+flank;const dx=destX-p.x,dz=destZ-p.z,n=Math.max(1,Math.hypot(dx,dz));const k=this.skill==='Easy'?.65:this.skill==='Unfair'?1.15:.9;return{x:dx/n*k,z:dz/n*k,boost:behind&&dist<3.9&&Math.abs(q.z-p.z)<2&&(!contested||Math.abs(swing)>.62)&&this.skill!=='Easy'}}
 private steer(i:Side,input:Command){const c=this.crafts[i];const b=c.body;c.cooldown=Math.max(0,c.cooldown-DT);c.dash=Math.max(0,c.dash-DT);c.stun=Math.max(0,c.stun-DT);
 let x=input.x,z=input.z;if(input.target&&Math.hypot(x,z)<.05){const dx=input.target[0]-b.position.x,dz=input.target[1]-b.position.z,n=Math.max(1.5,Math.hypot(dx,dz));x=dx/n;z=dz/n}
 const n=Math.max(1,Math.hypot(x,z));x/=n;z/=n;if(Math.hypot(x,z)>.06)c.angle=Math.atan2(z,x);
 if(input.boost&&c.cooldown===0&&c.stun===0){c.dash=.23;c.cooldown=this.modifier===mods[2]?.2:1.25;this.events.push({kind:'boost',side:i,x:b.position.x,z:b.position.z})}
 if(c.stun===0){const power=c.dash>0?25:11.5;const dx=c.dash>0?Math.cos(c.angle):x,dz=c.dash>0?Math.sin(c.angle):z;const response=c.dash>0?.21:.16;b.velocity.x+=(dx*power-b.velocity.x)*response;b.velocity.z+=(dz*power-b.velocity.z)*response}
 this.speeds[i]=Math.max(this.speeds[i],Math.hypot(b.velocity.x,b.velocity.z)*3.6);
 }
 step(inputs:[Command,Command]=[mute,mute]){this.seq++;if(this.phase==='result')return;this.time=Math.max(0,this.time-DT);if(this.time<.00001){this.time=0;this.phase='result';this.events.push({kind:'finish'});return}
 if(this.phase==='kickoff'){this.reset-=DT;if(this.reset<=0)this.kickoff();return}
 if(this.time<=15&&!this.modifier){this.modifier=chooseModifier(this.seed);if(this.modifier===mods[0]){this.addBall(-1,3.1,true);this.addBall(1,-3.1,true)}else if(this.modifier===mods[1]){for(const x of [-2.9,2.9])for(const z of [-3.6,3.6])this.addBumper(x,z,true)}if(this.modifier===mods[2])for(const c of this.crafts)c.cooldown=Math.min(c.cooldown,.2);this.events.push({kind:'overdrive',modifier:this.modifier})}
 this.steer(0,this.mode==='demo'?this.bot(0):inputs[0]);this.steer(1,this.mode==='duel'?inputs[1]:this.bot(1));
 this.world.step(DT);
 for(const b of this.bumpers)b.pulse=Math.max(0,b.pulse-DT);
 for(const c of this.crafts){c.body.position.x=clamp(c.body.position.x,-W+1.02,W-1.02);c.body.position.z=clamp(c.body.position.z,-D+1.02,D-1.02)}
 for(const b of this.balls){const p=b.body.position,v=b.body.velocity;const speed=Math.hypot(v.x,v.z);if(speed>31){v.x*=31/speed;v.z*=31/speed}const side=goalSide(p.x,p.z);if(side!==null&&!b.scored){b.scored=true;const bank=b.bank&&b.last===side,pts=goalPoints(bank,b.gold);this.goals[side]++;this.scores[side]+=pts;if(bank)this.banks[side]++;if(this.goals[side]===3)this.hat[side]=this.duration-this.time;this.events.push({kind:'goal',side,points:pts,bank,x:p.x,z:p.z});this.phase='kickoff';this.reset=1.5;break}}
 }
 drain(){return this.events.splice(0)}
 snapshot():State{return{mode:this.mode,skill:this.skill,phase:this.phase,time:this.time,duration:this.duration,resetIn:this.phase==='kickoff'?this.reset:0,charges:[boostCharge(this.crafts[0].cooldown,this.modifier),boostCharge(this.crafts[1].cooldown,this.modifier)],scores:[...this.scores],goals:[...this.goals],banks:[...this.banks],speeds:[...this.speeds],hat:[...this.hat],crafts:this.crafts.map(c=>({x:c.body.position.x,y:c.body.position.y,z:c.body.position.z,angle:c.angle,boost:c.dash,stun:c.stun})),balls:this.balls.map(b=>({x:b.body.position.x,y:b.body.position.y,z:b.body.position.z,gold:b.gold,bank:b.bank})),bumpers:this.bumpers.map(b=>({x:b.body.position.x,z:b.body.position.z,pulse:b.pulse})),modifier:this.modifier,seq:this.seq}}
}
export {Match};
