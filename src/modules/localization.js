import {name} from './player-data.js';
// Official CN operator page: https://endfield.hypergryph.com/operator
// Exact English aliases, not fuzzy translations. Only use for Endfield.
const EF=Object.freeze({'Kay':'小刻','Mimino':'米米诺','Endministrator':'管理员','Perlica':'佩丽卡','Chen Qianyu':'陈千语','Si':'祀','Argent Flow':'明河','Typhoeus':'提弗洛斯','Purrchena':'噗切娜','Arcane':'诀','Liino':'梨诺','Mi Fu':'弭弗','Camille':'卡缪','Zhuang Fangyi':'庄方宜','Tangtang':'汤汤','Rossi':'洛茜','Laevatain':'莱万汀','Yvonne':'伊冯','Gilberta':'洁尔佩塔','Ardelia':'艾尔黛拉','Ember':'余烬','Last Rite':'别礼','Lifeng':'黎风','Pogranichnik':'骏卫','Alesh':'阿列什','Arclight':'弧光','Avywenna':'艾维文娜','Da Pan':'大潘','Snowshine':'昼雪','Wulfgard':'狼卫','Xaihi':'赛希','Akekuri':'秋栗','Antal':'安塔尔','Catcher':'卡契尔','Estella':'埃特拉','Fluorite':'萤石'});
// Verified exact IDs, fallback only. Live charInfoMap takes precedence.
const AK=Object.freeze({'char_124_kroos':'克洛丝','char_121_lava':'炎熔'});
const EFJ=Object.freeze({Guard:'近卫',Caster:'术师',Supporter:'辅助',Defender:'重装',Vanguard:'先锋',Striker:'突击'});
export const efOperator=v=>name(v)??(typeof v==='string'&&Object.hasOwn(EF,v)?EF[v]:null);
export const akOperator=(id,...values)=>name(...values)??(typeof id==='string'&&Object.hasOwn(AK,id)?AK[id]:null);
export const efJob=v=>typeof v==='string'&&Object.hasOwn(EFJ,v)?EFJ[v]:['近卫','术师','辅助','重装','先锋','突击'].includes(v)?v:null;
