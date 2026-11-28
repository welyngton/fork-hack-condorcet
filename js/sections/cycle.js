/**
 * @module sections/cycle
 * Seção 1: o ciclo de Condorcet.
 *
 * Mostra os confrontos par a par (quem vota em quem), o ciclo completo
 * A → B → C → A e o efeito da ordem numa agenda de duas etapas.
 */
import { MapView } from '../ui/mapView.js';
import { html, clear } from '../ui/dom.js';
import { joinNames } from '../ui/format.js';
import { majorityWinner, ranking, twoStageAgenda, condorcetWinner } from '../core/voting.js';
import { distance } from '../core/geometry.js';
import { VOTERS, PLANS, MAP_BOUNDS, AXES } from '../data/scenario.js';

/**
 * Inicializa a seção.
 * @param {HTMLElement} root o elemento <section>
 */
export function initCycle(root) {
  const voters = VOTERS;
  const plans = PLANS;
  const byId = Object.fromEntries(plans.map((p) => [p.id, p]));
  const map = new MapView(root.querySelector('[data-role="map"]'), {
    bounds: MAP_BOUNDS, axes: AXES, label: 'Mapa com os ideais dos vizinhos e os planos A, B e C',
  });
  const resultBox = root.querySelector('[data-role="result"]');
  const buttons = [...root.querySelectorAll('[data-pair]')];

  /** Desenha eleitores e planos; `dimmed` recebe ids de planos a esmaecer. */
  function drawBase(dimmed = []) {
    map.clearAll();
    voters.forEach((v, i) => map.voter(v, i));
    plans.forEach((p) => map.plan(p, { className: dimmed.includes(p.id) ? 'dimmed' : '' }));
  }

  /** Exibe um confronto direto entre dois planos. */
  function showPair(a, b) {
    const { winner, loser, votes } = majorityWinner(voters, a, b);
    drawBase(plans.filter((p) => p !== a && p !== b).map((p) => p.id));
    // Linha de cada eleitor até o plano em que vota.
    voters.forEach((v, i) => {
      const choice = distance(v.ideal, a.pos) < distance(v.ideal, b.pos) ? a : b;
      map.line('lines', v.ideal, choice.pos, { class: `vote-line voter-stroke-${i}` });
    });
    clear(resultBox);
    if (!winner) {
      resultBox.append(html('p', {}, [`${a.id} e ${b.id} empatam.`]));
      return;
    }
    const forW = winner === a ? votes.forP : votes.forQ;
    const forL = winner === a ? votes.forQ : votes.forP;
    resultBox.append(
      html('p', {}, [
        html('strong', {}, [`${winner.id} vence ${loser.id} por ${forW.length} a ${forL.length}.`]),
      ]),
      html('p', {}, [
        `${joinNames(forW.map((v) => v.id))} ${forW.length > 1 ? 'preferem' : 'prefere'} ${winner.id}; `,
        `${joinNames(forL.map((v) => v.id))} ${forL.length > 1 ? 'preferem' : 'prefere'} ${loser.id}.`,
      ]),
    );
  }

  /** Exibe o ciclo completo e a tabela de preferências de cada vizinho. */
  function showCycle() {
    drawBase();
    for (let i = 0; i < plans.length; i++) {
      for (let j = i + 1; j < plans.length; j++) {
        const { winner, loser } = majorityWinner(voters, plans[i], plans[j]);
        if (winner) map.arrow('lines', winner.pos, loser.pos, { class: 'cycle-arrow' }, 16);
      }
    }
    clear(resultBox);
    const cw = condorcetWinner(voters, plans);
    resultBox.append(
      html('p', {}, [
        html('strong', {}, [cw ? `${cw.id} é o vencedor de Condorcet.` : 'Não há vencedor de Condorcet: a maioria anda em círculo.']),
      ]),
      html('p', {}, ['As setas apontam do vencedor para o perdedor de cada confronto. Ordem de preferência de cada vizinho:']),
      html('ul', { class: 'rankings' }, voters.map((v, i) =>
        html('li', {}, [html('span', { class: `swatch voter-${i}` }), ` ${v.id}: ${ranking(v, plans).map((p) => p.id).join(' > ')}`]),
      )),
    );
  }

  /** Ativa visualmente um botão e mostra o conteúdo correspondente. */
  function select(button) {
    buttons.forEach((b) => b.setAttribute('aria-pressed', String(b === button)));
    const pair = button.dataset.pair;
    if (pair === 'cycle') showCycle();
    else {
      const [x, y] = pair.split(',');
      showPair(byId[x], byId[y]);
    }
  }
  buttons.forEach((b) => b.addEventListener('click', () => select(b)));
  select(buttons[0]);

  // ---- Agenda em duas etapas -------------------------------------------
  const agendaSelect = root.querySelector('[data-role="agenda-select"]');
  const agendaResult = root.querySelector('[data-role="agenda-result"]');
  function updateAgenda() {
    const [pair, last] = agendaSelect.value.split('|');
    const [x, y] = pair.split(',');
    const { semifinal, final } = twoStageAgenda(voters, [byId[x], byId[y]], byId[last]);
    if (!semifinal || !final) {
      agendaResult.textContent = 'Houve empate em alguma etapa.';
    } else if (final === semifinal) {
      agendaResult.textContent = `${semifinal.id} vence a primeira votação e também derrota ${last}. Resultado: ${final.id}.`;
    } else {
      agendaResult.textContent = `${semifinal.id} vence a primeira votação, mas perde para ${last}. Resultado: ${final.id}.`;
    }
  }
  agendaSelect.addEventListener('change', updateAgenda);
  updateAgenda();
}
