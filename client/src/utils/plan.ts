import type { CanvasState } from '../store/useCanvasStore';

type Graph = Pick<CanvasState, 'nodes' | 'edges'>;
export type Plan = {
  components: { name: string; type: string; technology: string }[];
  links: [string, string][];
  rationale: string;
  risk: string;
};
export function context(graph: Graph) {
  const ids = new Map(graph.nodes.map((n, i) => [n.id, 'e' + i]));
  return {
    existing: graph.nodes.map((n, i) => ({
      id: 'e' + i,
      name: (n.data.name || n.data.label).slice(0, 80),
    })),
    calls: graph.edges.map((e) => [ids.get(e.source), ids.get(e.target)]),
  };
}

function str(value: unknown, max: number) {
  if (typeof value !== 'string' || !value.trim() || value.length > max)
    throw Error('Invalid plan field');
  return value.trim();
}

export function validate(value: unknown, graph: Graph): Plan {
  const p = value as Plan;
  if (
    !Array.isArray(p?.components) ||
    p.components.length > 16 ||
    !Array.isArray(p.links) ||
    p.links.length > 40 ||
    !p.links.length
  )
    throw Error('Invalid plan size');
  const components = p.components.map((c) => {
    if (!['Client', 'API', 'Server', 'Database'].includes(c.type))
      throw Error('Unknown component');
    return {
      name: str(c.name, 48),
      type: c.type,
      technology: str(c.technology, 64),
    };
  });
  const known = new Set([
    ...graph.nodes.map((_, i) => 'e' + i),
    ...components.map((_, i) => 'n' + i),
  ]);
  const seen = new Set(context(graph).calls.map((pair) => pair.join(':')));
  const links = p.links.map((pair): [string, string] => {
    if (
      !Array.isArray(pair) ||
      pair.length !== 2 ||
      !known.has(pair[0]) ||
      !known.has(pair[1]) ||
      pair[0] === pair[1] ||
      seen.has(pair.join(':'))
    )
      throw Error('Invalid connection');
    seen.add(pair.join(':'));
    return [pair[0], pair[1]];
  });
  if (components.some((_, i) => !links.some((pair) => pair.includes('n' + i))))
    throw Error('Unconnected component');
  return {
    components,
    links,
    rationale: str(p.rationale, 800),
    risk: str(p.risk, 600),
  };
}

export function materialize(p: Plan, graph: Graph) {
  const ids = p.components.map(() => crypto.randomUUID());
  const resolve = (id: string) =>
    id.startsWith('e')
      ? graph.nodes[Number(id.slice(1))].id
      : ids[Number(id.slice(1))];
  const x = graph.nodes.reduce(
    (right, n) =>
      Math.max(right, n.position.x + Math.max(300, n.width || 0) + 80),
    0,
  );
  // Assign a row to each layer. Break cycles deterministically in proposal order.
  const remaining = new Set(ids.map((_, i) => 'n' + i));
  const positions = new Map<string, { x: number; y: number }>();
  let row = 0;
  while (remaining.size) {
    const layer = [...remaining].filter(
      (id) => !p.links.some(([from, to]) => to === id && remaining.has(from)),
    );
    if (!layer.length) layer.push([...remaining][0]);
    layer.forEach((id, i) => {
      positions.set(id, { x: x + 350 * i, y: row * 200 });
      remaining.delete(id);
    });
    row++;
  }
  return {
    nodes: p.components.map((c, i) => ({
      id: ids[i],
      type: 'custom',
      position: positions.get('n' + i)!,
      data: { name: c.name, label: c.type, technology: c.technology, code: '' },
    })),
    edges: p.links.map(([a, b]) => ({
      id: crypto.randomUUID(),
      source: resolve(a),
      target: resolve(b),
    })),
  };
}

export function starter(prompt: string, graph: Graph): Plan | null {
  const s = prompt.toLowerCase();
  const service = graph.nodes.findIndex((n) =>
    ['API', 'Server'].includes(n.data.label),
  );
  if (
    /\b(cache|redis|queue|worker)\b/.test(s) &&
    service >= 0 &&
    !/shop|commerce|store/.test(s)
  ) {
    const cache = /cache|redis/.test(s);
    return validate(
      {
        components: cache
          ? [{ name: 'Read cache', type: 'Database', technology: 'Redis' }]
          : [
              { name: 'Task queue', type: 'Server', technology: 'RabbitMQ' },
              {
                name: 'Background worker',
                type: 'Server',
                technology: 'Node.js',
              },
            ],
        links: cache
          ? [['e' + service, 'n0']]
          : [
              ['e' + service, 'n0'],
              ['n1', 'n0'],
            ],
        rationale: cache
          ? 'Cache frequently read responses to reduce repeated database reads.'
          : 'Let the API publish tasks and a worker consume them outside the request path.',
        risk: cache
          ? 'Define an expiry policy and test stale reads after writes.'
          : 'Use idempotent consumers and monitor queue age.',
      },
      graph,
    );
  }
  if (/delivery|courier|rider/.test(s)) {
    const rows = [
      ['Client', 'Customer app', 'React'],
      ['API', 'Dispatch', 'Node.js'],
      ['Server', 'Restaurant', 'Order service'],
      ['Server', 'Rider tracking', 'WebSocket'],
      ['Database', 'Deliveries', 'PostgreSQL'],
    ];
    return validate(
      {
        components: rows.map(([type, name, technology]) => ({
          type,
          name,
          technology,
        })),
        links: [
          ['n0', 'n1'],
          ['n1', 'n2'],
          ['n1', 'n3'],
          ['n2', 'n4'],
          ['n3', 'n4'],
        ],
        rationale:
          'Dispatch sends orders to the restaurant and coordinates rider updates. Both services use the same delivery records.',
        risk: 'Test what customers see if the delivery database fails while a rider is on the way.',
      },
      graph,
    );
  }
  if (/booking|appointment|reservation/.test(s)) {
    return validate(
      {
        components: [
          { name: 'Booking page', type: 'Client', technology: 'React' },
          { name: 'Reservations', type: 'API', technology: 'FastAPI' },
          { name: 'Availability', type: 'Database', technology: 'PostgreSQL' },
          { name: 'Confirmation', type: 'Server', technology: 'Email service' },
        ],
        links: [
          ['n0', 'n1'],
          ['n1', 'n2'],
          ['n1', 'n3'],
        ],
        rationale:
          'The booking page requests a slot. Reservations checks availability and asks the confirmation service to send a receipt.',
        risk: 'Test two customers requesting the same slot and confirm that retrying a failed email does not duplicate a reservation.',
      },
      graph,
    );
  }
  const shop = /shop|commerce|store|checkout/.test(s);
  if (!shop && !/web app|three.tier|crud/.test(s)) return null;
  const rows = [
    ['Client', shop ? 'Storefront' : 'Web client', 'Next.js'],
    ['API', shop ? 'Orders API' : 'Application API', 'FastAPI'],
    ['Database', shop ? 'Orders' : 'Records', 'PostgreSQL'],
  ];
  const links = [
    ['n0', 'n1'],
    ['n1', 'n2'],
  ];
  if (shop) {
    rows.push(
      ['API', 'Payments', 'Payment provider sandbox'],
      ['Server', 'Inventory', 'Node.js'],
      ['Server', 'Order updates', 'WebSocket'],
    );
    links.push(
      ['n1', 'n3'],
      ['n1', 'n4'],
      ['n4', 'n2'],
      ['n0', 'n5'],
      ['n5', 'n2'],
    );
  }
  return validate(
    {
      components: rows.map(([type, name, technology]) => ({
        type,
        name,
        technology,
      })),
      links,
      rationale: shop
        ? 'Separate payment processing, inventory and live updates so checkout can respond independently of notification delivery.'
        : 'Keep database access behind the API and ship the web interface separately.',
      risk: shop
        ? 'Orders is shared by three services. Test concurrent stock reservations and duplicate payment callbacks. Daily volume alone does not determine peak capacity.'
        : 'The API and database are single dependencies. Measure peak query latency before scaling.',
    },
    graph,
  );
}
