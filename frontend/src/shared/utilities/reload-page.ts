/**
 * Reloads the page. In its own module so tests can mock it: jsdom's
 * `location.reload` can't be spied on.
 */
export function reloadPage() {
  window.location.reload()
}
