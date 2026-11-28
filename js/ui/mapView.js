/**
 * @module ui/mapView
 * Componente de mapa 2D em SVG, reutilizado por todas as seções.
 *
 * Responsabilidades:
 *  - converter coordenadas do problema (praça × iluminação) em pixels;
 *  - desenhar grade e eixos;
 *  - oferecer camadas (`layer`) que as seções limpam e redesenham;
 *  - desenhar formas recorrentes: eleitores, planos, discos, regiões;
 *  - tornar pontos arrastáveis (mouse, toque e teclado).
 *
 * As cores vêm de variáveis CSS (ver css/styles.css), então o tema
 * claro/escuro funciona sem tocar neste arquivo.
 */
import { svg, clear, uniqueId } from './dom.js';
import { clampToBox, distance } from '../core/geometry.js';

/** @typedef {import('../core/geometry.js').Point} Point */
/** @typedef {import('../core/geometry.js').Box} Box */
/** @typedef {import('../core/voting.js').Voter} Voter */
/** @typedef {import('../core/voting.js').Plan} Plan */

/** Margens internas (px) para caber os rótulos dos eixos. */
const MARGIN = { top: 12, right: 14, bottom: 40, left: 46 };

/** Ordem de desenho: camadas posteriores ficam por cima. */
const LAYERS = ['grid', 'regions', 'circles', 'lines', 'points', 'overlay'];

export class MapView {
  /**
   * @param {HTMLElement} container elemento onde o SVG será inserido
   * @param {{bounds: Box, axes: {x:string, y:string}, unit?: number, label?: string}} options
   *   unit = pixels por unidade da escala
   */
  constructor(container, { bounds, axes, unit = 56, label = 'Mapa' }) {
    this.bounds = bounds;
    this.axes = axes;
    this.unit = unit;
    this.width = MARGIN.left + MARGIN.right + (bounds.xMax - bounds.xMin) * unit;
    this.height = MARGIN.top + MARGIN.bottom + (bounds.yMax - bounds.yMin) * unit;

    this.root = svg('svg', {
      viewBox: `0 0 ${this.width} ${this.height}`,
      class: 'map',
      role: 'img',
      'aria-label': label,
    });
    this.defs = svg('defs');
    this.root.append(this.defs);
    this.#addArrowMarker();
    this.#addPlotClip();

    /** @type {Record<string, SVGGElement>} */
    this.layers = {};
    for (const name of LAYERS) {
      const g = /** @type {SVGGElement} */ (svg('g', { class: `layer-${name}` }));
      // Regiões e círculos são recortados à área do gráfico, para não
      // invadirem as margens dos eixos.
      if (name === 'regions' || name === 'circles') g.setAttribute('clip-path', `url(#${this.plotClipId})`);
      this.layers[name] = g;
      this.root.append(g);
    }
    container.append(this.root);
    this.drawGrid();
  }

  // ---------------------------------------------------------------------
  // Conversão de coordenadas
  // ---------------------------------------------------------------------

  /** Coordenadas do problema → pixels do SVG (o eixo y é invertido). */
  toScreen([x, y]) {
    return [
      MARGIN.left + (x - this.bounds.xMin) * this.unit,
      MARGIN.top + (this.bounds.yMax - y) * this.unit,
    ];
  }

  /** Pixels do SVG → coordenadas do problema. */
  fromScreen([px, py]) {
    return [
      this.bounds.xMin + (px - MARGIN.left) / this.unit,
      this.bounds.yMax - (py - MARGIN.top) / this.unit,
    ];
  }

  /** Converte um evento de ponteiro na posição correspondente no mapa. */
  eventToPoint(evt) {
    const pt = this.root.createSVGPoint();
    pt.x = evt.clientX;
    pt.y = evt.clientY;
    const local = pt.matrixTransform(this.root.getScreenCTM().inverse());
    return this.fromScreen([local.x, local.y]);
  }

  // ---------------------------------------------------------------------
  // Camadas
  // ---------------------------------------------------------------------

  /** Devolve a camada pedida (opcionalmente limpando-a antes). */
  layer(name, { reset = false } = {}) {
    const g = this.layers[name];
    if (reset) clear(g);
    return g;
  }

  /** Limpa todas as camadas, exceto a grade. */
  clearAll() {
    for (const name of LAYERS) if (name !== 'grid') clear(this.layers[name]);
    // Remove clipPaths/masks criados por regiões anteriores.
    for (const node of [...this.defs.querySelectorAll('[data-dynamic]')]) node.remove();
  }

  // ---------------------------------------------------------------------
  // Desenho básico
  // ---------------------------------------------------------------------

  /** Grade a cada unidade, com marcas e nomes dos eixos. */
  drawGrid() {
    const g = this.layer('grid', { reset: true });
    const { xMin, xMax, yMin, yMax } = this.bounds;
    for (let x = Math.ceil(xMin); x <= xMax; x++) {
      const [px, top] = this.toScreen([x, yMax]);
      const [, bottom] = this.toScreen([x, yMin]);
      g.append(svg('line', { x1: px, y1: top, x2: px, y2: bottom, class: 'grid-line' }));
      g.append(svg('text', { x: px, y: bottom + 16, class: 'tick', 'text-anchor': 'middle' }, [String(x)]));
    }
    for (let y = Math.ceil(yMin); y <= yMax; y++) {
      const [left, py] = this.toScreen([xMin, y]);
      const [right] = this.toScreen([xMax, y]);
      g.append(svg('line', { x1: left, y1: py, x2: right, y2: py, class: 'grid-line' }));
      g.append(svg('text', { x: left - 8, y: py + 4, class: 'tick', 'text-anchor': 'end' }, [String(y)]));
    }
    const [cx, bottom] = this.toScreen([(xMin + xMax) / 2, yMin]);
    g.append(svg('text', { x: cx, y: bottom + 34, class: 'axis-label', 'text-anchor': 'middle' }, [`${this.axes.x} →`]));
    const [left, cy] = this.toScreen([xMin, (yMin + yMax) / 2]);
    g.append(
      svg('text', {
        x: left - 32, y: cy, class: 'axis-label', 'text-anchor': 'middle',
        transform: `rotate(-90 ${left - 32} ${cy})`,
      }, [`${this.axes.y} →`]),
    );
  }

  /** clipPath com o retângulo da área do gráfico. */
  #addPlotClip() {
    this.plotClipId = uniqueId('plot');
    const [x, y] = this.toScreen([this.bounds.xMin, this.bounds.yMax]);
    this.defs.append(svg('clipPath', { id: this.plotClipId }, [
      svg('rect', {
        x, y,
        width: (this.bounds.xMax - this.bounds.xMin) * this.unit,
        height: (this.bounds.yMax - this.bounds.yMin) * this.unit,
      }),
    ]));
  }

  /** Marcador de seta usado por `arrow()`. */
  #addArrowMarker() {
    this.arrowId = uniqueId('arrow');
    this.defs.append(
      svg('marker', {
        id: this.arrowId, viewBox: '0 0 10 10', refX: 9, refY: 5,
        markerWidth: 7, markerHeight: 7, orient: 'auto-start-reverse',
      }, [svg('path', { d: 'M0,0 L10,5 L0,10 z', class: 'arrow-head' })]),
    );
  }

  /** Segmento de reta entre dois pontos do mapa. */
  line(layerName, p, q, attrs = {}) {
    const [x1, y1] = this.toScreen(p);
    const [x2, y2] = this.toScreen(q);
    const node = svg('line', { x1, y1, x2, y2, ...attrs });
    this.layer(layerName).append(node);
    return node;
  }

  /**
   * Seta de p até q, encurtada nas pontas para não cobrir os marcadores.
   * @param {number} [trim=14] pixels removidos em cada ponta
   */
  arrow(layerName, p, q, attrs = {}, trim = 14) {
    const [x1, y1] = this.toScreen(p);
    const [x2, y2] = this.toScreen(q);
    const len = Math.hypot(x2 - x1, y2 - y1) || 1;
    const t = Math.min(trim, len / 3) / len;
    const node = svg('line', {
      x1: x1 + (x2 - x1) * t, y1: y1 + (y2 - y1) * t,
      x2: x2 - (x2 - x1) * t, y2: y2 - (y2 - y1) * t,
      'marker-end': `url(#${this.arrowId})`, ...attrs,
    });
    this.layer(layerName).append(node);
    return node;
  }

  /** Círculo centrado em `center` com raio em UNIDADES do mapa. */
  disk(layerName, center, radius, attrs = {}) {
    const [cx, cy] = this.toScreen(center);
    const node = svg('circle', { cx, cy, r: radius * this.unit, ...attrs });
    this.layer(layerName).append(node);
    return node;
  }

  /** Retângulo de limites (caixa) desenhado no mapa. */
  box(layerName, box, attrs = {}) {
    const [x, y] = this.toScreen([box.xMin, box.yMax]);
    const [x2, y2] = this.toScreen([box.xMax, box.yMin]);
    const node = svg('rect', { x, y, width: x2 - x, height: y2 - y, ...attrs });
    this.layer(layerName).append(node);
    return node;
  }

  /**
   * Ponto ideal de um eleitor (círculo com rótulo).
   * @param {Voter} voter
   * @param {number} index usado para escolher a cor (voter-0, voter-1…)
   */
  voter(voter, index, { layerName = 'points', className = '' } = {}) {
    const g = svg('g', { class: `voter voter-${index} ${className}`, 'data-id': voter.id });
    g.append(svg('circle', { cx: 0, cy: 0, r: 9 }));
    g.append(svg('text', { x: 0, y: -14, 'text-anchor': 'middle' }, [voter.id]));
    this.moveTo(g, voter.ideal);
    this.layer(layerName).append(g);
    return g;
  }

  /**
   * Plano (quadrado com letra).
   * @param {Plan} plan
   */
  plan(plan, { layerName = 'points', className = '' } = {}) {
    const g = svg('g', { class: `plan ${className}`, 'data-id': plan.id });
    g.append(svg('rect', { x: -11, y: -11, width: 22, height: 22, rx: 4 }));
    g.append(svg('text', { x: 0, y: 5, 'text-anchor': 'middle' }, [plan.id]));
    this.moveTo(g, plan.pos);
    this.layer(layerName).append(g);
    return g;
  }

  /**
   * Reposiciona um marcador (criado por `voter`, `plan` ou `marker`) sem
   * recriá-lo. Importante durante o arraste: recriar o nó perderia o
   * "pointer capture" e o arraste pararia.
   * @param {SVGElement} node
   * @param {Point} p
   */
  moveTo(node, p) {
    const [x, y] = this.toScreen(p);
    node.setAttribute('transform', `translate(${x} ${y})`);
  }

  /**
   * Marcador circular genérico, posicionado por `moveTo`.
   * @param {string} layerName
   * @param {Point} p
   * @param {string} className
   * @param {string} [text] rótulo opcional acima do ponto
   */
  marker(layerName, p, className, text) {
    const g = svg('g', { class: className });
    g.append(svg('circle', { cx: 0, cy: 0, r: 8 }));
    if (text) g.append(svg('text', { x: 0, y: -13, 'text-anchor': 'middle' }, [text]));
    this.moveTo(g, p);
    this.layer(layerName).append(g);
    return g;
  }

  /** Ponto genérico (por exemplo, o plano em teste ou a rodada atual). */
  dot(layerName, p, attrs = {}, radius = 7) {
    const [cx, cy] = this.toScreen(p);
    const node = svg('circle', { cx, cy, r: radius, ...attrs });
    this.layer(layerName).append(node);
    return node;
  }

  /** Texto no mapa, deslocado em pixels. */
  label(layerName, p, text, { dx = 0, dy = 0, ...attrs } = {}) {
    const [x, y] = this.toScreen(p);
    const node = svg('text', { x: x + dx, y: y + dy, ...attrs }, [text]);
    this.layer(layerName).append(node);
    return node;
  }

  // ---------------------------------------------------------------------
  // Regiões
  // ---------------------------------------------------------------------

  /**
   * Região das propostas que vencem `current` por maioria.
   *
   * Para cada eleitor i, os pontos que ele prefere a `current` formam um
   * disco centrado no seu ideal, com raio ‖ideal − current‖. Uma proposta
   * passa se estiver em pelo menos dois discos: a região é a união das
   * interseções par a par (as "lentes"). Desenhamos cada lente como um
   * círculo recortado (clipPath) pelo outro.
   *
   * @param {string} layerName
   * @param {Voter[]} voters
   * @param {Point} current
   * @param {Record<string,string>} [attrs]
   */
  majorityRegion(layerName, voters, current, attrs = {}) {
    const g = svg('g', attrs);
    for (let i = 0; i < voters.length; i++) {
      for (let j = i + 1; j < voters.length; j++) {
        const clipId = uniqueId('lens');
        const [cx, cy] = this.toScreen(voters[j].ideal);
        this.defs.append(
          svg('clipPath', { id: clipId, 'data-dynamic': '' }, [
            svg('circle', { cx, cy, r: distance(voters[j].ideal, current) * this.unit }),
          ]),
        );
        const [ix, iy] = this.toScreen(voters[i].ideal);
        g.append(svg('circle', {
          cx: ix, cy: iy, r: distance(voters[i].ideal, current) * this.unit, 'clip-path': `url(#${clipId})`,
        }));
      }
    }
    this.layer(layerName).append(g);
    return g;
  }

  /**
   * Região FORA de todos os círculos dados (dentro da área do mapa).
   * Usada para a região-alvo: planos piores que o inicial para certos eleitores.
   *
   * @param {string} layerName
   * @param {{center: Point, radius: number}[]} circles
   * @param {Record<string,string>} [attrs]
   */
  outsideRegion(layerName, circles, attrs = {}) {
    const maskId = uniqueId('outside');
    const [x, y] = this.toScreen([this.bounds.xMin, this.bounds.yMax]);
    const w = (this.bounds.xMax - this.bounds.xMin) * this.unit;
    const h = (this.bounds.yMax - this.bounds.yMin) * this.unit;
    const mask = svg('mask', { id: maskId, 'data-dynamic': '' }, [
      svg('rect', { x, y, width: w, height: h, fill: 'white' }),
    ]);
    for (const c of circles) {
      const [cx, cy] = this.toScreen(c.center);
      mask.append(svg('circle', { cx, cy, r: c.radius * this.unit, fill: 'black' }));
    }
    this.defs.append(mask);
    const node = svg('rect', { x, y, width: w, height: h, mask: `url(#${maskId})`, ...attrs });
    this.layer(layerName).append(node);
    return node;
  }

  // ---------------------------------------------------------------------
  // Interação
  // ---------------------------------------------------------------------

  /**
   * Torna um elemento arrastável. A posição é limitada a `limits`
   * (padrão: área do mapa) e arredondada para 0,05 unidade.
   *
   * Também funciona pelo teclado: com o foco no elemento, as setas movem
   * 0,1 (ou 0,5 com Shift).
   *
   * @param {SVGElement} node
   * @param {() => Point} getPos devolve a posição atual
   * @param {(p: Point) => void} onMove chamado com a nova posição
   * @param {{limits?: Box, label?: string}} [options]
   */
  makeDraggable(node, getPos, onMove, { limits = this.bounds, label = 'Ponto arrastável' } = {}) {
    const snap = (p) => clampToBox([Math.round(p[0] * 20) / 20, Math.round(p[1] * 20) / 20], limits);
    node.classList.add('draggable');
    node.setAttribute('tabindex', '0');
    node.setAttribute('role', 'slider');
    node.setAttribute('aria-label', `${label}. Use as setas para mover.`);

    node.addEventListener('pointerdown', (evt) => {
      evt.preventDefault();
      node.setPointerCapture(evt.pointerId);
      node.classList.add('dragging');
      const move = (e) => onMove(snap(this.eventToPoint(e)));
      const up = () => {
        node.classList.remove('dragging');
        node.removeEventListener('pointermove', move);
        node.removeEventListener('pointerup', up);
        node.removeEventListener('pointercancel', up);
      };
      node.addEventListener('pointermove', move);
      node.addEventListener('pointerup', up);
      node.addEventListener('pointercancel', up);
    });

    node.addEventListener('keydown', (evt) => {
      const step = evt.shiftKey ? 0.5 : 0.1;
      const deltas = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, step], ArrowDown: [0, -step] };
      const d = deltas[evt.key];
      if (!d) return;
      evt.preventDefault();
      const [x, y] = getPos();
      onMove(snap([x + d[0], y + d[1]]));
    });
  }

  /**
   * Chama `handler(ponto)` quando o usuário clica numa área do mapa.
   * @param {(p: Point, evt: PointerEvent) => void} handler
   */
  onClick(handler) {
    this.root.addEventListener('click', (evt) => {
      const p = this.eventToPoint(evt);
      const { xMin, xMax, yMin, yMax } = this.bounds;
      if (p[0] < xMin || p[0] > xMax || p[1] < yMin || p[1] > yMax) return;
      handler(p, evt);
    });
  }
}
