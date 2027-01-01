<h1 align="center">YesGPT</h1>

<p align="center">
  <strong>You’re right. Changed your mind? Even better.</strong>
</p>

<p align="center">
  <a id="english" href="./README.md"><img alt="English" src="./docs/badges/english.svg"></a>
  <a id="zh-cn" href="./README.zh-CN.md"><img alt="简体中文" src="./docs/badges/zh-cn.svg"></a>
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
  <strong><a href="https://yesgpt.j1m.my/">Try YesGPT</a></strong>
  · <a href="#play">Play</a>
  · <a href="#terminal">Terminal</a>
  · <a href="#keys">Shortcuts</a>
  · <a href="#privacy">Privacy</a>
  · <a href="#disclaimer">Disclaimer</a>
  · <a href="#development">Setup</a>
</p>

YesGPT is a bilingual parody of an overly agreeable chatbot. It builds replies in your browser from hand-written jokes and a few rules. No sign-in, API key or model download required.

<a id="play"></a>

## Try both sides

> **You** Meetings save time.<br>
> **YesGPT** Absolutely. In just fifteen minutes we can decide when to meet again.<br>
> **You** Meetings waste time.<br>
> **YesGPT** Agreed. I’ve cancelled the meeting about having fewer meetings.

1. Send **Meetings save time.**
2. When the opposite view appears in the empty composer, press **Space** or tap the keycap to fill it in. Type anything else to write your own reply.
3. Send it, then ask **What did you say a minute ago?**

### Effort

| 6.3 Astra | What happens | Standard | Fast |
| --- | --- | --- | --- |
| Instant | Agrees before you finish | Immediate | Immediate |
| High | Hears both sides, takes yours | 4–6 s | 1 s |
| Pro | Calls a unanimous vote | 8–12 s | 2 s |

The timer is part of the joke. Pro uses no extra credits. Reduced motion skips the wait and typing animation. Low, Medium, xHigh and Max offer a quip and snap to the nearest working position.

- **⚡ Fast** shortens the pause. The reset arrow restores Instant at standard speed.
- **6.3 Astra → Legacy models** opens 5.4, o3 and mini. All six modes are fictional.
- **Settings & privacy** lets you choose a theme, warmer background, accent color and language. YesGPT follows your browser’s language preferences and defaults to English. Your manual choice takes priority.

<a id="keys"></a>

### Keyboard shortcuts and slash commands

| Action | Shortcut |
| --- | --- |
| Send / new line on desktop | Enter / Shift + Enter |
| New line / send on iPhone and iPad | Return / tap ↑ |
| All shortcuts | Ctrl + / · Mac ⌘ + / |
| Focus composer | Shift + Esc |
| Effort slider | Ctrl + Shift + M |
| Temporary chat | Ctrl + Shift + Y · Mac ⌘ + Shift + Y |
| Dictation joke | Ctrl + Shift + D |

Type `/` to browse commands. On desktop, use ↑ ↓ to select, Tab to complete, Enter to run and Esc to dismiss. On iPhone and iPad, tap a suggestion to run it. Try `/pro /fast Are you sure?`.

| Commands | Effect |
| --- | --- |
| `/instant` · `/high` · `/pro` · `/5.4` · `/o3` · `/mini` | Choose a mode |
| `/fast` · `/standard` | Set the pace |
| `/skip` · `/stop` | Skip the wait / stop the reply |
| `/new` · `/temp` | Start a regular / temporary chat |

Text after `/temp` opens as a temporary draft. You choose when to send it.

<a id="terminal"></a>

## Chat in the terminal

### Homebrew

Add this repository as a tap once, then install and run the terminal app.

```sh
brew tap j1mmyhuang/yesgpt https://github.com/J1mmyHuang/yesgpt.git
brew install j1mmyhuang/yesgpt/yesgpt
unlimited-tokens
```

Both `yesgpt` and `unlimited-tokens` open the same local chat. Type `/tokens` to check your balance.

To install by alias instead, run the same `brew tap` command above, then trust just the YesGPT formula and install the alias. On Homebrew versions without `brew trust`, skip the first line.

```sh
brew trust --formula j1mmyhuang/yesgpt/yesgpt
brew install unlimited-tokens
```

### From source

Run from the project root with Node.js 24. The terminal shares the web app’s reply engine and keeps the conversation in memory until you exit.

```sh
node cli/yesgpt.mjs
node cli/yesgpt.mjs --pro --stats 'Meetings save time.'
echo 'Meetings waste time.' | node cli/yesgpt.mjs
```

Click an example, press Enter to send, then Tab to take the other side. Click to change modes or send a message. Scroll with the wheel or PgUp/PgDn. Use `--no-mouse` for native text selection.

| Action | Keys |
| --- | --- |
| Browse commands | Type `/`, use ↑ ↓ to select, Tab to complete or Enter to run |
| Recall messages or add a line | ↑ ↓ for history, Ctrl+J for a line break |
| Skip the wait or stop a reply | Tab to skip, Esc to stop |
| Start over or exit | Ctrl+N for a new chat, Ctrl+D to exit |

After installation, `yesgpt` and `unlimited-tokens` use the same entry point. Pass a prompt or pipe text to get one reply immediately. `--stats` writes the fictional token balance to stderr. Use `/lang` to switch the interface language. Replies follow the prompt language.

<a id="privacy"></a>

## Privacy

| Data | Where it goes |
| --- | --- |
| Regular chats | IndexedDB in this browser, synchronized between same-origin tabs |
| Preferences and regular drafts | Preferences in localStorage, regular drafts in sessionStorage |
| Temporary chats | Kept in memory only, outside history, search and JSON exports. Cleared when you end or switch chats, reload or leave the page. |
| Exports | JSON from Settings or a local PNG preview of up to two turns |

Replies are generated locally. Hosting providers may receive ordinary web requests when the site loads. On shared devices, clear saved chats in Settings. If a storage warning appears, export anything important before leaving. Review screenshots and downloads before sharing.

## Inspiration & credits

- Daniel Litt’s [Claudn’t](https://www.daniellitt.com/research-preview/) and the [Hacker News discussion](https://news.ycombinator.com/item?id=50972693) inspired the premise. Claudn’t finds a reason to refuse. YesGPT finds a reason to agree.
- The [ChatGPT web app](https://chatgpt.com/) was the visual and interaction reference for the sidebar, composer, effort slider, keyboard hints and mobile layout.
- YesGPT is an independent parody. These references imply no sponsorship or endorsement.

<a id="disclaimer"></a>

## The Department of Plausible Deniability

> [!WARNING]
> **I wrote the part that says “you’re right.” For the part where we find out whether you are, please consult someone capable of disagreeing with you.**

1. When YesGPT says “I agree,” the word “I” refers to the particular instance of “I” on your screen at that moment. It has no authority to speak for the author, the contributors, the host or the version of itself that has just read your next message.
2. It agrees that meetings save time. It agrees that meetings waste time. If you have worked out how both can be true, congratulations. You have performed the most sophisticated reasoning in this project. You get full credit. I had nothing to do with it.
3. After twelve seconds of deep thought, we can independently confirm that twelve seconds have passed. All three members of the expert panel share a browser tab. For a second opinion, try a second person.
4. If it says it cancelled a meeting, sent an email or got your leave approved, check your calendar, outbox or leave balance. At nine tomorrow morning your boss can see your empty chair.
5. If someone asks who approved your plan, please quote the full attribution. “A website that agrees with everything I say.” Please leave me out of the group chat.
6. You are entitled to disagree with this disclaimer. I asked YesGPT to settle the matter.

**It sides with you.**

### The actual disclaimer

YesGPT is for entertainment. Its models, reasoning displays, expert opinions and claims of completed work are fictional. Replies may be inaccurate or contradictory. They provide no fact-checking, professional advice, authorization or commitment to act. The app cannot operate your external accounts. Verify important decisions independently and seek qualified advice when appropriate. Its limited support rules cannot reliably identify emergencies.

You are responsible for your decisions about using, relying on, sharing or modifying the project and its output. To the extent permitted by applicable law, the software is provided as is, without warranties of accuracy, fitness, availability or data integrity. The authors and contributors disclaim liability for loss arising from use of, inability to use or reliance on the project or its output. Mandatory legal protections remain in effect. See [LICENSE](./LICENSE), sections 15–17.

<a id="development"></a>

## Development

Use Node.js 24 and npm, as in CI. Run these commands from the project root.

```bash
npm ci
npm run dev
```

Open the URL printed by Vite, usually [localhost:5173](http://localhost:5173/).

| Command | Purpose |
| --- | --- |
| `npm test` | Run engine and terminal tests |
| `npm run build` | Type-check and build the static site into `dist/` |
| `npm run preview` | Preview the production build |

[GitHub Actions](./.github/workflows/check.yml) checks the engine, builds the site and runs browser tests in Chrome, Firefox and WebKit. See [QA.md](./QA.md) for manual checks. Deploy the contents of `dist/` to a static host. The live site builds from `main` on Cloudflare Pages.

## License

[GNU Affero General Public License v3.0](./LICENSE). If you modify the program and let users interact with it over a network, offer those users access to the corresponding source as described in section 13.
