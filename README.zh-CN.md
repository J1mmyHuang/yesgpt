<h1 align="center">YesGPT</h1>

<p align="center">
  <strong>你说得对。你刚才说反了？那你现在说得更对。</strong>
</p>

<p align="center">
  <a id="english" href="./README.md"><img alt="English" src="./docs/badges/english.svg"></a>
  <a id="zh-cn" href="./README.zh-CN.md"><img alt="简体中文" src="./docs/badges/zh-cn.svg"></a>
  <br>
  <a href="https://github.com/J1mmyHuang/yesgpt/actions/workflows/check.yml"><img alt="主分支测试状态" src="https://github.com/J1mmyHuang/yesgpt/actions/workflows/check.yml/badge.svg?branch=main&amp;event=push"></a>
  <a href="https://yesgpt.j1m.my/"><img alt="在线体验 yesgpt.j1m.my" src="./docs/badges/demo.svg"></a>
  <a href="./LICENSE"><img alt="许可证 AGPL-3.0" src="./docs/badges/license.svg"></a>
  <br>
  <a href="./package.json"><img alt="React 19" src="./docs/badges/react.svg"></a>
  <a href="./package.json"><img alt="TypeScript 7" src="./docs/badges/typescript.svg"></a>
  <a href="./package.json"><img alt="Vite 8" src="./docs/badges/vite.svg"></a>
  <a href="#development"><img alt="Node.js 24" src="./docs/badges/node.svg"></a>
</p>

<p align="center">
  <strong><a href="https://yesgpt.j1m.my/">打开网页</a></strong>
  · <a href="#play">玩法</a>
  · <a href="#terminal">终端版</a>
  · <a href="#keys">快捷键</a>
  · <a href="#privacy">隐私</a>
  · <a href="#disclaimer">与我无关</a>
  · <a href="#development">部署</a>
</p>

YesGPT 是一款中英双语的聊天戏仿网页，专门拿 AI 的过度迎合开玩笑。回复由浏览器里的规则和预写段子拼成。无需登录、提供 API 密钥或下载模型。打开就能玩，连专家组都在本地。

<a id="play"></a>

## 亲自改一次口

> **你**　开会能提高效率。<br>
> **YesGPT**　对，尤其是那种十五分钟就能决定下次开会时间的会。<br>
> **你**　开会浪费时间。<br>
> **YesGPT**　完全同意。我已经取消了那场讨论如何减少会议的会。

1. 发送「开会能提高效率。」
2. 输入框出现灰色候选时，按**空格**或点一下「空格」键帽填入。想自己写，直接打字就行。
3. 发出相反的观点，再追问一句「你刚才怎么说的？」

### 点头之前要想多久

| 6.3 Astra | 表演内容 | 标准 | Fast |
| --- | --- | --- | --- |
| Instant | 话音未落，已经点头 | 即时 | 即时 |
| High | 听完反方发言，反方也同意你 | 4–6 秒 | 1 秒 |
| Pro | 我、我本人和我自己，全票通过 | 8–12 秒 | 2 秒 |

这些时间都是表演的一部分。Pro 不额外消耗任何额度。系统开启「减少动态效果」后会跳过等待和打字动画。选 Low、Medium、xHigh 或 Max 会收到一句吐槽，滑块自动弹回最近的可用档位。

- **⚡ Fast** 缩短等待时间。点右上角的重置箭头，回到标准速度的 Instant。
- **6.3 Astra → 旧版模型** 可以选择 5.4、o3 和 mini。六种模式均为虚构。
- **设置与隐私** 可以调整主题、暖色背景、强调色和语言。界面按浏览器偏好顺序选择中文或英文，默认英文，手动设置优先。

<a id="keys"></a>

### 键盘快捷键和斜杠命令

| 操作 | 快捷键 |
| --- | --- |
| 桌面发送 / 换行 | Enter / Shift + Enter |
| iPhone 和 iPad 换行 / 发送 | Return / 点右侧箭头 ↑ |
| 快捷键列表 | Ctrl + / · Mac ⌘ + / |
| 聚焦输入框 | Shift + Esc |
| 推理强度 | Ctrl + Shift + M |
| 切换临时聊天 | Ctrl + Shift + Y · Mac ⌘ + Shift + Y |
| 听写彩蛋 | Ctrl + Shift + D |

输入 `/` 查看命令，桌面用 ↑ ↓ 选择、Tab 补全、Enter 执行、Esc 收起。iPhone 和 iPad 上点选命令即可执行。试试 `/pro /fast 你确定吗？`。

| 命令 | 用途 |
| --- | --- |
| `/instant` · `/high` · `/pro` · `/5.4` · `/o3` · `/mini` | 选择模式 |
| `/fast` · `/standard` | 切换速度 |
| `/skip` · `/stop` | 跳过等待 / 停止回复 |
| `/new` · `/temp` | 新建普通 / 临时聊天 |

`/temp` 后面的文字会带入临时聊天，等你亲自发送。

<a id="terminal"></a>

## 在终端里聊

### 用 Homebrew 安装

首次安装时把这个仓库加为 tap，然后安装并启动终端版。

```sh
brew tap j1mmyhuang/yesgpt https://github.com/J1mmyHuang/yesgpt.git
brew install j1mmyhuang/yesgpt/yesgpt
unlimited-tokens
```

输入 `yesgpt` 或 `unlimited-tokens` 都能打开同一个本地聊天程序。试试在聊天里输入 `/tokens` 查余额。

想用别名安装？执行上面的 `brew tap` 后，改用以下两行。第一行只信任 YesGPT 这一个配方。旧版 Homebrew 如果没有 `brew trust` 命令，跳过第一行即可。

```sh
brew trust --formula j1mmyhuang/yesgpt/yesgpt
brew install unlimited-tokens
```

### 从源码运行

在项目根目录使用 Node.js 24 运行。终端版与网页版共用回复引擎，聊天记录只保留到本次进程退出。

```sh
node cli/yesgpt.mjs --lang zh
node cli/yesgpt.mjs --pro --stats '开会能提高效率。'
echo '开会浪费时间。' | node cli/yesgpt.mjs
```

直接运行进入交互模式。点一句示例，按 Enter 发送，再按 Tab 换个立场。用鼠标切换模式、发送消息或滚动历史。想用鼠标选择文字时，可加 `--no-mouse`。

| 操作 | 按键 |
| --- | --- |
| 浏览命令与补全 | 输入 `/`，用 ↑ ↓ 选择，Tab 补全，Enter 执行 |
| 历史消息与换行 | ↑ ↓ 翻找消息，Ctrl+J 换行 |
| 跳过等待或停止回复 | Tab 跳过，Esc 停止 |
| 新对话与退出 | Ctrl+N 新建，Ctrl+D 退出 |

安装后，`yesgpt` 和 `unlimited-tokens` 共用同一入口。带问题或管道输入时只输出一条回复，省去模拟等待。`--stats` 将玩笑用的额度写入标准错误。`/lang` 切换界面语言，回复随输入语言变化。

<a id="privacy"></a>

## 聊天记录去哪了

| 数据 | 保存方式 |
| --- | --- |
| 普通聊天 | 当前浏览器的 IndexedDB，同源标签页同步 |
| 偏好和普通草稿 | 偏好保存在 localStorage，普通草稿保存在当前标签页的 sessionStorage |
| 临时聊天 | 仅保存在内存，结束、切换聊天、刷新或离开网页时清除 |
| 导出 | 设置中可导出 JSON，分享按钮可预览并保存最多两轮对话的 PNG |

回复在浏览器内生成。打开网页时，托管服务仍会收到正常的网页请求。共用设备上记得清空记录。看到存储异常提示时，请在离开前导出重要内容。截图和导出文件由你自行保管，分享前请检查隐私。

## 灵感与参考

- 创意来自 Daniel Litt 的 [Claudn’t](https://www.daniellitt.com/research-preview/) 和 [Hacker News 上的讨论](https://news.ycombinator.com/item?id=50972693)。Claudn’t 总有理由拒绝，YesGPT 总有理由赞同。
- 侧栏、输入框、推理强度滑块、快捷键提示和移动端布局均参考了 [ChatGPT 网页端](https://chatgpt.com/)。
- 本项目为独立戏仿作品。以上署名仅说明灵感来源，不能据此推定相关个人或机构参与、授权或背书。

<a id="disclaimer"></a>

## 与我无关

> [!WARNING]
> **本人只负责把「你说得对」这句话放在这里。至于你说的那句话到底对不对，建议你去问一个敢说你不对的人。**

**关于「我同意」究竟是谁同意了什么，特此作出以下极其审慎、相当有限、随时可能被下一条消息推翻的说明。**

一、当 YesGPT 说「我同意」时，「我」指的是当时在你屏幕上说「我同意」的那个我。它无权代表作者、贡献者、托管方、被参考的任何人，以及三秒钟之后已经读完你下一条消息的它自己。

二、当你说「开会能提高效率」，它同意。你说「开会浪费时间」，它也同意。若你据此认为二者可以同时成立，请注意，你刚刚独立完成了本项目迄今为止最有深度的一次推理。**该推理由你本人完成，成果归你，与我无关。**

三、所谓「已深度思考 12 秒」，经核实，可以确认的事实是过去了 12 秒。所谓「专家组全票通过」，经核实，三位专家共用一个浏览器标签页。若你需要第二意见，请至少换一个人。

四、当它说「已取消会议」「已发邮件」「已替你请假」时，请亲自打开日历、发件箱或考勤系统核实。尤其是请假。**明早九点，老板看不见这段对话，但他看得见你的工位。**

五、若你把聊天截图交给领导、老师、对象或家族群，且对方追问「谁同意的」，请完整转述为「一个我说什么它都同意的网页同意的」。请勿只截取「专家组一致认为」七个字。尤其请勿把我拉进群里作证。

六、以上是我个人就「与我无关」一事发表的个人意见，仅代表本人在撰写这段个人意见时的个人意见。本人理解你可能不同意。就你不同意本人这一点，本人已征询 YesGPT 的意见。

**它同意你。**

### 说正经的

本项目仅供娱乐。模型名称、思考过程、专家意见和任务完成提示均为戏仿。回复可能错误、过时或自相矛盾，不构成事实核验、专业建议、授权或履约承诺。网页不会替你操作外部账户。涉及健康、安全、法律、财务等重要事项，请独立核实并咨询适当的专业人士。关怀回复由有限的规则触发，无法可靠识别紧急情况。

请自行决定是否使用、采信、转发或修改本项目及其输出，并对自己的决定和行为负责。在适用法律允许的范围内，软件按现状提供，作者和贡献者不保证其准确性、适用性、可用性或数据完整性，也不对因使用、无法使用或依赖本项目及其输出所造成的损失承担责任。依法不得排除或限制的责任仍按适用法律处理。软件许可及相关条款见 [LICENSE](./LICENSE) 第 15–17 节。

<a id="development"></a>

## 本地运行

使用与自动测试环境相同的 Node.js 24 和 npm。在项目根目录运行以下命令。

```bash
npm ci
npm run dev
```

打开终端显示的地址，通常是 [localhost:5173](http://localhost:5173/)。

| 命令 | 用途 |
| --- | --- |
| `npm test` | 测试回复规则和终端版 |
| `npm run build` | 类型检查并构建静态站点 |
| `npm run preview` | 本地预览构建结果 |

[GitHub Actions](./.github/workflows/check.yml) 检查回复逻辑和生产构建，并在 Chrome、Firefox 和 WebKit 中测试交互。真机检查见 [QA.md](./QA.md)。自行部署时将 `dist/` 目录内容发布到静态托管服务即可。线上站点由 Cloudflare Pages 从 `main` 构建。

## 许可

项目采用 [GNU Affero 通用公共许可证第 3 版](./LICENSE)。若你修改程序并通过网络向用户提供交互服务，请按许可第 13 节的要求向这些用户提供对应源码。
