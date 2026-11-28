/**
 * @module ui/format
 * Formatação de números e pontos no padrão brasileiro (vírgula decimal).
 */

const nf = new Intl.NumberFormat('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

/** Formata um número com 2 casas decimais: 2.236 → "2,24". */
export function num(v) {
  return nf.format(v);
}

/** Formata um número com sinal explícito: 0.39 → "+0,39". */
export function signed(v) {
  const s = nf.format(Math.abs(v));
  if (Math.abs(v) < 0.005) return nf.format(0);
  return (v > 0 ? '+' : '−') + s;
}

/** Formata um ponto: [2, 3] → "(2,00; 3,00)". */
export function point(p) {
  return `(${num(p[0])}; ${num(p[1])})`;
}

/** Junta nomes: ["V1","V3"] → "V1 e V3"; ["V1","V2","V3"] → "V1, V2 e V3". */
export function joinNames(names) {
  if (names.length <= 1) return names.join('');
  return `${names.slice(0, -1).join(', ')} e ${names[names.length - 1]}`;
}
