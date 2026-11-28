import {unwrap,arrayAt,first,scalar,timestamp,formatTime,MISSING} from '../core/data.js';
export function history(input,{zone}={}){
 const d=unwrap(input), items=arrayAt(d,['records','list','history','items']);if(!items)throw new Error('未识别寻访记录列表');
 const records=items.flatMap((r,i)=>{const children=Array.isArray(r.chars)?r.chars:[r];return children.map((c,j)=>({name:scalar(first(c,['name','charName','weaponName','charId','weaponId'])),pool:scalar(first(r,['pool','poolName','poolId','gachaPoolId'])),rarity:scalar(first(c,['rarity','star','rank'])),time:first(r,['ts','time','timestamp','gachaTs','createdAt','gachaTime']),seq:scalar(first(c,['id','recordId'])) ,index:`${i}:${j}`}));});
 const grouped=new Map();for(const r of records){const k=JSON.stringify([r.pool,r.rarity]);grouped.set(k,(grouped.get(k)??0)+1);}
 const ts=records.map(r=>timestamp(r.time)).filter(v=>v!==null);const limits=ts.length?[Math.min(...ts),Math.max(...ts)]:[];
 return {metrics:[{label:'已导入抽取条目',value:String(records.length)},{label:'可解析时间条目',value:String(ts.length)},{label:'最早记录',value:limits.length?formatTime(limits[0],zone):MISSING},{label:'最新记录',value:limits.length?formatTime(limits[1],zone):MISSING}],sections:[{title:'按卡池和原始稀有度统计',headers:['卡池','原始稀有度','条目数'],rows:[...grouped].map(([k,v])=>[...JSON.parse(k),String(v)])},{title:'记录明细（可搜索）',headers:['时间','卡池','名称','原始稀有度'],rows:records.map(r=>[formatTime(r.time,zone),r.pool,r.name,r.rarity])}],notes:['不将原始 rarity 自动转换为星级；不跨游戏套用规则。','未假设记录完整或自动去重；重复导入、分页缺失会影响统计。不估算消费与保底。']};
}
