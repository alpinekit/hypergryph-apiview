import {efOperator} from './localization.js';
import {timestamp} from '../core/data.js';
import {integer,name,time,metric,metrics,section} from './player-data.js';
export function gachaSections(groups,{zone='Asia/Shanghai'}={}){
 const rows=[],summary=[];
 for(const group of groups){const valid=group.entries.filter(x=>timestamp(x.gachaTs)!==null&&(group.kind==='char'?efOperator(x.charName):name(x.weaponName))&&name(x.poolName??group.label));
 // No guessed rarity basis: show only the explicit canonical rarity enum.
 // Numeric values vary by API; do not infer six-star counts from them.
 for(const x of valid){rows.push([(group.kind==='char'?efOperator(x.charName):name(x.weaponName)),name(x.poolName??group.label),group.kind==='char'?'干员':'武器',time(x.gachaTs,zone),x.isFree===true?'免费':x.isFree===false?'非免费':null]);}
 if(group.complete&&valid.length===group.entries.length&&name(group.label))summary.push([name(group.label),valid.length]);
 }
 rows.sort((a,b)=>String(b[3]).localeCompare(String(a[3])));
 const m=metrics(metric('本次可识别的寻访记录',rows.length||groups.every(g=>g.complete&&g.entries.length===0)?rows.length:null));
 const s=section('寻访',['名称','卡池','类型','时间','寻访方式'],rows,m);const p=section('卡池记录统计',['卡池','可读取记录数'],summary);return [s,...(p.rows.length?[p]:[])];
}
