// بطاقة العضوية: يقرأ شيت الأعضاء، ويطلع بطاقة العضو بعد التحقق، ويولّد بطاقة Apple Wallet
//   GET ?id=الرقم_الجامعي&p=آخر_4_أرقام_من_الجوال  → بيانات البطاقة + رمز خاص فيها
//   GET ?t=الرمز                                   → التحقق من البطاقة (لما أحد يمسح الـQR)
//   GET ?pass=الرمز                                → ملف Apple Wallet (.pkpass)
// المتغيرات في Netlify:
//   CARDS_SHEET_ID (اختياري، يقبل أكثر من شيت بفواصل) وإلا يستخدم MEMBERS_SHEET_ID
//   PASS_KEY_PEM_B64 = مفتاح توقيع Apple Wallet (سري)، و PASS_KEY_PASSPHRASE إذا المفتاح محمي بكلمة مرور
const crypto = require("crypto");
const CERTS = require("../lib/pass-certs");

// الدومين الأساسي للموقع (Netlify يعطيه تلقائياً، ويتغير لحاله لو تغيّر الدومين)
const SITE = (process.env.URL || "https://advisingclubimamu.com").replace(/\/$/, "");
const ID_RE = /الرقم\s*الجامعي|رقم\s*جامعي|الرقم الجامعى|university\s*id|student\s*id/i;

/* ---------- قراءة الشيت ---------- */
function parseCSV(text) {
  const rows = []; let row = [], val = "", q = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i], n = text[i + 1];
    if (c === '"' && q && n === '"') { val += '"'; i++; }
    else if (c === '"') q = !q;
    else if (c === "," && !q) { row.push(val); val = ""; }
    else if ((c === "\n" || c === "\r") && !q) { if (c === "\r" && n === "\n") i++; row.push(val); rows.push(row); row = []; val = ""; }
    else val += c;
  }
  if (val !== "" || row.length) { row.push(val); rows.push(row); }
  return rows;
}
const digits = s => String(s || "").replace(/[٠-٩]/g, d => "٠١٢٣٤٥٦٧٨٩".indexOf(d)).replace(/[^\d]/g, "");
const clean = s => String(s || "").replace(/\s+/g, " ").trim();
async function fetchText(url) { const r = await fetch(url, { redirect: "follow" }); if (!r.ok) throw new Error("sheet " + r.status); return r.text(); }
async function tabs(id) {
  try {
    const html = await fetchText(`https://docs.google.com/spreadsheets/d/${id}/htmlview`);
    const g = [...new Set([...html.matchAll(/[?&#]gid=(\d+)/g)].map(m => m[1]))];
    if (g.length) return g;
  } catch (e) {}
  return [""];
}

let cache = { at: 0, map: null };
async function loadMembers() {
  if (cache.map && Date.now() - cache.at < 120000) return cache.map;
  const ids = String(process.env.CARDS_SHEET_ID || process.env.MEMBERS_SHEET_ID || "").split(",").map(s => s.trim()).filter(Boolean);
  const map = {}, gone = new Set();
  for (const sid of ids) {
    const gids = await tabs(sid);
    const all = await Promise.all(gids.map(g => fetchText(`https://docs.google.com/spreadsheets/d/${sid}/export?format=csv${g ? "&gid=" + g : ""}`).then(parseCSV).catch(() => null)));
    for (const rows of all) {
      if (!rows) continue;
      // التبويب فيه كتل: سطر عنوان (الإدارة أو اللجنة) ← سطر عناوين الأعمدة ← الأعضاء
      const tabTitle = clean((rows.find(r => r.some(c => clean(c))) || [""]).find(c => clean(c)) || "");
      const withdrawnTab = /منسحب|انسحب|مفصول|سابق/.test(tabTitle);
      const tabDept = /^(الإدارة|الادارة)$/.test(tabTitle) ? "رئاسة النادي" : /إدارة|ادارة|اداره/.test(tabTitle) ? tabTitle : "";
      let col = null, block = "";
      for (let i = 0; i < rows.length; i++) {
        const r = rows[i], cells = r.map(clean), filled = cells.filter(Boolean);
        if (cells.some(c => ID_RE.test(c))) {
          const find = (re, not) => cells.findIndex(c => re.test(c) && !(not && not.test(c)));
          col = {
            id: find(ID_RE), name: find(/الاسم|الأسم|اسم/, /انجليزي|إنجليزي|english/i), en: find(/انجليزي|إنجليزي|english/i),
            phone: find(/جوال|هاتف|phone|mobile/i), role: find(/المنصب|دورك|الدور|role/i),
            dept: find(/^الإدارة$|^الادارة$/), com: find(/^اللجنة$|^اللجنه$/), no: find(/رقم\s*العضوية|رقم العضويه/)
          };
          // عنوان الكتلة: أقرب سطر فيه خانة وحدة فوق العناوين
          block = "";
          for (let j = i - 1; j >= 0; j--) { const f = rows[j].map(clean).filter(Boolean); if (f.length === 1) { block = f[0]; break; } if (f.length > 1) break; }
          continue;
        }
        if (!col || !filled.length) continue;
        const id = digits(r[col.id]);
        if (id.length < 6) continue;
        const get = k => (col[k] >= 0 ? clean(r[col[k]]) : "");
        const m = map[id] || (map[id] = { id });
        const set = (k, v) => { if (v && !m[k]) m[k] = v; };
        if (withdrawnTab) { gone.add(id); set("name", get("name")); set("phone", digits(get("phone"))); set("role", get("role")); continue; }
        set("name", get("name")); set("en", get("en")); set("phone", digits(get("phone")));
        set("role", get("role")); set("dept", get("dept") || tabDept); set("no", digits(get("no")));
        set("com", get("com") || (/^لجن/.test(block) ? block : ""));
        m.active = true;
      }
    }
  }
  // المنسحب تطلع بطاقته بحالة «غير فعّالة»
  gone.forEach(id => { if (map[id] && !map[id].active) map[id].active = false; });
  Object.keys(map).forEach(k => { if (!map[k].name) delete map[k]; });
  cache = { at: Date.now(), map };
  return map;
}

/* ---------- الرمز الخاص بكل بطاقة ---------- */
const SECRET = () => process.env.CARD_SECRET || crypto.createHash("sha256").update("irshad-card|" + (process.env.CARDS_SHEET_ID || process.env.MEMBERS_SHEET_ID || "")).digest("hex");
const tokenOf = id => Buffer.from(id).toString("base64url") + "." + crypto.createHmac("sha256", SECRET()).update(id).digest("base64url").slice(0, 16);
function fromToken(t) {
  const [a, sig] = String(t || "").split(".");
  if (!a || !sig) return null;
  let id; try { id = Buffer.from(a, "base64url").toString(); } catch (e) { return null; }
  const want = crypto.createHmac("sha256", SECRET()).update(id).digest("base64url").slice(0, 16);
  return sig.length === want.length && crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(want)) ? id : null;
}

/* ---------- شكل البيانات ---------- */
const isLeader = m => /قائد|رئيس|نائب|مشرف/.test(m.role || "");
function view(m) {
  let com = m.com || "";
  const rc = (m.role || "").match(/لجن[ةه]\s+.+/);
  if (!com && rc) com = rc[0].replace(/^لجنه/, "لجنة");
  const role = m.role || (com ? "عضو " + com : "عضو");
  return {
    name: m.name, en: m.en ? m.en.replace(/\b\w/g, c => c.toUpperCase()) : "",
    id: m.id, role, com: com || m.dept || "—", comLabel: com ? "اللجنة" : "الإدارة", dept: m.dept || "",
    active: m.active !== false, status: m.active !== false ? "فعّالة" : "غير فعّالة",
    leader: isLeader(m), term: "الفصل الأول 1448هـ"
  };
}

/* ---------- Apple Wallet ---------- */
function envKey() {
  const looksKey = v => /PRIVATE KEY/.test(v) || /PRIVATE KEY/.test(Buffer.from(v, "base64").toString("utf8"));
  const names = Object.keys(process.env).filter(k => /PASS|WALLET|PKPASS|SIGN/i.test(k) && /KEY/i.test(k) && !/PHRASE|PASSWORD|_PW/i.test(k));
  names.sort((a, b) => (a === "PASS_KEY_PEM_B64" ? -1 : b === "PASS_KEY_PEM_B64" ? 1 : 0));
  for (const k of names) { const v = String(process.env[k] || "").trim(); if (v && looksKey(v)) return v; }
  return "";
}
const passphrase = () => process.env.PASS_KEY_PASSPHRASE || undefined;
function signerKey() {
  const v = envKey();
  if (!v) return null;
  return /BEGIN/.test(v) ? Buffer.from(v.replace(/\\n/g, "\n")) : Buffer.from(v, "base64");
}
const b64env = n => (process.env[n] ? Buffer.from(process.env[n], "base64") : null);

async function makePass(m, token) {
  const { PKPass } = require("passkit-generator");
  const A = require("../lib/pass-assets");
  const v = view(m);
  const files = {};
  Object.entries(A).forEach(([k, val]) => { files[k] = Buffer.from(val, "base64"); });
  const url = `${SITE}/card.html?t=${token}`;
  files["pass.json"] = Buffer.from(JSON.stringify({
    formatVersion: 1,
    passTypeIdentifier: process.env.PASS_TYPE_ID || CERTS.passTypeId,
    teamIdentifier: process.env.PASS_TEAM_ID || CERTS.teamId,
    serialNumber: "irshad-member-" + m.id,
    organizationName: "نادي الإرشاد الأكاديمي",
    description: "بطاقة عضوية نادي الإرشاد الأكاديمي",
    logoText: "نادي الإرشاد الأكاديمي",
    backgroundColor: !v.active ? "rgb(60,64,74)" : v.leader ? "rgb(13,45,84)" : "rgb(6,16,42)",
    foregroundColor: "rgb(255,255,255)",
    labelColor: "rgb(220,189,130)",
    sharingProhibited: true,
    generic: {
      primaryFields: [{ key: "name", label: "الاسم", value: v.name, textAlignment: "PKTextAlignmentRight" }],
      secondaryFields: [
        { key: "id", label: "الرقم الجامعي", value: v.id },
        { key: "role", label: "المنصب", value: v.role, textAlignment: "PKTextAlignmentRight" }
      ],
      auxiliaryFields: [
        { key: "status", label: "حالة العضوية", value: v.status },
        { key: "com", label: v.comLabel, value: v.com, textAlignment: "PKTextAlignmentRight" }
      ],
      backFields: [
        ...(v.dept ? [{ key: "dept", label: "الإدارة", value: v.dept }] : []),
        ...(v.en ? [{ key: "en", label: "Name", value: v.en }] : []),
        { key: "term", label: "الفصل", value: v.term },
        { key: "link", label: "التحقق من البطاقة", value: url },
        { key: "club", label: "نادي الإرشاد الأكاديمي", value: "جامعة الإمام محمد بن سعود الإسلامية — نرشدك.. لتحقق طموحك" }
      ]
    },
    barcodes: [{ format: "PKBarcodeFormatQR", message: url, messageEncoding: "iso-8859-1", altText: "الرقم الجامعي " + v.id }]
  }));
  const pass = new PKPass(files, {
    wwdr: b64env("PASS_WWDR_PEM_B64") || Buffer.from(CERTS.wwdr),
    signerCert: b64env("PASS_CERT_PEM_B64") || Buffer.from(CERTS.cert),
    signerKey: signerKey(),
    signerKeyPassphrase: passphrase()
  });
  pass.localize("en", { "الاسم": "الاسم" });
  return pass.getAsBuffer();
}

const json = (status, body) => ({ statusCode: status, headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" }, body: JSON.stringify(body) });

exports.handler = async event => {
  if (!process.env.CARDS_SHEET_ID && !process.env.MEMBERS_SHEET_ID) return json(503, { error: "not_configured" });
  const q = event.queryStringParameters || {};
  let map;
  try { map = await loadMembers(); } catch (e) { console.error(e); return json(502, { error: "sheet_error" }); }

  // ملف Apple Wallet
  if (q.pass) {
    const id = fromToken(q.pass), m = id && map[id];
    if (!m) return json(404, { error: "not_found" });
    if (!signerKey()) return json(503, { error: "wallet_not_configured" });
    try {
      const buf = await makePass(m, q.pass);
      return { statusCode: 200, headers: { "Content-Type": "application/vnd.apple.pkpass", "Content-Disposition": `attachment; filename="irshad-${m.id}.pkpass"`, "Cache-Control": "no-store" }, body: buf.toString("base64"), isBase64Encoded: true };
    } catch (e) { console.error(e); return json(500, { error: "pass_failed" }); }
  }

  // التحقق من بطاقة (QR)
  if (q.t) {
    const id = fromToken(q.t), m = id && map[id];
    if (!id) return json(404, { error: "bad_token" });
    if (!m) return json(200, { found: false, active: false });
    const v = view(m);
    return json(200, { found: true, active: v.active, card: v, wallet: !!signerKey() });
  }

  // طلب البطاقة: الرقم الجامعي + آخر 4 أرقام من الجوال
  const id = digits(q.id), p4 = digits(q.p).slice(-4);
  if (id.length < 6 || p4.length !== 4) return json(400, { error: "bad_input" });
  const m = map[id];
  if (!m) return json(404, { found: false });
  if (!m.phone || m.phone.slice(-4) !== p4) return json(403, { error: "phone_mismatch" });
  const t = tokenOf(id);
  return json(200, { found: true, card: view(m), token: t, wallet: !!signerKey() });
};
