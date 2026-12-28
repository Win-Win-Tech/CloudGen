/** Public Measurement ID for the live cloudgentechnologies.com GA4 stream. */
export const GA_ID =
  process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID?.trim() || "G-XKMY6JJQ1T";

/** Local development hosts that must stay out of the live GA4 property. */
export const GA_LOCAL_HOSTS = ["localhost", "127.0.0.1", "[::1]", "0.0.0.0"];

/**
 * Inline GA4 bootstrap for the root layout.
 *
 * GA4 only counts a returning visitor as an active user once it receives
 * engagement time, and gtag normally holds that back until the visitor leaves
 * the page. Sending one user_engagement event shortly after the page is shown
 * makes short single-page visits appear in Realtime and in user counts.
 * gtag fills in the engagement time it has measured itself.
 */
export function gaBootstrapScript(id: string = GA_ID) {
  return `
window.dataLayer = window.dataLayer || [];
function gtag(){dataLayer.push(arguments);}
window.gtag = gtag;
(function(){
  var id = ${JSON.stringify(id)};
  var host = location.hostname;
  if (${JSON.stringify(GA_LOCAL_HOSTS)}.indexOf(host) !== -1 || /\\.localhost$/.test(host)) {
    window['ga-disable-' + id] = true;
    return;
  }
  gtag('js', new Date());
  gtag('config', id);

  var sent = false, tries = 0, timer = null;
  var since = document.visibilityState === 'visible' ? Date.now() : 0;
  function ready(){ return !!(window.google_tag_manager && window.google_tag_manager[id]); }
  function flush(){
    if (sent || !since || !ready()) return;
    sent = true;
    clearTimeout(timer);
    document.removeEventListener('visibilitychange', onVisibility);
    window.removeEventListener('pagehide', flush);
    gtag('event', 'user_engagement', { engagement_time_msec: Math.max(1, Date.now() - since) });
  }
  function schedule(){
    clearTimeout(timer);
    timer = setTimeout(function(){
      if (ready()) flush();
      else if (++tries < 10) schedule();
    }, 1500);
  }
  function onVisibility(){
    if (document.visibilityState === 'visible') {
      if (!since) since = Date.now();
      schedule();
    } else {
      flush();
      clearTimeout(timer);
      since = 0;
    }
  }
  document.addEventListener('visibilitychange', onVisibility);
  window.addEventListener('pagehide', flush);
  if (since) schedule();
})();
`;
}
