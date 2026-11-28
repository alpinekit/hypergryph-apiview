export const MISSING = '未提供';
export function unwrap(input) {
  if (!input || typeof input !== 'object') throw new Error('需要 JSON 对象或数组');
  if (!Array.isArray(input) && ((input.code!==undefined && !['0','200'].includes(String(input.code))) || (input.status!==undefined && typeof input.status!=='object' && !['0','200'].includes(String(input.status))) || input.success === false)) throw new Error('响应包含业务错误，请确认数据来源和权限');
  return input.data ?? input.result ?? input;
}
export function get(o, path) { return path.split('.').reduce((v,k)=>v?.[k],o); }
export function first(o, paths) { for(const p of paths){const v=get(o,p);if(v!==undefined&&v!==null&&v!=='')return v;}return undefined; }
export function scalar(v){return typeof v==='string'||typeof v==='number'||typeof v==='boolean'?String(v):MISSING;}
export function timestamp(value) {
  if(value===null||value===undefined||value===''||typeof value==='boolean')return null;
  let n;
  if(typeof value==='number'||(typeof value==='string'&&/^\d+(\.\d+)?$/.test(value.trim()))){n=Number(value);if(!Number.isFinite(n)||n<=0)return null;if(n<1e11)n*=1000;}
  else if(typeof value==='string'&&/^\d{4}-\d{2}-\d{2}T.*(?:Z|[+-]\d{2}:?\d{2})$/i.test(value))n=Date.parse(value);
  else return null;
  return Number.isFinite(n)&&n>=Date.UTC(2000,0,1)&&n<=Date.UTC(2100,0,1)?n:null;
}
export function formatTime(v, zone='Asia/Shanghai') { const n=timestamp(v);return n===null?MISSING:new Intl.DateTimeFormat('zh-CN',{timeZone:zone,year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',second:'2-digit',hourCycle:'h23'}).format(n); }
export function ageDays(v,now=Date.now()){const n=timestamp(v);return n===null||n>now?null:Math.floor((now-n)/86400000);}
export function arrayAt(o,paths){if(Array.isArray(o))return o;for(const p of paths){const v=get(o,p);if(Array.isArray(v))return v;}return null;}
export function count(a){return Array.isArray(a)?String(a.length):MISSING;}
export function maskId(v){const s=scalar(v);return s===MISSING?s:s.length>4?'••••'+s.slice(-4):'••••';}
export function parseJson(text){if(new TextEncoder().encode(text).length>5*1024*1024)throw new Error('文件超过 5 MiB');return JSON.parse(text);}
export function rowsFromObjects(items, cols){return (items??[]).filter(x=>x&&typeof x==='object').map(x=>cols.map(c=>scalar(first(x,c))));}
