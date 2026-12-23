// يدمج شيت الأعضاء (كل التبويبات) مع سجل الساعات، ويجمع ساعات كل طالب بالرقم الجامعي
// ويرجع الاسم الأول ومجموع الساعات وعدد المهام فقط
// روابط الشيتات تنحط في Netlify كمتغيرات بيئة عشان ما تنكشف في المستودع:
//   MEMBERS_SHEET_ID  و  HOURS_SHEET_ID  (ومعها اختيارياً MEMBERS_GID و HOURS_GID)

const ID_RE = /الرقم\s*الجامعي|رقم\s*جامعي|الرقم الجامعى|university\s*id|student\s*id/i;
const NAME_RE = /الاسم|اسم|name/i;
const NAT_RE = /رقم\s*الهوية|الهوية|السجل\s*المدني|national\s*id/i;
const HOURS_RE = /مجموع|إجمالي|اجمالي|الساعات|ساعات|hours|total/i;

let cache = { at: 0, map: null };

function csvUrl(id, gid) {
  return `https://docs.google.com/spreadsheets/d/${id}/export?format=csv${gid ? "&gid=" + gid : ""}`;
}

function parseCSV(text) {
  const rows = []; let row = [], val = "", q = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i], n = text[i + 1];
    if (c === '"' && q && n === '"') { val += '"'; i++; }
    else if (c === '"') q = !q;
    else if (c === "," && !q) { row.push(val); val = ""; }
    else if ((c === "\n" || c === "\r") && !q) {
      if (c === "\r" && n === "\n") i++;
      row.push(val); rows.push(row); row = []; val = "";
    } else val += c;
  }
  if (val !== "" || row.length) { row.push(val); rows.push(row); }
  return rows;
}

const digits = s => String(s || "").replace(/[٠-٩]/g, d => "٠١٢٣٤٥٦٧٨٩".indexOf(d)).replace(/[^\d]/g, "");
const clean = s => String(s || "").trim();

// يلقى صف العناوين وأرقام الأعمدة المطلوبة
function table(rows, want) {
  const hi = rows.findIndex(r => r.some(c => ID_RE.test(clean(c))));
  if (hi < 0) throw new Error("ما لقيت عمود الرقم الجامعي");
  const head = rows[hi].map(clean);
  const col = re => head.findIndex(c => re.test(c));
  const cols = { id: col(ID_RE) };
  if (want.includes("name")) cols.name = head.findIndex((c, i) => i !== cols.id && NAME_RE.test(c));
  if (want.includes("nat")) cols.nat = head.findIndex((c, i) => i !== cols.id && NAT_RE.test(c));
  if (want.includes("meta")) {
    cols.ts = head.findIndex(c => /timestamp|طابع|التاريخ/i.test(c));
    cols.dept = head.findIndex(c => /الإدارة|الادارة|اللجنة/.test(c));
  }
  if (want.includes("hours")) {
    // نفضّل عمود المجموع إذا وُجد، وإلا أول عمود فيه "ساعات"
    const total = head.findIndex(c => /مجموع|إجمالي|اجمالي|total/i.test(c));
    cols.hours = total >= 0 ? total : head.findIndex((c, i) => i !== cols.id && HOURS_RE.test(c));
  }
  return { rows: rows.slice(hi + 1), cols };
}

async function fetchText(url) {
  const r = await fetch(url, { redirect: "follow" });
  if (!r.ok) throw new Error("تعذر قراءة الشيت " + r.status);
  return r.text();
}
const fetchRows = async (id, gid) => parseCSV(await fetchText(csvUrl(id, gid)));

// كل تبويبات الشيت (كل إدارة في تبويب). تقدر تحددها يدوياً في MEMBERS_GID مفصولة بفواصل
async function tabs(id, fixed) {
  if (fixed) return fixed.split(",").map(s => s.trim()).filter(Boolean);
  try {
    const html = await fetchText(`https://docs.google.com/spreadsheets/d/${id}/htmlview`);
    const gids = [...new Set([...html.matchAll(/[?&#]gid=(\d+)/g)].map(m => m[1]))];
    if (gids.length) return gids;
  } catch (e) { /* نرجع للتبويب الأول */ }
  return [""];
}

// يحوّل "2:30:00" أو "2.5" أو "3" إلى دقائق
function minutes(v) {
  const s = digits2(v);
  if (!s) return 0;
  if (s.includes(":")) {
    const [h, m = 0, sec = 0] = s.split(":").map(Number);
    return (h || 0) * 60 + (m || 0) + Math.round((sec || 0) / 60);
  }
  const n = parseFloat(s);
  return isFinite(n) ? Math.round(n * 60) : 0;
}
const digits2 = v => String(v || "").replace(/[٠-٩]/g, d => "٠١٢٣٤٥٦٧٨٩".indexOf(d)).replace(/[٫,]/g, ".").replace(/[^\d:.]/g, "");

async function load() {
  if (cache.map && Date.now() - cache.at < 60_000) return cache.map;
  const { MEMBERS_SHEET_ID, MEMBERS_GID, HOURS_SHEET_ID, HOURS_GID } = process.env;
  const gids = await tabs(MEMBERS_SHEET_ID, MEMBERS_GID);
  const [hRows, ...mTabs] = await Promise.all([
    fetchRows(HOURS_SHEET_ID, HOURS_GID),
    ...gids.map(g => fetchRows(MEMBERS_SHEET_ID, g).catch(() => null))
  ]);

  const map = {}, byNat = {};
  for (const rows of mTabs) {
    if (!rows) continue;
    let members;
    try { members = table(rows, ["name", "nat"]); } catch (e) { continue; }
    for (const r of members.rows) {
      const id = digits(r[members.cols.id]);
      if (id.length < 5) continue;
      if (!map[id]) map[id] = { name: clean(r[members.cols.name]), min: 0, tasks: 0 };
      const nat = members.cols.nat >= 0 ? digits(r[members.cols.nat]) : "";
      if (nat.length >= 8) byNat[nat] = id;
    }
  }

  const hours = table(hRows, ["name", "hours", "nat", "meta"]);
  if (hours.cols.hours < 0) throw new Error("ما لقيت عمود الساعات");
  for (const r of hours.rows) {
    let id = digits(r[hours.cols.id]);
    const nat = hours.cols.nat >= 0 ? digits(r[hours.cols.nat]) : "";
    // إذا الرقم الجامعي مكتوب غلط، نحاول نطابق برقم الهوية
    if (!map[id]) id = byNat[id] || byNat[nat] || id;
    if (id.length < 5) continue;
    const rec = map[id] || (map[id] = { name: "", min: 0, tasks: 0 });
    const mm = minutes(r[hours.cols.hours]);
    rec.min += mm;
    rec.tasks++;
    // تفاصيل لملخص الفصل: الشهر والإدارة فقط
    const ts = hours.cols.ts >= 0 ? clean(r[hours.cols.ts]).match(/(\d{1,2})\/(\d{1,2})\/(\d{4})/) : null;
    if (ts) {
      const k = ts[3] + "-" + ts[2].padStart(2, "0");
      (rec.months || (rec.months = {}))[k] = (rec.months[k] || 0) + mm;
      const d = ts[3] + "-" + ts[2].padStart(2, "0") + "-" + ts[1].padStart(2, "0");
      if (!rec.first || d < rec.first) rec.first = d;
    }
    const dp = hours.cols.dept >= 0 ? clean(r[hours.cols.dept]).split(/[\/|-]/).pop().trim().replace(/^(لجنة|لجنه|إدارة|ادارة|اداره)\s+/, "").replace(/\s+/g, " ") : "";
    if (dp) (rec.depts || (rec.depts = {}))[dp] = (rec.depts[dp] || 0) + 1;
    if (!rec.name && hours.cols.name >= 0) rec.name = clean(r[hours.cols.name]);
  }
  cache = { at: Date.now(), map };
  return map;
}

const json = (status, body) => ({
  statusCode: status,
  headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" },
  body: JSON.stringify(body)
});

exports.handler = async event => {
  if (!process.env.MEMBERS_SHEET_ID || !process.env.HOURS_SHEET_ID) return json(503, { error: "not_configured" });
  const q = event.queryStringParameters || {};
  if (q.stats) {
    // أرقام مجمّعة فقط، بدون أي بيانات شخصية
    try {
      const recs = Object.values(await load()).filter(r => r.tasks > 0);
      const min = recs.reduce((a, r) => a + r.min, 0);
      return { ...json(200, { volunteers: recs.length, hours: Math.round(min / 60), tasks: recs.reduce((a, r) => a + r.tasks, 0) }), headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "public, max-age=300" } };
    } catch (e) { console.error(e); return json(502, { error: "sheet_error" }); }
  }
  const id = digits(q.id);
  if (id.length < 5) return json(400, { error: "bad_id" });
  try {
    const rec = (await load())[id];
    if (!rec) return json(404, { found: false });
    const first = rec.name.split(/[\s,،]+/)[0] || "";
    const h = Math.floor(rec.min / 60), m = rec.min % 60;
    const out = { found: true, name: first, hours: h + ":" + String(m).padStart(2, "0") + ":00", tasks: rec.tasks };
    if (q.wrap) {
      const all = Object.values(await load()).filter(r => r.tasks > 0);
      const above = all.filter(r => r.min > rec.min).length;
      out.minutes = rec.min;
      out.top = rec.tasks ? Math.max(1, Math.ceil((above + 1) / all.length * 100)) : null;
      out.months = Object.entries(rec.months || {}).sort().map(([k, v]) => ({ m: k, min: v }));
      out.dept = Object.entries(rec.depts || {}).sort((a, b) => b[1] - a[1])[0]?.[0] || "";
      out.first = rec.first || "";
      out.club = { volunteers: all.length, hours: Math.round(all.reduce((a, r) => a + r.min, 0) / 60) };
    }
    return json(200, out);
  } catch (e) {
    console.error(e);
    return json(502, { error: "sheet_error" });
  }
};
