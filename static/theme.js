function applyTheme(theme) {
  document.documentElement.dataset.theme = theme;
  document.querySelector('meta[name="theme-color"]').content = theme === 'dark' ? '#000000' : '#ffffff';
  const toggle = document.getElementById('theme-toggle');
  if (toggle) {
    toggle.textContent = theme === 'dark' ? '☀' : '☾';
    toggle.setAttribute('aria-pressed', String(theme === 'dark'));
    toggle.setAttribute('aria-label', theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode');
    toggle.title = toggle.getAttribute('aria-label');
  }
  window.dispatchEvent(new Event('themechange'));
}
let initialTheme = 'dark';
try { initialTheme = localStorage.getItem('dudes-dsa-theme') || initialTheme; } catch {}
applyTheme(initialTheme === 'light' ? 'light' : 'dark');
document.addEventListener('DOMContentLoaded', () => {
  applyTheme(document.documentElement.dataset.theme);
  document.getElementById('theme-toggle').onclick = () => {
    const next = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
    try { localStorage.setItem('dudes-dsa-theme', next); } catch {}
    applyTheme(next);
  };
});
window.addEventListener('storage', event => {
  if (event.key === 'dudes-dsa-theme') applyTheme(event.newValue === 'light' ? 'light' : 'dark');
});
