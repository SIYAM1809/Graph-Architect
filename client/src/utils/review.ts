type Component = { id: string; data: { label: string; name?: string } };
type Link = { source: string; target: string };

export function review(nodes: Component[], edges: Link[], failed?: string) {
  const names = new Map(nodes.map((n, i) => [n.id, (n.data.name || n.data.label) + ' (#' + (i+1) + ')']));
  const callers = new Map(nodes.map(n => [n.id, new Set<string>()]));
  const connected = new Set<string>();
  const findings: string[] = [];
  const dependencies: string[] = [];
  for (const { source, target } of edges) {
    if (!names.has(source) || !names.has(target)) {
      findings.push('A connection has a missing endpoint. Remove or reconnect it.');
      continue;
    }
    callers.get(target)!.add(source);
    connected.add(source);
    connected.add(target);
    dependencies.push(names.get(source) + ' → ' + names.get(target));
    if (source === target) findings.push(names.get(source) + ' calls itself. Check termination conditions.');
  }
  for (const [id, name] of names) {
    if (!connected.has(id)) findings.push(name + ' is isolated. Check for missing dependencies.');
    const count = callers.get(id)!.size;
    if (count > 1) findings.push(name + ' has ' + count + ' callers. Review fallback behavior.');
  }
  // Traverse against the direction of calls, visiting each caller once even in cycles.
  const queue = failed && names.has(failed) ? [failed] : [];
  const seen = new Set(queue);
  for (const id of queue) {
    for (const caller of callers.get(id)!) {
      if (!seen.has(caller)) {
        seen.add(caller);
        queue.push(caller);
      }
    }
  }
  const affected = queue.slice(1).map(id => names.get(id)!);
  const summary = [
    'Graph Architect • Design review', '',
    'Components', ...names.values(), '', 'Dependencies (caller → dependency)', ...dependencies,
    '', 'Review questions', ...findings,
    ...(queue.length ? ['', 'Unavailable: ' + names.get(queue[0]), 'Potentially affected: ' + (affected.join(', ') || 'No callers found')] : []),
    '', 'Based on connections only. Redundancy, traffic and runtime behavior are unknown.'
  ].join('\n');
  return { names, findings, affected, summary };
}
