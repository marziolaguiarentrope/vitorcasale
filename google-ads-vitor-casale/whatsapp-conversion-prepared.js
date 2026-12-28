/* Prepared conversion listener. Not installed on the public site.
   Load Google tag only after marketing consent; connect this flag to the consent manager. */
(() => {
  document.addEventListener('click', event => {
    const link = event.target instanceof Element ? event.target.closest('a[href]') : null;
    if (!link || window.vitorCasaleMarketingConsent !== true || typeof window.gtag !== 'function') return;
    let url; try { url = new URL(link.href); } catch { return; }
    if (!['wa.me', 'api.whatsapp.com', 'web.whatsapp.com'].includes(url.hostname)) return;
    window.gtag('event', 'conversion', { send_to: "AW-18568278528/ETllCPnB088dEIDkhZZF", value: 0, currency: 'BRL' });
  });
})();
