/**
 * @module sections/playground
 * Seção 4: o usuário monta sua própria sequência de votações.
 *
 * Fluxo:
 *  1. escolhe quem organiza a pauta (V1, V2 ou V3);
 *  2. clica no mapa para propor uma mudança;
 *  3. a mudança é aprovada se pelo menos dois vizinhos a preferirem;
 *  4. o objetivo é chegar à região-alvo (pior que A para os outros dois).
 */
import { MapView } from '../ui/mapView.js';
import { html, clear } from '../ui/dom.js';
import { num, point, signed, joinNames } from '../ui/format.js';
import { drawAgendaScene } from '../ui/agendaScene.js';
import { isInTarget, describeRound, suggestMove, inBox } from '../core/agenda.js';
import { pairwiseVote } from '../core/voting.js';
import { roundPoint } from '../core/geometry.js';
import { VOTERS, PLANS, MAP_BOUNDS, POLICY_BOUNDS, AXES, DEFAULT_SETTER } from '../data/scenario.js';

/**
 * Inicializa a seção.
 * @param {HTMLElement} root
 */
export function initPlayground(root) {
  const voters = VOTERS;
  const p0 = PLANS[0].pos;
  const state = {
    setter: DEFAULT_SETTER,
    /** @type {import('../core/geometry.js').Point[]} */
    path: [p0],
    message: '',
  };

  const map = new MapView(root.querySelector('[data-role="map"]'), {
    bounds: MAP_BOUNDS, regionBounds: POLICY_BOUNDS, axes: AXES, label: 'Mapa interativo: clique para propor mudanças',
  });
  map.root.classList.add('clickable');
  const statusBox = root.querySelector('[data-role="status"]');
  const tbody = root.querySelector('[data-role="rounds"] tbody');
  const setterBox = root.querySelector('[data-role="setter"]');
  const targetLegend = root.querySelector('[data-role="target-legend"]');
  const undoBtn = root.querySelector('[data-action="undo"]');

  // Botões de rádio para escolher o proponente.
  voters.forEach((v, i) => {
    const input = html('input', { type: 'radio', name: 'setter', value: String(i) });
    input.checked = i === state.setter;
    input.addEventListener('change', () => {
      state.setter = i;
      reset(`${v.id} agora organiza a pauta. Recomeçando do plano A.`);
    });
    setterBox.append(html('label', { class: 'radio' }, [input, ` ${v.id}`]));
  });

  const current = () => state.path[state.path.length - 1];
  const others = () => voters.filter((_, i) => i !== state.setter);

  /** Volta ao plano inicial. */
  function reset(message = '') {
    state.path = [p0];
    state.message = message;
    render();
  }

  /** Tenta aprovar uma proposta. */
  function propose(p) {
    const proposal = roundPoint(p);
    if (!inBox(proposal, POLICY_BOUNDS)) {
      state.message = 'Fora da faixa possível: os investimentos não podem ser negativos.';
      render();
      return;
    }
    const votes = pairwiseVote(voters, proposal, current());
    if (votes.forP.length >= 2) {
      state.path.push(proposal);
      state.message = `Aprovada por ${votes.forP.length} a ${voters.length - votes.forP.length}: ${joinNames(votes.forP.map((v) => v.id))} ${votes.forP.length > 1 ? 'preferem' : 'prefere'} ${point(proposal)}.`;
    } else {
      const who = votes.forP.length ? `só ${joinNames(votes.forP.map((v) => v.id))} ${votes.forP.length > 1 ? 'preferem' : 'prefere'}` : 'ninguém prefere';
      state.message = `Rejeitada: ${who} ${point(proposal)} ao plano atual. Clique numa área verde.`;
    }
    render();
  }

  map.onClick((p) => propose(p));

  root.querySelector('[data-action="undo"]').addEventListener('click', () => {
    if (state.path.length > 1) state.path.pop();
    state.message = 'Última mudança desfeita.';
    render();
  });
  root.querySelector('[data-action="reset"]').addEventListener('click', () => reset('De volta ao plano A.'));
  root.querySelector('[data-action="suggest"]').addEventListener('click', () => {
    // Alterna o aliado a cada rodada, como no tour da seção 3.
    const otherIdx = voters.map((_, i) => i).filter((i) => i !== state.setter);
    const ally = otherIdx[(state.path.length - 1) % otherIdx.length];
    const next = suggestMove(current(), voters, state.setter, ally, POLICY_BOUNDS, { maxJump: 1.5 });
    if (next) propose(next);
  });

  function render() {
    drawAgendaScene(map, { voters, setterIndex: state.setter, p0, path: state.path });
    targetLegend.textContent = `Planos piores que A para ${others().map((v) => v.id).join(' e ')}`;
    undoBtn.disabled = state.path.length <= 1;

    // Mensagem de status, com destaque quando o alvo é atingido.
    const reached = state.path.length > 1 && isInTarget(current(), p0, voters, state.setter);
    clear(statusBox);
    if (state.message) statusBox.append(html('span', {}, [state.message]));
    if (reached) {
      statusBox.append(html('strong', { class: 'success' }, [
        ` Alvo atingido em ${state.path.length - 1} ${state.path.length === 2 ? 'rodada' : 'rodadas'}: ${others().map((v) => v.id).join(' e ')} estão pior do que em A.`,
      ]));
    }

    // Tabela de rodadas.
    clear(tbody);
    tbody.append(html('tr', {}, [
      html('th', { scope: 'row' }, ['Início (A)']), html('td', {}, [point(p0)]), html('td', {}, ['—']),
      ...voters.map(() => html('td', {}, ['—'])),
    ]));
    for (let i = 1; i < state.path.length; i++) {
      const r = describeRound(state.path[i - 1], state.path[i], voters);
      tbody.append(html('tr', {}, [
        html('th', { scope: 'row' }, [String(i)]),
        html('td', {}, [point(state.path[i])]),
        html('td', {}, [`${r.votesFor} de ${voters.length}`]),
        ...r.deltas.map((d) => html('td', { class: d > 0 ? 'delta-up' : 'delta-down' }, [signed(d)])),
      ]));
    }
  }

  render();
}
