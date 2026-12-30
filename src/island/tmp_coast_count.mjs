import { World } from './world.js'; import * as c from './mods/coast.js'; import * as f from './mods/foliage.js'; import * as p from './mods/props.js';
const w=new World(); const n={}; w.put=(k)=>{n[k]=(n[k]||0)+1}; w.run([['b',c.build],['d',c.dress]]); console.log(w.errors||'',w.stats,w.tris(),n);
const v=new World(); f.prefabs?.(v); p.prefabs?.(v); for(const k of Object.keys(n)){const q=v.prefabs.get(k); console.log(k,n[k],q&&['base','near','far'].map(l=>q[l]?.triangles||0).join('/'))}
