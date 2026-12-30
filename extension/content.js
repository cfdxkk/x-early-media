(() => {
  const {profile, before2024, boundary, search, restore} = EarlyMedia;
  chrome.runtime.onMessage.addListener((message, sender, reply) => {
    if (sender.id === chrome.runtime.id && message?.type === 'profile-for-search') {
      reply({user:profile(location.pathname)});
    }
  });
  let host, previous;
  function refresh() {
    const url = new URL(location.href);
    const result = restore(url);
    const user = result?.user || profile(url.pathname);
    // Handles come from the current profile URL, even if the join date is missing.
    const key = user ? [url.pathname,url.search].join('|') : '';
    if (key === previous && (!key || host?.isConnected)) return;
    previous = key;
    host?.remove();
    if (!key) return;

    host = document.createElement('div');
    host.id = 'x-early-media';
    host.style.cssText = 'position:fixed;z-index:2147483646;right:14px;top:68px';
    const root = host.attachShadow({mode:'open'});
    root.innerHTML = `
      <style>
        :host{all:initial}
        section{font:14px/1.55 system-ui,sans-serif;color:#142636;text-align:right}
        button,select,input{font:inherit;border:1px solid #ccd9e2;border-radius:9px;background:white;color:inherit;padding:7px;min-width:0}
        button,select{cursor:pointer}
        button:hover{filter:brightness(.94)}
        button:disabled{opacity:.45;cursor:default}
        #quick,#toggle,#go{background:#075c85;color:white;font-weight:600;border:none;padding:9px 16px}
        #toggle,#quick{border-radius:24px;box-shadow:0 2px 10px #1233}
        #quick:not([hidden]) + #toggle{margin-left:4px;color:#075c85;background:white}
        #actions a.preview{border-radius:10px;border:1px solid #dce6ed;margin:8px 0;padding:6px;text-decoration:none}
        #actions a.preview:hover{background:#eef8fb}
        #actions img{display:block;width:100%;height:154px;object-fit:contain;border-radius:6px;background:#f3f6f8;margin-bottom:4px}
        #actions a.preview:not(:first-child) img{height:84px}
        form{box-sizing:border-box;width:min(308px,92vw);max-height:calc(100vh - 130px);overflow:auto;text-align:left;background:white;padding:16px;margin-top:8px;border:1px solid #dce6ed;border-radius:16px;box-shadow:0 6px 28px #1233}
        div{display:flex;gap:6px;margin:12px 0}
        input,div button{flex:1}
        small{display:block;color:#465e71;margin-top:6px;font-size:13px}
        #go{width:100%}
        #status{color:#064d60;font-weight:600}
        #actions a{display:block;color:#075c85;padding:3px 0}
        #stop{padding:3px 10px;margin:6px 0}
        summary{cursor:pointer;color:#475b6c;margin-top:12px}
      </style>
      <section lang="zh-CN" dir="ltr">
        <button id="quick" hidden title="在 X 搜索 2024 年 1 月 1 日之前的图片和视频">查看 2024 年前的作品</button>
        <button id="toggle" aria-expanded="false">选日期</button>
        <form hidden>
          <strong></strong><small id="hint"></small>
          <small id="status" role="status"></small>
          <button id="stop" type="button" hidden>取消预览</button>
          <nav id="actions"></nav>
          <details><summary>自选日期</summary>
          <div><select aria-label="时间范围">
            <option value="month">按月</option><option value="day">按日</option><option value="year">按年</option>
          </select><input required aria-label="搜索日期"></div>
          <div><button type="button" id="prev"></button><button type="button" id="next"></button></div>
          <button id="go">在 X 中搜索媒体</button></details>
          <small>搜索可能遗漏帖子。发布时间不能证明作品来源，也不能判断是否使用了 AI。</small>
        </form>
      </section>`;
    const get = s => root.querySelector(s);
    const form = get('form'), date = get('input'), select = get('select'), toggle = get('#toggle');
    get('strong').textContent = '@' + user;
    get('#hint').textContent = '可选其他时间范围，按 UTC 日期搜索。';
    function show(open) {
      form.hidden = !open;
      toggle.setAttribute('aria-expanded',String(open));
      toggle.textContent = open ? '收起' : result ? '查看结果' : '选日期';
    }
    toggle.onclick = () => show(form.hidden);
    form.onkeydown = e => { if (e.key === 'Escape') show(false); };
    let current = result?.date || '2023-01-01';
    select.value = result?.unit || 'year';
    function update() {
      const unit = select.value;
      const label = {month:['上个月','下个月'],day:['前一天','后一天'],year:['上一年','下一年']}[unit];
      for (const [id,step] of [['#prev',-1],['#next',1]]) {
        const btn = get(id);
        btn.textContent = step < 0 ? '← ' + label[0] : label[1] + ' →';
        const target = boundary(current,unit,step);
        btn.disabled = !target || target < '2006-01-01' || target > '2099-12-31';
        btn.onclick = () => { current = target; render(); if (result) form.requestSubmit(); };
      }
      get('#go').disabled = !boundary(current,unit) || !date.validity.valid;
    }
    function render() {
      const year = select.value === 'year';
      const size = year ? 4 : select.value === 'month' ? 7 : 10;
      date.type = year ? 'number' : select.value === 'month' ? 'month' : 'date';
      date.min = '2006-01-01'.slice(0,size);
      date.max = '2099-12-31'.slice(0,size);
      date.value = current.slice(0,size);
      update();
    }
    select.onchange = render;
    date.oninput = () => {
      current = date.value ? date.value + ({year:'-01-01',month:'-01',day:''})[select.value] : '';
      update();
    };
    form.onsubmit = e => {
      e.preventDefault();
      const target = search(user,current,select.value);
      if (!target || previous !== key || location.pathname !== url.pathname || location.search !== url.search) return;
      if (result) location.assign(target);
      else window.open(target,'_blank','noopener,noreferrer');
    };
    render();
    show(Boolean(result));
    const start = get('#quick');
    start.hidden = Boolean(result);
    get('details').open = !result;
    if (!result) {
      start.onclick = () => {
        if (!host.isConnected || previous !== key || location.pathname !== url.pathname) return;
        window.open(before2024(user),'_blank','noopener,noreferrer');
      };
    }
    document.body.append(host);
    if (result) inspectMedia(root,result);
  }
  refresh();
  // Catch SPA navigation and removed controls without observing the timeline.
  setInterval(refresh, 750);
})();
