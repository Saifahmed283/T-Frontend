// Google Tag Manager — temporary dual-container period per owner decision.
// Consent Mode v2 defaults must be written before any GTM container loads; the
// custom consent UI later sends `consent update` events for granted categories.
export default function headHtmlBegin() {
  return `
<script>
  /* Vike renders the document shell, so this lives in +headHtmlBegin instead
     of index.html. Apply the saved direction before first paint; the app's
     language store flips the copy after hydration to keep SSR markup stable. */
  (function () {
    var lang = 'en';
    try { lang = localStorage.getItem('tm_lang') || ''; } catch (e) {}
    if (lang !== 'ar') {
      var m = document.cookie.match(/(?:^|;\\s*)tm_lang=(ar|en)(?:;|$)/);
      lang = m ? m[1] : 'en';
    }
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
  })();
</script>
<script>
  window.dataLayer = window.dataLayer || [];
  function gtag(){dataLayer.push(arguments);}
  gtag('consent', 'default', {
    ad_storage: 'denied',
    ad_user_data: 'denied',
    ad_personalization: 'denied',
    analytics_storage: 'denied',
    functionality_storage: 'granted',
    personalization_storage: 'denied',
    security_storage: 'granted',
    wait_for_update: 500
  });
  gtag('set', 'ads_data_redaction', true);
  gtag('set', 'url_passthrough', true);
  gtag('js', new Date());
</script>
<script>
  /* Both containers stay loaded temporarily until the owner confirms which
     one is canonical. The /bkiv/ loader inside the retired container still
     needs to be removed in GTM; it is not referenced by this document. */
  window.dataLayer.push({'gtm.start': Date.now(), event: 'gtm.js', 'gtm.id': 'GTM-WPPBWZ2K'});
  window.dataLayer.push({'gtm.start': Date.now(), event: 'gtm.js', 'gtm.id': 'GTM-PFCD4L4H'});
</script>
<script async src="https://www.googletagmanager.com/gtm.js?id=GTM-WPPBWZ2K"></script>
<script async src="https://www.googletagmanager.com/gtm.js?id=GTM-PFCD4L4H"></script>
  `.trim()
}
