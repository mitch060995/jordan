/* =========================================================
   Quote form handler (Cloudflare Pages Function: POST /api/quote)
   Emails each quote request, photos attached, through Resend.

   Settings (Cloudflare Pages → the project → Settings → Variables and Secrets):
     RESEND_API_KEY  (secret)  API key from resend.com
     QUOTE_TO                  where quotes go, e.g. jordan@aligntiling.com.au (comma-separate for several)
     QUOTE_FROM                sender on a domain verified in Resend,
                               e.g. "Align Tiling website <quotes@aligntiling.com.au>"
                               (until the domain is verified, leave it unset: Resend's test sender
                               onboarding@resend.dev only delivers to the Resend account's own email)
   ========================================================= */

const MAX_PHOTOS = 6;
const MAX_TOTAL_BYTES = 25 * 1024 * 1024; // Resend allows 40 MB per email after encoding

const json = (body, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });

const esc = (s) =>
  String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

function toBase64(buf) {
  const bytes = new Uint8Array(buf);
  let bin = "";
  for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
  return btoa(bin);
}

export async function onRequestPost({ request, env }) {
  if (!env.RESEND_API_KEY || !env.QUOTE_TO) return json({ ok: false, error: "Form is not set up yet" }, 500);

  let form;
  try { form = await request.formData(); } catch { return json({ ok: false, error: "Bad form data" }, 400); }

  // Spam trap: real people never fill the hidden "company" field
  if ((form.get("company") || "").toString().trim()) return json({ ok: true });

  const f = (k) => (form.get(k) || "").toString().trim().slice(0, 5000);
  const d = { name: f("name"), phone: f("phone"), email: f("email"), suburb: f("suburb"), job: f("job"), message: f("message") };
  if (!d.name || !d.phone || !d.email) return json({ ok: false, error: "Missing name, phone or email" }, 400);
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(d.email)) return json({ ok: false, error: "Invalid email" }, 400);

  const attachments = [];
  let total = 0;
  for (let i = 1; i <= MAX_PHOTOS; i++) {
    const file = form.get("photo" + i);
    if (!file || typeof file === "string" || !file.size) continue;
    total += file.size;
    if (total > MAX_TOTAL_BYTES) return json({ ok: false, error: "Photos too large" }, 413);
    const name = (file.name || `photo-${i}.jpg`).replace(/[^\w.\- ]+/g, "_").slice(0, 100);
    attachments.push({ filename: name, content: toBase64(await file.arrayBuffer()) });
  }

  const rows = [["Name", d.name], ["Phone", d.phone], ["Email", d.email], ["Suburb", d.suburb], ["Job", d.job || "Not specified"]];
  const tel = d.phone.replace(/[^\d+]/g, "");
  const html =
    `<h2 style="font-family:sans-serif">New quote request</h2>` +
    `<table style="font-family:sans-serif;border-collapse:collapse">` +
    rows.map(([k, v]) => `<tr><td style="padding:4px 16px 4px 0;color:#777">${k}</td><td style="padding:4px 0"><b>${esc(v)}</b></td></tr>`).join("") +
    `</table>` +
    `<p style="font-family:sans-serif;white-space:pre-wrap">${esc(d.message) || "<i>No message</i>"}</p>` +
    `<p style="font-family:sans-serif">${attachments.length} photo(s) attached. ` +
    `<a href="tel:${esc(tel)}">Call ${esc(d.name)}</a> or just reply to this email.</p>`;
  const text =
    rows.map(([k, v]) => `${k}: ${v}`).join("\n") + `\n\n${d.message || "(no message)"}\n\n${attachments.length} photo(s) attached.`;

  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${env.RESEND_API_KEY}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      from: env.QUOTE_FROM || "Website quote form <onboarding@resend.dev>",
      to: env.QUOTE_TO.split(",").map((s) => s.trim()).filter(Boolean),
      reply_to: d.email,
      subject: `Quote request: ${d.name}${d.suburb ? ", " + d.suburb : ""}`.slice(0, 200),
      html,
      text,
      attachments,
    }),
  });
  if (!res.ok) {
    console.log("Resend error", res.status, await res.text());
    return json({ ok: false, error: "Email failed to send" }, 502);
  }
  return json({ ok: true });
}
