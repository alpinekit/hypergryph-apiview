import {efOperator,efJob} from './localization.js';
import {unwrap} from '../core/data.js';
import {integer,list,obj,name,dict,time,range,starsEF,star,job,metric,metrics,section,visible,tally,sumKnown,career} from './player-data.js';
const n=integer;
export function playerEndfield(input,{zone='Asia/Shanghai',now=Date.now()}={}){
 const d=unwrap(input),r=d.detail??d.card?.detail??d.card??d,b=obj(r.base);if(!b)throw Error('暂时无法读取终末地数据，请稍后重试。');
 const raw=list(r.chars),chars=(raw??[]).filter(obj).map(c=>({raw:c,name:efOperator(c.charData?.name),gain:c.ownTs,stars:starsEF(c.charData?.rarity?.key),level:n(c.level,1),phase:n(c.evolvePhase,0,4),pot:n(c.potentialLevel,0,5),job:efJob(c.charData?.profession?.value)}));
 const owned=n(b.charNum)??(raw?raw.length:null),weapons=n(b.weaponNum);
 const ap=obj(r.dungeon),bp=obj(r.bpSystem),daily=obj(r.dailyMission);
 const overview=metrics(metric('权限等阶',n(b.level)),metric('探索等级',n(b.worldLevel)),metric('已拥有干员',owned),metric('已拥有武器',weapons),metric('理智（记录值）',range(n(ap?.curStamina),n(ap?.maxStamina))??n(ap?.curStamina)),metric('理智回满时间',time(ap?.maxTs,zone)),metric('通行证等级',range(n(bp?.curLevel),n(bp?.maxLevel))??n(bp?.curLevel)),metric('每日活跃度',range(n(daily?.dailyActivation),n(daily?.maxDailyActivation))),metric('文档收藏数量',n(b.docNum)),metric('光荣之路数量',n(r.achieve?.count)));
 const careerSection=career(b.createTime,b.lastLoginTime,b.saveTime,chars,zone,now);
 const roster=section('干员',['干员','星级','职业','等级','突破阶段','额外潜能','入队时间'],chars.map(c=>[c.name,star(c.stars),c.job,c.level,c.phase,c.pot,time(c.gain,zone)]),metrics(metric('满额外潜能干员',tally(raw?chars:null,c=>c.pot===null?null:c.pot===5)),metric('四阶突破干员',tally(raw?chars:null,c=>c.phase===null?null:c.phase===4))));
 const skillRows=[],weaponRows=[],equipRows=[];
 for(const c of chars){if(!c.name)continue;const x=c.raw;for(const s of list(x.charData?.skills)??[]){const u=dict(x.userSkills,s?.id);if(!u)continue;skillRows.push([c.name,name(s.name),n(u.level),n(u.maxLevel)]);}
 const w=obj(x.weapon);if(w&&name(w.weaponData?.name))weaponRows.push([c.name,name(w.weaponData.name),n(w.level,1),n(w.breakthroughLevel,0,4),n(w.refineLevel,0,5)]);
 for(const [key,label] of [['bodyEquip','护甲'],['armEquip','护手'],['firstAccessory','配件一'],['secondAccessory','配件二']]){const e=obj(x[key]);if(!e)continue;const nm=name(e.equipData?.name,e.name);if(nm)equipRows.push([c.name,label,nm]);}}
 const skill=section('技能养成',['干员','技能','当前等级','最高等级'],skillRows.filter(r=>r[1]&&r[2]!==null));
 const weapon=section('武器配装',['干员','当前武器','等级','突破阶段','额外潜能'],weaponRows,metrics(metric('已拥有武器',weapons)));
 const equip=section('装备',['干员','部位','装备名称'],equipRows);
 const areas=list(r.domain),areaRows=[],settleRows=[];
 for(const a of areas??[]){const nm=name(a?.name);if(!nm)continue;const collections=list(a.collections);areaRows.push([nm,n(a.level),sumKnown(collections,c=>c?.trchestCount),sumKnown(collections,c=>c?.puzzleCount),sumKnown(collections,c=>c?.pieceCount),sumKnown(collections,c=>c?.blackboxCount)]);for(const s of list(a.settlements)??[]){const sn=name(s?.name);if(sn)settleRows.push([nm,sn,n(s.level)]);}}
 const exploration=section('地区探索',['地区','建设等级','储藏箱','谜质','维修灵感点','黑匣子'],areaRows);
 const settlements=section('据点',['地区','据点','等级'],settleRows);
 const rooms=list(r.spaceShip?.rooms),ship=section('帝江号',['房间','等级'],(rooms??[]).map(x=>[name(x?.name)??(x?.type===0?'总控中枢':null),n(x?.level)]),metrics(metric('房间数量',rooms?rooms.length:null)));
 const achievement=section('光荣之路',['项目','数量'],[],metrics(metric('光荣之路数量',n(r.achieve?.count))));
 return {metrics:overview,sections:[careerSection,roster,skill,weapon,equip,exploration,settlements,achievement,ship].filter(visible),notes:[]};
}
