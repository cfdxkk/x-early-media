const test = require('node:test');
const assert = require('node:assert/strict');
const {before2024,profile,boundary,search,restore} = require('../extension/core');
test('一键查询不带注册月，截止日不含 2024 年 1 月 1 日', () => {
  const url = new URL(before2024('User_1'));
  assert.equal(url.origin+url.pathname,'https://x.com/search');
  assert.equal(url.searchParams.get('q'),'from:User_1 filter:media until:2024-01-01');
  assert.equal(url.searchParams.get('f'),'live');
  assert.deepEqual(restore(url),{user:'User_1',end:'2024-01-01'});
  url.searchParams.set('q','from:User_1 filter:media until:2024-01-02');
  assert.equal(restore(url),undefined);
  for (const name of [null,undefined,'','user OR foo','foo/bar','@user','x'.repeat(16)]) assert.equal(before2024(name),'');
});
test('个人主页', () => {
  assert.equal(profile('/Foo_2/media'),'Foo_2');
  for (const path of ['/home','/i','/foo/status/1','/search','/abc-xyz']) assert.equal(profile(path),'');
});
test('闰日、跨年和无效日期', () => {
  assert.equal(boundary('2020-02-29','day',1),'2020-03-01');
  assert.equal(boundary('2021-01-31','month',-1),'2020-12-01');
  assert.equal(boundary('2021-02-29','day'),'');
  assert.equal(boundary('2021-12-31','year',1),'2022-01-01');
});
test('搜索条件与恢复', () => {
  for (const unit of ['year','month','day']) {
    const date = '2019-01-01';
    const url = new URL(search('foo',date,unit));
    assert.deepEqual(restore(url),{user:'foo',date,unit});
    assert.equal(url.searchParams.get('f'),'live');
  }
  assert.equal(search('foo OR bar','2019-01-01','month'),'');
  assert.equal(restore(new URL('https://x.com/search?q=hello')),undefined);
});
