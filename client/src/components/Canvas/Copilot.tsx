import { useRef, useState } from 'react';
import { Sparkles } from 'lucide-react';
import useCanvasStore from '../../store/useCanvasStore';
import {
  context,
  materialize,
  starter as matchTemplate,
} from '../../utils/plan';
import { propose } from '../../utils/copilot';

type Preview = Awaited<ReturnType<typeof propose>> & {
  base: string;
  request: string;
  names: string[];
};
export default function Copilot({
  paused,
  trigger,
  starter,
}: {
  paused: boolean;
  trigger: React.RefObject<HTMLButtonElement | null>;
  starter: React.RefObject<string>;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const abort = useRef<AbortController | null>(null);
  const [custom, setRequest] = useState<string | null>(null);
  const request = custom ?? '';
  const [choice, setMode] = useState('');
  const mode = choice || 'local';
  const [model, setModel] = useState('qwen2.5:3b');
  const [token, setToken] = useState('');
  const [preview, setPreview] = useState<Preview>();
  const [refining, refine] = useState(false);
  const [busy, setBusy] = useState('');
  const [error, setError] = useState('');
  const graph = useCanvasStore();
  const snapshot = () => JSON.stringify(context(useCanvasStore.getState()));
  const stale = !!preview && preview.base !== snapshot();
  async function generate() {
    const controller = new AbortController();
    abort.current = controller;
    setBusy('Preparing proposal…');
    setError('');
    const base = snapshot();
    try {
      const result = await propose(
        graph,
        request,
        stale ? undefined : preview?.plan,
        mode,
        token,
        model,
        controller.signal,
      );
      if (controller.signal.aborted) return;
      refine(false);
      setPreview({
        ...result,
        base,
        request,
        names: context(graph).existing.map((n) => n.name),
      });
      setRequest('');
    } catch (e) {
      if (!controller.signal.aborted)
        setError(e instanceof Error ? e.message : 'Generation failed');
    } finally {
      if (abort.current === controller) setBusy('');
    }
  }
  function apply() {
    if (!preview || stale || paused || busy) return;
    const additions = materialize(preview.plan, useCanvasStore.getState());
    setBusy('Applying…');
    window.dispatchEvent(
      new CustomEvent('apply-plan', {
        detail: {
          ...additions,
          done: (ok: boolean) => {
            setBusy('');
            if (ok) dialog.current?.close();
            else
              setError(
                'Update not confirmed. Check the canvas and server version before trying again.',
              );
          },
        },
      }),
    );
  }
  const name = (id: string) =>
    id.startsWith('e')
      ? preview?.names[Number(id.slice(1))]
      : preview?.plan.components[Number(id.slice(1))].name;
  const field =
    'w-full rounded-lg border border-slate-700 bg-slate-950 p-3 text-slate-100';
  return (
    <>
      <button
        ref={trigger}
        disabled={paused}
        className="flex gap-2 items-center rounded-xl bg-indigo-500 px-4 py-2 font-semibold text-sm text-white disabled:opacity-40"
        onClick={() => {
          const seed = starter.current;
          setRequest(seed);
          const plan = seed && matchTemplate(seed, graph);
          if (plan) {
            setMode('offline');
            setRequest('');
            setPreview({
              plan,
              provider: 'Offline template',
              failed: [],
              request: seed,
              base: snapshot(),
              names: context(graph).existing.map((n) => n.name),
            });
          }
          dialog.current?.showModal();
        }}
      >
        <Sparkles size={16} />
        Copilot
      </button>
      <dialog
        ref={dialog}
        aria-label="Architecture Copilot"
        className="m-auto w-[min(94vw,44rem)] max-h-[90dvh] rounded-2xl border border-slate-700 bg-slate-900 p-6 text-sm text-slate-200 backdrop:bg-slate-950/80"
        onCancel={(e) => {
          if (busy === 'Applying…') e.preventDefault();
        }}
        onClose={() => {
          abort.current?.abort();
          setBusy('');
          refine(false);
          setToken('');
          setMode('');

          setPreview(undefined);
          setRequest(null);
          setError('');
        }}
      >
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-xl font-bold">Architecture Copilot</h2>
          <button
            disabled={busy === 'Applying…'}
            onClick={() => dialog.current?.close()}
          >
            Close ✕
          </button>
        </div>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!busy && request.trim()) generate();
          }}
          className="space-y-3"
          hidden={!!preview && !refining}
        >
          <textarea
            aria-label="Design request"
            required
            maxLength={1800}
            rows={3}
            disabled={!!busy}
            className={field}
            value={request}
            onChange={(e) => setRequest(e.target.value)}
            placeholder={
              preview
                ? 'Refine this proposal before adding it…'
                : 'Describe a system or add a dependency to this canvas…'
            }
          />
          <div className="flex flex-wrap gap-2">
            {[
              'Online shop with live order tracking',
              'Three-tier web app',
              'Food delivery',
              'Appointment booking',
              ...(graph.nodes.some((n) =>
                ['API', 'Server'].includes(n.data.label),
              )
                ? ['Add a Redis cache', 'Add a task queue']
                : []),
            ].map((example) => (
              <button
                className="text-xs text-teal-200 bg-teal-950 rounded-lg px-3 py-2"
                key={example}
                disabled={!!busy}
                type="button"
                onClick={() => setRequest(example)}
              >
                {example}
              </button>
            ))}
          </div>
          <select
            className={field}
            disabled={!!busy}
            aria-label="Generation mode"
            value={mode}
            onChange={(e) => setMode(e.target.value)}
          >
            <option value="local">Local Ollama → offline templates</option>
            <option value="offline">Offline templates only</option>
            <option value="cloud">
              Allow cloud fallback · Ollama → Groq → Gemini → templates
            </option>
          </select>
          {mode !== 'offline' && (
            <label className="block">
              Installed Ollama model
              <input
                className={field}
                aria-label="Local model"
                disabled={!!busy}
                required
                value={model}
                onChange={(e) => setModel(e.target.value)}
              />
            </label>
          )}
          {mode === 'cloud' && (
            <>
              <p className="text-amber-200">
                If local generation fails, the app can send your prompt,
                component names, connections and pending proposal to configured
                providers. API charges may apply. Node code is excluded.
              </p>
              <input
                className={field}
                type="password"
                autoComplete="off"
                placeholder="Workspace Copilot access token"
                required
                minLength={24}
                disabled={!!busy}
                value={token}
                onChange={(e) => setToken(e.target.value)}
              />
            </>
          )}
          <p className="text-xs text-slate-400">
            Templates use preset designs and replace the pending draft. Existing
            canvas content stays intact.
          </p>
          <button
            type="submit"
            disabled={!!busy || !request.trim()}
            className="rounded-lg bg-indigo-500 px-4 py-2 font-semibold disabled:opacity-50"
          >
            {busy || (preview && !stale ? 'Revise proposal' : 'Preview design')}
          </button>
        </form>
        {error && (
          <p role="alert" className="mt-3 text-amber-200">
            {error}
          </p>
        )}
        {preview && (
          <section
            aria-live="polite"
            className="mt-5 border-t border-slate-700 pt-4 space-y-3"
          >
            <p className="text-teal-300">
              {preview.provider} · {preview.plan.components.length} new
              components · {preview.plan.links.length} links
            </p>
            {!!preview.failed.length && (
              <p>No valid plan from {preview.failed.join(', ')}.</p>
            )}
            <p className="break-words">{preview.request}</p>
            <div className="grid sm:grid-cols-2 gap-2">
              {preview.plan.components.map((c, i) => (
                <div
                  className="bg-slate-800 rounded-lg p-3 break-words"
                  key={i}
                >
                  <strong>{c.name}</strong>
                  <p className="text-slate-400">
                    {c.type} · {c.technology}
                  </p>
                </div>
              ))}
            </div>
            <div className="font-mono text-xs text-indigo-200 break-words">
              {preview.plan.links.map(([a, b]) => (
                <p key={a + ':' + b}>
                  {name(a)} → {name(b)}
                </p>
              ))}
            </div>
            <p>{preview.plan.rationale}</p>
            <p className="text-amber-200">{preview.plan.risk}</p>
            {!refining && (
              <button
                className="block underline"
                disabled={!!busy}
                onClick={() => {
                  refine(true);
                  setRequest(preview.request);
                  dialog.current?.scrollTo(0, 0);
                }}
              >
                Change request or model
              </button>
            )}
            {stale && (
              <p role="alert">Canvas changed. Generate a fresh preview.</p>
            )}
            <button
              disabled={
                paused || stale || !!busy || !!request.trim() || !!error
              }
              onClick={apply}
              className="rounded-lg bg-teal-300 text-slate-950 py-2 px-4 font-bold disabled:opacity-40"
            >
              Add to canvas
            </button>
            <button
              disabled={!!busy}
              className="ml-5"
              onClick={() => {
                setPreview(undefined);
                setError('');
              }}
            >
              Discard
            </button>
          </section>
        )}
      </dialog>
    </>
  );
}
