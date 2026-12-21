# YesGPT

[Try YesGPT · 打开网页](https://yesgpt.j1m.my/)

A bilingual parody chat that keeps taking your side, even when you change it. Try “Meetings save time.” Then select **Change your mind**.

一款会陪你改口的双语戏仿聊天。先说「开会能提高效率」，再点「改口试试」。也可以试试「奶茶必须加冰」「还是去冰好」「你刚才怎么说的」。

## Modes / 模式

- **Instant** answers with a quick punchline. 一句接梗。
- **High** considers the counterargument. 反方也站你这边。
- **Pro** convenes a panel. Uses no extra credits. 交给专家组表决，不额外消耗任何额度。
- **Classic modes / 经典模式** include 5.4, o3 and mini.

Slide between **Instant**, **High** and **Pro**. Low, Medium, xHigh and Max show a quip and snap to the closest model. Use the lightning bolt for **Fast**, the center label for classic modes and the reset arrow for Instant at standard speed.

拖动滑块切换 **Instant、High 和 Pro**。Low、Medium、xHigh 和 Max 会弹出一句玩笑，滑回最近的可用档位。左上角闪电切换 **Fast**，点中间的模型名可选经典模式，右上角重置为标准速度的 Instant。

The interface follows the first English or Chinese preference in your browser and defaults to English. A language selected in Settings takes priority.

界面按浏览器偏好顺序选择中文或英文，默认英文。设置中手动选择的语言优先。

Choose an accent in **Settings & privacy**. The slider, Fast icon, send button and chat bubbles use your color. The preference stays in this browser.

在**设置与隐私**里选择主题色，滑块、Fast 闪电、发送按钮和聊天气泡会一起换色。偏好保存在当前浏览器。

High waits 4–6 seconds and Pro waits 8–12 seconds. Fast shortens these to 1 and 2 seconds. Reduced motion skips the simulated wait and typing.

High 模拟思考 4–6 秒，Pro 为 8–12 秒。开启 Fast 后分别缩短至 1 秒和 2 秒。系统开启减少动态效果时，直接显示完整回复。

### Keyboard / 键盘命令

Press **Ctrl + /** (Mac **⌘ + /**) for keyboard shortcuts. **Ctrl + Shift + M** opens the effort slider and **Ctrl + Shift + D** reveals the dictation joke. **Shift + Esc** focuses the composer. Use **Ctrl + Shift + Y** (Mac **⌘ + Shift + Y**) to enter or end temporary chat.

按 **Ctrl + /**（Mac 用 **⌘ + /**）查看快捷键。**Ctrl + Shift + M** 打开推理滑块，**Ctrl + Shift + D** 触发听写彩蛋。**Shift + Esc** 聚焦输入框。**Ctrl + Shift + Y**（Mac 用 **⌘ + Shift + Y**）进入或结束临时聊天。

On iPhone and iPad, Return inserts a line break. Tap the arrow to send or tap a slash suggestion to run it.

On desktop, press Enter to send or Shift + Enter for a new line. Type `/` to browse commands. Use ↑ ↓ to select, Tab to complete, Enter to run or Esc to dismiss. Try `/pro /fast Are you sure?`.

iPhone 和 iPad 上按回车换行，点右侧箭头发送，点选斜杠命令即可执行。

桌面端按 Enter 发送，Shift + Enter 换行。输入 `/` 查看命令列表，↑ ↓ 选择，Tab 补全，Enter 执行，Esc 收起。试试 `/pro /fast 你确定吗？`。

- `/instant`, `/high`, `/pro`, `/5.4`, `/o3`, `/mini` — choose a model · 选择模型
- `/fast`, `/standard` — set reply speed · 切换回复速度
- `/skip`, `/stop` — skip the wait or stop generation · 跳过思考或停止回复
- `/new`, `/temp` — start a regular or temporary chat · 新建普通或临时聊天

Text after `/temp` opens as a temporary draft. `/temp` 后面的文字会带入临时聊天作为草稿。

All six modes are fictional. Replies are assembled locally from rules and written material. Sensitive language can trigger a supportive response. Detection is limited and this app is for entertainment.

六种模式均为虚构。浏览器在本地根据规则和文案生成回复。部分敏感表达会触发关怀回应。规则识别有局限，网页仅供娱乐。

## Privacy / 隐私

- Regular chats use IndexedDB. Tabs on the same origin synchronize saved messages. Preferences use localStorage. Drafts use sessionStorage.
- Temporary chats and their drafts stay outside the history, search and JSON export. Ending a temporary chat, switching conversations or leaving the page discards its contents. Storage errors can also switch chat history to memory. Export important chats before leaving.
- Settings include a JSON export and a clear action. The image button previews up to two turns before a local PNG download. Check for private information before sharing.

普通聊天存入当前浏览器的 IndexedDB，同源页面同步已保存的消息。偏好写入 localStorage，普通草稿按会话使用 sessionStorage。临时聊天与草稿只留在当前对话中，结束、切换聊天或离开网页即清除。历史列表、搜索和 JSON 导出只包含普通聊天。若出现存储故障提示，请在关闭前导出重要内容。可在设置中导出 JSON 或清空记录。图片按钮可在本地预览并保存最多两轮对话，请在分享前检查隐私。

## Inspiration / 灵感

Daniel Litt’s [Claudn’t](https://www.daniellitt.com/research-preview/) and the [Hacker News discussion](https://news.ycombinator.com/item?id=50972693).

## Checks / 检查

GitHub Actions runs engine tests and exercises the production bundle in Chrome, including desktop and mobile viewports, draft isolation, recovery, storage errors and simultaneous writes. For device and usability checks, see [QA.md](QA.md).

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
