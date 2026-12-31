'use client';
import { useState } from 'react';
import { Download } from 'lucide-react';
import {
  budget,
  exampleRates,
  topology,
  failures,
  schema,
} from '../utils/analysis';
import { sampleGraph } from '../utils/shop';

const parts = topology(sampleGraph());
const impact = failures(parts);
export default function Handoff() {
  const [trafficGB, setTraffic] = useState(exampleRates.trafficGB);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(false);
  const quote = budget(parts, { ...exampleRates, trafficGB });
  async function download() {
    setBusy(true);
    setError(false);
    try {
      const [{ starterFiles }, { default: Zip }, { saveAs }] =
        await Promise.all([
          import('../utils/starter'),
          import('jszip'),
          import('file-saver'),
        ]);
      const zip = new Zip();
      const files = starterFiles(parts, schema(parts, {}), quote, impact);
      for (const [name, contents] of Object.entries(files))
        zip.file(name, contents);
      saveAs(await zip.generateAsync({ type: 'blob' }), 'shop-prototype.zip');
    } catch {
      setError(true);
    } finally {
      setBusy(false);
    }
  }
  return (
    <section className="handoff" id="prototype">
      <div className="ledger">
        <div className="mono">Shop / Monthly estimate · USD</div>
        <output htmlFor="traffic">${quote.total.toFixed(2)}</output>
        <div className="cost-strip" aria-hidden>
          {[...quote.rows.map((row) => row.cost), quote.transfer].map(
            (cost, i) => (
              <i key={i} style={{ flex: cost }} />
            ),
          )}
        </div>
        <dl>
          {quote.rows.map((row, i) => (
            <div key={row.type}>
              <dt>
                {parts[i].name} <small>{row.type}</small>
              </dt>
              <dd>${row.cost.toFixed(2)}</dd>
            </div>
          ))}
          <div>
            <dt>
              Transfer <small>${exampleRates.perGB.toFixed(2)} / GB</small>
            </dt>
            <dd>${quote.transfer.toFixed(2)}</dd>
          </div>
        </dl>
        <label htmlFor="traffic">
          Monthly transfer <b>{trafficGB} GB</b>
        </label>
        <input
          type="range"
          min={0}
          max={1000}
          step={10}
          id="traffic"
          value={trafficGB}
          disabled={busy}
          onChange={(e) => setTraffic(Number(e.target.value))}
        />
        <small>
          Illustrative rates. Change unit costs in the editor under Budget.
        </small>
      </div>
      <div>
        <div className="mono">03 / Prototype</div>
        <h2>
          Take the shop
          <br />
          <em>for a test run.</em>
        </h2>
        <p>
          Adjust monthly traffic, then download the sample with your estimate, a
          dependency report and a working SQLite database schema.
        </p>
        <button onClick={download} disabled={busy}>
          <Download size={17} />
          {busy ? 'Preparing ZIP…' : 'Download sample ZIP'}
        </button>
        {error && (
          <p role="alert">
            Download failed. Please retry or use Build in the sample.
          </p>
        )}
        <p className="note">
          Unzip and run <code>node server.mjs</code> with Node.js 24. Use sample
          data locally. The prototype has no authentication.
        </p>
      </div>
    </section>
  );
}
