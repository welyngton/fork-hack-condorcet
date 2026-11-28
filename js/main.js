/**
 * Ponto de entrada da aplicação.
 *
 * Cada seção do ensaio é um módulo independente com uma função `init*`
 * que recebe o elemento raiz da seção. Para adicionar uma seção nova:
 *   1. crie o HTML em index.html com um id;
 *   2. crie js/sections/minhaSecao.js exportando initMinhaSecao(root);
 *   3. registre-a na lista SECTIONS abaixo.
 */
import { initTheme } from './ui/theme.js';
import { initCycle } from './sections/cycle.js';
import { initDistances } from './sections/distances.js';
import { initSingleIssue } from './sections/singleIssue.js';
import { initAgendaTour } from './sections/agendaTour.js';
import { initPlayground } from './sections/playground.js';

/** Seletor do elemento raiz → função de inicialização. */
const SECTIONS = [
  ['#sec1', initCycle],
  ['#sec2', initDistances],
  ['#sec2 [data-role="single-issue"]', initSingleIssue],
  ['#sec3', initAgendaTour],
  ['#sec4', initPlayground],
];

function boot() {
  initTheme(document.getElementById('theme-toggle'));
  for (const [selector, init] of SECTIONS) {
    const root = document.querySelector(selector);
    if (!root) continue;
    try {
      init(root);
    } catch (err) {
      // Uma seção com erro não deve derrubar as outras.
      console.error(`Falha ao iniciar ${selector}:`, err);
      root.append(Object.assign(document.createElement('p'), {
        className: 'error', textContent: 'Não foi possível carregar este quadro interativo.',
      }));
    }
  }
}

boot();
