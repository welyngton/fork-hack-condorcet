/**
 * @module sections/distances
 * Seção 2: "Quanto pesa cada preferência?"
 *
 * Compara os planos pela soma (ou pelo máximo) das distâncias aos ideais,
 * permite arrastar um plano em teste e os ideais, e calcula o plano ótimo
 * dentro de limites de investimento configuráveis.
 */
import { MapView } from '../ui/mapView.js';
import { html, clear } from '../ui/dom.js';
import { num, point } from '../ui/format.js';
import { distance } from '../core/geometry.js';
import { OBJECTIVES, minimize } from '../core/optimize.js';
import { cloneVoters, PLANS, MAP_BOUNDS, POLICY_BOUNDS, AXES, DEFAULT_LIMITS } from '../data/scenario.js';

/** Rótulos do critério de comparação. */
const OBJECTIVE_LABELS = {
  sum: { header: 'Soma das distâncias', best: 'Menor soma encontrada' },
  max: { header: 'Maior distância', best: 'Menor distância máxima encontrada' },
};

/**
 * Inicializa a seção.
 * @param {HTMLElement} root
 */
export function initDistances(root) {
  // ---- Estado ----------------------------------------------------------
  const state = {
    voters: cloneVoters(),
    test: /** @type {[number, number]} */ ([...PLANS[0].pos]),
    limits: { ...DEFAULT_LIMITS },
    objective: /** @type {'sum'|'max'} */ ('sum'),
  };

  // ---- Elementos -------------------------------------------------------
  const map = new MapView(root.querySelector('[data-role="map"]'), {
    bounds: MAP_BOUNDS, axes: AXES, label: 'Mapa com plano em teste arrastável',
  });
  const tbody = root.querySelector('[data-role="table"] tbody');
  const valueHeader = root.querySelector('[data-role="value-header"]');
  const bestBox = root.querySelector('[data-role="best"]');
  const objectiveSelect = root.querySelector('[data-role="objective"]');
  const limitInputs = [...root.querySelectorAll('[data-limit]')];

  renderWorkedExample(root.querySelector('[data-role="worked-example"]'));

  // Marcadores persistentes: são movidos (não recriados) durante o arraste.
  const voterNodes = state.voters.map((v, i) => {
    const node = map.voter(v, i, { layerName: 'overlay' });
    map.makeDraggable(node, () => v.ideal, (p) => { v.ideal = p; render(); }, { limits: POLICY_BOUNDS, label: `Ideal de ${v.id}` });
    return node;
  });
  const testNode = map.marker('overlay', state.test, 'test-plan', 'em teste', [12, 20]);
  map.makeDraggable(testNode, () => state.test, (p) => { state.test = p; render(); }, {
    limits: state.limits, label: 'Plano em teste',
  });

  const objective = () => OBJECTIVES[state.objective];
  const ideals = () => state.voters.map((v) => v.ideal);

  // ---- Renderização ----------------------------------------------------
  function render() {
    const best = minimize(ideals(), state.limits, { objective: state.objective });

    // Camadas dinâmicas (as do overlay são apenas reposicionadas).
    map.layer('regions', { reset: true });
    map.layer('lines', { reset: true });
    map.layer('points', { reset: true });
    map.box('regions', state.limits, { class: 'limits-box' });
    PLANS.forEach((p) => map.plan(p, { className: 'dimmed' }));
    map.dot('points', best.point, { class: 'best-point' }, 6);
    map.label('points', best.point, 'ótimo', { dx: 10, dy: 4, class: 'map-note' });

    state.voters.forEach((v, i) => {
      map.line('lines', v.ideal, state.test, { class: `dist-line voter-stroke-${i}` });
      const mid = [(v.ideal[0] + state.test[0]) / 2, (v.ideal[1] + state.test[1]) / 2];
      map.label('lines', mid, num(distance(v.ideal, state.test)), { dx: 6, dy: -6, class: 'map-note' });
      map.moveTo(voterNodes[i], v.ideal);
    });
    map.moveTo(testNode, state.test);

    // Tabela comparativa.
    const rows = [...PLANS.map((p) => ({ id: p.id, pos: p.pos })), { id: 'Em teste', pos: state.test }];
    const values = rows.map((r) => objective()(r.pos, ideals()));
    const min = Math.min(...values);
    clear(tbody);
    rows.forEach((r, i) => {
      tbody.append(html('tr', { class: Math.abs(values[i] - min) < 1e-9 ? 'is-best' : '' }, [
        html('th', { scope: 'row' }, [r.id]),
        html('td', {}, [point(r.pos)]),
        html('td', {}, [num(values[i])]),
      ]));
    });
    valueHeader.textContent = OBJECTIVE_LABELS[state.objective].header;
    bestBox.textContent = `${OBJECTIVE_LABELS[state.objective].best}: ${num(best.value)} em ${point(best.point)}.`;
    state.best = best.point;
  }

  // ---- Controles -------------------------------------------------------
  root.querySelector('[data-action="best"]').addEventListener('click', () => {
    state.test = [...state.best];
    render();
  });
  root.querySelectorAll('[data-action="plan"]').forEach((btn) =>
    btn.addEventListener('click', () => {
      state.test = [...PLANS.find((p) => p.id === btn.dataset.plan).pos];
      render();
    }),
  );
  root.querySelector('[data-action="reset"]').addEventListener('click', () => {
    state.voters.forEach((v, i) => { v.ideal = cloneVoters()[i].ideal; });
    Object.assign(state.limits, DEFAULT_LIMITS);
    syncLimitInputs();
    state.test = [...PLANS[0].pos];
    render();
  });
  objectiveSelect.addEventListener('change', () => {
    state.objective = objectiveSelect.value;
    render();
  });

  /** Copia os limites do estado para os campos do formulário. */
  function syncLimitInputs() {
    limitInputs.forEach((input) => { input.value = String(state.limits[input.dataset.limit]); });
  }
  syncLimitInputs();
  limitInputs.forEach((input) => input.addEventListener('change', () => {
    const key = input.dataset.limit;
    const axis = key[0];
    const raw = Number(input.value);
    // Mantém o valor dentro do mapa e o mínimo abaixo do máximo.
    const lo = axis === 'x' ? POLICY_BOUNDS.xMin : POLICY_BOUNDS.yMin;
    const hi = axis === 'x' ? POLICY_BOUNDS.xMax : POLICY_BOUNDS.yMax;
    let v = Number.isFinite(raw) ? Math.min(hi, Math.max(lo, raw)) : state.limits[key];
    if (key.endsWith('Min')) v = Math.min(v, state.limits[`${axis}Max`]);
    else v = Math.max(v, state.limits[`${axis}Min`]);
    state.limits[key] = v;
    input.value = String(v);
    // O plano em teste também respeita os novos limites.
    state.test = [
      Math.min(state.limits.xMax, Math.max(state.limits.xMin, state.test[0])),
      Math.min(state.limits.yMax, Math.max(state.limits.yMin, state.test[1])),
    ];
    render();
  }));

  render();
}

/**
 * Parágrafo com o exemplo numérico, calculado a partir do cenário para que
 * continue correto se as posições mudarem.
 * @param {HTMLElement} target
 */
function renderWorkedExample(target) {
  const voters = cloneVoters();
  const [A, , C] = PLANS;
  const v1 = voters[0];
  const delta = voters.map((v) => distance(v.ideal, C.pos) - distance(v.ideal, A.pos));
  const sum = (p) => voters.reduce((s, v) => s + distance(v.ideal, p.pos), 0);
  target.textContent =
    `Exemplo: o plano A fica em ${point(A.pos)} e o ideal de ${v1.id} em ${point(v1.ideal)}; ` +
    `a distância entre eles é ${num(distance(A.pos, v1.ideal))}. Ao trocar A por C, ` +
    `V2 fica ${num(Math.abs(delta[1]))} mais perto e V3, ${num(Math.abs(delta[2]))} mais perto, ` +
    `mas V1 fica ${num(delta[0])} mais longe. ` +
    `Somando, A custa ${num(sum(A))} e C custa ${num(sum(C))}: pela soma das distâncias, A é melhor, ` +
    `embora C vença A por 2 a 1.`;
}
