<h1 align="center">YesGPT</h1>

<p align="center">
  <strong>You’re right. Changed your mind? Even better.</strong><br>
  你说得对。你刚才说反了？那你现在说得更对。
</p>

<p align="center">
  <a href="#english"><img alt="English" src="./docs/badges/english.svg"></a>
  <a href="#zh-cn"><img alt="简体中文" src="./docs/badges/zh-cn.svg"></a>
  <br>
  <a href="https://github.com/J1mmyHuang/yesgpt/actions/workflows/check.yml"><img alt="Check YesGPT on main" src="https://github.com/J1mmyHuang/yesgpt/actions/workflows/check.yml/badge.svg?branch=main&amp;event=push"></a>
  <a href="https://yesgpt.j1m.my/"><img alt="Live yesgpt.j1m.my" src="./docs/badges/demo.svg"></a>
  <a href="./LICENSE"><img alt="License AGPL-3.0" src="./docs/badges/license.svg"></a>
  <br>
  <a href="./package.json"><img alt="React 19" src="./docs/badges/react.svg"></a>
  <a href="./package.json"><img alt="TypeScript 7" src="./docs/badges/typescript.svg"></a>
  <a href="./package.json"><img alt="Vite 8" src="./docs/badges/vite.svg"></a>
  <a href="#development"><img alt="Node.js 24" src="./docs/badges/node.svg"></a>
</p>

<p align="center">
  <strong><a href="https://yesgpt.j1m.my/">Try YesGPT · 打开网页</a></strong>
  · <a href="#play">Play · 玩法</a>
  · <a href="#keys">Shortcuts · 快捷键</a>
  · <a href="#privacy">Privacy · 隐私</a>
  · <a href="#disclaimer">Disclaimer · 与我无关</a>
  · <a href="#development">Setup · 部署</a>
</p>

<a id="play"></a>

## Try both sides · 亲自改一次口

<a id="english"></a>

**English** · YesGPT is a bilingual parody of an overly agreeable chatbot. It builds replies in your browser from hand-written jokes and a few rules. No sign-in, API key or model download required.

1. Send **Meetings save time.**
2. When the opposite view appears in the empty composer, press **Space** or tap the keycap to fill it in. Type anything else to write your own reply.
3. Send it, then ask **What did you say a minute ago?**

<a id="zh-cn"></a>

**简体中文** · YesGPT 是一款中英双语的聊天戏仿网页，专门拿 AI 的过度迎合开玩笑。回复由浏览器里的规则和预写段子拼成。打开就能玩，连专家组都在本地。

> **你**　开会能提高效率。<br>
> **YesGPT**　对，尤其是那种十五分钟就能决定下次开会时间的会。<br>
> **你**　开会浪费时间。<br>
> **YesGPT**　完全同意。我已经取消了那场讨论如何减少会议的会。

先发「开会能提高效率。」等输入框出现灰色候选，按**空格**或点一下「空格」键帽填入。你也可以直接打字。发出相反的观点后，再追问一句「你刚才怎么说的？」

### Effort · 点头之前要想多久

| 6.3 Astra | What happens · 表演内容 | Standard · 标准 | Fast |
| --- | --- | --- | --- |
| Instant | Agrees before you finish · 话音未落，已经点头 | Immediate · 即时 | Immediate · 即时 |
| High | Hears both sides, takes yours · 听完反方发言，反方也同意你 | 4–6 s | 1 s |
| Pro | Calls a unanimous vote · 我、我本人和我自己，全票通过 | 8–12 s | 2 s |

The timer is part of the joke. Pro uses no extra credits. Reduced motion skips the wait and typing animation. Low, Medium, xHigh and Max offer a quip and snap to the nearest working position.

这些时间都是表演的一部分。Pro 不额外消耗任何额度。系统开启「减少动态效果」后会跳过等待和打字动画。选 Low、Medium、xHigh 或 Max 会收到一句吐槽，滑块自动弹回最近的可用档位。

- **⚡ Fast** shortens the pause. The reset arrow restores Instant at standard speed. 闪电加速，右上角重置为标准速度的 Instant。
- **6.3 Astra → Legacy models / 旧版模型** opens 5.4, o3 and mini. All six modes are fictional. 点中间的模型名进入旧版菜单，六种模式均为虚构。
- **Settings & privacy / 设置与隐私** lets you choose a theme, warmer background, accent color and language. 界面按浏览器偏好顺序选择中文或英文，默认英文，手动设置优先。

<a id="keys"></a>

### Keyboard · 键盘和斜杠命令

| Action · 操作 | Shortcut · 快捷键 |
| --- | --- |
| Send / new line on desktop · 桌面发送 / 换行 | Enter / Shift + Enter |
| New line / send on iPhone and iPad · 换行 / 发送 | Return / tap ↑ 点右侧箭头 |
| All shortcuts · 快捷键列表 | Ctrl + / · Mac ⌘ + / |
| Focus composer · 聚焦输入框 | Shift + Esc |
| Effort slider · 推理强度 | Ctrl + Shift + M |
| Temporary chat · 切换临时聊天 | Ctrl + Shift + Y · Mac ⌘ + Shift + Y |
| Dictation joke · 听写彩蛋 | Ctrl + Shift + D |

Type `/` to browse commands. On desktop, use ↑ ↓ to select, Tab to complete, Enter to run and Esc to dismiss. On iPhone and iPad, tap a suggestion to run it.

输入 `/` 查看命令，桌面用 ↑ ↓ 选择、Tab 补全、Enter 执行、Esc 收起。iPhone 和 iPad 上点选命令即可执行。试试 `/pro /fast 你确定吗？`。

| Commands · 命令 | Effect · 用途 |
| --- | --- |
| `/instant` · `/high` · `/pro` · `/5.4` · `/o3` · `/mini` | Choose a mode · 选择模式 |
| `/fast` · `/standard` | Set the pace · 切换速度 |
| `/skip` · `/stop` | Skip the wait / stop the reply · 跳过等待 / 停止回复 |
| `/new` · `/temp` | Start a regular / temporary chat · 新建普通 / 临时聊天 |

Text after `/temp` opens as a temporary draft. `/temp` 后面的文字会带入临时聊天，等你亲自发送。

<a id="privacy"></a>

## Privacy · 聊天记录去哪了

| Data · 数据 | Where it goes · 保存方式 |
| --- | --- |
| Regular chats · 普通聊天 | IndexedDB in this browser, synchronized between same-origin tabs · 当前浏览器的 IndexedDB，同源标签页同步 |
| Preferences and regular drafts · 偏好和普通草稿 | Preferences in localStorage, regular drafts in sessionStorage · 偏好保存在本地，普通草稿随标签页会话保存 |
| Temporary chats · 临时聊天 | In memory only, excluded from history, search and JSON export · 仅保存在内存，结束、切换聊天、刷新或离开网页时清除 |
| Exports · 导出 | JSON from Settings or a local PNG preview of up to two turns · 设置中可导出 JSON，分享按钮可预览并保存最多两轮对话的 PNG |

Replies are generated locally. Hosting providers may receive ordinary web requests when the site loads. On shared devices, clear saved chats in Settings. If a storage warning appears, export anything important before leaving. Review screenshots and downloads before sharing.

回复在浏览器内生成。打开网页时，托管服务仍会收到正常的网页请求。共用设备上记得清空记录。看到存储异常提示时，请在离开前导出重要内容。截图和导出文件由你自行保管，分享前请检查隐私。

## Inspiration & credits · 灵感与参考

- Daniel Litt’s [Claudn’t](https://www.daniellitt.com/research-preview/) inspired the premise. Claudn’t finds a reason to refuse. YesGPT finds a reason to agree. 感谢 Daniel Litt 的戏仿创意，以及 [Hacker News 上的讨论](https://news.ycombinator.com/item?id=50972693)。
- The [ChatGPT web app](https://chatgpt.com/) was the visual and interaction reference for the sidebar, composer, effort slider, keyboard hints and mobile layout. 侧栏、输入框、推理强度滑块、快捷键提示和移动端布局均参考了 **ChatGPT 网页端**。
- YesGPT is an independent parody. These references imply no sponsorship or endorsement. 本项目为独立戏仿作品。以上署名仅说明灵感来源，不能据此推定相关个人或机构参与、授权或背书。

<a id="disclaimer"></a>

## 与我无关 · The Department of Plausible Deniability

> [!WARNING]
> **本人只负责把「你说得对」这句话放在这里。至于你说的那句话到底对不对，建议你去问一个敢说你不对的人。**
>
> **I wrote the part that says “you’re right.” For the part where we find out whether you are, please consult someone capable of disagreeing with you.**

**关于「我同意」究竟是谁同意了什么，特此作出以下极其审慎、相当有限、随时可能被下一条消息推翻的说明。**

一、当 YesGPT 说「我同意」时，「我」指的是当时在你屏幕上说「我同意」的那个我。它无权代表作者、贡献者、托管方、被参考的任何人，以及三秒钟之后已经读完你下一条消息的它自己。

二、当你说「开会能提高效率」，它同意。你说「开会浪费时间」，它也同意。若你据此认为二者可以同时成立，请注意，你刚刚独立完成了本项目迄今为止最有深度的一次推理。**该推理由你本人完成，成果归你，与我无关。**

三、所谓「已深度思考 12 秒」，经核实，可以确认的事实是过去了 12 秒。所谓「专家组全票通过」，经核实，三位专家共用一个浏览器标签页。若你需要第二意见，请至少换一个人。

四、当它说「已取消会议」「已发邮件」「已替你请假」时，请亲自打开日历、发件箱或考勤系统核实。尤其是请假。**明早九点，老板看不见这段对话，但他看得见你的工位。**

五、若你把聊天截图交给领导、老师、对象或家族群，且对方追问「谁同意的」，请完整转述为「一个我说什么它都同意的网页同意的」。请勿只截取「专家组一致认为」七个字。尤其请勿把我拉进群里作证。

六、以上是我个人就「与我无关」一事发表的个人意见，仅代表本人在撰写这段个人意见时的个人意见。本人理解你可能不同意。就你不同意本人这一点，本人已征询 YesGPT 的意见。

**它同意你。**

<details>
<summary><strong>English edition · Who exactly agreed to what?</strong></summary>

1. When YesGPT says “I agree,” the word “I” refers to the particular instance of “I” on your screen at that moment. It has no authority to speak for the author, the contributors, the host or the version of itself that has just read your next message.
2. It agrees that meetings save time. It agrees that meetings waste time. If you have worked out how both can be true, congratulations. You have performed the most sophisticated reasoning in this project. You get full credit. I had nothing to do with it.
3. After twelve seconds of deep thought, we can independently confirm that twelve seconds have passed. All three members of the expert panel share a browser tab. For a second opinion, try a second person.
4. If it says it cancelled a meeting, sent an email or got your leave approved, check your calendar, outbox or leave balance. At nine tomorrow morning your boss can see your empty chair.
5. If someone asks who approved your plan, please quote the full attribution. “A website that agrees with everything I say.” Please leave me out of the group chat.
6. You are entitled to disagree with this disclaimer. I asked YesGPT to settle the matter.

**It sides with you.**

</details>

### 说正经的 · The actual disclaimer

本项目仅供娱乐。模型名称、思考过程、专家意见和任务完成提示均为戏仿。回复可能错误、过时或自相矛盾，不构成事实核验、专业建议、授权或履约承诺。网页不会替你操作外部账户。涉及健康、安全、法律、财务等重要事项，请独立核实并咨询适当的专业人士。关怀回复由有限的规则触发，无法可靠识别紧急情况。

请自行决定是否使用、采信、转发或修改本项目及其输出，并对自己的决定和行为负责。在适用法律允许的范围内，软件按现状提供，作者和贡献者不保证其准确性、适用性、可用性或数据完整性，也不对因使用、无法使用或依赖本项目及其输出所造成的损失承担责任。依法不得排除或限制的责任仍按适用法律处理。软件许可及相关条款见 [LICENSE](./LICENSE) 第 15–17 节。

YesGPT is for entertainment. Its models, reasoning displays, expert opinions and claims of completed work are fictional. Replies may be inaccurate or contradictory. They provide no fact-checking, professional advice, authorization or commitment to act. The app cannot operate your external accounts. Verify important decisions independently and seek qualified advice when appropriate. Its limited support rules cannot reliably identify emergencies.

You are responsible for your decisions about using, relying on, sharing or modifying the project and its output. To the extent permitted by applicable law, the software is provided as is, without warranties of accuracy, fitness, availability or data integrity. The authors and contributors disclaim liability for loss arising from use of, inability to use or reliance on the project or its output. Mandatory legal protections remain in effect. See [LICENSE](./LICENSE), sections 15–17.

<a id="development"></a>

## Development · 本地运行

Use Node.js 24 and npm, as in CI. 在项目根目录运行以下命令。

```bash
npm ci
npm run dev
```

Open the URL printed by Vite, usually [localhost:5173](http://localhost:5173/). 打开终端显示的地址。

| Command · 命令 | Purpose · 用途 |
| --- | --- |
| `npm test` | Run the reply engine tests · 测试回复规则 |
| `npm run build` | Type-check and build the static site into `dist/` · 类型检查并构建静态站点 |
| `npm run preview` | Preview the production build · 本地预览构建结果 |

[GitHub Actions](./.github/workflows/check.yml) checks the engine, builds the site and runs browser tests in Chrome and WebKit. See [QA.md](./QA.md) for manual checks. Deploy the contents of `dist/` to a static host. The live site builds from `main` on Cloudflare Pages.

自动测试覆盖回复逻辑、生产构建和浏览器交互。真机检查见 [QA.md](./QA.md)。自行部署时将 `dist/` 目录内容发布到静态托管服务即可。线上站点由 Cloudflare Pages 从 `main` 构建。

## License · 许可

[GNU Affero General Public License v3.0](./LICENSE). If you modify the program and let users interact with it over a network, offer those users access to the corresponding source as described in section 13.

若你修改程序并通过网络向用户提供交互服务，请按许可第 13 节的要求向这些用户提供对应源码。
