// Applies the saved theme before the first paint. Angular starts later, and the page would flash.
// ThemeService saves the value. The Content-Security-Policy refuses this code inside index.html.
try {
  document.documentElement.style.colorScheme = localStorage.getItem('theme') ?? '';
} catch {
  // The browser blocks the storage: the page keeps the default theme of styles.scss.
}
