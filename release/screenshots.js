'use strict';
// Load the actual extension in an isolated browser. All posts and images are fixtures.
const { chromium } = require('playwright');
const path = require('node:path');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const extension = path.resolve(__dirname, '../extension');
const displayName = require('../extension/manifest.json').name;
const out = path.resolve(__dirname, 'images');
const handle = 'DemoGallery_23';
const art = [
  ['#146e8c','#f7d494','#e1a16e','#578897','#236573','#103d54','#ffe590'],
  ['#482f71','#f39488','#ffc161','#ae5966','#663f6d','#302958','#ffe8b3'],
  ['#20438e','#ace2e0','#d1eeec','#5983a2','#2e6695','#193852','#f2ffde']
];
function landscape(n) {
  const [sky,haze,lit,far,ridge,near,sun]=art[n];
  const x=[420,193,319][n], y=[117,124,82][n];
  const trees=Array.from({length:34},(_,i)=>{
    const a=(i*93)%642,b=341-Math.abs(313-a)*0.19+19*Math.cos(i),h=19+((i*241)%75);
    return '<path d="M'+a+' '+b+'l'+(-h/5)+' 0 '+h/5+' '+(-h)+' '+h/5+' '+h+'Z"/>';
  }).join('');
  return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 340" width="640" height="340">'+
    '<defs><linearGradient id="sky" x2="0" y2="1"><stop stop-color="'+sky+'"/><stop offset=".65" stop-color="'+haze+'"/><stop offset="1" stop-color="'+lit+'"/></linearGradient>'+
    '<filter id="grain"><feTurbulence type="fractalNoise" baseFrequency=".65" numOctaves="2" stitchTiles="stitch"/></filter></defs>'+
    '<rect width="640" height="340" fill="url(#sky)"/>'+
    '<circle cx="'+x+'" cy="'+y+'" r="47" fill="'+sun+'"/>'+
    '<path d="M0 152L82 107 121 130 206 59 274 133 317 118 391 177 474 103 554 146 640 90V246H0Z" fill="'+far+'"/>'+
    '<path d="M150 106L206 59 250 107 211 84 187 108 193 87Z" fill="#f9eddc"/>'+
    '<path d="M0 117L94 144 157 187 225 168 309 216 395 187 435 160 480 161 529 114 556 130 640 118V222H0Z" fill="'+ridge+'"/>'+
    '<path d="M0 222H640V340H0Z" fill="'+far+'"/>'+
    '<path d="M0 225H640M108 243H345M252 267H455M137 235H290M288 256H511" stroke="'+haze+'" stroke-width="3" opacity=".65"/>'+
    '<path d="M0 170L65 199 140 210 238 242 0 231Z M640 158L530 203 471 211 377 239 640 227Z" fill="'+near+'"/>'+
    '<g fill="'+near+'">'+trees+'<path d="M0 243Q140 273 280 323Q440 292 640 250V340H0Z"/></g>'+
    '<rect width="100%" height="100%" filter="url(#grain)" opacity=".11"/></svg>';
}
const dates=['2023-12-22','2023-09-16','2022-02-07'];
const titles=['冬至，在湖边等日落。','九月，晚霞从山谷升起来。','二月的第一场雪。'];
const icon='data:image/png;base64,'+fs.readFileSync(path.join(extension,'icons/128.png')).toString('base64');
const style='<style>body{margin:0;color:#152c39;background:#f5f8fa;font:17px/1.55 system-ui,sans-serif}'+
  'aside{position:fixed;width:208px;left:34px;top:60px}aside img{width:68px;margin-left:-8px}aside h1{font-size:26px;margin:6px 0}aside p{margin:10px 0 24px;color:#395c6f}aside small{font-size:14px;color:#526b78}'+
  'main{margin-left:263px;width:662px;background:white;min-height:100vh;border:1px solid #d9e4ea}section,article{padding:20px 26px;border-bottom:1px solid #dce6ed}article img,.cover{width:100%;display:block}article img{border-radius:16px;margin-top:14px}'+
  'a{text-decoration:none;color:inherit}span,time{font-size:15px;color:#52707c}b{font-size:19px}h2{margin:3px 0 0}p{margin:10px 0 0}.query{background:#edf3f6;padding:11px 22px;border-radius:40px;font-size:17px}'+
  'nav{display:flex;justify-content:space-around;margin-top:18px;color:#526676}strong{color:#075c85;border-bottom:4px solid #075c85}section img{height:90px;margin-top:-65px;background:#fff;border-radius:50%;border:4px solid #fff}</style>';
function card(n) {
  const link='/'+handle+'/status/'+(500+n);
  return '<article><b>山间画集</b> <span>@'+handle+' · </span><a href="'+link+'"><time datetime="'+dates[n]+'T08:30:00Z">'+dates[n]+'</time></a><p>'+titles[n]+'</p><a href="'+link+'/photo/1"><img src="https://pbs.twimg.com/media/fixture'+n+'.svg" alt="虚构山景"></a></article>';
}
function page(query) {
  const intro=query?'按时间浏览搜索结果，点缩略图查看原帖。':'进入个人主页，点右上角按钮即可搜索。';
  return '<!doctype html><html lang="zh-CN"><meta charset="utf-8">'+style+
    '<aside><img src="'+icon+'"><h1>'+displayName+'</h1><p>'+intro+'</p><small>功能演示 · 模拟页面和数据</small></aside><main>'+
    (query?'<section><div class="query">'+query+'</div><nav>热门<strong>最新</strong><span>用户</span><span>媒体</span></nav></section>'+dates.map((_,n)=>card(n)).join(''):
    '<section><b>山间画集</b></section><img class="cover" src="https://pbs.twimg.com/media/fixture2.svg"><section><img src="'+icon+'"><h2>山间画集</h2><span>@'+handle+'</span><p>用插画记录季节和山色。</p><nav><strong>帖子</strong><span>回复</span><span>媒体</span></nav></section>'+card(0))+'</main></html>';
}
(async()=>{
  fs.mkdirSync(out,{recursive:true});
  const context=await chromium.launchPersistentContext('',{
    channel:'chromium',headless:true,viewport:{width:1280,height:800},deviceScaleFactor:1,
    args:['--disable-extensions-except='+extension,'--load-extension='+extension]
  });
  try {
    context.setDefaultTimeout(9000);
    await context.route(/^https?:\/\//,route=>{
      const url=new URL(route.request().url());
      if (url.origin==='https://x.com') return route.fulfill({contentType:'text/html; charset=utf-8',body:page(url.searchParams.get('q'))});
      if (url.hostname==='pbs.twimg.com' && /fixture[012]\.svg/.test(url.pathname))
        return route.fulfill({contentType:'image/svg+xml',body:landscape(Number(url.pathname.match(/\d/)[0]))});
      return route.abort();
    });
    const p=await context.newPage();
    await p.goto('https://x.com/'+handle);
    const quick=p.getByRole('button',{name:'查看 2024 年前的作品'});
    await quick.waitFor();
    await p.screenshot({path:path.join(out,'01-profile.png')});
    const opened=context.waitForEvent('page');
    await quick.click();
    const result=await opened;
    await result.getByText(/按 X 的顺序预览 3 条/).waitFor();
    assert.equal(new URL(result.url()).searchParams.get('q'),'from:'+handle+' filter:media until:2024-01-01');
    const images=result.locator('#actions img');
    await images.nth(2).waitFor();
    await images.evaluateAll(nodes=>Promise.all(nodes.map(n=>n.decode())));
    assert.equal(await images.count(),3);
    await result.screenshot({path:path.join(out,'02-results.png')});
    console.log('Captured 2 screenshots using the live extension on simulated, local pages.');
  } finally {await context.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
