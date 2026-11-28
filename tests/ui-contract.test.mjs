import test from 'node:test';import assert from 'node:assert/strict';import {readFile} from 'node:fs/promises';
const html=await readFile(new URL('../src/index.html',import.meta.url),'utf8');const app=await readFile(new URL('../src/app.js',import.meta.url),'utf8');
test('authorization form has enabled submit button and no checkbox gate',()=>{assert.match(html,/<form id="auth-form" novalidate>/);assert.match(html,/<button id="auth-connect" type="submit" class="primary">/);assert.doesNotMatch(html+app,/auth-consent/);assert.match(app,/\$\('auth-form'\)\.addEventListener\('submit'/);assert.match(app,/event\.preventDefault\(\)/);});
test('app IDs all exist and offline controls are absent',()=>{const ids=new Set([...html.matchAll(/\bid="([^"]+)"/g)].map(m=>m[1]));for(const m of app.matchAll(/\$\('([^']+)'\)/g))assert.ok(ids.has(m[1]),m[1]);for(const id of ['demo','paste','file','parse'])assert.ok(!ids.has(id));});

test('player UI contains no development banners or research links',()=>{assert.doesNotMatch(html+app,/尚待实测|ONLINE ONLY|API 研究笔记|仅在你审阅|Pages 跨域限制|id="capability"|id="route"|id="source"/);assert.match(html,/连接账号<\/button>/);assert.match(html,/勿分享 Token/);});


test('public search metadata and visible copy are accurate and canonical',async()=>{
 const url='https://alpinekit.github.io/hypergryph-apiview/';
 assert.match(html,/<title>[^<]*卡回归计算器[^<]*<\/title>/);
 assert.ok(html.includes(`<link rel="canonical" href="${url}">`));
 assert.ok(html.includes(`<meta property="og:url" content="${url}">`));
 assert.match(html,/<meta name="description" content="[^"<>]*未登录时长[^"<>]*">/);
 assert.match(html,/<h2>卡回归计算器 · 未登录时长查询<\/h2>/);
 assert.match(html,/回归资格以游戏内为准/);
 assert.match(app,/document\.title=.*卡回归计算器/);
 const sitemap=await readFile(new URL('../src/sitemap.xml',import.meta.url),'utf8');
 assert.ok(sitemap.includes(`<loc>${url}</loc>`));
 const manifest=await readFile(new URL('../release-files.txt',import.meta.url),'utf8');
 assert.ok(manifest.split(/\r?\n/).includes('src/sitemap.xml'));
});
