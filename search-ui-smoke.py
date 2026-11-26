from pathlib import Path
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parent
html=(ROOT/'index.html').read_text(encoding='utf-8')
css=(ROOT/'style.css').read_text(encoding='utf-8')
js=(ROOT/'script.js').read_text(encoding='utf-8')
html=html.replace('<link rel="stylesheet" href="style.css">','<style>'+css+'</style>')
html=html.replace('<script src="script.js"></script>','<script>'+js+'</script>')
errors=[]
with sync_playwright() as p:
    browser=p.chromium.launch(headless=True, executable_path='/usr/bin/chromium', args=['--no-sandbox','--disable-dev-shm-usage'])
    page=browser.new_page(viewport={'width':1280,'height':800})
    page.evaluate("""const m=new Map(); Object.defineProperty(window,'localStorage',{configurable:true,value:{getItem:k=>m.get(k)||null,setItem:(k,v)=>m.set(k,String(v))}}); Object.defineProperty(window,'indexedDB',{configurable:true,value:{open:()=>{const q={};setTimeout(()=>q.onerror&&q.onerror(new Error('disabled')),0);return q;}}});""")
    page.on('pageerror',lambda e: errors.append(str(e)))
    page.set_content(html,wait_until='domcontentloaded')
    page.wait_for_timeout(250)
    for token,ordinal in [('Profile ID:1',1),('Profile ID: 2',2),('Profile ID #101',101),('profile id 5000',5000),('1',1),('2',2)]:
        page.locator('#q').fill(token)
        page.wait_for_timeout(80)
        assert page.locator('#sr').is_visible(), f'suggestions hidden for {token}'
        assert f'PROFILE #{ordinal}' in page.locator('#sr').inner_text(), (token,page.locator('#sr').inner_text())
        page.locator('#qs').click()
        page.wait_for_timeout(100)
        actual=page.locator('.pf .idc').inner_text()
        expected=str(10**17+(ordinal-1)*982451653)
        assert actual.endswith(expected),(token,actual,expected)
    page.locator('#q').fill('Alpha')
    page.locator('#qs').click()
    page.wait_for_timeout(100)
    assert page.locator('.pf h1').inner_text()=='Alpha'
    alpha_id=page.locator('.pf .idc').inner_text().split(':',1)[1].strip()
    alpha_username=page.locator('.pf').locator('div').nth(0).inner_text().strip().lstrip('@')
    page.locator('#q').fill(alpha_id)
    page.locator('#qs').click()
    page.wait_for_timeout(100)
    assert page.locator('.pf h1').inner_text()=='Alpha'
    page.locator('#q').fill('@'+alpha_username)
    page.locator('#qs').click()
    page.wait_for_timeout(100)
    assert page.locator('.pf h1').inner_text()=='Alpha'
    assert not errors,errors
    print('PASS: Profile ID:1, Profile ID:2, Profile ID #101, Profile ID 5000, ordinals 1/2, custom Alpha name, exact Alpha numeric ID, and Alpha username all opened correct profiles through search icon.')
    browser.close()
