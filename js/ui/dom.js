/**
 * @module ui/dom
 * Pequenos utilitários para criar elementos HTML e SVG sem bibliotecas.
 */

const SVG_NS = 'http://www.w3.org/2000/svg';

/**
 * Cria um elemento SVG com atributos e filhos.
 * @param {string} tag
 * @param {Record<string, string|number|null|undefined>} [attrs]
 *   atributos com valor null/undefined são ignorados
 * @param {(Node|string)[]} [children]
 * @returns {SVGElement}
 */
export function svg(tag, attrs = {}, children = []) {
  const node = document.createElementNS(SVG_NS, tag);
  setAttrs(node, attrs);
  for (const c of children) node.append(c);
  return node;
}

/**
 * Cria um elemento HTML com atributos e filhos.
 * Atributos especiais: `class` (string) e `on` (objeto evento → handler).
 * @param {string} tag
 * @param {Record<string, any>} [attrs]
 * @param {(Node|string)[]} [children]
 * @returns {HTMLElement}
 */
export function html(tag, attrs = {}, children = []) {
  const node = document.createElement(tag);
  const { on, ...rest } = attrs;
  setAttrs(node, rest);
  if (on) for (const [evt, fn] of Object.entries(on)) node.addEventListener(evt, fn);
  for (const c of children) node.append(c);
  return node;
}

/**
 * Define vários atributos de uma vez.
 * @param {Element} node
 * @param {Record<string, any>} attrs
 */
export function setAttrs(node, attrs) {
  for (const [k, v] of Object.entries(attrs)) {
    if (v === null || v === undefined || v === false) node.removeAttribute(k);
    else node.setAttribute(k, v === true ? '' : String(v));
  }
}

/**
 * Remove todos os filhos de um elemento.
 * @param {Element} node
 */
export function clear(node) {
  while (node.firstChild) node.firstChild.remove();
}

/** Gera ids únicos para clipPath/mask (cada mapa precisa dos seus). */
let uid = 0;
export function uniqueId(prefix = 'id') {
  uid += 1;
  return `${prefix}-${uid}`;
}
