/* ------------------------------------------------------------------
   TECHNICAL SETTINGS
   Business details and page wording live in /content and are edited
   through the admin at /admin — not here.
   ------------------------------------------------------------------ */
window.SITE = {
  // Where the quote form is sent.
  //  - Hosting on Netlify: leave as "/" (Netlify Forms captures it, photos included).
  //  - Using Formspree/another service: paste its endpoint URL here.
  formEndpoint: "/",

  // Resize uploaded photos on the fly with Netlify's free image CDN (ignored when previewing locally)
  imageCdn: true
};
