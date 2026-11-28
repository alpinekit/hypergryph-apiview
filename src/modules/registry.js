import {endfield,arknights,bindings} from './roles.js';import {version} from './catalog.js';
export const modules=[
{id:'endfield',group:'游戏档案',icon:'◈',title:'终末地角色卡',desc:'最后登录、存档时间、养成与数据块覆盖',run:endfield,source:'S03 · 国际服 B / 国服待核验',route:'/api/v1/game/endfield/card/detail'},
{id:'arknights',group:'游戏档案',icon:'◇',title:'明日方舟角色卡',desc:'最近在线相关时间、存档与干员数据',run:arknights,source:'S01 / S01a · 历史样本',route:'/api/v1/game/player/info'},
{id:'bindings',group:'账号与社区',icon:'⌘',title:'角色绑定',desc:'游戏、渠道、区服和角色对应关系',run:bindings,source:'S01 / S03 / S04 · B',route:'/api/v1/game/player/binding'},
{id:'version',group:'公开资料',icon:'↻',title:'启动器版本',desc:'解析公开版本响应，区分渠道',run:version,source:'S10 / S11 · B',route:'/launcher/get_latest_launcher',publicUrls:{cn:'https://launcher.hypergryph.com/launcher/get_latest_launcher',global:'https://launcher.gryphline.com/launcher/get_latest_launcher'}},
];
