// Separate, read-only official game-center authorization; no third-party proxy.
const AUTH='https://as.hypergryph.com',BIND='https://binding-api-account-prod.hypergryph.com',WEB='https://ef-webview.hypergryph.com';
const types={Special:'特许寻访',Joint:'辉光庆典',Standard:'基础寻访',Beginner:'启程寻访'};
const string=v=>typeof v==='string'&&v.length>0?v:typeof v==='number'&&Number.isSafeInteger(v)?String(v):null;
const pause=(ms,signal)=>new Promise((resolve,reject)=>{if(signal?.aborted)return reject(new DOMException('Cancelled','AbortError'));const abort=()=>{clearTimeout(t);reject(new DOMException('Cancelled','AbortError'));};const t=setTimeout(()=>{signal?.removeEventListener('abort',abort);resolve();},ms);signal?.addEventListener('abort',abort,{once:true});});
export async function readEndfieldGacha({passport,role,request,signal,delay=700}){
 if(!passport||role?.game!=='endfield'||role.serverId!=='1')throw Error('当前角色无法查询寻访记录。');
 const call=(base,path,query,body,stage)=>request(base,path,{query:query?new URLSearchParams(query).toString():'',body,signal,stage});
 const grant=await call(AUTH,'/user/oauth2/v2/grant',null,{token:passport,appCode:'be36d44aa36bfb5b',type:1},'寻访授权');
 const oauth=string(grant.data?.token);if(!oauth)throw Error('寻访授权失败，请重新连接账号。');
 const bound=await call(BIND,'/account/binding/v1/binding_list',{token:oauth,appCode:'endfield'},undefined,'读取寻访角色');
 const b=bound.data;const rows=Array.isArray(b)?b:Array.isArray(b?.list)?b.list:Array.isArray(b?.bindingList)?b.bindingList:null;
 if(!rows)throw Error('暂时无法识别寻访角色，请稍后重试。');
 // Match the selected role, not an arbitrary/default account; never guess a UID.
 const matches=rows.filter(x=>x&&!x.isDelete&&string(x.uid)===role.uid&&((Array.isArray(x.roles)&&x.roles.some(r=>string(r.roleId)===role.roleId&&string(r.serverId)===role.serverId))||(string(x.roleId??x.uid)===role.roleId&&(!x.serverId||string(x.serverId)===role.serverId))||(string(x.defaultRole?.roleId)===role.roleId&&string(x.defaultRole?.serverId)===role.serverId)));
 if(matches.length!==1)throw Error('无法确认寻访记录对应当前角色。');
 const sameServer=(Array.isArray(matches[0].roles)?matches[0].roles:[]).filter(r=>r&&!r.isDelete&&string(r.serverId)===role.serverId);
 if(sameServer.length>1)throw Error('同一区服有多个角色，暂时无法确认寻访记录对应角色。');
 const u=await call(BIND,'/account/binding/v1/u8_token_by_uid',null,{token:oauth,uid:role.uid},'寻访凭证交换');
 const token=string(u.data?.token??u.data?.u8Token??u.data?.u8_token);if(!token)throw Error('暂时无法获取寻访凭证。');
 const base={lang:'zh-cn',token,server_id:role.serverId};const groups=[],seen=new Set();
 const collect=async(kind,path,params,label)=>{const entries=[];let cursor=null,complete=false;const cursors=new Set();
 for(let i=0;i<50;i++){await pause(delay,signal);const res=await call(WEB,path,{...base,...params,...(cursor===null?{}:{seq_id:cursor})},undefined,'读取寻访记录');const page=res.data;
 if(!Array.isArray(page?.list)||typeof page.hasMore!=='boolean')throw Error('寻访记录格式暂时无法识别。');
 for(const item of page.list){const seq=string(item?.seqId);if(!seq)throw Error('寻访记录缺少标识，请稍后重试。');const key=kind+':'+seq;if(seen.has(key))continue;seen.add(key);entries.push(item);}
 if(!page.hasMore){complete=true;break;}cursor=string(page.list.at(-1)?.seqId);if(!cursor||cursors.has(cursor))throw Error('寻访记录分页异常，请稍后重试。');cursors.add(cursor);}
 groups.push({kind,label,entries,complete});};
 for(const [key,label] of Object.entries(types))await collect('char','/api/record/char',{pool_type:'E_CharacterGachaPoolType_'+key},label);
 await pause(delay,signal);const pools=await call(WEB,'/api/record/weapon/pool',base,undefined,'读取武器寻访');if(!Array.isArray(pools.data))throw Error('武器寻访格式暂时无法识别。');
 if(pools.data.length>50)throw Error('卡池数量较多，请稍后重试。');
 for(const p of pools.data){const pool=string(p?.poolId);if(!pool)throw Error('武器卡池信息暂时无法识别。');await collect('weapon','/api/record/weapon',{pool_id:pool},p.poolName);}
 return groups;
}
