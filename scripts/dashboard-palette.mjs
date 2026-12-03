// Reference surfaces for reports and native cell styles. Grafana supplies the Aubergine shell.
export const COLORS = Object.freeze({
  background: '#1C1027', surface: '#241431', alternate: '#291739', card: '#2B1839', border: '#3A2148',
  text: '#F2EAF7', secondary: '#CDBFD8', muted: '#8D79A0',
  cyan: '#27D7E7', blue: '#4FA3FF', violet: '#8B5CF6', magenta: '#FF5DA2',
  green: '#66E28F', yellow: '#FFCF5A', red: '#FF6B8A', orange: '#FF8C42', lowRisk: '#2B7FFF',
});

// Presentation bands for completion. The monitored targets are recorded in each panel description.
export const COMPLETION_BANDS = [[null, COLORS.red], [50, COLORS.yellow], [80, COLORS.green]];
export const EXPOSURE_BANDS = [[null, COLORS.blue], [50, COLORS.yellow], [80, COLORS.red]];
