// Inspect only the cards already rendered by X. No scrolling, requests or storage.
function inspectMedia(root, result) {
  const {user,date,unit} = result;
  const {boundary} = EarlyMedia;
  const end = result.end || boundary(date,unit,1);
  const get = selector => root.querySelector(selector);
  const status = get('#status'), actions = get('#actions'), stop = get('#stop');
  const started = Date.now();
  const original = location.href;
  let timer, last = '';
  const link = (title,href) => {
    const a = document.createElement('a');
    a.textContent = title;
    a.href = href;
    a.target = '_blank';
    a.rel = 'noopener noreferrer';
    actions.append(a);
    return a;
  };
  function finish(message) {
    clearInterval(timer);
    stop.hidden = true;
    status.textContent = message;
  }
  stop.onclick = () => finish('已取消本页预览。');
  get('#hint').textContent = date ? date + ' 至 ' + boundary(end,'day',-1) + ' · UTC' :
    '2024 年 1 月 1 日以前（不含当天）· UTC';
  stop.hidden = false;

  function check() {
    if (!root.host.isConnected || location.href !== original) return finish('页面已切换，预览停止。');
    const seconds = Math.floor((Date.now()-started)/1000);
    if (seconds >= 15) return finish('等待超时，无法确认是否有结果。');
    status.textContent = '正在核对本页媒体 · ' + seconds + ' / 15 秒';
    const main = document.querySelector('main');
    const notices = [...document.querySelectorAll('main h2,main [role=heading],[role=alert],[role=dialog],main button,main span')]
      .filter(el => !el.closest('article') && el.getClientRects().length && !el.querySelector('span'))
      .map(el => el.innerText).join('\n');
    if (/rate limit|too many requests|频率限制|超出.*限制|已达.*上限|请求过多/i.test(notices)) return finish('X 限流，已停止。请稍后再试。');
    if (/登录以|登录后|请登录|log in to|sign in to/i.test(notices)) return finish('X 要求登录，无法预览。');
    if (/something went wrong|try again|retry|重试|出错了|出了点问题/i.test(notices)) return finish('X 加载失败，已停止。');
    if (!main || main.querySelector('[role=progressbar]') && !main.querySelector('article')) return;
    const empty = [...main.querySelectorAll('h2,[role=heading]')].some(el =>
      /^(没有找到|未找到|无搜索结果|no results)/i.test(el.innerText.trim()));
    const cards = [...main.querySelectorAll('article')].slice(0,20);
    const matches = new Map();
    for (const card of cards) {
      if (card.parentElement.closest('article')) continue;
      const context = card.querySelector('[data-testid="socialContext"]')?.innerText || '';
      if (/reposted|retweeted|转帖了|转推了|已转发/i.test(context)) continue;
      const stamp = card.querySelector('a[href*="/status/"]');
      const parts = stamp?.getAttribute('href').match(/^\/(\w+)\/status\/(\d+)$/);
      if (!parts || parts[1].toLowerCase() !== user.toLowerCase()) continue;
      const path = parts[0];
      const photo = card.querySelector('a[href^="'+path+'/photo/"] img')?.closest('a');
      const video = card.querySelector('video');
      if (!photo && (!video || video.closest('[role=link]'))) continue;
      // X Snowflake timestamps are UTC. The local date label may be a day ahead.
      const time = card.querySelector('a[href="'+path+'"] time')?.dateTime;
      const stampMs = time ? Date.parse(time) : parts[2].length >= 15 && parts[2].length <= 19
        ? Number(BigInt(parts[2]) >> 22n)+1288834974657 : NaN;
      if (!Number.isFinite(stampMs)) continue;
      const utc = new Date(stampMs).toISOString();
      const day = utc.slice(0,10);
      if ((date && day < date) || day >= end) continue;
      const media = photo?.querySelector('img') || video;
      // Reuse only an already displayed X thumbnail. Never reveal blurred or
      // hidden media. A source without a usable preview still gets a post link.
      let preview = '';
      if (media && media.getClientRects().length &&
          media.checkVisibility?.({checkOpacity:true, checkVisibilityCSS:true})) {
        const source = photo ? media.currentSrc : video.poster;
        let clear = true;
        for (let node=media; node && node!==card; node=node.parentElement) {
          if (getComputedStyle(node).filter !== 'none' || node.getAttribute('aria-hidden') === 'true') clear=false;
        }
        if (clear && /^https:\/\/pbs\.twimg\.com\/(media|ext_tw_video_thumb|amplify_video_thumb|tweet_video_thumb)\//.test(source)) {
          preview=source;
        }
      }
      matches.set(path,{utc,path,preview});
    }
    const ordered = [...matches.values()].slice(0,3); // Keep X's visible order.
    const signature = JSON.stringify([empty,cards.length,ordered]);
    if (signature !== last) { last = signature; return; }
    if (ordered.length) {
      finish('按 X 的顺序预览 ' + ordered.length + ' 条，更多作品请看搜索列表。');
      for (const item of ordered) {
        const anchor=link(item.utc.slice(0,16).replace('T',' ') + ' · 查看原帖 ↗','https://x.com'+item.path);
        anchor.className='preview';
        if (item.preview) {
          const img=document.createElement('img');
          img.alt='';
          img.referrerPolicy='no-referrer';
          img.onerror=()=>img.remove();
          img.src=item.preview;
          anchor.prepend(img);
        }
      }
    } else if (empty && !cards.length) {
      finish('X 在这个范围内没有搜到媒体。索引不全或可见性限制都可能影响结果，不能据此断定没有旧作品。');
    } else if (cards.length && seconds >= 5) {
      finish('有搜索结果，但无法核实作者、日期或媒体，请查看原页。');
    }
  }
  timer = setInterval(check,750);
  check();
}
