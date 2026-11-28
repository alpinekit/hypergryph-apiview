"""Real-browser regression tests; no real API traffic or credentials.
Run after npm run build: python tests/browser_smoke.py (Playwright + Chromium required).
"""
import os, shutil, subprocess, time, urllib.request
from pathlib import Path
from playwright.sync_api import sync_playwright, expect
root=Path(__file__).resolve().parents[1]
server=subprocess.Popen(['node','scripts/serve.mjs'],cwd=root,stdout=subprocess.DEVNULL)
try:
    for i in range(50):
        try:
            urllib.request.urlopen('http://127.0.0.1:4173/',timeout=.2).close();break
        except OSError: time.sleep(.1)
    else: raise RuntimeError("Local preview server did not start")
    with sync_playwright() as p:
        browser=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH') or (p.chromium.executable_path if Path(p.chromium.executable_path).exists() else shutil.which('chromium')),args=['--no-sandbox'])
        page=browser.new_page(viewport={'width':1280,'height':800});errors=[];calls=[]
        page.on('pageerror',lambda error: errors.append(str(error)))
        def mock(route):
            req=route.request;url=req.url
            if url.startswith('http://127.0.0.1:4173/'): return route.continue_()
            if req.method=='OPTIONS':
                return route.fulfill(status=204,headers={'access-control-allow-origin':'*','access-control-allow-methods':'GET, POST, OPTIONS','access-control-allow-headers':req.headers.get('access-control-request-headers','*')})
            calls.append(url)
            if url.endswith('/user/oauth2/v2/grant'):
                assert req.post_data_json['token']=='test-only';data={'status':0,'data':{'code':'test-code'}}
            elif url.endswith('/generate_cred_by_code'): data={'code':0,'data':{'cred':'test-cred','token':'test-secret'}}
            elif url.endswith('/player/binding'): data={'code':0,'data':{'list':[{'appCode':'endfield','bindingList':[{'uid':'demo','roles':[{'roleId':'first','serverId':'1','nickname':'First'},{'roleId':'second','serverId':'1','nickname':'Second'}]}]},{'appCode':'arknights','bindingList':[{'uid':'123','nickName':'Ark'}]}]}}
            elif '/card/detail?' in url: data={'code':0,'data':{'detail':{'base':{'lastLoginTime':1700000000,'createTime':1600000000},'chars':[]}}}
            elif '/player/info?' in url: data={'code':0,'data':{'status':{'lastOnlineTs':1700000000},'chars':[]}}
            else: return route.abort()
            route.fulfill(json=data,headers={'access-control-allow-origin':'*'})
        page.route('**/*',mock)
        page.goto('http://127.0.0.1:4173/')
        expect(page.locator('#title')).to_have_text('终末地角色卡')
        page.locator('#auth-open').click()
        expect(page.locator('a[href="https://web-api.hypergryph.com/account/info/hg"]')).to_be_visible()
        expect(page.locator('#auth-connect')).to_be_enabled()
        page.locator('#auth-connect').click()
        expect(page.locator('#auth-error')).to_contain_text('请输入通行证')
        assert not calls
        assert page.locator('#demo, #file, #paste').count()==0
        page.locator('#hg-token').fill('{"code":0,"data":{"content":"test-only"}}')
        page.locator('#auth-connect').click()
        expect(page.locator('#auth-state')).to_have_text('已授权 · 3 个角色')
        expect(page.locator('#auth-dialog')).not_to_be_visible()
        assert any('/user/oauth2/v2/grant' in c for c in calls)
        assert any('/generate_cred_by_code' in c for c in calls)
        assert any('/player/binding' in c for c in calls)
        expect(page.locator('#results')).to_contain_text('最近游戏登录')
        page.locator('#role').select_option('1');page.locator('#account-query').click()
        expect(page.locator('#results')).to_contain_text('最近游戏登录')
        expect(page.locator('#results')).to_contain_text('2023')
        assert any('roleId=second' in c for c in calls)
        page.locator('button[data-id=arknights]').click();expect(page.locator('#title')).to_have_text('明日方舟角色卡');page.locator('#account-query').click()
        expect(page.locator('#results')).to_contain_text('最近在线相关时间')
        page.locator('button[data-id=endfield]').click();expect(page.locator('#role')).to_have_value('1')
        page.locator('#logout').click();expect(page.locator('#auth-state')).to_have_text('未授权');expect(page.locator('#results')).to_be_empty()
        page.locator('#auth-open').click();page.locator('#hg-token').fill('invalid input');page.locator('#auth-connect').click();expect(page.locator('#auth-error')).to_contain_text('请输入通行证')
        page.locator('#auth-close').click();page.set_viewport_size({'width':390,'height':844});page.locator('#auth-open').click();expect(page.locator('#auth-connect')).to_be_visible()
        assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
        assert not errors,errors
        assert page.evaluate('localStorage.length===0 && sessionStorage.length===0')
        browser.close();print('Chromium smoke: PASS (mock endpoints, desktop/mobile, no JS errors, no credential storage)')
finally:
    server.terminate();server.wait(timeout=5)
