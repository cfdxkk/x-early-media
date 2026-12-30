'use strict';
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const path=require('node:path').resolve(__dirname,'../extension');

(async()=>{
  const context=await chromium.launchPersistentContext('',{
    headless:true,channel:'chromium',
    args:['--disable-extensions-except='+path,'--load-extension='+path]
  });
  try {
    context.setDefaultTimeout(6500);
    const searches=[],unexpected=[],errors=[];
    context.on('page',p=>p.on('pageerror',e=>errors.push(e.message)));
    // Two /status links match X's actual markup. The first can be empty.
    const card=(user,id,ts='',extra='')=>{
      const path='/'+user+'/status/'+id;
      return '<article>'+extra+'<a href="'+path+'"></a><a href="'+path+'">'+
        (ts ? '<time datetime="'+ts+'">日期</time>' : '2023年12月29日')+
        '</a><a href="'+path+'/photo/1"><img alt="图像" src="https://pbs.twimg.com/media/'+id+'.jpg"></a></article>';
    };
    const cards=[
      card('other','1','2023-08-15T09:00:00Z'),
      card('alice','2','2024-01-01T00:00:00Z'),
      card('alice','3','2023-12-31T23:59:59Z'),
      card('alice','4','2023-12-31T19:00:00-05:00'),
      card('alice','1740456181066498198'),
      card('alice','6','2023-12-15T09:00:00Z','<span data-testid="socialContext">有人转帖了</span>'),
      '<article><a href="/alice/status/10"><time datetime="2023-08-15T09:00:00Z"></time></a><a href="/other/status/11/photo/1"><img></a></article>',
      '<article><a href="/alice/status/12"><time datetime="2020-03-05T18:57:00Z"></time></a><video></video></article>'
    ].join('');
    await context.route(/^https?:\/\//,route=>{
      const url=new URL(route.request().url());
      if (url.hostname==='pbs.twimg.com') return route.fulfill({
        contentType:'image/svg+xml',body:'<svg xmlns="http://www.w3.org/2000/svg" width="72" height="72"><rect width="72" height="72" fill="#1c9"/></svg>'
      });
      if (url.origin!=='https://x.com') {unexpected.push(url.host);return route.abort();}
      let body='主页无注册日期';
      if (url.pathname==='/search') {
        const q=url.searchParams.get('q');
        searches.push(q);
        body=q.startsWith('from:alice ') ? cards : '<h2>没有找到“'+q+'”的结果</h2>';
      }
      if (url.pathname==='/alice/status/3') body='<h1>模拟原帖</h1>';
      return route.fulfill({contentType:'text/html; charset=utf-8',body:'<main>'+body+'</main>'});
    });
    const page=await context.newPage();
    await page.goto('https://x.com/alice');
    const button=page.getByRole('button',{name:'查看 2024 年前的作品',exact:true});
    const openTab=async loc=>{
      const opened=context.waitForEvent('page');
      await loc.click();
      const p=await opened;
      await p.waitForLoadState('domcontentloaded');
      return p;
    };
    await button.waitFor();
    assert.deepEqual(searches,[]);
    const result=await openTab(button);
    assert.deepEqual(searches,['from:alice filter:media until:2024-01-01']);
    assert.equal(new URL(result.url()).searchParams.get('f'),'live');
    await result.getByText(/2024 年 1 月 1 日以前/).waitFor();
    await result.getByText(/按 X 的顺序预览 3 条/).waitFor();
    const links=result.getByRole('link',{name:/查看原帖/});
    assert.deepEqual(await links.evaluateAll(all=>all.map(a=>a.href)),[
      'https://x.com/alice/status/3','https://x.com/alice/status/1740456181066498198','https://x.com/alice/status/12'
    ]);
    assert.match(await links.first().innerText(),/2023-12-31 23:59/);
    assert.match(await links.nth(1).innerText(),/2023-12-28 19:34/);
    assert.equal(await links.first().locator('img').evaluate(img=>img.naturalWidth),72);
    const post=await openTab(links.first());
    await post.getByText('模拟原帖').waitFor();
    assert.equal(searches.length,1);
    console.log('PASS simulated profile without join date, one native query, UTC cutoff, author/repost, X order, photo, video and original post');

    await page.bringToFront();
    await page.evaluate(()=>{
      history.pushState({},'', '/Later');
      document.querySelector('main').innerHTML='<a href="/Later/about">加入于 2024年6月</a>';
    });
    await page.locator('#x-early-media strong').filter({hasText:'@Later'}).waitFor({state:'attached'});
    const empty=await openTab(button);
    await empty.getByText(/索引不全或可见性限制/).waitFor();
    assert.equal(await empty.locator('#actions a').count(),0);
    assert.equal(searches[1],'from:Later filter:media until:2024-01-01');
    assert.equal(searches.length,2);
    for (const [notice,label] of [['请求过多','X 限流'],['请登录','X 要求登录'],['重试','X 加载失败']]) {
      await empty.reload();
      await empty.evaluate(label=>{document.querySelector('main').innerHTML='<div role="alert">'+label+'</div>';},notice);
      await empty.getByText(label,{exact:false}).waitFor();
      assert.equal(await empty.locator('#actions a').count(),0);
    }
    await empty.reload();
    await empty.getByText('取消预览').click();
    await empty.getByText('已取消本页预览。').waitFor();
    console.log('PASS simulated SPA, 2024 registration, explicit empty vs throttle, login, error, cancel');

    await page.bringToFront();
    await page.evaluate(()=>document.querySelector('#x-early-media').remove());
    await button.waitFor();
    assert.equal(await page.locator('#x-early-media').count(),1);
    await page.getByRole('button',{name:'选日期'}).click();
    await page.getByLabel('时间范围').selectOption('month');
    await page.getByLabel('搜索日期').fill('2020-02');
    const manual=await openTab(page.getByText('在 X 中搜索媒体'));
    const check=async range=>manual.waitForURL(url=>url.searchParams.get('q')==='from:Later filter:media since:'+range);
    await check('2020-02-01 until:2020-03-01');
    await manual.getByText('自选日期').click();
    await manual.getByText('下个月').click();
    await check('2020-03-01 until:2020-04-01');
    await manual.getByText('自选日期').click();
    await manual.getByLabel('时间范围').selectOption('day');
    await manual.getByText('前一天').click();
    await check('2020-02-29 until:2020-03-01');
    await page.bringToFront();
    await page.evaluate(()=>history.pushState({},'', '/home'));
    await button.waitFor({state:'detached'});
    assert.deepEqual(unexpected,[]);
    assert.deepEqual(errors,[]);
    console.log('PASS simulated manual date, leap day, control recovery and no controls on /home');
  } finally {await context.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
