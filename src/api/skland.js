import {md5} from './md5.js';
import {readEndfieldGacha} from './endfield-gacha.js';
const AUTH='https://as.hypergryph.com', API='https://zonai.skland.com';
const hex=b=>Array.from(new Uint8Array(b),x=>x.toString(16).padStart(2,'0')).join('');
const nonempty=v=>typeof v==='string'&&!!v.trim();
export function passportToken(input){
  let value=String(input??'').trim();
  if(value.startsWith('{')){
    let parsed;try{parsed=JSON.parse(value);}catch{throw Error('通行证响应 JSON 不完整，请复制 data.content 或完整 JSON。');}
    if(String(parsed.code)!=='0'||!nonempty(parsed.data?.content))throw Error('通行证未返回有效 data.content，请在同一浏览器登录官方通行证后重试。');
    value=parsed.data.content.trim();
  }
  if(!value||value.length>8192||/[\s\x00-\x1f]/.test(value)||/^(https?:|\{|\[)/i.test(value))throw Error('请输入通行证 data.content 的值，而不是网址、Cookie 或森空岛 Cred。');
  return value;
}
export async function signHeaders(secret,path,query='',now=Date.now(),endfield=false,deviceId=''){
  if(!globalThis.crypto?.subtle)throw Error('签名需要 HTTPS 或 localhost 安全环境');
  const timestamp=String(Math.floor(now/1000)-2),h={platform:endfield?'3':'1',timestamp,dId:endfield?'':deviceId,vName:endfield?'1.0.0':'1.5.1'},enc=new TextEncoder();
  const key=await crypto.subtle.importKey('raw',enc.encode(secret),{name:'HMAC',hash:'SHA-256'},false,['sign']);
  const mac=await crypto.subtle.sign('HMAC',key,enc.encode(path+query+timestamp+JSON.stringify(h)));
  return {...h,sign:md5(hex(mac))};
}
const arr=v=>Array.isArray(v)?v:[];
const id=v=>typeof v==='string'?v:typeof v==='number'&&Number.isSafeInteger(v)?String(v):'';
export function normalizeRoles(response){
  const groups=response?.data?.list??response?.list??response?.bindingList;
  if(!Array.isArray(groups))throw Error('绑定列表格式未识别');
  const out=[];
  for(const g of groups){if(!g||!['arknights','endfield'].includes(g.appCode))continue;
    for(const b of arr(g.bindingList)){if(!b||b.isDelete)continue;
      const rs=g.appCode==='endfield'?[...arr(b.roles),...(b.defaultRole?[b.defaultRole]:[]),...(!arr(b.roles).length&&!b.defaultRole?[b]:[])]:[b];
      for(const r of rs){if(!r||r.isDelete)continue;
        const roleId=id(r.roleId??r.uid),serverId=id(r.serverId),uid=id(b.uid??r.uid??roleId),channelId=id(b.channelMasterId??r.channelMasterId);
        if(!roleId||(g.appCode==='endfield'&&!serverId))continue;
        out.push({game:g.appCode,roleId,serverId,uid,channelId,name:String(r.nickname??r.nickName??b.nickName??roleId),channel:String(r.serverName??b.channelName??(serverId||'未知区服')),isDefault:Boolean(b.isDefault||r===b.defaultRole)});
      }
    }
  }
  const unique=new Map();for(const r of out){const k=JSON.stringify([r.game,r.roleId,r.serverId,r.channelId]);const old=unique.get(k);if(!old||r.isDefault)unique.set(k,r);}
  return [...unique.values()];
}
export class SklandSession{
  #cred='';#secret='';#roles=[];#binding=null;#transport;#generation=0;#ready=false;#device='';#passport='';
  constructor(transport=(url,options)=>globalThis.fetch(url,options)){this.#transport=transport;}
  get roles(){return this.#roles.map(r=>({...r}));}
  get connected(){return this.#ready;}
  clear(){this.#generation++;this.#cred='';this.#secret='';this.#roles=[];this.#binding=null;this.#ready=false;this.#device='';this.#passport='';}
  #check(gen,signal){if(signal?.aborted)throw new DOMException('请求取消','AbortError');if(gen!==this.#generation)throw Error('会话已取消');}
  async #request(base,path,{body,headers={},query='',signal,stage='查询'}={}){
    let res;try{res=await this.#transport(base+path+(query?'?'+query:''),{method:body===undefined?'GET':'POST',headers:{...(body===undefined?{}:{'Content-Type':'application/json'}),...headers},body:body===undefined?undefined:JSON.stringify(body),credentials:'omit',cache:'no-store',redirect:'error',referrerPolicy:'no-referrer',signal});}catch(e){if(e.name==='AbortError'||signal?.aborted)throw new DOMException('请求取消','AbortError');throw Error(`${stage}：网络请求未完成（可能为 CORS、DNS 或网络限制）。请检查网络后重试。`);}
    if(!res.ok)throw Error(`${stage}：HTTP ${res.status}`);
    let data;try{data=await res.json();}catch{throw Error(`${stage}：接口未返回有效 JSON`);}
    if(!data||typeof data!=='object'||Array.isArray(data))throw Error(`${stage}：响应结构无效`);
    if((data.status!==undefined&&String(data.status)!=='0')||(data.code!==undefined&&String(data.code)!=='0')||data.success===false){const codes=[data.status,data.code].filter(v=>/^-?\d+$/.test(String(v))).join('/');throw Error(`${stage}：业务错误 ${codes||'未知'}，请核对授权、接口权限或有效期。`);}
    return data;
  }
  async connect(input,signal,onStage=()=>{}){
    this.clear();const gen=this.#generation;
    try{
      const token=passportToken(input);this.#check(gen,signal);
      this.#device=btoa(crypto.randomUUID());
      onStage('1/3 · 正在验证通行证');
      const grant=await this.#request(AUTH,'/user/oauth2/v2/grant',{body:{token,appCode:'4ca99fa6b56cc2ba',type:0},signal,stage:'1/3 通行证授权'});
      this.#check(gen,signal);const code=grant.data?.code;if(!nonempty(code))throw Error('1/3 通行证授权：缺少授权码');
      onStage('2/3 · 正在连接森空岛');
      const session=await this.#request(API,'/web/v1/user/auth/generate_cred_by_code',{body:{kind:1,code},signal,stage:'2/3 森空岛凭证交换'});
      this.#check(gen,signal);this.#cred=session.data?.cred??'';this.#secret=session.data?.token??'';
      if(!nonempty(this.#cred)||!nonempty(this.#secret))throw Error('2/3 森空岛凭证交换：缺少 cred 或签名 token，当前响应不兼容');
      onStage('3/3 · 正在获取游戏角色');
      const binding=await this.#signed('/api/v1/game/player/binding','',null,signal,'3/3 角色绑定');
      this.#check(gen,signal);this.#roles=normalizeRoles(binding);this.#binding=binding;this.#passport=token;this.#ready=true;return this.roles;
    }catch(e){if(gen===this.#generation)this.clear();throw e;}
  }
  async #signed(path,query,role,signal,stage='游戏查询'){
    if(!this.#cred||!this.#secret)throw Error('请先连接本人账号');const gen=this.#generation;this.#check(gen,signal);
    const end=role?.game==='endfield',headers=await signHeaders(this.#secret,path,query,Date.now(),end,this.#device);
    this.#check(gen,signal);
    const data=await this.#request(API,path,{query,signal,stage,headers:{...headers,cred:this.#cred,...(end?{'sk-game-role':`3_${role.roleId}_${role.serverId}`}:{})}});
    this.#check(gen,signal);return data;
  }
  async queryEndfieldGacha(index,signal){
    const role=this.#roles[index],gen=this.#generation;if(!this.connected||!role||role.game!=='endfield')throw Error('请选择本人终末地角色');
    const result=await readEndfieldGacha({passport:this.#passport,role,signal,request:async(...args)=>{this.#check(gen,signal);const result=await this.#request(...args);this.#check(gen,signal);return result;}});this.#check(gen,signal);return result;
  }
  async query(module,index,signal){
    if(!this.connected)throw Error('请先连接本人账号');
    if(module==='bindings')return structuredClone(this.#binding);
    const r=this.#roles[index];if(!r||r.game!==module)throw Error('请选择本人绑定的对应游戏角色');
    if(module==='arknights')return this.#signed('/api/v1/game/player/info',new URLSearchParams({uid:r.uid}).toString(),r,signal,'明日方舟角色卡');
    if(module==='endfield')return this.#signed('/api/v1/game/endfield/card/detail',new URLSearchParams({roleId:r.roleId,serverId:r.serverId}).toString(),r,signal,'终末地角色卡');
    throw Error('该模块尚未接入在线查询');
  }
}
