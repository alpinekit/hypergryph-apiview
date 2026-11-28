import {SklandSession,passportToken} from './api/skland.js';import {explore} from './modules/explore.js';
import {modules} from './modules/registry.js';import {publicQuery} from './core/provider.js';
const $=id=>document.getElementById(id),el=(tag,txt,cls)=>{const e=document.createElement(tag);if(txt!==undefined)e.textContent=txt;if(cls)e.className=cls;return e;};
const session=new SklandSession();let authController=null;const onlineIds=new Set(['bindings','endfield','arknights']);const chosenRoles=new Map();
let current=modules[0], data=null, provenance='', controller=null, revision=0;
function message(s,error=false){$('status').textContent=s;$('status').classList.toggle('error',error);}
function render(result){const out=$('results');out.replaceChildren();const metrics=el('div',undefined,'metrics');for(const m of result.metrics){const c=el('div',undefined,'metric');c.append(el('span',m.label),el('strong',m.value));metrics.append(c);}out.append(metrics);const tabs=el('div',undefined,'section-tabs'),panels=[];if(result.sections.length){out.append(tabs);tabs.setAttribute('aria-label','数据分类');}for(const section of result.sections){const p=el('section',undefined,'panel'),head=el('div',undefined,'panel-head'),filter=el('input',undefined,'filter');filter.type='search';filter.placeholder='筛选此表';filter.setAttribute('aria-label','筛选 '+section.title);head.append(el('h2',section.title),filter);p.append(head);const wrap=el('div',undefined,'table-wrap'),table=el('table'),thead=el('thead'),tr=el('tr');for(const h of section.headers){const th=el('th',h);th.scope='col';tr.append(th);}thead.append(tr);const body=el('tbody');table.append(thead,body);wrap.append(table);p.append(wrap);const summary=el('p',undefined,'hint');p.append(summary);const fill=()=>{const q=filter.value.trim().toLocaleLowerCase();const rows=section.rows.filter(r=>r.some(v=>String(v).toLocaleLowerCase().includes(q)));body.replaceChildren();for(const row of rows.slice(0,500)){const t=el('tr');for(const v of row)t.append(el('td',String(v)));body.append(t);}summary.textContent=`匹配 ${rows.length} / ${section.rows.length} 条${rows.length>500?' · 仅展示前 500 条，请缩小筛选范围':''}`;if(!rows.length){const t=el('tr'),td=el('td','无可显示记录');td.colSpan=section.headers.length;t.append(td);body.append(t);}};filter.addEventListener('input',fill);fill();out.append(p);const tab=el('button',section.title);tab.type='button';panels.push({p,tab});tabs.append(tab);tab.onclick=()=>{for(const item of panels){item.p.hidden=item.p!==p;item.tab.setAttribute('aria-pressed',String(item.p===p));}};}if(panels.length)panels[0].tab.click();if(result.notes.length){const p=el('section',undefined,'panel notes');p.append(el('h2','数据解释与限制'));for(const n of result.notes)p.append(el('p',n));out.append(p);}}
function refresh(){if(data===null)return;try{const result=current.run(data,{region:$('region').value,zone:$('zone').value,module:current.id});if(['endfield','arknights'].includes(current.id))result.sections.push(explore(data,current.id));render(result);message(`${provenance} · ${$('region').selectedOptions[0].textContent} · 当前仅显示此响应中的可解析数据`);}catch(e){$('results').replaceChildren();message(e.message,true);}}
function invalidate(){revision++;controller?.abort();controller=null;$('live').disabled=false;$('account-query').disabled=false;}
function clear(){invalidate();data=null;provenance='';$('results').replaceChildren();message('尚未加载数据。请选择在线查询。');}
function select(id){const next=modules.find(m=>m.id===id);if(!next)return;clear();current=next;for(const k of ['group','title','desc','source','route'])$(k).textContent=current[k];$('live').hidden=!current.publicUrls; $('region').options[1].hidden=!current.publicUrls; if(!current.publicUrls)$('region').value='cn';$('capability').textContent=onlineIds.has(id)?'在线适配 · 尚待实测':current.publicUrls?'匿名查询 · 尚待实测':'尚未接入';for(const b of $('nav').querySelectorAll('button')){const active=b.dataset.id===id;b.classList.toggle('active',active);if(active)b.setAttribute('aria-current','page');else b.removeAttribute('aria-current');}document.title=`${current.title} · 鹰角 API 查询`;updateAccountUI();}
let group='';for(const m of modules){if(m.group!==group){group=m.group;$('nav').append(el('div',group,'nav-group'));}const b=el('button');b.type='button';b.dataset.id=m.id;b.append(el('span',m.icon,'nav-icon'),el('span',m.title));b.addEventListener('click',()=>{location.hash=m.id;});$('nav').append(b);}
function route(){select(modules.some(m=>m.id===location.hash.slice(1))?location.hash.slice(1):modules[0].id);}window.addEventListener('hashchange',route);
function load(d,label){data=d;provenance=label;refresh();}
$('clear').addEventListener('click',clear);$('zone').addEventListener('change',refresh);$('region').addEventListener('change',()=>{clear();updateAccountUI();message('区域已切换，请重新加载对应区域的数据。');});$('live').addEventListener('click',async()=>{invalidate();data=null;$('results').replaceChildren();const rev=revision, c=new AbortController();controller=c;$('live').disabled=true;message('正在尝试匿名公开请求；不会发送账号凭证。');const timer=setTimeout(()=>c.abort(),12000);try{const d=await publicQuery(current,$('region').value,c.signal);if(rev===revision)load(d,'公开接口返回 · 未携带凭证');}catch(e){if(rev===revision)message(`公开查询未成功：${e.name==='AbortError'?'请求超时':e.message}。可能需要参数、存在 CORS 限制或接口已变更，请检查 Network 中的请求状态。`,true);}finally{clearTimeout(timer);if(rev===revision){$('live').disabled=false;controller=null;}}});

function updateAccountUI(){
 const isCN=$('region').value==='cn',supported=onlineIds.has(current.id),roles=session.roles,roleModule=['endfield','arknights'].includes(current.id);
 $('auth-state').textContent=session.connected?`已授权 · ${roles.length} 个角色`:'未授权';
 $('logout').hidden=!session.connected;$('account-query').hidden=!(isCN&&supported);
 $('account-query').textContent=session.connected?'在线查询本人数据':'连接账号后查询';
 $('role-box').hidden=!(isCN&&session.connected&&roleModule);$('role').replaceChildren();
 for(const [i,r] of roles.entries()){if(r.game!==current.id)continue;const o=el('option',`${r.name} · ${r.channel}`);o.value=String(i);$('role').append(o);}
 const chosen=chosenRoles.get(current.id);if(chosen!==undefined&&Array.from($('role').options).some(o=>o.value===chosen))$('role').value=chosen;
 else{const preferred=roles.findIndex(r=>r.game===current.id&&r.isDefault);if(preferred>=0)$('role').value=String(preferred);}
 if(!isCN&&supported)message('国际服授权尚未接入；请选择国服。');
}
function authButton(){ $('auth-connect').disabled=!!authController; }
$('auth-open').onclick=()=>{if($('auth-dialog').open)return;$('auth-error').textContent='请输入本人通行证 Token 后点击授权。';authButton();$('auth-dialog').showModal();};
$('auth-close').onclick=()=>{$('auth-dialog').close();};
$('auth-dialog').addEventListener('close',()=>{$('hg-token').value='';authController?.abort();authButton();});
$('auth-form').addEventListener('submit',async event=>{
 event.preventDefault();
 if(authController){$('auth-error').textContent='授权正在进行，请等待或关闭窗口取消。';return;}
 $('auth-error').textContent='正在检查通行证凭证…';
 let token;try{token=passportToken($('hg-token').value);}catch(e){$('auth-error').textContent=e.message;$('hg-token').focus();return;}
 const c=new AbortController();authController=c;authButton();$('hg-token').value='';const timer=setTimeout(()=>c.abort(),30000);
 try{
 clear();chosenRoles.clear();session.clear();updateAccountUI();
 await session.connect(token,c.signal,stage=>{$('auth-error').textContent=stage;});if(c.signal.aborted)return;
 $('hg-token').value='';updateAccountUI();$('auth-dialog').close();message(session.roles.length?'授权成功，正在读取对应角色数据。':'授权成功，但没有返回受支持的绑定角色。');
 if(session.roles.length&&onlineIds.has(current.id))$('account-query').click();
 }catch(e){if($('auth-dialog').open)$('auth-error').textContent=e.name==='AbortError'?'授权取消或超时，请重试。':e.message+' 请重新粘贴通行证 Token 后重试。';updateAccountUI();}
 finally{token='';clearTimeout(timer);if(authController===c)authController=null;authButton();}
});
$('logout').onclick=()=>{authController?.abort();session.clear();chosenRoles.clear();clear();updateAccountUI();message('已断开账号并清除本页会话数据。');};
$('role').onchange=()=>{chosenRoles.set(current.id,$('role').value);clear();};
$('account-query').onclick=async()=>{if(!session.connected){$('auth-open').click();return;}if(current.id!=='bindings'&&!$('role').value){message('没有可用的本人绑定角色',true);return;}invalidate();data=null;$('results').replaceChildren();const rev=revision,c=new AbortController();controller=c;$('account-query').disabled=true;message('正在请求官方接口…');const timer=setTimeout(()=>c.abort(),20000);try{const d=await session.query(current.id,Number($('role').value),c.signal);if(rev===revision)load(d,(current.id==='bindings'?'本次授权时的绑定列表':'在线响应 · 本人授权')+' · '+new Date().toLocaleString('zh-CN'));}catch(e){if(rev===revision)message(e.name==='AbortError'?'请求超时':e.message,true);}finally{clearTimeout(timer);if(rev===revision){$('account-query').disabled=false;controller=null;}}};

route();
$('auth-open').disabled=false;
