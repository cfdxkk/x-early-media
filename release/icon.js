'use strict';
// Original, local artwork. Generate browser-sized PNGs without an image service.
const {chromium}=require('playwright');
const fs=require('node:fs'), path=require('node:path');
const out=path.resolve(__dirname,'../extension/icons');
(async()=>{
  fs.mkdirSync(out,{recursive:true});
  const browser=await chromium.launch({channel:'chromium',headless:true});
  try {
    const page=await browser.newPage();
    for(const size of [16,32,48,128]){
      const png=await page.evaluate(async size=>{
        const symbol='<svg xmlns="http://www.w3.org/2000/svg" width="'+size+'" height="'+size+'" viewBox="'+
          (size===128?'0 0 128 128':'11 11 106 106')+'">'+
          '<defs><linearGradient id="sea" x2="0.75" y2="1"><stop stop-color="#0b8e9e"/><stop offset="1" stop-color="#08426f"/></linearGradient></defs>'+
          '<rect x="16" y="16" width="96" height="96" rx="22" fill="url(#sea)"/>'+
          '<path fill="#87dfd6" d="M25 87 55 56 73 75 84 63 103 84V91Q103 103 90 103H38Q25 103 25 90Z"/>'+
          '<circle fill="#ffd778" cx="84" cy="43" r="11"/>'+
          '<path fill="#fff" d="M25 87 44 68 67 88 86 75 103 87V91Q103 103 90 103H38Q25 103 25 90Z"/>'+
          '<path d="M46 34 33 46 46 58 M35 46H61" fill="none" stroke="#fff" stroke-width="9" stroke-linecap="round" stroke-linejoin="round"/></svg>';
        const image=new Image();
        image.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(symbol);
        await image.decode();
        const canvas=document.createElement('canvas');
        canvas.width=canvas.height=size;
        canvas.getContext('2d').drawImage(image,0,0);
        return canvas.toDataURL().split(',')[1];
      },size);
      fs.writeFileSync(path.join(out,size+'.png'),Buffer.from(png,'base64'));
    }
  } finally {await browser.close();}
})().catch(e=>{ console.error(e); process.exitCode=1; });
