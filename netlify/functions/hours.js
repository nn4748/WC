// يدمج شيت الأعضاء وشيت الساعات بالرقم الجامعي، ويرجع الاسم والساعات فقط
// روابط الشيتات تنحط في Netlify كمتغيرات بيئة عشان ما تنكشف في المستودع:
//   MEMBERS_SHEET_ID  و  HOURS_SHEET_ID  (ومعها اختيارياً MEMBERS_GID و HOURS_GID)

const ID_RE = /الرقم\s*الجامعي|رقم\s*جامعي|الرقم الجامعى|university\s*id|student\s*id/i;
const NAME_RE = /الاسم|اسم|name/i;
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
  if (want.includes("hours")) {
    // نفضّل عمود المجموع إذا وُجد، وإلا أول عمود فيه "ساعات"
    const total = head.findIndex(c => /مجموع|إجمالي|اجمالي|total/i.test(c));
    cols.hours = total >= 0 ? total : head.findIndex((c, i) => i !== cols.id && HOURS_RE.test(c));
  }
  return { rows: rows.slice(hi + 1), cols };
}

async function fetchRows(id, gid) {
  const r = await fetch(csvUrl(id, gid), { redirect: "follow" });
  if (!r.ok) throw new Error("تعذر قراءة الشيت " + r.status);
  return parseCSV(await r.text());
}

async function load() {
  if (cache.map && Date.now() - cache.at < 60_000) return cache.map;
  const { MEMBERS_SHEET_ID, MEMBERS_GID, HOURS_SHEET_ID, HOURS_GID } = process.env;
  const [mRows, hRows] = await Promise.all([
    fetchRows(MEMBERS_SHEET_ID, MEMBERS_GID),
    fetchRows(HOURS_SHEET_ID, HOURS_GID)
  ]);
  const members = table(mRows, ["name"]);
  const hours = table(hRows, ["name", "hours"]);
  if (hours.cols.hours < 0) throw new Error("ما لقيت عمود الساعات");

  const map = {};
  for (const r of members.rows) {
    const id = digits(r[members.cols.id]);
    if (id) map[id] = { name: clean(r[members.cols.name]), hours: "0" };
  }
  for (const r of hours.rows) {
    const id = digits(r[hours.cols.id]);
    if (!id) continue;
    const rec = map[id] || (map[id] = { name: clean(r[hours.cols.name]), hours: "0" });
    rec.hours = clean(r[hours.cols.hours]) || "0";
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
  const id = digits(event.queryStringParameters && event.queryStringParameters.id);
  if (id.length < 5) return json(400, { error: "bad_id" });
  try {
    const rec = (await load())[id];
    if (!rec) return json(404, { found: false });
    const first = rec.name.split(/[\s,،]+/)[0] || "";
    return json(200, { found: true, name: first, hours: rec.hours });
  } catch (e) {
    console.error(e);
    return json(502, { error: "sheet_error" });
  }
};
