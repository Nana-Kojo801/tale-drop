/**
 * The Tale Drop library URL, derived from a game's own base URL
 * (import.meta.env.BASE_URL, which is "<BASE_PATH>/play/<slug>/").
 * Never typed by hand, so it follows whatever base path the site is built with.
 */
export function libraryHref(baseUrl: string): string {
  const b = baseUrl.endsWith('/') ? baseUrl : baseUrl + '/';
  const m = /^(.*\/)play\/[^/]+\/$/.exec(b);
  return m ? m[1] : '/';
}
