// One-time Resend setup for the newsletter: creates the contact properties the sign-up form
// stores, and the "GIIS Robotics newsletter" segment. Run it yourself with your key in .env.local:
//   node --env-file=.env.local scripts/resend-setup.mjs
// Then put the printed segment id in .env.local as RESEND_SEGMENT_ID.
const key = process.env.RESEND_API_KEY;
if (!key) { console.error("Set RESEND_API_KEY in .env.local first."); process.exit(1); }
const call = async (path, body) => {
  const r = await fetch(`https://api.resend.com${path}`, { method: "POST", headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" }, body: JSON.stringify(body) });
  return { ok: r.ok, status: r.status, json: await r.json().catch(() => ({})) };
};
const props = [
  ["role", "string", "reader"], ["grade", "number", 0], ["interests", "string", ""], ["experience", "number", 0],
  ["hours", "number", 0], ["side", "string", ""], ["first_event", "string", ""], ["source", "string", "site"], ["joined_at", "string", ""],
];
for (const [k, type, fallback_value] of props) {
  const r = await call("/contact-properties", { key: k, type, fallback_value });
  if (r.status === 401 || /restricted/i.test(r.json?.message || "")) {
    console.error(`\n${r.json?.message || "Unauthorized"}\nCreate a Resend API key with "Full access" (not "Sending access"), put it in .env.local and run this again.`);
    process.exit(1);
  }
  console.log(r.ok ? `property ${k}: created` : `property ${k}: ${r.json?.message || r.status} (fine if it already exists)`);
}
if (process.env.RESEND_SEGMENT_ID) console.log(`segment: already set (${process.env.RESEND_SEGMENT_ID})`);
else {
  const s = await call("/segments", { name: "GIIS Robotics newsletter" });
  console.log(s.ok ? `\nRESEND_SEGMENT_ID=${s.json.id}\n(add that line to .env.local)` : `segment: ${s.json?.message || s.status}`);
}
