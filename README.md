# ByteBridge

A collaborative desktop code editor for debugging together, built with Electron. Share a project, edit in real time, track the problem, and get an AI catch-up when you need it.

## What you can do

- **Files:** share a folder, browse files, and edit together. Files load as they are opened; the folder host saves changes explicitly with **Save to project**.
- **Problem:** share the issue, expected behavior, logs, and snippets. Track attempts, mark the problem solved, or reopen it later.
- **Checkpoints:** capture loaded shared code, open snapshots in read-only editor tabs, compare versions, and export history as Markdown.
- **Catch me up:** generate a short summary and suggested next steps from session context, with links to the evidence used.
- **Saved sessions:** search and resume rooms, with separate profiles for different identities.

## Get started

Requires Node.js 22 and npm. Installation rebuilds native terminal dependencies for Electron; building them from source requires the platform’s C++ build tools.

```sh
npm ci
cp .env.example .env
npm run server
```

In another terminal, build and launch the desktop app:

```sh
npm run build
npm run dev
```

Choose **New room**, enter a display name, and share the invitation. Collaborators join through **Join room**. No account or server key is needed. Room ownership and saved sessions stay on the app profile where you created or joined them; keep that profile to return later.

For two local windows, run these in separate terminals:

```sh
npm run dev -- --profile alice
npm run dev -- --profile bob
```

Each profile keeps its own saved rooms and settings.

## Working together

Open **Files → Share project…** and choose a folder or subfolder. The host must stay online to load unopened files. Shared edits stay in room buffers until the host saves them to disk. Shared folders reconnect automatically when you return to the same room and profile. Folder locations stay on your device. Use **Locate folder…** if a folder moved or access failed; **Stop hosting** or removing the project forgets its saved access. Projects shared before automatic reconnection was added need one manual reconnect.

When loaded files in a project you host change on disk, **Files** shows a change count and review actions. This works with external editors and coding tools such as Codex or Claude Code. Open **Disk ↔ Room** to review each file before bringing its changes into the shared session. New files are not imported automatically, and unavailable files keep their shared content. **Keep disk version** automatically checkpoints the previous shared file under **Problem → History & checkpoints**; exporting a copy is optional. Checkpoints capture loaded shared buffers, not the entire project.

Use **Problem → Edit problem** to describe the issue and add supporting details, then **Save & share problem**. Save checkpoints as you investigate and mark the problem solved when finished.

Choose sharing scope carefully: file names and requested contents become available to the room. Ignore rules exclude common sensitive and generated files, but are not a secret scanner. Stopping hosting or removing a shared project does not erase earlier copies or checkpoints; removing a project leaves disk files intact.

## Local terminal

Click **Terminal** in the bottom bar or press **Ctrl + Backtick** to open a shell in a project you host. You can also use **Open terminal** in Commands. Run your preferred installed coding tool (such as `codex` or `claude`), using its own sign-in and model settings. Save or review existing shared changes before opening the shell.

The terminal is private to your window and runs with your normal local permissions. Closing the panel, leaving the room, or stopping hosting ends the shell. Choose **Review changes** to bring disk edits into the room. New files must be opened separately.

## Optional AI catch-up

Set these values in the collaboration server's `.env`, then restart `npm run server`:

```dotenv
AI_ENABLED=1
OPENROUTER_API_KEY=<your OpenRouter API key>
OPENROUTER_MODEL=google/gemini-2.5-flash-lite
```

Open **Problem → Catch me up** for **At a glance** and **Try next**. Additional details and source references can be expanded. **Refresh catch-up** generates an updated summary; results remain local to the current window and are not saved to shared history.

Generating a catch-up sends shared Problem details, recent history, snippets, and loaded code to OpenRouter and its serving provider. Keep the API key on the server. Request limits are configurable in `.env.example`; set an OpenRouter key spending limit to control costs. AI is optional and disabled by default.

## Shortcuts

| Action                               | Shortcut             |
| ------------------------------------ | -------------------- |
| Commands                             | Command/Ctrl+Shift+P |
| Find a file                          | Command/Ctrl+P       |
| Save to project                      | Command/Ctrl+S       |
| Add selected code to a Problem draft | Command/Ctrl+Shift+A |

## Server deployment

For Cloudflare hosting, follow the [server deployment guide](cloudflare/README.md). It covers Cloudflare setup, secrets, deployment, and connecting the desktop app.

## Development

- `npm run watch` — rebuild renderer/preload changes; reload the app manually.
- `npm run build` — rebuild the full app for development.
- `npm run dist` — build the production app and package it for distribution.
- `npm run typecheck` — check app TypeScript types.
- `npm test` — run automated tests.
- `npm run test:desktop` — exercise Electron collaboration workflows.

Configure appearance, shortcuts, and workspace limits in [app-config.ts](src/renderer/app-config.ts). Server settings are listed in [.env.example](.env.example).
