import {SklandSession,passportToken} from './api/skland.js';
import {modules} from './modules/registry.js';
import {gachaSections} from './modules/player-gacha.js';
const $=id=>document.getElementById(id);
const el=(tag,txt,cls)=>{const e=document.createElement(tag);if(txt!==undefined)e.textContent=txt;if(cls)e.className=cls;return e;};
const session=new SklandSession(),chosenRoles=new Map();
let current=modules[0],data=null,gacha=null,controller=null,authController=null,revision=0,activeTab='总览';
function message(s,error=false){$('status').textContent=s;$('status').classList.toggle('error',error);}
function cards(items){const wrap=el('div',undefined,'metrics');for(const m of items){const c=el('div',undefined,'metric');c.append(el('span',m.label),el('strong',m.value));wrap.append(c);}return wrap;}
function tablePanel(s){const panel=el('section',undefined,'panel');if(s.metrics?.length)panel.append(cards(s.metrics));if(!s.rows.length)return panel;
 const head=el('div',undefined,'panel-head'),filter=el('input',undefined,'filter');filter.type='search';filter.placeholder='搜索';filter.setAttribute('aria-label','搜索'+s.title);head.append(el('h2',s.title),filter);panel.append(head);
 const wrap=el('div',undefined,'table-wrap'),table=el('table'),thead=el('thead'),tr=el('tr');for(const h of s.headers){const th=el('th',h);th.scope='col';tr.append(th);}thead.append(tr);const body=el('tbody');table.append(thead,body);wrap.append(table);panel.append(wrap);const summary=el('p',undefined,'hint');panel.append(summary);
 const fill=()=>{const q=filter.value.trim().toLowerCase(),rows=s.rows.filter(r=>r.some(v=>String(v).toLowerCase().includes(q)));body.replaceChildren();for(const row of rows.slice(0,500)){const t=el('tr');for(const v of row)t.append(el('td',String(v)));body.append(t);}summary.textContent=`${rows.length} 条记录${rows.length>500?' · 请搜索缩小范围':''}`;};filter.addEventListener('input',fill);fill();return panel;}
function refresh(){if(data===null&&gacha===null)return;try{
 const result=data===null?{metrics:[],sections:[]}:current.run(data,{zone:$('zone').value});
 if(gacha!==null)result.sections.push(...gachaSections(gacha,{zone:$('zone').value}).filter(s=>s.rows.length||s.metrics.length));
 const out=$('results');out.replaceChildren();const tabs=el('div',undefined,'section-tabs'),content=el('div');out.append(tabs,content);
 const all=[{title:'总览',metrics:[...(result.sections.find(s=>s.title==='游戏生涯')?.metrics??[]).filter(m=>m.label!=='最早记录的入队时间'),...result.metrics],rows:[]},...result.sections];if(!all.some(s=>s.title===activeTab))activeTab='总览';
 for(const s of all){const b=el('button',s.title);b.type='button';b.setAttribute('aria-pressed',String(s.title===activeTab));b.onclick=()=>{activeTab=s.title;refresh();};tabs.append(b);}
 const shown=all.find(s=>s.title===activeTab);if(shown.metrics.length||shown.rows.length)content.append(tablePanel(shown));else content.append(el('p','本次没有可显示的总览数据。','hint'));
 }catch(e){$('results').replaceChildren();message(e.message,true);}}
function invalidate(){revision++;controller?.abort();controller=null;$('account-query').disabled=false;$('gacha-query').disabled=false;}
function clear(){invalidate();data=null;gacha=null;activeTab='总览';$('results').replaceChildren();message('连接账号后即可查看游戏数据。');}
function select(id){const next=modules.find(m=>m.id===id);if(!next)return;clear();current=next;for(const k of ['group','title','desc'])$(k).textContent=current[k];for(const b of $('nav').querySelectorAll('button')){const active=b.dataset.id===id;b.classList.toggle('active',active);if(active)b.setAttribute('aria-current','page');else b.removeAttribute('aria-current');}document.title=`${current.title} · 游戏档案`;updateAccountUI();if(session.connected&&$('role').value!=='')queryProfile();}
for(const m of modules){const b=el('button');b.type='button';b.dataset.id=m.id;b.append(el('span',m.icon,'nav-icon'),el('span',m.title));b.addEventListener('click',()=>{location.hash=m.id;});$('nav').append(b);}
function route(){select(modules.some(m=>m.id===location.hash.slice(1))?location.hash.slice(1):modules[0].id);}window.addEventListener('hashchange',route);
$('zone').addEventListener('change',refresh);
function updateAccountUI(){const roles=session.roles;
 $('auth-state').textContent=session.connected?`已授权 · ${roles.length} 个角色`:'未授权';$('logout').hidden=!session.connected;
 $('account-query').textContent=session.connected?'刷新游戏数据':'连接账号';$('role-box').hidden=!session.connected;$('role').replaceChildren();
 for(const [i,r] of roles.entries()){if(r.game!==current.id)continue;const o=el('option',r.name);o.value=String(i);$('role').append(o);}
 const chosen=chosenRoles.get(current.id);if(chosen!==undefined&&Array.from($('role').options).some(o=>o.value===chosen))$('role').value=chosen;
 else{const preferred=roles.findIndex(r=>r.game===current.id&&r.isDefault);if(preferred>=0)$('role').value=String(preferred);}
 $('gacha-query').hidden=!(session.connected&&current.id==='endfield'&&$('role').value!=='');
 if(session.connected&&$('role').value==='')message('该账号没有此游戏的角色。');
}
function authButton(){$('auth-connect').disabled=!!authController;}
$('auth-open').onclick=()=>{if($('auth-dialog').open)return;$('auth-error').textContent='';authButton();$('auth-dialog').showModal();};
$('auth-close').onclick=()=>{$('auth-dialog').close();};
$('auth-dialog').addEventListener('close',()=>{$('hg-token').value='';authController?.abort();authButton();});
$('auth-form').addEventListener('submit',async event=>{
 event.preventDefault();if(authController)return;$('auth-error').textContent='正在连接账号…';
 let token;try{token=passportToken($('hg-token').value);}catch(e){$('auth-error').textContent=e.message;$('hg-token').focus();return;}
 const c=new AbortController();authController=c;authButton();$('hg-token').value='';const timer=setTimeout(()=>c.abort(),30000);
 try{clear();chosenRoles.clear();session.clear();updateAccountUI();await session.connect(token,c.signal,stage=>{$('auth-error').textContent=stage;});if(c.signal.aborted)return;
 authController=null;$('auth-dialog').close();if(!session.roles.some(r=>r.game===current.id)&&session.roles.length){const id=session.roles[0].game;location.hash=id;}else{updateAccountUI();if($('role').value!=='')queryProfile();}}
 catch(e){if($('auth-dialog').open)$('auth-error').textContent=e.name==='AbortError'?'连接取消或超时，请重试。':e.message+' 请重新连接账号。';updateAccountUI();}
 finally{token='';clearTimeout(timer);if(authController===c)authController=null;authButton();}
});
$('logout').onclick=()=>{authController?.abort();session.clear();chosenRoles.clear();clear();updateAccountUI();message('已断开账号。');};
$('role').onchange=()=>{chosenRoles.set(current.id,$('role').value);clear();queryProfile();};
async function queryProfile(){if(!session.connected){$('auth-open').click();return;}if($('role').value===''){message('该账号没有此游戏的角色。',true);return;}
 invalidate();data=null;gacha=null;activeTab='总览';$('results').replaceChildren();const rev=revision,c=new AbortController();controller=c;$('account-query').disabled=true;$('gacha-query').disabled=true;message('正在获取游戏数据…');const timer=setTimeout(()=>c.abort(),20000);
 try{const d=await session.query(current.id,Number($('role').value),c.signal);if(rev===revision){data=d;refresh();message('已更新 · '+new Date().toLocaleTimeString('zh-CN'));}}
 catch(e){if(rev===revision)message(e.name==='AbortError'?'请求超时，请重试。':e.message,true);}
 finally{clearTimeout(timer);if(rev===revision){$('account-query').disabled=false;$('gacha-query').disabled=false;controller=null;}}
}
$('account-query').onclick=queryProfile;
$('gacha-query').onclick=async()=>{if(!session.connected||current.id!=='endfield'||$('role').value==='')return;invalidate();gacha=null;refresh();const rev=revision,c=new AbortController();controller=c;$('gacha-query').disabled=true;$('account-query').disabled=true;message('正在获取寻访记录…');const timer=setTimeout(()=>c.abort(),120000);try{const d=await session.queryEndfieldGacha(Number($('role').value),c.signal);if(rev===revision){gacha=d;activeTab='寻访';refresh();message(activeTab==='寻访'?'寻访记录已更新。':'暂时没有可显示的寻访记录。');}}catch(e){if(rev===revision)message(e.name==='AbortError'?'查询超时，请稍后重试。':e.message,true);}finally{clearTimeout(timer);if(rev===revision){$('gacha-query').disabled=false;$('account-query').disabled=false;controller=null;}}};
route();$('auth-open').disabled=false;
