// Escribe la cobertura de Jest como tabla Markdown para el resumen del workflow.
// Uso: node .github/scripts/resumen-cobertura.js >> "$GITHUB_STEP_SUMMARY"
const { total } = require('../../coverage/coverage-summary.json');

const metricas = [
  ['Sentencias', 'statements'],
  ['Ramas', 'branches'],
  ['Funciones', 'functions'],
  ['Líneas', 'lines'],
];

const filas = metricas.map(([nombre, clave]) => {
  const { pct, covered, total: cuenta } = total[clave];
  return `| ${nombre} | ${pct} % | ${covered}/${cuenta} |`;
});

console.log(['## Cobertura de tests', '', '| Métrica | % | Cubierto |', '| --- | --- | --- |', ...filas].join('\n'));
