# 前 AI 时代作品

在 X 个人主页点一次 **「查看 2024 年前的作品」**，直接浏览该账号在 2024 年 1 月 1 日之前发布的图片和视频。适用于 Chrome 和 Edge。无需申请 API、充值或安装后台服务。

**[从 Chrome 网上应用店安装](https://chromewebstore.google.com/detail/%E5%89%8D-ai-%E6%97%B6%E4%BB%A3%E4%BD%9C%E5%93%81/dnabedbjbdffbbpamfoojplamijhfpml)** · [下载扩展 ZIP](https://github.com/cfdxkk/x-early-media/raw/main/downloads/x-early-media-0.4.1.zip) · [版本说明](https://github.com/cfdxkk/x-early-media/releases/latest) · [隐私政策](PRIVACY.md) · [MIT 许可](LICENSE)

![扩展在本地模拟搜索页展示三条可点击的预览](release/images/02-results.png)

## 安装

### 从 Chrome 网上应用店安装（推荐）

打开[「前 AI 时代作品」商店页面](https://chromewebstore.google.com/detail/%E5%89%8D-ai-%E6%97%B6%E4%BB%A3%E4%BD%9C%E5%93%81/dnabedbjbdffbbpamfoojplamijhfpml)，点击「添加至 Chrome」并确认安装。刷新已打开的 X 页面即可使用，无需开启开发者模式。

### 手动安装（Chrome 或 Edge）

1. [下载扩展 ZIP](https://github.com/cfdxkk/x-early-media/raw/main/downloads/x-early-media-0.4.1.zip)，解压到固定目录。也可以直接使用源码中的 `extension` 目录。
2. 在 Chrome 打开 `chrome://extensions/`，在 Edge 打开 `edge://extensions/`。开启开发者模式，选择「加载已解压的扩展程序」，选中包含 `manifest.json` 的目录。
3. 刷新已打开的 X 页面。更新本地版本时，在扩展管理页重新加载该扩展，然后刷新 X。

## 使用

打开个人主页，例如 [@NASAPersevere](https://x.com/NASAPersevere)。点击网页右上角的按钮或浏览器工具栏图标，新标签页会显示 X 的「最新」搜索结果。点预览中的缩略图或日期即可打开原帖。更多内容可直接在 X 的搜索列表中浏览。

![扩展在本地模拟个人主页上的按钮](release/images/01-profile.png)

- 主按钮只发起一次搜索，例如 `from:NASAPersevere filter:media until:2024-01-01`。无需知道注册月份。截止时间是 2024 年 1 月 1 日 00:00 UTC，不含这一刻。X 显示的本地日期可能与 UTC 日期不同。
- 想看其他时段，可点「选日期」，按年、月、日搜索，也能切换到前后区间。
- 扩展按网页顺序核对当前已加载的前 20 张帖子卡片，最多预览三条。核对依据包括原帖链接、账号、时间和媒体信息。缺少时间标签时，尝试从帖子编号推算 UTC 时间。预览会跳过可识别的转帖和作者不符的条目。回复也可能包含作者自己附上的图。
- X 可能要求登录。限流、加载错误、等待超时和空结果会分别提示。删除、可见性和索引不完整均可能影响结果。搜不到不代表没有旧作品，发布时间无法证明作品来源或是否使用 AI。

## 权限与隐私

内容脚本仅在 `https://x.com/*` 和 `https://twitter.com/*` 上运行。扩展不自动翻页、不批量查询，也不把浏览数据发送给开发者。搜索由 X 处理，搜索词可能出现在浏览器历史中。详见[隐私政策](PRIVACY.md)。

## 本地开发

扩展本身无需编译。运行开发测试请使用 Node.js 22.6 或更新版本和 npm。

```sh
npm ci
npx playwright install chromium --no-shell
npm test
npm run smoke
npm run toolbar
```

`smoke` 和 `toolbar` 在独立 Chromium 中加载扩展并使用本地页面测试，不需要登录 X。前者点击主页按钮，核对日期、缩略图、原帖和失败提示。后者在测试环境中触发工具栏处理函数。

`npm run screenshots` 使用虚构数据和原创示例插画重建本文截图，`npm run icons` 重建图标。在 PowerShell 中运行 `./release/package.ps1` 可打包扩展并核对 ZIP 内的每个文件。生成物位于 `dist`。

本项目独立开发，与 X 无隶属关系。
