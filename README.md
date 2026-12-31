# Graph Architect

Draw a system together, trace the impact of a failed service and hand off the diagram with its code snippets.

## Present a design without writing code

Choose **Start designing** at `/design` for a temporary canvas. Try **Food delivery → Preview design → Add to canvas**. Use **Quick tour** for help. In **Present**, simulate a Deliveries outage, then save a baseline. Exit and add a Redis cache with Copilot. Reopen **Present** to compare the two snapshots using example rates. Closing or reloading the canvas clears the baseline. A simulation follows the drawn links and does not monitor production services.

The built-in summary works offline. **Explain with local AI** optionally sends component names, types and links to Ollama on this device. Under **Review impact → Build**, download the local prototype. Start its server, then run `node check-c1.mjs` in another terminal to check the first component and its dependencies.

## Try the sample

Use Node.js 24 and run these commands from the repository root.

```sh
cd client
npm ci
npm run dev
```

Start on [the homepage](http://localhost:3000). Use the sun or moon to switch between the dark studio and light drafting table. The workspace and canvas share this preference in the same browser. Move the pointer across the shop to tilt the view, or choose **Explode** to separate the layers.

Scroll down or choose **Scroll to explore** to bring the project introduction over the diagram. **Back to simulation** returns to the same shop state. Short screens and reduced-motion users get a stacked layout.

Moving pulses show the direction of calls in the sample shop. Choose **Cut Orders** to trace potential failures in reverse or select any component. **Restore** resets the simulation. Pause motion with the diagram control or enable reduced motion on your device. The illustration uses sample data and does not monitor live traffic.

Scroll down to compare the **Online shop** and **Web app** proposals. The preview runs the same offline templates used in the editor. It makes no model requests and leaves your canvas untouched.

Choose **Explore → Budget & prototype** to change the sample’s monthly traffic and download a local ZIP with that estimate. The shop uses the same four services as the editor demo. See the [guide](http://localhost:3000/guide) for prototype setup, workspace access and Copilot data flows.

Open [the demo](http://localhost:3000/demo). No database, account or AI key is needed. Changes in this workspace reset on reload.

1. Choose **Review impact**. With Orders unavailable, Checkout and Inventory depend on it directly. Storefront depends on both and appears once.
2. Switch to Inventory to see how the affected list changes. Arrows mean caller → dependency. The review checks reachability, isolated nodes, self-calls and shared dependencies. It cannot predict actual downtime.
3. Enable **Advanced code** and double-click a component to attach optional code. **Simulate Flow** animates connections without running code.
4. Download a text review for the selected outage, or **Export** a ZIP with diagram.json, general design checks and individual snippets. Treat shared snippets as untrusted input. The ZIP also includes a local prototype in `prototype/` with default rates and fields.

## Architecture review

Open **Review impact** to explore the diagram. Download your custom prototype before closing the review or changing the diagram. The review inputs are temporary.

- **Impact** ranks single-component outages by how many callers they affect. Follow the dependency paths to see why a caller appears.
- **Budget** estimates a monthly total in USD. Replace the illustrative rates with your own costs for components, data transfer and fixed expenses. The app does not fetch provider prices.
- **AI review** optionally runs three sequential calls to one local Ollama model. Two reviewers examine reliability and data flow, then a lead compares their findings. Check their suggestions before acting on them.
- **Activity** keeps the latest 100 model attempts in tab memory without prompts. The count and 95th percentile latency exclude cancellations. Acceptance measures response format checks, not factual accuracy.
- **Build** lets you customize each database table, preview the SQLite schema and select **Download prototype**. This ZIP includes architecture notes, your budget, completed reviewer findings, topology, SQL and a Node.js server. It excludes canvas snippets.

Extract the Build ZIP and run `node server.mjs` from the extracted folder with Node.js 24. Visit [the local server](http://127.0.0.1:8787/) to find component IDs and record routes. To simulate an outage, restart with the `DOWN` environment variable set to a component ID. On PowerShell, for example, run the following commands if your database is c4.

```powershell
$env:DOWN = "c4"
node server.mjs
```

Callers that require c4 should return HTTP 503. After stopping the server, run `Remove-Item Env:DOWN` to clear the simulation. Keep this unauthenticated prototype on your own machine and use sample data. It demonstrates dependency checks and SQLite reads and writes. You still need to implement your business logic and access controls.

## Workspace and editor

Open **Workspace** to create a canvas or paste a shared link from this same site. Signed-in users can search project titles and filter by owner, editor or viewer. Choose **Bookmark** in a shared canvas to save a named link on this browser. Removing a bookmark leaves server data unchanged. Bookmarks are visible to anyone using this browser profile.

Drag a component from the palette onto the canvas or tap it to add one. On small screens, scroll the palette sideways for the web app and online shop templates. These shortcuts open an offline Copilot draft. Use the sun or moon button to change the editor theme. The demo is temporary and has no share or bookmark controls.

## Architecture Copilot

Open **Copilot** on the demo or a shared canvas. For a first run without credentials, select **Offline templates only**, choose **Add a Redis cache**, then **Preview design**. Inspect the links and risk before choosing **Add to canvas**. Use **Review impact** to explore the new dependency.

- Offline templates match keywords for food delivery, booking, a shop, three-tier web app, cache or task queue. Cache and queue templates use the first API or server on the canvas. These preset designs replace a pending proposal and do not interpret custom requirements.
- Local mode tries Ollama on the browser device, then a matching preset. Use an installed local model. Enter follow-up instructions to revise a model draft before adding it. The previous draft and current topology provide context. There is no stored chat history.
- Cloud fallback is opt-in. It tries Ollama, Groq, Gemini and finally a matching template, stopping at the first valid plan. A missing key, timeout, invalid graph or upstream error can trigger fallback. Check the provider shown on the preview. Hosted calls may incur charges.
- Applying adds up to 16 components and 40 links in one revision. Existing components and snippets are preserved. The preview shows the proposed components and connections before insertion. Approving a shared change requires the updated Socket.IO server. If the canvas changes, generate a fresh draft.

### Optional cloud setup for a trusted team

Configure the Next.js server in `client/.env.local` and restart it. Set `COPILOT_ACCESS_TOKEN` to a long random value (at least 24 characters). Set `GROQ_API_KEY` or `GEMINI_API_KEY`, or both. Optional model overrides are `GROQ_MODEL` and `GEMINI_MODEL`. Never prefix these variables with `NEXT_PUBLIC_` or commit them.

In cloud mode enter the workspace access token only. The browser sends it to the Next.js route, never to Ollama or a model provider. The route uses server-side provider keys. Treat the token as access to the configured providers’ budgets. Configure provider quotas and use HTTPS. Keep cloud mode disabled for a public demo until you have per-user authorization and rate limits.

Requests include the prompt, component names, link references and any pending draft. They omit node code. Keep private data out of prompts and component names. Check proposed technologies and capacity assumptions before implementation.

## Accounts and shared canvases

Run MongoDB, use Node 24 and install dependencies in both client and server. Copy `server/.env.example` to `server/.env`. The sample works without any provider keys. Project creation requires at least one configured provider.

1. Create a web client in [Google Cloud](https://console.cloud.google.com/auth/clients) or an [OAuth app on GitHub](https://github.com/settings/developers). Register the exact callback for the provider you choose.
2. Enter the matching client ID and secret in the server environment only. Never put them in source control or the browser. Google and GitHub identities remain separate, even with the same email.
3. Start the API with `npm start` from server and the web app with `npm run dev` from client. Open [Workspace](http://localhost:3000/workspace), sign in and create a project. Use localhost consistently across the browser, provider and environment settings.

| Provider | Local callback | Server variables |
|---|---|---|
| Google | `http://localhost:3000/account/google/callback` | `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` |
| GitHub | `http://localhost:3000/account/github/callback` | `GITHUB_CLIENT_ID`, `GITHUB_CLIENT_SECRET` |

### Vercel and Render setup

Register the deployed frontend as the OAuth return host. Use separate registrations for local development and production. Use these exact production callbacks for the current Vercel domain.

| Provider | Application type | Authorized callback |
|---|---|---|
| GitHub | OAuth app | `https://graph-architect.vercel.app/account/github/callback` |
| Google | Web application | `https://graph-architect.vercel.app/account/google/callback` |

1. On Render, set `CLIENT_ORIGIN=https://graph-architect.vercel.app`, `API_ORIGIN` to the public HTTPS service origin and `NODE_ENV=production`. Keep `MONGODB_URI` and both pairs of provider credentials on Render only. Use the public service URL, not a dashboard link. Omit trailing slashes.
2. Set `NEXT_PUBLIC_SOCKET_URL` on Vercel to the same public service origin as `API_ORIGIN`. Build from `client`. Deploy the server before the frontend. Avoid preview domains for production login.
3. Open `/workspace` and confirm both providers appear. Use a test account allowed by the Google consent configuration. Sign in, create a private project and reload. In another profile, sign in with the other provider and accept an editor invite. Edit from both browsers, reload, then sign out and confirm private access ends.

The Next.js account route forwards only the application cookies to the configured API. The browser keeps its seven-day HttpOnly session on the frontend host. Socket.IO connects directly to the API with a single-use ticket scoped to one canvas and valid for 30 seconds. Reconnection obtains a new ticket. A ticket does not grant project membership. The server rechecks the underlying session and project role on writes. Existing direct API clients can still use the same-site cookie flow.

### Access and history

- **Owners** open Manage project in the canvas toolbar to change visibility, invite people, manage roles and save or restore checkpoints. The last ten checkpoints are kept, including automatic pre-restore backups. Restores preserve current permissions.
- **Editors** can change components, code and links and approve Copilot drafts. **Viewers** can inspect and export code. Do not store credentials in any diagram.
- New projects are private. Making a project public grants anyone with its URL viewer access. Removing a collaborator from a public project leaves public viewing available. Return to private to remove that access.
- Copy invitation links only to intended recipients. The first signed-in recipient to accept a link gets the specified role. Each link expires after 24 hours, works once and can be revoked before use. Sign in on the same tab to retain a pending invitation. Use the ordinary Share button for links that do not grant membership.
- **Legacy canvases without an owner retain their existing link-based editing behavior.** They are labeled legacy. Opening an old link never assigns ownership. Back up existing data and verify ownership separately before migrating any legacy document to an account. Unknown canvas IDs no longer create projects.

Deploy the updated client and server together. Use one API process for this release. Membership changes, joins and edits are serialized per project in that process. MongoDB receives each accepted revision before the server broadcasts it. Redis event forwarding alone cannot coordinate multiple writers. The current edit limit is 800,000 serialized bytes per graph. Back up the database independently of checkpoints.

## Optional local AI

Start Ollama on the browser device with a local model installed, such as qwen2.5:3b. In Review impact, expand Optional AI failure tests and enter the installed model name. Clicking Suggest failure tests sends the text report to http://127.0.0.1:11434/api/generate. Names and connections are included, node code is excluded. Use a local model and a trusted browser origin. Browser or origin restrictions may block the call. The review works independently of Ollama.

## Deployment checks

- Build the Next.js frontend with the project root set to `client`. Use Node 24, `npm ci` and `npm run build`. Confirm the public API origin is set before building. Test the landing page and sample without signing in.
- For shared projects, deploy `server` separately with `npm ci` and `npm start`, using the origins and credentials above. Confirm the host supports WebSocket connections and the production callbacks are registered.
- Check `/api/health` on the API host for process availability. To check database connectivity and permissions, create a private test project, reload it and confirm a signed-out browser cannot open it. Test an invitation in a second account before sharing with users.

## Verification

From the repository root run `node --test client/test/*.mjs server/test/*.js`. From client, run `npm run lint` and `npm run build`. For a collaboration smoke test, open a new canvas in two tabs, add three nodes in succession, connect them and verify both tabs agree. Reload to check persistence. For the MongoDB integration test, set `TEST_MONGO_URI` to an isolated local test instance before running the suite. It creates and removes a randomly named test database. Without that setting the integration test is skipped.
