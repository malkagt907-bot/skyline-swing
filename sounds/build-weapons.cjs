// cuts the takes into game files. Only cutting, joining, pitch (resampling) and volume: no compressor, no boost of parts
const fs=require('fs'),{execFileSync}=require('child_process');const SR=44100,OUT=process.argv[2];fs.mkdirSync(OUT,{recursive:true});
const cache={},load=(n)=>cache[n]??=(()=>{const b=execFileSync('ffmpeg',['-v','error','-i',`w1raw/${n}.mp3`,'-ac','1','-ar','44100','-af','highpass=f=35','-f','f32le','-'],{maxBuffer:1<<28});return new Float32Array(b.buffer.slice(b.byteOffset,b.byteOffset+b.length))})();
const env=(d,w=88)=>{const o=[];for(let i=0;i<d.length;i+=w){let s=0,c=0;for(let j=i;j<Math.min(d.length,i+w);j++){s+=d[j]**2;c++}o.push(Math.sqrt(s/c))}return o};
/** a piece: file, from s, length s, rate = pitch, g = volume; on = cut to where it starts (share of its peak) */
const p=(n,t,len,{rate=1,g=1,on=.06,out=.35,inn=.0015}={})=>{const d=load(n),need=Math.ceil((len+(on?.25:0))*rate*SR)+2,a=Math.max(0,Math.round(t*SR));let x=d.slice(a,a+need);
 if(on){const e=env(x),m=Math.max(...e.slice(0,Math.ceil(e.length)));let k=e.findIndex(v=>v>m*on);x=x.slice(Math.max(0,k*88-60))}
 const L=Math.round(len*SR),o=new Float32Array(L);for(let i=0;i<L;i++){const q=i*rate,j=q|0;if(j+1>=x.length)break;o[i]=(x[j]*(1-q+j)+x[j+1]*(q-j))*g}
 const f=Math.round(out*L),h=Math.round(inn*SR);for(let i=0;i<f;i++)o[L-1-i]*=Math.sin(i/f*Math.PI/2)**2;for(let i=0;i<h;i++)o[i]*=i/h;return o};
const mix=(len,...ps)=>{const o=new Float32Array(Math.round(len*SR));for(const[at,x]of ps){const a=Math.round(at*SR);for(let i=0;i<x.length&&a+i<o.length;i++)o[a+i]+=x[i]}return o};
const loud=(x)=>{const w=2205;let m=0;for(let i=0;i+w/2<=x.length;i+=441){let s=0;for(let j=i;j<Math.min(x.length,i+w);j++)s+=x[j]**2;m=Math.max(m,s/w)}return Math.sqrt(m)};
const peak=(x)=>x.reduce((a,v)=>Math.max(a,Math.abs(v)),0);
const lift=(x,g,a,b)=>x.map((v,i)=>{const t=i/SR;return v*(t<a?g:t<b?g+(1-g)*(t-a)/(b-a):1)});const S={};                       // id: [takes, loudness target]
const add=(id,lv,...t)=>{S[id]=[t,lv]};
const G=.2,H=.16,W=.1,M=.12;      // shots+booms, hits, swings, small mechanics
add('ak47_shot',G,p('ak47_shot.1',0,.6,{on:0}),p('ak47_shot.1',4.28,.6),p('ak47_shot.1',4.28,.6,{rate:.94}));
add('ak47_reload',M,mix(1.2,[0,p('ak47_reload.1',.1,.26)],[.3,p('ak47_reload.1',.52,.3)],[.62,p('ak47_reload.1',3.68,.2)],[.86,p('ak47_reload.1',4.28,.34)]));
add('pump_shotgun_shot',G,p('shotgun_shot.1',0,.9,{on:0,out:.6}),p('shotgunB.1',0,.9,{on:0,out:.6}));
add('pump_shotgun_pump',M,mix(.45,[0,p('shotgun_pump.1',.38,.2)],[.2,p('shotgun_pump.1',1.1,.25)]),mix(.45,[0,p('shotgun_pump.1',.38,.2,{rate:1.05})],[.19,p('shotgun_pump.1',1.1,.25,{rate:1.04})]));
{const sh=(r)=>p('ak47_reload.1',1.86,.2,{rate:r,g:.4});add('pump_shotgun_reload',M,mix(1.9,[0,sh(1.1)],[.33,sh(1.16)],[.66,sh(1.08)],[.99,sh(1.2)],[1.42,p('shotgun_pump.1',.38,.2)],[1.63,p('shotgun_pump.1',1.1,.26)]))}
add('sniper_shot',G,p('sniperB.1',0,1.6,{on:0,out:.5}),mix(1.6,[0,p('ak47_shot.1',0,.35,{on:0,rate:.88,g:.7})],[.03,p('sniperB.1',.02,1.57,{on:0,out:.5,rate:.93,inn:.02})]));
add('sniper_reload',M,mix(1.9,[0,p('sniper_reload.1',.38,.3,{g:1.6})],[.36,p('sniper_reload.1',1.22,.25)],[.8,p('sniper_reload.1',1.7,.32,{g:1.4})],[1.28,p('sniper_reload.1',4.08,.22)],[1.58,p('sniper_reload.1',4.36,.32)]));
add('minigun_tail',G*.8,p('mini_tail.1',0,1.2,{on:0,out:.6}),p('mini_tail.1',0,1.2,{on:0,out:.6,rate:.93}));
add('minigun_reload',M,mix(2.8,[0,lift(p('mini_reload.1',1.72,2.45,{on:.03,out:.05,inn:.002}),2.2,1.6,2.1)],[2.2,(()=>{const x=p('mini_motor.1',1,.6,{on:0,g:.5,out:.6,inn:.2});return x})()]));
add('banana_blaster_shot',G*.8,p('ban_shot.2',0,.35),p('ban_shot.2',2.42,.35),p('ban_shot.2',5.02,.35));
add('banana_blaster_giant',G,p('ban_giant.1',.3,.8,{out:.5}),p('ban_giant.1',.3,.8,{out:.5,rate:.9}));
add('banana_blaster_splat',M,p('ban_splat.1',0,.4),p('ban_splat.1',2.5,.4),p('ban_splat.1',5.1,.4));
add('banana_blaster_reload',M,mix(1.3,[0,p('ban_splat.1',2.5,.2,{g:1.6})],[.2,p('ban_splat.1',5.1,.22,{g:.9,rate:.85})],[.46,p('ban_reload.1',1.66,.38,{on:.15})],[.88,p('ban_reload.1',2.4,.4,{on:.15})]));
add('katana_swing',W,p('kat_swing.1',1.58,.35,{on:.12}),p('kat_swing.1',2.03,.35,{on:.12}),p('kat_swing.1',1.0,.35,{on:.12}));
add('katana_hit',H,p('kat_hit.1',.15,.5,{on:.15}),p('kat_hit.1',.15,.5,{on:.15,rate:.93}));
add('katana_draw',M,lift(p('kat_draw.1',2.44,.7,{on:0,out:.3,inn:.004}),5,.3,.42));
add('baseball_bat_swing',W,p('bat_swing.1',5.95,.35,{on:.12}),p('bat_swing.1',7.05,.35,{on:.12}));
add('baseball_bat_hit',H,p('bat_hit.1',.18,.45),p('batB.1',0,.45),p('batB.2',.08,.45));
{const far=(r)=>p('twinkle.1',1.0,1.15,{on:0,inn:.35,out:.5,g:1.5,rate:1.3*r}),tw=()=>{const L=Math.round(.35*SR),o=new Float32Array(L);[[3136,0],[4186,.06],[5274,.12]].forEach(([f,a])=>{for(let i=Math.round(a*SR);i<L;i++){const t=i/SR-a;o[i]+=.05*Math.sin(6.2832*f*t)*Math.exp(-t*16)*Math.min(1,t*400)}});return o};
 add('baseball_bat_homerun',H,mix(1.4,[0,p('batB.1',0,.45)],[.12,far(1)],[1.05,tw()]),mix(1.4,[0,p('bat_hit.1',.18,.45)],[.12,far(1.06)],[1.03,tw()]))}
add('frying_pan_swing',W,p('pan_swing.1',2.8,.4,{on:.1}),p('pan_swing.1',5.1,.4,{on:.1}));
add('frying_pan_hit',H,p('pan_hit.1',0,1.4,{on:0,out:.5}),p('pan_hit.1',0,1.4,{on:0,out:.5,rate:1.07}),p('pan_hit.1',0,1.4,{on:0,out:.5,rate:.94}));
add('fish_swing',W,p('fish_swing.1',.3,.35,{on:.12}),p('fish_swing.1',3.25,.35,{on:.12}));
add('fish_hit',H,p('fish_hit.1',.12,.45),p('fish_hit.1',1.95,.45),p('fish_hit.1',7.6,.4));
add('grenade_arm',M,mix(.5,[0,p('gren_arm.1',.02,.14)],[.14,p('gren_arm.1',1.02,.36,{g:2})]));
{const L=Math.round(.08*SR),o=new Float32Array(L);for(let i=0;i<L;i++){const t=i/SR;o[i]=(Math.sin(6.2832*2100*t)+.2*Math.sin(6.2832*4200*t))*Math.min(1,t/.003,(.08-t)/.03)}add('grenade_tick',.08,o)}
add('grenade_land',M,p('gren_land.1',.35,.4,{out:.25}),p('gren_land.1',.35,.4,{out:.25,rate:.92}));
add('swing_light',W,p('swing_light.1',.3,.25,{on:.12}),p('swing_light.1',1.92,.25,{on:.12}),p('swing_light.1',5.58,.25,{on:.12}));
add('swing_heavy',W,p('swing_heavy.1',.18,.45,{on:.15}),p('swing_heavy.1',1.28,.45,{on:.15}),p('swing_heavy.1',2.86,.45,{on:.15}));
const flut=(x,hz)=>x.map((v,i)=>v*(.45+.55*Math.cos(6.2832*hz*i/SR)**2));
add('throw',W,flut(p('swing_heavy.1',1.28,.35,{on:.15,rate:1.5}),8),flut(p('bat_swing.1',5.95,.35,{on:.12,rate:.85}),9),flut(p('swing_heavy.1',4.25,.35,{on:.15,rate:1.6}),10));
add('catch',M,p('catchB.1',1.6,.2),p('catchB.1',.48,.2));
add('bullet_body',M,p('bullet_body.1',0,.2),p('bullet_body.1',1.36,.2),p('bullet_body.1',2.68,.2));
add('bullet_wall',M,p('bullet_wall.1',.74,.35),p('bullet_wall.1',2.58,.35),p('bullet_wall.1',5.08,.35),p('bullet_wall.1',2.58,.35,{rate:.9}));
add('bullet_wood',M,p('bullet_wood.1',0,.35),p('bullet_wood.1',1.93,.35),p('bullet_wood.1',5.56,.35));
add('shell',M,p('shell.1',.88,.5),p('shell.1',5.5,.5),p('shell.1',5.5,.5,{rate:.92}));
add('stick_wood',H,...[[.48,1],[3.48,1],[.48,.93]].map(([t,r])=>mix(.35,[0,p('stickB.1',t,.35,{rate:r})],[.03,flut(p('stick_wood.1',.22,.3,{g:.8,rate:1.4*r}),14)])));
add('clash_blade',M,p('clash_blade.1',0,.6),p('clash_blade.1',.32,.6,{on:.4}),p('clash_blade.1',6.5,.6));
add('clash_metal',M,p('clash_metal.1',2.2,.5),p('clash_metal.1',5.2,.5),p('clash_metal.1',0,.5));
add('clash_soft',M,p('clash_soft.1',1.74,.3),p('clash_soft.1',3.62,.3),p('clash_soft.1',5.45,.3));
add('land_metal',M,p('land_metal.1',.88,.5),p('land_metal.1',.88,.5,{rate:.92}));
add('land_soft',M,p('land_soft.1',1.74,.35),p('land_soft.1',2.14,.35));
add('boom_small',G,p('boom_small.1',1.15,1.4,{out:.6}),mix(1.4,[0,p('boom_small.1',1.15,1.4,{out:.6,rate:.9})],[.0,p('smallB.1',.54,1.2,{g:.6})]));
add('boom_big',G,p('boom_big.1',0,2.4,{on:0,out:.6}),p('boom_big.2',0,2.4,{on:0,out:.6}));
add('boom_huge',G,p('boom_huge.1',0,3.2,{on:0,out:.6}),p('boom_huge.2',0,3.2,{on:0,out:.6}));
add('crate_break',H,p('crate_break.1',.5,.9),p('crateB.1',.46,.9),p('crateB.2',.55,.9));
add('fall',M,p('fallB.1',3.84,.35),p('fallB.1',.3,.35),p('fallB.1',3.84,.35,{rate:.88}));
add('ko',W,p('koB.2',.36,1.3,{on:.1,out:.2}),p('koB.1',1.0,1.3,{on:.1,out:.2}));
add('poof',W,p('poof.1',1.6,.5),p('poof.1',4.7,.5));
add('bat_back',H,p('bat_back.1',0,.5,{on:0}));
// loops: the end fades into the start
const loop=(n,t,len,{rate=1,g=1}={})=>{const F=Math.round(.25*SR),L=Math.round(len*SR),x=p(n,t,len+.25,{on:0,out:0,inn:0,rate,g}),o=x.slice(0,L);for(let i=0;i<F;i++){const k=i/F*Math.PI/2;o[i]=x[i]*Math.sin(k)+x[L+i]*Math.cos(k)}return o};
const wrap=(o,x,at,g)=>{const a=Math.round(at*SR);for(let i=0;i<x.length;i++)o[(a+i)%o.length]+=x[i]*g};
let seed=7;const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647;
const fire=loop('mini_fire.2',.5,1.5,{g:.8});
{const v=[[0,.82],[4.28,.86],[4.28,.8],[0,.88]].map(([t,r])=>p('ak47_shot.1',t,.13,{rate:r,on:t?.06:0,out:.7}));for(let i=0;i<45;i++)wrap(fire,v[(rnd()*4)|0],i/30+rnd()*.002,.55+.15*rnd())}
const shells=loop('mini_shells.1',0,1.5,{g:.9});for(const[t,r]of [[1.5,1],[3.0,.93],[4.2,.9],[.6,.86],[2.6,.8]]){const x=loop('mini_shells.1',t,1.5,{rate:r});for(let i=0;i<x.length;i++)shells[(i+Math.round(rnd()*1))%shells.length]+=x[i]*.8}
const loops={minigun_motor:[loop('mini_motor.1',1,1),.1],minigun_fire:[fire,.2],minigun_shells:[shells,.08]};
const enc=(x,f,a)=>execFileSync('ffmpeg',['-y','-v','error','-f','f32le','-ar','44100','-ac','1','-i','-',...a,f],{input:Buffer.from(x.buffer,x.byteOffset,x.byteLength)});
let n=0;const low=[];
for(const[id,[takes,lv]]of Object.entries(S)){const gs=takes.map(x=>lv/loud(x)),cut=Math.min(1,...takes.map((x,i)=>.82/(peak(x)*gs[i])));if(cut<.6)low.push(id+' '+cut.toFixed(2));
 takes.forEach((x,i)=>{const g=gs[i]*cut;enc(x.map(v=>v*g),`${OUT}/${id}_${i+1}.mp3`,['-c:a','libmp3lame','-b:a','96k']);n++})}
for(const[id,[x,lv]]of Object.entries(loops)){const g=Math.min(lv/loud(x),.89/peak(x));enc(x.map(v=>v*g),`${OUT}/${id}.ogg`,['-c:a','libvorbis','-q:a','4']);n++}
console.log(n,'files; quieter because of a sharp peak:',low.join(', '));
