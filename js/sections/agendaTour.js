/**
 * @module sections/agendaTour
 * Seção 3: tour guiado em 5 passos mostrando como o proponente (V2) leva
 * a decisão de A até um plano pior para os outros dois.
 *
 * Os passos são calculados (não fixos): se o cenário mudar em
 * data/scenario.js, o tour continua coerente.
 */
import { MapView } from '../ui/mapView.js';
import { html, clear } from '../ui/dom.js';
import { num, point, signed } from '../ui/format.js';
import { drawAgendaScene } from '../ui/agendaScene.js';
import { planAgenda, isInTarget } from '../core/agenda.js';
import { distance } from '../core/geometry.js';
import { VOTERS, PLANS, MAP_BOUNDS, POLICY_BOUNDS, AXES, DEFAULT_SETTER } from '../data/scenario.js';

/** Distância máxima por rodada no tour: passos curtos deixam o zigue-zague visível. */
const TOUR_MAX_JUMP = 1.2;

/**
 * Inicializa a seção.
 * @param {HTMLElement} root
 */
export function initAgendaTour(root) {
  const voters = VOTERS;
  const s = DEFAULT_SETTER;
  const setter = voters[s];
  const others = voters.filter((_, i) => i !== s);
  const p0 = PLANS[0].pos;

  // Caminho curto (até entrar no alvo) e caminho longo (zigue-zague continuado).
  const path = planAgenda(p0, voters, s, POLICY_BOUNDS, { maxJump: TOUR_MAX_JUMP });
  const longPath = planAgenda(p0, voters, s, POLICY_BOUNDS, { maxJump: TOUR_MAX_JUMP, stopAtTarget: false, maxSteps: 8 });
  const finalPlan = longPath[longPath.length - 1];

  const map = new MapView(root.querySelector('[data-role="map"]'), {
    bounds: MAP_BOUNDS, regionBounds: POLICY_BOUNDS, axes: AXES, label: 'Mapa do tour de manipulação de agenda',
  });
  const textBox = root.querySelector('[data-role="step-text"]');
  const tabsBox = root.querySelector('[data-role="tabs"]');
  const prevBtn = root.querySelector('[data-action="prev"]');
  const nextBtn = root.querySelector('[data-action="next"]');

  /** Texto de uma rodada: quem apoia e quanto cada um ganha ou perde. */
  const roundText = (from, to, ally) => {
    const parts = voters.map((v) => `${v.id} ${signed(distance(v.ideal, to) - distance(v.ideal, from))}`);
    return `${setter.id} propõe ${point(to)}, e ${ally.id} apoia: a mudança passa por 2 a 1. Variação das distâncias: ${parts.join(', ')}.`;
  };

  /**
   * Cada passo define o título, o desenho e o texto.
   * @type {{title:string, draw:() => void, text:() => (Node|string)[]}[]}
   */
  const steps = [
    {
      title: '1. O alvo',
      draw: () => drawAgendaScene(map, { voters, setterIndex: s, p0, path: [p0], passVoters: null }),
      text: () => [
        html('p', {}, [`${setter.id} quer chegar a um plano que ${others.map((v) => v.id).join(' e ')} achem pior que A.`]),
        html('p', {}, ['Os círculos tracejados passam por A: dentro de cada um ficam os planos que aquele vizinho prefere a A. A área vermelha, fora dos dois, é o alvo.']),
      ],
    },
    {
      title: '2. Um voto',
      draw: () => drawAgendaScene(map, { voters, setterIndex: s, p0, path: path.slice(0, 2), passVoters: [setter, others[0]], passFrom: path[0] }),
      text: () => [
        html('p', {}, [roundText(path[0], path[1], others[0])]),
        html('p', {}, [`A área verde mostra o que ${setter.id} e ${others[0].id} preferem ao plano anterior. ${setter.id} escolheu o ponto dessa área mais distante de ${others[1].id}.`]),
      ],
    },
    {
      title: '3. Dois votos',
      draw: () => drawAgendaScene(map, { voters, setterIndex: s, p0, path: path.slice(0, 3), passVoters: path.length > 2 ? [setter, others[1]] : null, passFrom: path[1] }),
      text: () => {
        if (path.length < 3) return [html('p', {}, ['Neste cenário, uma única rodada já bastou para chegar ao alvo.'])];
        const reached = isInTarget(path[2], p0, voters, s);
        return [
          html('p', {}, [roundText(path[1], path[2], others[1])]),
          html('p', {}, [`Agora o aliado é ${others[1].id}, e a proposta se afasta de ${others[0].id}. `,
            reached ? 'Com apenas duas votações, o plano já está na região vermelha.' : 'O plano ainda não chegou ao alvo; o processo continua.']),
        ];
      },
    },
    {
      title: '4. Zigue-zague',
      draw: () => drawAgendaScene(map, { voters, setterIndex: s, p0, path: longPath, passVoters: null }),
      text: () => [
        html('p', {}, [`Alternando aliados, ${setter.id} pode continuar quanto quiser. Em ${longPath.length - 1} rodadas, todas aprovadas por maioria, o plano foi de ${point(p0)} para ${point(finalPlan)}.`]),
        html('p', {}, ['Cada passo agrada a uma maioria diferente, mas a soma dos passos prejudica justamente quem ajudou a aprová-los.']),
      ],
    },
    {
      title: '5. Antes e depois',
      draw: () => drawAgendaScene(map, { voters, setterIndex: s, p0, path: [p0, finalPlan], passVoters: null }),
      text: () => [
        html('table', { class: 'data-table' }, [
          html('thead', {}, [html('tr', {}, ['Vizinho', 'Distância até A', 'Distância no final', 'Variação'].map((t) => html('th', { scope: 'col' }, [t])))]),
          html('tbody', {}, voters.map((v) => {
            const before = distance(v.ideal, p0);
            const after = distance(v.ideal, finalPlan);
            return html('tr', { class: after > before ? 'is-worse' : 'is-better' }, [
              html('th', { scope: 'row' }, [v.id]), html('td', {}, [num(before)]), html('td', {}, [num(after)]), html('td', {}, [signed(after - before)]),
            ]);
          })),
        ]),
        html('p', {}, [`Só ${setter.id} terminou mais perto do seu ideal. Quem controla a ordem das votações controla o resultado.`]),
      ],
    },
  ];

  // ---- Abas e navegação ------------------------------------------------
  let current = 0;
  const tabs = steps.map((step, i) => {
    const tab = html('button', {
      class: 'tab', type: 'button', role: 'tab', id: `agenda-tab-${i}`,
      on: { click: () => go(i) },
    }, [step.title]);
    tabsBox.append(tab);
    return tab;
  });

  /** Mostra o passo `i`. */
  function go(i) {
    current = Math.max(0, Math.min(steps.length - 1, i));
    tabs.forEach((t, j) => {
      t.setAttribute('aria-selected', String(j === current));
      t.tabIndex = j === current ? 0 : -1;
    });
    steps[current].draw();
    clear(textBox);
    textBox.append(...steps[current].text());
    prevBtn.disabled = current === 0;
    nextBtn.disabled = current === steps.length - 1;
  }

  // Navegação por teclado entre abas (setas esquerda/direita).
  tabsBox.addEventListener('keydown', (evt) => {
    if (evt.key !== 'ArrowRight' && evt.key !== 'ArrowLeft') return;
    go(current + (evt.key === 'ArrowRight' ? 1 : -1));
    tabs[current].focus();
  });
  prevBtn.addEventListener('click', () => go(current - 1));
  nextBtn.addEventListener('click', () => go(current + 1));
  go(0);
}
