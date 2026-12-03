// Grafana renders the native Sapphire Dusk shell. These surfaces also style analytical cells.
export const COLORS = Object.freeze({
  background: '#0B1220', card: '#111A2E', surface: '#16213A', border: '#233454',
  text: '#EAF1FF', secondary: '#A9B7D6', muted: '#7F91B2',
  cyan: '#26D0FF', blue: '#5B8CFF', violet: '#A59AFF',
  green: '#5EDC8A', yellow: '#F5C451', orange: '#FF9F5A', red: '#FF6B7A',
});

// Grafana Table reads a JSON style from a second field on the same record.
export const stripeField = 'Estilo de apresentação';
export function stripedTable(headers, rows) {
  return [[...headers, stripeField], rows.map((row, index) => [
    ...row, JSON.stringify({ backgroundColor: index % 2 ? COLORS.surface : COLORS.card }),
  ])];
}
