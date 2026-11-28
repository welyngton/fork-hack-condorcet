/**
 * @module sections/singleIssue
 * Quadro "E se houvesse um só tema?": votação em uma dimensão.
 *
 * Três ideais numa linha; o usuário move o plano atual e uma proposta e vê
 * se a proposta passa. Com o plano atual no ideal mediano, nenhuma proposta
 * consegue maioria (teorema do eleitor mediano).
 */
import { html, svg, clear } from '../ui/dom.js';
import { num, joinNames } from '../ui/format.js';
import { pairwiseVote } from '../core/voting.js';

/** Ideais na linha (somente o eixo x importa; y = 0). */
const IDEALS = [
  { id: 'V1', ideal: [1.5, 0] },
  { id: 'V2', ideal: [4, 0] },
  { id: 'V3', ideal: [8.5, 0] },
];
const RANGE = [0, 10];

/**
 * Inicializa o quadro.
 * @param {HTMLElement} host
 */
export function initSingleIssue(host) {
  const state = { current: 4, proposal: 6 };

  const width = 600;
  const pad = 30;
  const toX = (v) => pad + ((v - RANGE[0]) / (RANGE[1] - RANGE[0])) * (width - 2 * pad);
  const figure = svg('svg', { viewBox: `0 0 ${width} 86`, class: 'line-map', role: 'img', 'aria-label': 'Linha com os três ideais' });
  const slider = (label, key) => {
    const input = html('input', { type: 'range', min: RANGE[0], max: RANGE[1], step: 0.1, value: state[key] });
    input.addEventListener('input', () => { state[key] = Number(input.value); render(); });
    return html('label', { class: 'slider' }, [html('span', {}, [label]), input]);
  };
  const result = html('p', { class: 'result', 'aria-live': 'polite' });
  const medianBtn = html('button', {
    class: 'btn', type: 'button',
    on: { click: () => { state.current = IDEALS[1].ideal[0]; currentSlider.querySelector('input').value = String(state.current); render(); } },
  }, ['Plano atual no ideal mediano']);
  const currentSlider = slider('Plano atual', 'current');
  host.append(figure, html('div', { class: 'slider-row' }, [currentSlider, slider('Proposta', 'proposal'), medianBtn]), result);

  function render() {
    clear(figure);
    figure.append(svg('line', { x1: toX(RANGE[0]), y1: 40, x2: toX(RANGE[1]), y2: 40, class: 'axis-line' }));
    for (let v = RANGE[0]; v <= RANGE[1]; v++) {
      figure.append(svg('line', { x1: toX(v), y1: 36, x2: toX(v), y2: 44, class: 'axis-line' }));
    }
    IDEALS.forEach((v, i) => {
      const g = svg('g', { class: `voter voter-${i}` }, [
        svg('circle', { cx: toX(v.ideal[0]), cy: 40, r: 7, class: 'mark' }),
        svg('text', { x: toX(v.ideal[0]), y: 22, 'text-anchor': 'middle' }, [v.id]),
      ]);
      figure.append(g);
    });
    figure.append(svg('g', { class: 'plan' }, [
      svg('circle', { cx: toX(state.current), cy: 61, r: 8, class: 'mark' }),
      svg('text', { x: toX(state.current), y: 80, 'text-anchor': 'middle' }, ['a']),
    ]));
    figure.append(svg('g', { class: 'test-plan' }, [
      svg('circle', { cx: toX(state.proposal), cy: 61, r: 8 }),
      svg('text', { x: toX(state.proposal), y: 80, 'text-anchor': 'middle' }, ['p']),
    ]));

    const votes = pairwiseVote(IDEALS, [state.proposal, 0], [state.current, 0]);
    const names = (list) => joinNames(list.map((v) => v.id)) || 'ninguém';
    const passes = votes.forP.length >= 2;
    result.textContent =
      `Plano atual (a) em ${num(state.current)}, proposta (p) em ${num(state.proposal)}. ` +
      `A favor da proposta: ${names(votes.forP)}. Contra: ${names(votes.forQ)}. ` +
      (passes ? 'A proposta passa.' : 'A proposta não passa.');
  }
  render();
}
