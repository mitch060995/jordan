/* ------------------------------------------------------------------
   TECHNICAL SETTINGS
   Business details and page wording live in /content and are edited
   through the admin at /admin — not here.
   ------------------------------------------------------------------ */
window.SITE = {
  // Where the quote form is sent: the Cloudflare function in /functions/api/quote.js,
  // which emails each request (photos attached) to Jordan through Resend.
  formEndpoint: "/api/quote",

  // Resize photos on the fly so phones don't download full-size uploads.
  //  false        – serve photos as they are (works everywhere)
  //  "cloudflare" – use Cloudflare Image Transformations; switch on only after the custom domain is
  //                 added and Images → Transformations is enabled for it in the Cloudflare dashboard
  imageCdn: false
};
