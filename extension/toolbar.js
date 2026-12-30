'use strict';
importScripts('core.js');

// Same user-initiated search as the profile button. No tab-reading permission.
async function openMedia(tab) {
  let profile;
  try {
    profile = await chrome.tabs.sendMessage(tab.id, {type:'profile-for-search'}, {frameId:0});
  } catch {
    // No content script outside X or on a tab awaiting refresh.
  }
  const url = EarlyMedia.before2024(profile?.user || '');
  if (!url) return chrome.runtime.openOptionsPage();
  const target = await chrome.tabs.create({url:'about:blank'});
  await chrome.tabs.update(target.id,{url});
}
chrome.action.onClicked.addListener(openMedia);
