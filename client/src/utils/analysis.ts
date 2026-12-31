export type Part = {
  id: string;
  data: { label: string; name?: string; technology?: string };
};
export type Call = { source: string; target: string };
export type Graph = { nodes: Part[]; edges: Call[] };

// Keep executable identifiers independent of user-entered labels.
export function topology({ nodes, edges }: Graph) {
  const keys = new Map(nodes.map((node, i) => [node.id, 'c' + (i + 1)]));
  const parts = nodes.map(({ id, data }) => ({
    id: keys.get(id)!,
    name: data.name || data.label,
    type: data.label,
    technology: data.technology || '',
    calls: [] as string[],
  }));
  const byID = new Map(nodes.map((n, i) => [n.id, parts[i]]));
  for (const { source, target } of edges) {
    const caller = byID.get(source),
      to = keys.get(target);
    if (caller && to && !caller.calls.includes(to)) caller.calls.push(to);
  }
  return parts;
}
export type Topology = ReturnType<typeof topology>;
export function failures(parts: Topology) {
  const reverse = new Map(parts.map((p) => [p.id, [] as string[]]));
  for (const p of parts) for (const to of p.calls) reverse.get(to)?.push(p.id);
  return parts
    .map((part) => {
      const queue = [part.id],
        next = new Map<string, string>();
      const seen = new Set(queue);
      let cycle = false;
      for (const current of queue) {
        for (const caller of reverse.get(current) || []) {
          if (caller === part.id) cycle = true;
          if (seen.has(caller)) continue;
          seen.add(caller);
          next.set(caller, current);
          queue.push(caller);
        }
      }
      return {
        part,
        affected: queue.slice(1),
        direct: queue.slice(1).filter((k) => next.get(k) === part.id).length,
        next,
        cycle,
      };
    })
    .sort((a, b) => b.affected.length - a.affected.length);
}
export function pathToFailure(from: string, next: Map<string, string>) {
  const path = [from];
  while (next.has(from)) {
    from = next.get(from)!;
    path.push(from);
  }
  return path;
}

export const exampleRates = {
  Client: 0,
  API: 5,
  Server: 8,
  Database: 12,
  trafficGB: 50,
  perGB: 0.09,
  fixed: 0,
};
export type Rates = typeof exampleRates;
export function budget(parts: Topology, rates: Rates) {
  if (
    Object.values(rates).some(
      (v) => !Number.isFinite(v) || v < 0 || v > 1000000,
    )
  )
    throw Error('Invalid rate');
  const rows = (['Client', 'API', 'Server', 'Database'] as const).map(
    (type) => {
      const count = parts.filter((p) => p.type === type).length;
      return {
        type,
        count,
        rate: rates[type],
        cost: Math.round(count * rates[type] * 100) / 100,
      };
    },
  );
  const transfer = Math.round(rates.trafficGB * rates.perGB * 100) / 100;
  const total =
    Math.round(
      (rows.reduce((sum, r) => sum + r.cost, 0) + transfer + rates.fixed) * 100,
    ) / 100;
  return { rows, transfer, total, rates };
}

export type Fields = Record<string, string>;
export function schema(parts: Topology, fields: Fields) {
  return parts
    .filter((p) => p.type === 'Database')
    .map((p) => {
      const raw = fields[p.id] ?? 'name TEXT, status TEXT';
      const columns = raw.split(',').map((item) => {
        const match = /^([a-z][a-z0-9_]{0,39})\s+(text|integer|real)$/i.exec(
          item.trim(),
        );
        if (!match)
          throw Error(
            'Use comma-separated fields like name TEXT, quantity INTEGER.',
          );
        return { name: match[1].toLowerCase(), type: match[2].toUpperCase() };
      });
      const names = new Set([
        'id',
        'created_at',
        'rowid',
        'oid',
        '_rowid_',
        'constructor',
        'prototype',
        ...columns.map((c) => c.name),
      ]);
      if (columns.length > 24 || names.size !== columns.length + 7)
        throw Error(
          'Use up to 24 distinct fields. Avoid reserved names such as id or created_at.',
        );
      const table = 'records_' + p.id;
      const sql = [
        'CREATE TABLE IF NOT EXISTS ' + table + ' (',
        '  id INTEGER PRIMARY KEY,',
        ...columns.map((c) => '  "' + c.name + '" ' + c.type + ','),
        '  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP',
        ') STRICT;',
      ].join('\n');
      return { id: p.id, table, columns, sql };
    });
}
