import {execFileSync} from 'child_process';import fs from 'fs';import {pathToFileURL} from 'url';
const [,,dir,list,...W]=process.argv;const {SOUNDS}=await import(pathToFileURL(list));const bad=[];let n=0;const used=new Set();
for(const s of SOUNDS){if(s.weapon&&W.length&&!W.includes(s.weapon))continue;const lv=[];
 for(const f of s.files){if(!fs.existsSync(dir+'/'+f)){bad.push('MISSING '+f);continue}used.add(f);n++;
  const ch=execFileSync('ffprobe',['-v','error','-show_entries','stream=channels','-of','csv=p=0',dir+'/'+f]).toString().trim();if(ch!=='1')bad.push(f+' channels '+ch);
  const b=execFileSync('ffmpeg',['-v','error','-i',dir+'/'+f,'-ac','1','-ar','44100','-f','f32le','-'],{maxBuffer:1<<27});const d=new Float32Array(b.buffer.slice(b.byteOffset,b.byteOffset+b.length));
  const L=d.length/44100,pk=d.reduce((a,v)=>Math.max(a,Math.abs(v)),0);if(Math.abs(L-s.sec)>.1)bad.push(`${f} length ${L.toFixed(2)} wanted ${s.sec}`);if(pk>.95)bad.push(f+' peak '+pk.toFixed(2));
  let on=0;while(Math.abs(d[on])<pk*.03)on++;if(!s.loop&&on/44.1>10)bad.push(`${f} silent ${(on/44.1).toFixed(0)} ms`);
  if(s.loop){let m=0;for(let i=1;i<d.length;i++)m+=Math.abs(d[i]-d[i-1]);m/=d.length;const j=Math.abs(d[0]-d.at(-1));bad.push(`info ${f}: join step ${(j/m).toFixed(1)}x the usual step`)}
  let m=0;for(let i=0;i<d.length;i+=441){let q=0;for(let j=i;j<Math.min(d.length,i+2205);j++)q+=d[j]**2;m=Math.max(m,q/2205)}lv.push(10*Math.log10(m))}
 if(lv.length>1&&Math.max(...lv)-Math.min(...lv)>1.5)bad.push(`${s.id} takes differ ${(Math.max(...lv)-Math.min(...lv)).toFixed(1)} dB`)}
for(const f of fs.readdirSync(dir))if(!used.has(f))bad.push('extra '+f);
console.log(n,'files checked\n'+bad.join('\n'));
