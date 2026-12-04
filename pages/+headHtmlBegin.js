// Consent Mode v2 defaults are established before the consent UI hydrates.
// GTM containers are inserted by the consent provider only after opt-in.
export default function headHtmlBegin() {
  return `
<script data-turnstile-api src="https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit" async defer></script>
<script>
  /* Vike renders the document shell, so this lives in +headHtmlBegin instead
     of index.html. Apply the saved direction before first paint; the app's
     language store flips the copy after hydration to keep SSR markup stable. */
  (function () {
    if (document.documentElement.hasAttribute('data-site-locale')) return;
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
  `.trim()
}
