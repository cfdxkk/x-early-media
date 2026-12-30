'use strict';
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const path=require('node:path').resolve(__dirname,'../extension');
const manifest=require('../extension/manifest.json');

(async()=>{
  assert.deepEqual(manifest.permissions || [],[]);
  assert.deepEqual(manifest.optional_permissions || [],[]);
  const context=await chromium.launchPersistentContext('',{
    headless:true,channel:'chromium',
    args:['--disable-extensions-except='+path,'--load-extension='+path]
  });
  try {
    context.setDefaultTimeout(7000);
    const worker=context.serviceWorkers()[0] || await context.waitForEvent('serviceworker');
    assert.equal(await worker.evaluate(()=>chrome.runtime.getManifest().name),manifest.name);
    const searches=[];
    const unexpected=[];
    await context.route(/^https?:\/\//,route=>{
      const url=new URL(route.request().url());
      if (url.origin!=='https://x.com') {
        unexpected.push(url.host);
        return route.abort();
      }
      if (url.pathname==='/search') searches.push(url.searchParams.get('q'));
      return route.fulfill({contentType:'text/html; charset=utf-8',body:'<main>测试主页，无注册日期</main>'});
    });
    const profile=await context.newPage();
    await profile.goto('https://x.com/Sample_A/media');
    await profile.getByRole('button',{name:'查看 2024 年前的作品'}).waitFor();
    // Exercise the actual handler with a mock site, not a physical browser click.
    async function toolbar() {
      await profile.bringToFront();
      const opened=context.waitForEvent('page');
      await worker.evaluate(async()=>{
        if (!chrome.action.onClicked.hasListener(openMedia)) throw Error('toolbar not bound');
        const [active]=await chrome.tabs.query({active:true,lastFocusedWindow:true});
        await openMedia(active);
      });
      return opened;
    }
    const results=await toolbar();
    await results.waitForURL(u=>u.pathname==='/search' && u.searchParams.get('f')==='live');
    await results.getByText(/2024 年 1 月 1 日以前/).waitFor();
    assert.deepEqual(searches,['from:Sample_A filter:media until:2024-01-01']);
    await profile.goto('https://x.com/home');
    const info=await toolbar();
    await info.getByRole('heading',{name:'查看 2024 年前的作品'}).waitFor();
    await info.getByText(/无需配置 API/).waitFor();
    assert.equal(await info.title(),manifest.name+' · 使用说明');
    assert.equal(searches.length,1);
    assert.deepEqual(unexpected,[]);
    console.log('PASS toolbar (simulated click): no join date, single X search, guide outside profiles, no native permission');
  } finally { await context.close(); }
})().catch(e=>{console.error(e);process.exitCode=1});
