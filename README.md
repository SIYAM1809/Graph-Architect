# Graph Architect

Draw a system together, trace the impact of a failed service and hand off the diagram with its code snippets.

## Try the sample

Use Node.js 24 and run these commands from the repository root.

```sh
cd client
npm ci
npm run dev
```

Open [the demo](http://localhost:3000/demo). No database, account or AI key is needed. Changes in this workspace reset on reload.

1. Choose **Review impact**. With Orders unavailable, Checkout and Inventory depend on it directly. Storefront depends on both and appears once.
2. Switch to Inventory to see how the affected list changes. Arrows mean caller → dependency. The review checks reachability, isolated nodes, self-calls and shared dependencies. It cannot predict actual downtime.
3. Double-click a component to edit code. **Simulate Flow** animates connections without running code.
4. Download a text review for the selected outage, or **Export** a ZIP with diagram.json, general design checks and individual snippets. Treat shared snippets as untrusted input. The ZIP is a handoff, not a compiled app.

## Workspace and editor

Open **Workspace** to create a canvas or paste a shared link from this same site. Choose **Bookmark** in a shared canvas to save a named link on this browser. Removing a bookmark leaves server data unchanged. Bookmarks are visible to anyone using this browser profile.

Drag a component from the palette onto the canvas or tap it to add one. On small screens, scroll the palette sideways for the web app and online shop templates. These shortcuts open an offline Copilot draft. Use the sun or moon button to change the editor theme. The demo is temporary and has no share or bookmark controls.

## Architecture Copilot

Open **Copilot** on the demo or a shared canvas. For a first run without credentials, select **Offline templates only**, choose **Add a Redis cache**, then **Preview design**. Inspect the links and risk before choosing **Add to canvas**. Use **Review impact** to explore the new dependency.

- Offline templates match keywords for a shop, three-tier web app, cache or task queue. Cache and queue templates use the first API or server on the canvas. These preset designs replace a pending proposal and do not interpret custom requirements.
- Local mode tries Ollama on the browser device, then a matching preset. Use an installed local model. Enter follow-up instructions to revise a model draft before adding it. The previous draft and current topology provide context. There is no stored chat history.
- Cloud fallback is opt-in. It tries Ollama, Groq, Gemini and finally a matching template, stopping at the first valid plan. A missing key, timeout, invalid graph or upstream error can trigger fallback. Check the provider shown on the preview. Hosted calls may incur charges.
- Applying adds up to 16 components and 40 links in one revision. Existing components and snippets are preserved. The preview shows the proposed components and connections before insertion. Approving a shared change requires the updated Socket.IO server. If the canvas changes, generate a fresh draft.

### Optional cloud setup for a trusted team

Configure the Next.js server in `client/.env.local` and restart it. Set `COPILOT_ACCESS_TOKEN` to a long random value (at least 24 characters). Set `GROQ_API_KEY` or `GEMINI_API_KEY`, or both. Optional model overrides are `GROQ_MODEL` and `GEMINI_MODEL`. Never prefix these variables with `NEXT_PUBLIC_` or commit them.

In cloud mode enter the workspace access token only. The browser sends it to the Next.js route, never to Ollama or a model provider. The route uses server-side provider keys. Treat the token as access to the configured providers’ budgets. Configure provider quotas and use HTTPS. Keep cloud mode disabled for a public demo until you have per-user authorization and rate limits.

Requests include the prompt, component names, link references and any pending draft. They omit node code. Keep private data out of prompts and component names. Check proposed technologies and capacity assumptions before implementation.

## Shared canvases

Run MongoDB locally. In a second terminal, from the repository root, run these commands.

```sh
cd server
npm ci
# Set MONGODB_URI in server/.env, for example mongodb://127.0.0.1:27017/graph_architect
npm start
```

Open [the homepage](http://localhost:3000) and start a canvas. Share its URL only with trusted collaborators. Anyone who knows the URL can read and edit, and shared content is stored on the server. Avoid confidential data and credentials. Set NEXT_PUBLIC_SOCKET_URL in client/.env.local for a different Socket.IO endpoint. Use HTTPS outside localhost.

The backend defaults to port 5000. Snapshots are debounced using CANVAS_PERSIST_DEBOUNCE_MS and CANVAS_PERSIST_MAX_WAIT_MS. Connected means a live session, not a durable save. Conflicting edits trigger a server snapshot refresh and may require re-entry. Use a single server process. REDIS_URL enables event forwarding only, with revisions still held in process memory.

## Optional local AI

Start Ollama on the browser device with a local model installed, such as qwen2.5:3b. In Review impact, expand Optional AI failure tests and enter the installed model name. Clicking Suggest failure tests sends the text report to http://127.0.0.1:11434/api/generate. Names and connections are included, node code is excluded. Use a local model and a trusted browser origin. Browser or origin restrictions may block the call. The review works independently of Ollama.

## Verification

From the repository root run `node --test client/test/*.mjs server/test/*.js`. From client, run `npm run lint` and `npm run build`. For a collaboration smoke test, open a new canvas in two tabs, add three nodes in succession, connect them and verify both tabs agree. Reload after the snapshot interval.
