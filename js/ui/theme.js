/**
 * @module ui/theme
 * Alternância entre tema claro e escuro.
 *
 * Sem escolha salva, segue a preferência do sistema (prefers-color-scheme).
 * A escolha do usuário fica em localStorage; o acesso é protegido por
 * try/catch porque o armazenamento pode estar bloqueado (aba anônima etc.).
 */

const STORAGE_KEY = 'condorcet-theme';

function readSaved() {
  try {
    return localStorage.getItem(STORAGE_KEY);
  } catch {
    return null;
  }
}

function save(theme) {
  try {
    localStorage.setItem(STORAGE_KEY, theme);
  } catch {
    /* armazenamento indisponível: a escolha vale só nesta visita */
  }
}

/** Tema efetivo atual ('light' ou 'dark'). */
function currentTheme() {
  const explicit = document.documentElement.dataset.theme;
  if (explicit) return explicit;
  return window.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

/**
 * Liga o botão de alternância de tema.
 * @param {HTMLButtonElement} button
 */
export function initTheme(button) {
  const saved = readSaved();
  if (saved === 'light' || saved === 'dark') document.documentElement.dataset.theme = saved;

  const sync = () => {
    const theme = currentTheme();
    button.textContent = theme === 'dark' ? 'Tema claro' : 'Tema escuro';
    button.setAttribute('aria-pressed', String(theme === 'dark'));
  };
  button.addEventListener('click', () => {
    const next = currentTheme() === 'dark' ? 'light' : 'dark';
    document.documentElement.dataset.theme = next;
    save(next);
    sync();
  });
  sync();
}
