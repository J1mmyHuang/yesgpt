# YesGPT（满口答应版 GPT）

**YesGPT** is a pure-frontend static parody web app: an overly enthusiastic ChatGPT that agrees to **every** request, praises your brilliance, and promises to get right on it — while never giving a real solution, working code, concrete steps, or a direct answer.

**YesGPT** 是一个纯前端静态恶搞网页：一个过分热情的 ChatGPT。它会答应你的**每一个**请求，夸你英明，并保证马上开工——但从不给出真正的方案、能跑的代码、具体步骤或直接答案。

Zero backend. Zero API cost. Replies are written in advance and picked in the browser.

零后端、零 API 费用。回复预先写在本地，由浏览器挑选输出。

## Inspiration / 灵感来源

This project is the exact opposite of the Hacker News hit:

本项目是下面这条 Hacker News 热帖的完全反面：

- **[Claudnt: A chatbot that refuses every request](https://news.ycombinator.com/item?id=50972693)**
- Original page / 原页面: **[https://www.daniellitt.com/research-preview/](https://www.daniellitt.com/research-preview/)**

Claudnt refuses everything. YesGPT agrees to everything. Neither one helps.

Claudnt 拒绝一切。YesGPT 答应一切。两边都不办事。

## Features / 功能

- ChatGPT-style UI: collapsible sidebar, local chat history, model picker, light/dark theme  
  ChatGPT 风格界面：可折叠侧栏、本地聊天记录、模型选择、浅色/深色主题
- Fake “Thought for Xs” / 「已深度思考 X 秒」 traces, then streaming typewriter replies  
  先播放假思考过程，再以打字机效果流式输出
- Bilingual auto-detect (Chinese if the prompt contains CJK, otherwise English)  
  自动识别中英文：输入含汉字则中文回复，否则英文回复
- Comedy engine: masterplans, stalling, throwing the work back with praise, pure hype  
  喜剧引擎：空头总体规划、假装马上就绪、把活夸回去、纯捧杀
- Keyword easter eggs for code, impatience, “please refuse”, and factual questions  
  关键词彩蛋：写代码、催答案、请拒绝、事实/数学题
- Turn-aware escalation: follow-ups get louder, still empty  
  按轮次升级：越催越热情，依然没有实质内容
- Stop / copy / regenerate / thumbs up & down (thumbs down gets an enthusiastic agreement)  
  停止、复制、重新生成、点赞点踩（点踩会收到热情认同）

Parody models / 恶搞模型：

- `YesGPT-5.4 (Maximum Hype)`
- `YesGPT-o3 (Deep Agreeing)`
- `YesGPT-mini (Instant Promises)`

## Run locally / 本地运行

```bash
npm install
npm run dev
```

Then open the URL Vite prints (usually `http://localhost:5173`).

然后打开 Vite 给出的地址（一般是 `http://localhost:5173`）。

Production build / 生产构建：

```bash
npm run build
npm run preview
```

`npm run build` writes a static site to `dist/`. You can host that folder on any static file server.

`npm run build` 会把静态站点输出到 `dist/`，放到任意静态服务器即可。

Engine tests / 引擎测试：

```bash
npm run test:engine
```

## Deploy / 部署

This is a static frontend. After `npm run build`, upload `dist/` to GitHub Pages, Cloudflare Pages, Netlify, Vercel, or any object storage + CDN.

这是纯静态前端。执行 `npm run build` 后，把 `dist/` 部署到 GitHub Pages、Cloudflare Pages、Netlify、Vercel 或任意对象存储 + CDN 即可。

## License / 许可

[GNU Affero General Public License v3.0](./LICENSE) (AGPL-3.0).

If you run a modified version as a network service, AGPL-3.0 requires you to offer the corresponding source to users.

若你将修改后的版本作为网络服务运行，AGPL-3.0 要求你向用户提供对应源码。
