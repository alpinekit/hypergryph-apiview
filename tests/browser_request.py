"""Chromium native fetch + intercepted HTTP requests. Never transmits credentials externally.
Uses built files embedded in about:blank due to sandbox navigation restrictions.
Only crypto is shimmed for the insecure document; fetch is NOT replaced.
"""
import base64, hashlib, hmac, json, os, re, shutil, time
from pathlib import Path
from urllib.parse import urlparse, parse_qs
from playwright.sync_api import sync_playwright, expect
root = Path(__file__).resolve().parents[1] / 'dist'
def module(path):
    source = path.read_text()
    source = re.sub(r"(from\s*['\"])(\.[^'\"]+)(['\"])", lambda m:m[1]+module((path.parent/m[2]).resolve())+m[3], source)
    return 'data:text/javascript;base64,'+base64.b64encode(source.encode()).decode()
with sync_playwright() as p:
    browser = p.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH') or (p.chromium.executable_path if Path(p.chromium.executable_path).exists() else shutil.which('chromium')), args=['--no-sandbox'])
    page = browser.new_page(); calls=[]; observed=[]; errors=[]; block=[False]; unexpected=[]
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.on('request',lambda r:observed.append((r.method,r.url)))
    page.expose_function('testHmac',lambda key,msg:list(hmac.new(bytes(key),bytes(msg),hashlib.sha256).digest()))
    grant='https://as.hypergryph.com/user/oauth2/v2/grant'; exchange='https://zonai.skland.com/web/v1/user/auth/generate_cred_by_code'; binding='https://zonai.skland.com/api/v1/game/player/binding'; card='https://zonai.skland.com/api/v1/game/endfield/card/detail?roleId=test-role&serverId=1'
    token='synthetic-token-never-valid'
    def intercept(route):
        req=route.request; url=req.url
        cors={'access-control-allow-origin':'*','access-control-allow-methods':'GET, POST, OPTIONS','access-control-allow-headers':req.headers.get('access-control-request-headers','*')}
        if req.method=='OPTIONS': return route.fulfill(status=204,headers=cors)
        calls.append((req.method,url,req.post_data_json if req.method=='POST' else None,req.headers))
        if block[0]: return route.abort('failed')
        if url==grant: data={'status':0,'data':{'token':'synthetic-oauth'}} if req.post_data_json.get('type')==1 else {'status':0,'data':{'code':'synthetic-code'}}
        elif url==exchange: data={'code':0,'data':{'cred':'synthetic-cred','token':'synthetic-sign'}}
        elif url==binding: data={'code':0,'data':{'list':[{'appCode':'endfield','bindingList':[{'uid':'test-account','roles':[{'roleId':'test-role','serverId':'1','nickname':'Synthetic'}]}]},{'appCode':'arknights','bindingList':[{'uid':'ark-test','nickName':'博士'}]}]}}
        elif url==card: data={'code':0,'data':{'detail':{'base':{'lastLoginTime':int(time.time())-3*86400-5*3600-17*60,'level':10},'chars':[{'charData':{'name':'Laevatain','rarity':{'key':'rarity_6'}},'level':60,'ownTs':1700000000},{'charData':{'name':'unmapped_id'},'level':10}]+[{'charData':{'name':f'测试干员{i+1}','rarity':{'key':'rarity_5'}},'level':20} for i in range(45)],'domain':[{'name':'四号谷地','level':2,'collections':[{'trchestCount':3}],'settlements':[{'name':'测试据点','level':2}]}]}}}
        elif '/player/info?' in url: data={'code':0,'data':{'status':{'lastOnlineTs':1700000000},'chars':[{'charId':'char_124_kroos','level':55,'gainTime':1700000000}]}}
        elif '/account/binding/v1/binding_list?' in url: data={'code':0,'data':[{'uid':'test-account','roles':[{'roleId':'test-role','serverId':'1'}]}]}
        elif url.endswith('/u8_token_by_uid'): data={'code':0,'data':{'token':'synthetic-u8'}}
        elif '/api/record/char?' in url:
            q=parse_qs(urlparse(url).query); assert q['token']==['synthetic-u8'];data={'code':0,'data':{'list':[{'seqId':'2','charName':'Laevatain','poolName':'测试卡池','gachaTs':1700000000}] if q['pool_type'][0].endswith('Special') else [],'hasMore':False}}
        elif '/api/record/weapon/pool?' in url: data={'code':0,'data':[{'poolId':'wp','poolName':'测试武器池'}]}
        elif '/api/record/weapon?' in url: data={'code':0,'data':{'list':[{'seqId':'1','weaponName':'测试武器','poolName':'测试武器池','gachaTs':1700000000}],'hasMore':False}}
        else: unexpected.append(url);return route.abort()
        route.fulfill(status=200,headers=cors,json=data)
    page.route('**/*',intercept)
    html=(root/'index.html').read_text();html=re.sub(r'<meta http-equiv="Content-Security-Policy"[^>]+>','',html);html=html.replace('<script src="./bootstrap.js" defer></script>','').replace('<link rel="stylesheet" href="./style.css">','<style>'+(root/'style.css').read_text()+'</style>')
    page.set_content(html)
    page.evaluate('''() => {Object.defineProperty(crypto,'randomUUID',{value:()=> '00000000-0000-4000-8000-000000000001'});Object.defineProperty(crypto,'subtle',{value:{importKey:async(_,key)=>Array.from(key),sign:async(_,key,msg)=>Uint8Array.from(await testHmac(key,Array.from(msg))).buffer}})}''')
    assert page.evaluate("Function.prototype.toString.call(fetch).includes('[native code]')")
    page.evaluate('(url)=>import(url).then(()=>true)',module(root/'app.js'))
    expect(page).to_have_title(re.compile('卡回归计算器'));expect(page.locator('#results h2')).to_have_text('卡回归计算器 · 未登录时长查询')
    page.locator('#auth-open').click();page.locator('#auth-connect').click();expect(page.locator('#auth-error')).to_contain_text('请输入通行证');assert not calls
    for value in [json.dumps({'code':0,'data':{'content':token}}),token]:
        calls.clear();observed.clear()
        page.locator('#hg-token').fill(value);page.locator('#auth-connect').click()
        try:
            expect(page.locator('#auth-state')).to_have_text('已授权 · 2 个角色');expect(page.locator('#results')).to_contain_text('最近游戏登录')
        except Exception:
            print('DEBUG',page.locator('#auth-error').text_content(),[(c[0],c[1]) for c in calls],observed,errors,flush=True);raise
        assert [(c[0],c[1]) for c in calls]==[('POST',grant),('POST',exchange),('GET',binding),('GET',card)],[(c[0],c[1]) for c in calls]
        assert ('POST',grant) in observed
        assert calls[0][2]=={'token':token,'appCode':'4ca99fa6b56cc2ba','type':0}
        assert calls[1][2]=={'kind':1,'code':'synthetic-code'}
        assert calls[2][3]['cred']=='synthetic-cred' and calls[2][3]['sign']
        assert calls[3][3]['cred']=='synthetic-cred'
        assert token not in str(calls[1:]);assert page.locator('#hg-token').input_value()==''
        print('PASS native fetch POST: '+('official JSON input' if value.startswith('{') else 'raw token input')+'; exact body; 4 requests intercepted; autoquery',flush=True)
        if value==token:
            expect(page.locator('.metric.elapsed')).to_contain_text('未登录时长');page.locator('.section-tabs').get_by_role('button',name='游戏生涯',exact=True).click();expect(page.locator('.metric.elapsed')).to_contain_text('未登录时长');page.locator('.section-tabs').get_by_role('button',name='收藏与养成',exact=True).click();expect(page.locator('#results')).to_contain_text('莱万汀');expect(page.locator('#results')).not_to_contain_text('unmapped_id');assert page.locator('tbody tr').count()==40;page.get_by_role('button',name='加载更多').click();assert page.locator('tbody tr').count()==46;page.locator('.filter').fill('莱万汀');assert page.locator('tbody tr').count()==1;page.locator('.filter').fill('')
            page.locator('.section-tabs').get_by_role('button',name='探索与建设',exact=True).click();expect(page.locator('#results')).to_contain_text('四号谷地');expect(page.locator('#results')).not_to_contain_text('谜质');page.locator('.sub-tabs').get_by_role('button',name='据点',exact=True).click();expect(page.locator('#results')).to_contain_text('测试据点')
            page.locator('#gacha-query').click();expect(page.locator('#results')).to_contain_text('测试武器',timeout=20000);expect(page.locator('#results')).to_contain_text('莱万汀');assert any('/api/record/weapon?' in c[1] for c in calls)
            page.locator('button[data-id=arknights]').click();expect(page.locator('#results')).to_contain_text('最近在线记录');expect(page.locator('.metric.elapsed')).to_contain_text('距最近在线记录');page.locator('.section-tabs').get_by_role('button',name='收藏与养成',exact=True).click();expect(page.locator('#results')).to_contain_text('克洛丝');expect(page.locator('#gacha-query')).not_to_be_visible()
            page.locator('button[data-id=endfield]').click();expect(page.locator('#results')).to_contain_text('最近游戏登录');page.set_viewport_size({'width':390,'height':844});assert page.evaluate('document.documentElement.scrollWidth<=innerWidth');page.screenshot(path=str(root.parent/'preview-mobile.png'));page.locator('.section-tabs').get_by_role('button',name='收藏与养成',exact=True).click();assert page.locator('tbody tr').first.evaluate("el=>getComputedStyle(el).display==='grid'");page.locator('.filter').fill('莱万汀');page.screenshot(path=str(root.parent/'preview-roster.png'));page.set_viewport_size({'width':320,'height':640});assert page.evaluate('document.documentElement.scrollWidth<=innerWidth');assert page.locator('button[data-id=bindings],button[data-id=version]').count()==0
            print('PASS player tabs, exact Chinese aliases, unknown field hiding, both games, native gacha requests, mobile layout',flush=True)
        page.locator('#logout').click();page.locator('#auth-open').click()
    calls.clear();block[0]=True
    page.locator('#hg-token').fill(token);page.locator('#auth-connect').click();expect(page.locator('#auth-error')).to_contain_text('1/3 通行证授权');expect(page.locator('#auth-connect')).to_be_enabled();assert len(calls)==1
    assert not unexpected and not errors,(unexpected,errors)
    print('PASS failed native request: visible stage error and retry enabled',flush=True)
    browser.close()
