import {akOperator} from './localization.js';
import {unwrap} from '../core/data.js';
import {integer,list,obj,name,dict,time,range,starsAK,star,job,metric,metrics,section,visible,tally,career} from './player-data.js';
const n=integer;
export function playerArknights(input,{zone='Asia/Shanghai',now=Date.now()}={}){
 const d=unwrap(input),r=d.player??d,s=obj(r.status);if(!s)throw Error('暂时无法读取明日方舟数据，请稍后重试。');
 const raw=list(r.chars),chars=(raw??[]).filter(obj).map(c=>{const meta=dict(r.charInfoMap,c.charId);return {raw:c,name:akOperator(c.charId,meta?.name,c.name),gain:c.gainTime,stars:starsAK(meta?.rarity),job:job(meta?.profession),level:n(c.level,1),phase:n(c.evolvePhase,0,2),pot:n(c.potentialRank,0,5),skill:n(c.mainSkillLvl,1,7)};});
 const b=obj(r.building),ap=obj(s.ap);
 const overview=metrics(metric('博士等级',n(s.level)),metric('已拥有干员',raw?raw.length:null),metric('理智（记录值）',range(n(ap?.current),n(ap?.max))??n(ap?.current)),metric('理智回满时间',time(ap?.completeRecoveryTime,zone)),metric('家具数量',n(b?.furniture)),metric('时装记录数量',list(r.skins)?.length));
 const bio=career(s.registerTs,s.lastOnlineTs,s.storeTs,chars,zone,now);for(const m of bio.metrics)if(m.label==='最近游戏登录')m.label='最近在线记录';
 const roster=section('干员',['干员','星级','职业','等级','精英化','额外潜能','技能等级','入队时间'],chars.map(c=>[c.name,star(c.stars),c.job,c.level,c.phase,c.pot,c.skill,time(c.gain,zone)]),metrics(metric('精英二干员',tally(raw?chars:null,c=>c.phase===null?null:c.phase===2)),metric('满额外潜能干员',tally(raw?chars:null,c=>c.pot===null?null:c.pot===5))));
 const sk=[];for(const c of chars){const skills=list(c.raw.skills);if(!skills||!c.name)continue;const levels=skills.map(k=>n(k?.specializeLevel,0,3));if(levels.every(v=>v!==null))sk.push([c.name,c.skill,levels.filter(x=>x===3).length]);}
 const skills=section('技能养成',['干员','技能等级','专三技能数量'],sk);
 const skins=section('时装',['时装','获得时间'],(list(r.skins)??[]).map(x=>{const meta=dict(r.skinInfoMap,x?.skinId);return [name(meta?.name,x?.name),time(x?.gainTime,zone)];}),metrics(metric('时装记录数量',list(r.skins)?.length)));
 const facility=[];for(const [key,label] of [['tradings','贸易站'],['manufactures','制造站'],['dormitories','宿舍'],['powers','发电站']]){const arr=list(b?.[key]);if(arr)facility.push([label,arr.length]);}
 const building=section('基建',['设施','数量'],facility,metrics(metric('家具数量',n(b?.furniture)),metric('公招刷新次数',n(b?.hire?.refreshCount)),metric('公招完成时间',time(b?.hire?.completeWorkTime,zone))));
 const battle=section('玩法战绩',['玩法','进度'],[],metrics(metric('集成战略收藏品数量',n(r.rogue?.relicCnt)),metric('剿灭记录数量',list(r.campaign?.records)?.length),metric('保全派驻记录数量',list(r.tower?.records)?.length)));
 return {metrics:overview,sections:[bio,roster,skills,skins,building,battle].filter(visible),notes:[]};
}
