// Theme toggle (dark by default, remembered)
const themeBtn = document.getElementById('theme-toggle');
const syncThemeBtn = () => {
  const dark = document.documentElement.dataset.theme !== 'light';
  themeBtn.setAttribute('aria-label', dark ? 'Switch to light theme' : 'Switch to dark theme');
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute('content', dark ? '#212529' : '#f8f9fa');
};
if (themeBtn) {
  syncThemeBtn();
  themeBtn.addEventListener('click', () => {
    const next = document.documentElement.dataset.theme === 'light' ? 'dark' : 'light';
    document.documentElement.dataset.theme = next;
    try { localStorage.setItem('theme', next); } catch (e) {}
    syncThemeBtn();
  });
}

const year = document.getElementById('year');
if (year) year.textContent = new Date().getFullYear();
