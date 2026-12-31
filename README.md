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

From client, run `node --test test/review.test.mjs`, `npm run lint` and `npm run build`. For a collaboration smoke test, open a new canvas in two tabs, add three nodes in succession, connect them and verify both tabs agree. Reload after the snapshot interval.
