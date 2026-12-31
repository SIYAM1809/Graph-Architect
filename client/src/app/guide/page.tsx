import Link from 'next/link';
import Navbar from '../../components/Navbar';
import Footer from '../../components/Footer';
export const metadata = { title: 'Guide & support | Graph Architect' };
const topics = {
  shop: 'Start with the shop',
  copilot: 'Draft with Copilot',
  build: 'Run a prototype',
  teams: 'Shared workspaces',
  data: 'Data & AI',
  help: 'Troubleshooting',
};
export default function Guide() {
  return (
    <div className="site manual">
      <Navbar />
      <main className="wrap handbook">
        <aside>
          <div className="mono">Field guide</div>
          {Object.entries(topics).map(([id, title]) => (
            <a key={id} href={'#' + id}>
              {title}
            </a>
          ))}
        </aside>
        <article>
          <h1>
            From diagram <br />
            <em>to prototype.</em>
          </h1>
          <p>
            Follow a request, take a service offline and test the result
            locally. The sample works without a login or model key.
          </p>
          <Link className="action primary" href="/demo">
            Open sample ↗
          </Link>
          <h2 id="shop">{topics.shop}</h2>
          <ol>
            <li>
              Choose <b>Review impact</b> in the sample editor. Select Orders.
              Checkout and Inventory both call it. Storefront depends on both
              and is counted once.
            </li>
            <li>
              Switch to Inventory. Only Storefront is upstream. Use the
              dependency paths to decide which fallbacks to test.
            </li>
            <li>
              Add a service from Components. Drag from its bottom port to a
              dependency’s top port. Use <b>Simulate Flow</b> to check
              direction. This animates calls without executing your code.
            </li>
          </ol>
          <p>
            Reloading resets the sample. Choose <b>Export</b> before leaving to
            keep a ZIP of your diagram, review and snippets.
          </p>
          <p>
            <Link href="/design">Start designing</Link> to try Food delivery.
            Preview the template and add it to your canvas. Choose Present and
            simulate a Deliveries outage. Save a baseline, exit and add a cache
            with Copilot. Reopen Present to compare both designs at example
            rates. The baseline lasts until you leave or reload the canvas.
            Advanced code is optional.
          </p>
          <h2 id="copilot">{topics.copilot}</h2>
          <p>
            Open Copilot and select <b>Offline templates only</b>. Try “Add a
            Redis cache” on the shop. Choose <b>Preview design</b> and inspect
            the dependency and risk. Only <b>Add to canvas</b> applies a
            proposal.
          </p>
          <p>
            Offline templates match keywords. For custom prompts, connect a
            local Ollama model. Check the provider shown on the result in case
            Copilot used a template instead.
          </p>
          <h2 id="build">{topics.build}</h2>
          <p>
            In Review impact, replace the example rates under <b>Budget</b>.
            Open <b>Build</b> to edit database fields and download your local
            prototype. You can also{' '}
            <Link href="/#prototype">download the example shop</Link>.
          </p>
          <p>
            Extract the ZIP into a fresh folder. With Node.js 24 installed, open
            a terminal in that folder and run
          </p>
          <pre>node server.mjs</pre>
          <p>
            In a second terminal in the same folder, run{' '}
            <code>node check-c1.mjs</code> to check the first component and its
            direct dependencies.
          </p>
          <p>
            Visit <code>http://127.0.0.1:8787/</code> to list the routes. Use
            the included README for a sample record and an outage test. Keep the
            server local and use sample data. It has no authentication or
            production business logic.
          </p>
          <h2 id="teams">{topics.teams}</h2>
          <p>
            Open <Link href="/workspace">Workspace</Link> and sign in with a
            provider configured by your host. Create a private project, then
            invite viewers or editors. Owners can manage access and restore
            saved versions. Use the same sign-in provider each time.
          </p>
          <p>
            Hosting a team? Set up the account API, database, WebSocket server
            and OAuth callbacks using the{' '}
            <a href="https://github.com/SIYAM1809/Graph-Architect#accounts-and-shared-canvases">
              deployment instructions ↗
            </a>
            .
          </p>
          <h2 id="data">{topics.data}</h2>
          <p>
            Theme preferences and bookmarks stay in your browser profile. Shared
            projects and revisions are stored by the workspace server. Removing
            a bookmark only removes the link in this browser.
          </p>
          <p>
            Offline templates run in your browser. Local generation sends
            context to Ollama on your device. Optional cloud fallback can send
            prompts, component names, connections and a pending draft to
            configured providers. Copilot excludes node code. Keep secrets out
            of names and prompts.
          </p>
          <h2 id="help">{topics.help}</h2>
          <p>
            <b>Sign-in unavailable?</b> The account service or login provider
            may be missing. Check with your host, or use the{' '}
            <Link href="/demo">temporary sample</Link>.
          </p>
          <p>
            <b>Proposal out of date?</b> If the canvas changed during review,
            generate a new preview. For model errors, try the offline template
            first.
          </p>
          <p>
            <b>Still stuck?</b> Include your browser, reproduction steps and
            expected result in a{' '}
            <a href="https://github.com/SIYAM1809/Graph-Architect/issues">
              GitHub issue ↗
            </a>
            . Omit tokens, invite links, private diagrams and code.
          </p>
        </article>
      </main>
      <Footer />
    </div>
  );
}
