// Validate the entire addition before changing either collection.
module.exports = function appendPlan(state, change) {
  if (!change || change.baseRevision !== state.revision) return false;
  const { nodes, edges } = change;
  if (
    !Array.isArray(nodes) ||
    nodes.length > 16 ||
    !Array.isArray(edges) ||
    !edges.length ||
    edges.length > 40
  )
    return false;
  const ids = new Set(state.nodes.map((n) => n.id));
  const links = new Set(
    state.edges.map((e) => JSON.stringify([e.source, e.target])),
  );
  const edgeIds = new Set(state.edges.map((e) => e.id));
  const text = (s, len) => typeof s === 'string' && s.trim() && s.length <= len;
  const fresh = [];
  for (const node of nodes) {
    if (
      !text(node?.id, 64) ||
      ids.has(node.id) ||
      node.type !== 'custom' ||
      !Number.isFinite(node.position?.x) ||
      !Number.isFinite(node.position?.y) ||
      !['Client', 'API', 'Server', 'Database'].includes(node.data?.label) ||
      !text(node.data.name, 48) ||
      !text(node.data.technology, 64)
    )
      return false;
    const { name, label, technology } = node.data;
    ids.add(node.id);
    fresh.push({
      id: node.id,
      type: 'custom',
      position: { x: node.position.x, y: node.position.y },
      data: { name, label, technology, code: '' },
    });
  }
  const added = [];
  const linked = new Set();
  for (const edge of edges) {
    if (!text(edge?.id, 64) || edgeIds.has(edge.id)) return false;
    const { id, source, target } = edge;
    const pair = JSON.stringify([source, target]);
    if (
      source === target ||
      !ids.has(source) ||
      !ids.has(target) ||
      links.has(pair)
    )
      return false;
    edgeIds.add(id);
    links.add(pair);
    linked.add(source);
    linked.add(target);
    added.push({ id, source, target });
  }
  if (fresh.some((n) => !linked.has(n.id))) return false;
  state.nodes = state.nodes.concat(fresh);
  state.edges = state.edges.concat(added);
  state.revision++;
  return true;
};
