/** Reloads the page. Tests mock this module rather than `window.location`. */
export function reloadPage() {
  // jsdom's `location.reload` can't be spied on, hence this module
  window.location.reload()
}
