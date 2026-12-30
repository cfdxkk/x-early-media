const EarlyMedia = (() => {
  const cutoff = '2024-01-01';

  function profile(path) {
    const user = path.match(/^\/(\w{1,15})(?:\/(?:media|with_replies|highlights|articles))?\/?$/i)?.[1];
    return user && !/^(home|explore|search|notifications|messages|settings|i|compose|login|logout|signup|premium|jobs|tos|privacy|bookmarks|communities|chat|grok)$/i.test(user) ? user : '';
  }

  // Use UTC calendar arithmetic so local daylight saving cannot skip a day.
  function boundary(date, unit, delta = 0) {
    if (!/^20\d\d-\d\d-\d\d$/.test(date)) return '';
    const d = new Date(date + 'T00:00:00Z');
    if (isNaN(d) || !d.toISOString().startsWith(date)) return '';
    if (unit === 'year') d.setUTCFullYear(d.getUTCFullYear()+delta, 0, 1);
    else if (unit === 'month') d.setUTCMonth(d.getUTCMonth()+delta, 1);
    else d.setUTCDate(d.getUTCDate()+delta);
    return d.toISOString().slice(0,10);
  }

  function search(user, date, unit) {
    const start = boundary(date, unit);
    if (!start || !/^\w{1,15}$/.test(user)) return '';
    return range(user,start,boundary(start,unit,1));
  }

  function range(user,start,end) {
    if (!/^\w{1,15}$/.test(user) || !boundary(start,'day') || !boundary(end,'day') || start >= end) return '';
    return nativeSearch('from:' + user + ' filter:media since:' + start + ' until:' + end);
  }

  function before2024(user) {
    if (typeof user !== 'string' || !/^\w{1,15}$/.test(user)) return '';
    return nativeSearch('from:' + user + ' filter:media until:' + cutoff);
  }

  function nativeSearch(q) {
    return 'https://x.com/search?' + new URLSearchParams({q,src:'typed_query',f:'live'});
  }

  function restore(url) {
    if (url.pathname !== '/search') return;
    const q = url.searchParams.get('q') || '';
    const quick = q.match(/^from:(\w{1,15}) filter:media until:(\S+)$/);
    if (quick && quick[2] === cutoff) return {user:quick[1], end:cutoff};
    const match = q.match(/^from:(\w{1,15}) filter:media since:(\S+) until:(\S+)$/);
    if (!match) return;
    const [,user,date,end] = match;
    const unit = ['month','day','year'].find(u => boundary(date,u) === date && boundary(date,u,1) === end);
    if (unit) return {user,date,unit};
    if (range(user,date,end)) return {user,date,end,unit:'month'};
  }
  return {before2024,profile,boundary,search,range,restore};
})();
if (typeof module !== 'undefined') module.exports = EarlyMedia;
