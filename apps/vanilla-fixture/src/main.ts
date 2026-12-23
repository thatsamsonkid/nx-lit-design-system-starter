import '@acme-ds/tokens/tokens.css';
import '@acme-ds/ui/button/define';
import '@acme-ds/ui/link/define';
import '@acme-ds/ui/badge/define';
import './styles.css';

const root = document.documentElement;
const toggle = document.querySelector('#theme-toggle');
const log = document.querySelector('#event-log');

toggle?.addEventListener('click', () => {
  const next = root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
  root.setAttribute('data-theme', next);
  toggle.textContent = next === 'dark' ? 'Switch to light theme' : 'Switch to dark theme';
});

document.body.addEventListener('ds-press', (event) => {
  if (!(log instanceof HTMLElement)) {
    return;
  }
  const detail = (event as CustomEvent<{ originalEvent: Event }>).detail;
  log.textContent = `ds-press from ${event.target instanceof HTMLElement ? event.target.localName : 'unknown'} (${detail.originalEvent.type})`;
});
