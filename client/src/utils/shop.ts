// Shared by the homepage simulation, handoff ZIP and the editable sample.
export const shop = [
  ['Client', 'Storefront', 200, 0],
  ['API', 'Checkout', 0, 200],
  ['Server', 'Inventory', 400, 200],
  ['Database', 'Orders', 200, 400],
] as const;
export const services = shop.map(([, name]) => name);
export const routes = [
  [0, 1],
  [0, 2],
  [1, 3],
  [2, 3],
];
export function sampleGraph() {
  return {
    nodes: shop.map(([label, name, x, y]) => ({
      id: name,
      type: 'custom',
      position: { x, y },
      data: { label, name, code: '' },
    })),
    edges: routes.map(([a, b]) => ({
      id: services[a] + services[b],
      source: services[a],
      target: services[b],
    })),
  };
}
