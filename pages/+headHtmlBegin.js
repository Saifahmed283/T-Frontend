// Google Tag Manager — GTM-WPPBWZ2K
export default function headHtmlBegin() {
  return `
<script async src="https://www.googletagmanager.com/gtm.js?id=GTM-WPPBWZ2K"></script>
<script>
  window.dataLayer = window.dataLayer || [];
  function gtag(){dataLayer.push(arguments);}
  gtag('js', new Date());
</script>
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
  `.trim()
}