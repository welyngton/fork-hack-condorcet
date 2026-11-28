/**
 * @module ui/agendaScene
 * Desenho compartilhado pelas seções 3 e 4 (manipulação de agenda):
 * região-alvo, círculos tracejados, região das mudanças que passam,
 * caminho percorrido e plano atual.
 */
import { distance } from '../core/geometry.js';

/** @typedef {import('../core/geometry.js').Point} Point */
/** @typedef {import('../core/voting.js').Voter} Voter */
/** @typedef {import('./mapView.js').MapView} MapView */

/**
 * Redesenha a cena de agenda no mapa.
 *
 * @param {MapView} map
 * @param {{
 *   voters: Voter[],
 *   setterIndex: number,
 *   p0: Point,
 *   path: Point[],
 *   passVoters?: Voter[] | null,
 *   passFrom?: Point,
 *   showTarget?: boolean,
 *   startLabel?: string,
 * }} scene
 *   passVoters = eleitores usados para desenhar a região verde (todos, ou só
 *   proponente + aliado); null para não desenhar. passFrom = plano em relação
 *   ao qual a região é calculada (padrão: o plano atual).
 */
export function drawAgendaScene(map, { voters, setterIndex, p0, path, passVoters = voters, passFrom, showTarget = true, startLabel = 'A' }) {
  map.clearAll();
  const current = path[path.length - 1];
  const others = voters.filter((_, i) => i !== setterIndex);

  if (showTarget) {
    // Região-alvo: fora dos círculos (centro = ideal, raio = distância até p0).
    map.outsideRegion('regions', others.map((v) => ({ center: v.ideal, radius: distance(v.ideal, p0) })), { class: 'target-region' });
    others.forEach((v) => map.disk('circles', v.ideal, distance(v.ideal, p0), { class: 'target-circle' }));
  }
  if (passVoters) map.majorityRegion('regions', passVoters, passFrom ?? current, { class: 'pass-region' });

  // Caminho percorrido.
  for (let i = 1; i < path.length; i++) {
    map.arrow('lines', path[i - 1], path[i], { class: 'path-arrow' }, 9);
  }
  path.slice(1, -1).forEach((p, i) => {
    map.dot('lines', p, { class: 'path-dot' }, 4);
    map.label('lines', p, String(i + 1), { dx: 8, dy: -8, class: 'map-note' });
  });

  voters.forEach((v, i) => map.voter(v, i, { className: i === setterIndex ? 'is-setter' : '' }));
  map.plan({ id: startLabel, pos: p0 }, { className: path.length > 1 ? 'dimmed' : '' });
  if (path.length > 1) map.marker('points', current, 'current-plan', `rodada ${path.length - 1}`);
}
