const themeButtons = document.querySelectorAll('[data-theme-choice]');
const themeColor = document.querySelector('meta[name="theme-color"]');
const themeStorageKey = 'fetchvid-theme';

function applyTheme(theme, save = true) {
  const selectedTheme = theme === 'black' ? 'black' : 'white';
  document.documentElement.dataset.theme = selectedTheme;
  themeColor.content = selectedTheme === 'black' ? '#090a0e' : '#f4f5f7';
  themeButtons.forEach((button) => {
    button.setAttribute('aria-pressed', String(button.dataset.themeChoice === selectedTheme));
  });
  if (save) {
    try { localStorage.setItem(themeStorageKey, selectedTheme); } catch {}
  }
}

let savedTheme = 'white';
try { savedTheme = localStorage.getItem(themeStorageKey) || 'white'; } catch {}
applyTheme(savedTheme, false);
themeButtons.forEach((button) => {
  button.addEventListener('click', () => applyTheme(button.dataset.themeChoice));
});

const input = document.querySelector('#video-url');
const form = document.querySelector('#download-form');

document.querySelector('#paste-button').addEventListener('click', async () => {
  try {
    if (!navigator.clipboard?.readText) throw new Error('Clipboard access is unavailable');
    input.value = (await navigator.clipboard.readText()).trim();
    input.dispatchEvent(new Event('input', { bubbles: true }));
    input.focus();
  } catch {
    input.focus();
    input.select();
    document.querySelector('#result').innerHTML = '<div class="notice error" role="alert">Clipboard access is unavailable here. Paste the link into the field instead.</div>';
  }
});

document.querySelector('#clear-button').addEventListener('click', () => {
  input.value = '';
  document.querySelector('#result').replaceChildren();
  input.focus();
});

form.addEventListener('htmx:beforeRequest', () => {
  document.querySelector('#result').replaceChildren();
  document.querySelector('.submit-btn').disabled = true;
});
form.addEventListener('htmx:afterRequest', () => {
  document.querySelector('.submit-btn').disabled = false;
});
form.addEventListener('submit', (event) => {
  if (!input.value.trim()) { event.preventDefault(); input.focus(); }
});
