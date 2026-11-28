import {formatTime,timestamp,ageDays,MISSING} from '../core/data.js';
export const integer=(v,min=0,max=Number.MAX_SAFE_INTEGER)=>{
 if(typeof v!=='number'&&!(typeof v==='string'&&/^\d+$/.test(v)))return null;
 const n=Number(v);return Number.isSafeInteger(n)&&n>=min&&n<=max?n:null;
};
export const list=v=>Array.isArray(v)?v:null;
export const obj=v=>v&&typeof v==='object'&&!Array.isArray(v)?v:null;
export const text=v=>typeof v==='string'&&/[\p{Script=Han}]/u.test(v)&&!/[<>\x00-\x1f]/.test(v)&&v.length<=100?v.trim():null;
export const dict=(map,id)=>typeof id==='string'&&obj(map)&&Object.hasOwn(map,id)?map[id]:null;
export const name=(...values)=>values.map(text).find(Boolean)??null;
export const time=(v,z)=>formatTime(v,z)===MISSING?null:formatTime(v,z);
export const range=(a,b)=>a!==null&&b!==null&&b>0&&a<=b?`${a} / ${b}`:null;
export const starsEF=v=>typeof v==='string'&&/^rarity_[3-6]$/.test(v)?Number(v.slice(-1)):null;
export const starsAK=v=>{if(typeof v==='string'&&/^TIER_[1-6]$/.test(v))return Number(v.slice(-1));return null;};
export const star=n=>n===null?null:`${n}星`;
export const JOBS=Object.freeze({Vanguard:'先锋',Guard:'近卫',Defender:'重装',Caster:'术师',Sniper:'狙击',Medic:'医疗',PIONEER:'先锋',WARRIOR:'近卫',TANK:'重装',CASTER:'术师',SNIPER:'狙击',MEDIC:'医疗',SUPPORT:'辅助',SPECIAL:'特种'});
export const job=v=>typeof v==='string'&&Object.hasOwn(JOBS,v)?JOBS[v]:name(v);
export const metric=(label,value)=>value===null||value===undefined?null:{label,value:String(value)};
export const metrics=(...items)=>items.filter(Boolean);
// A row must have an identifiable subject. Entirely missing columns are omitted.
export function section(title,headers,rows,summary=[]){
 const valid=rows.filter(r=>r[0]!==null&&r[0]!==undefined&&r.slice(1).some(v=>v!==null&&v!==undefined));
 const indices=headers.map((_,i)=>i).filter(i=>valid.some(r=>r[i]!==null&&r[i]!==undefined));
 return {title,headers:indices.map(i=>headers[i]),rows:valid.map(r=>indices.map(i=>r[i]??'')),metrics:summary.filter(Boolean)};
}
export const visible=s=>s.rows.length||s.metrics.length;
export function tally(rows,fn){return rows!==null&&rows.length>0&&rows.every(r=>fn(r)!==null)?rows.filter(r=>fn(r)===true).length:null;}
export const sumKnown=(rows,fn)=>rows!==null&&rows.every(r=>integer(fn(r))!==null)?rows.reduce((a,r)=>a+integer(fn(r)),0):null;
// Elapsed wall-clock time since the reported event; not a live presence check.
export function elapsedSince(value,now=Date.now()){
 const start=timestamp(value);if(start===null||!Number.isFinite(now)||start>now)return null;
 const minutes=Math.floor((now-start)/60000),days=Math.floor(minutes/1440),hours=Math.floor(minutes%1440/60),mins=minutes%60;
 return minutes===0?'不足 1 分钟':`${days?`${days} 天 `:''}${days||hours?`${hours} 小时 `:''}${mins} 分钟`;
}
export function career(created,login,saved,chars,z,now,loginKind='login'){
 const chronological=chars.filter(c=>c.name&&timestamp(c.gain)!==null&&timestamp(c.gain)<=now).sort((a,b)=>timestamp(a.gain)-timestamp(b.gain));
 const past=v=>timestamp(v)!==null&&timestamp(v)<=now?time(v,z):null;
 const recorded=timestamp(login),start=timestamp(created);
 const valid=recorded!==null&&recorded<=now&&(start===null||recorded>=start);
 const duration=valid?elapsedSince(login,now):null;
 const elapsed=duration===null?null:{label:loginKind==='online'?'距最近在线记录':'未登录时长',value:duration,since:recorded,detail:loginKind==='online'?'按最近在线记录估算，非实时状态。':'按最近登录时间计算，回归资格以游戏内为准。'};
 const m=metrics(elapsed,metric(loginKind==='online'?'最近在线记录':'最近游戏登录',valid?past(login):null),metric('角色创建时间',past(created)),metric('数据保存时间',past(saved)),metric('入坑天数',ageDays(created,now)));
 if(chronological.length)m.push(metric('最早记录的入队时间',time(chronological[0].gain,z)));
 return section('游戏生涯',['干员','入队时间','稀有度'],chronological.map(c=>[c.name,time(c.gain,z),star(c.stars)]),m);
}
