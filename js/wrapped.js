/* ملخّص فصلك — قصة من بيانات الساعات التطوعية */
(function () {
  "use strict";
  const HOST = /localhost|127\.0\.0\.1/.test(location.hostname) ? "advisingclubimamu.com" : location.hostname;
  const $ = s => document.querySelector(s);
  const el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; };
  const digits = s => String(s || "").replace(/[٠-٩]/g, d => "٠١٢٣٤٥٦٧٨٩".indexOf(d)).replace(/[^\d]/g, "");
  const story = $("#story"), gate = $("#gate"), slidesBox = $("#slides"), bars = $("#bars");
  const monthName = new Intl.DateTimeFormat("ar-u-ca-gregory-nu-latn", { month: "long" });
  const dayFmt = new Intl.DateTimeFormat("ar-u-ca-gregory-nu-latn", { day: "numeric", month: "long" });
  const hWord = h => h === 1 ? "ساعة" : h === 2 ? "ساعتين" : (h >= 3 && h <= 10) ? "ساعات" : "ساعة";
  const tWord = n => n === 1 ? "مهمة وحدة" : n === 2 ? "مهمتين" : (n >= 3 && n <= 10) ? n + " مهام" : n + " مهمة";
  let data = null, idx = 0, slides = [], shareBlob = null;

  try { const last = sessionStorage.getItem("vh-id"); if (last) $("#wid").value = last; } catch (e) {}

  /* ———— الاستعلام ———— */
  const fail = t => { const e = $("#werr"); e.textContent = t; e.hidden = false; };
  $("#wf").addEventListener("submit", async e => {
    e.preventDefault();
    $("#werr").hidden = true;
    const id = digits($("#wid").value);
    if (id.length < 5) return fail("اكتب رقمك الجامعي كامل.");
    const b = $("#wgo"); b.disabled = true; b.textContent = "لحظة…";
    let r = null;
    try {
      const res = await fetch("/api/hours?wrap=1&id=" + encodeURIComponent(id));
      r = res.status === 404 ? { found: false } : res.status === 503 ? { soon: true } : res.ok ? await res.json() : null;
    } catch (e2) { r = null; }
    b.disabled = false; b.textContent = "ابدأ";
    if (!r) return fail("تعذّر تحميل البيانات، جرّب بعد شوي.");
    if (r.soon) return fail("الخدمة بتكون متاحة قريباً.");
    if (!r.found) return fail("ما لقينا هذا الرقم، تأكد من كتابته صح.");
    if (!r.tasks) return fail("ما لقينا مهام مسجّلة لك هالفصل. سجّل مهامك في نموذج الساعات وارجع لنا 💛");
    try { sessionStorage.setItem("vh-id", id); } catch (e3) {}
    data = r;
    build();
  });

  /* ———— بناء الشرائح ———— */
  function build() {
    const min = +data.minutes || 0, h = Math.floor(min / 60), m = min % 60;
    const name = data.name || "";
    slidesBox.textContent = "";
    slides = [];

    add(s => {
      s.append(el("p", "k", "الفصل الأول · 1448هـ"));
      s.append(el("h2", "", "هلا " + name + " 👋"));
      s.append(el("p", "", "هالفصل ما كان عادي. خلّنا نرجع مع بعض لكل اللي قدمته في نادي الإرشاد الأكاديمي."));
    });

    add(s => {
      s.append(el("p", "k", "مجموع عطائك"));
      const big = el("div", "big", String(h));
      big.append(el("small", "", hWord(h) + (m ? " و" + m + " دقيقة" : "") + " تطوعية"));
      s.append(big);
      const lec = Math.round(min / 50);
      if (lec >= 2) s.append(el("p", "", "يعني تقريباً " + lec + " محاضرة كاملة، قضيتها تخدم زملاءك 🎓"));
    });

    add(s => {
      s.append(el("p", "k", "إنجازاتك"));
      s.append(el("h2", "", "أنجزت " + tWord(+data.tasks)));
      const row = el("div", "pill-row");
      if (data.dept) { const p = el("span"); p.append("أغلبها مع "); p.append(el("b", "", data.dept)); row.append(p); }
      if (data.first) { const p = el("span"); p.append("أول مهمة: "); p.append(el("b", "", dayFmt.format(new Date(data.first + "T12:00:00")))); row.append(p); }
      s.append(row);
    });

    const months = monthsRange(data.months || []);
    if (months.some(x => x.min)) add(s => {
      const hot = months.reduce((a, b) => b.min > a.min ? b : a, months[0]);
      s.append(el("p", "k", "إيقاعك خلال الفصل"));
      s.append(el("h2", "", "أكثر شهر نشطت فيه: " + monthName.format(new Date(hot.m + "-15T12:00:00"))));
      const ch = el("div", "chart");
      const max = Math.max(...months.map(x => x.min)) || 1;
      months.forEach(x => {
        const d = el("div", x === hot ? "hot" : "");
        const hh = Math.round(x.min / 60);
        d.append(el("em", "", hh ? hh + "س" : ""));
        const bar = el("i"); bar.dataset.h = Math.max(4, Math.round(x.min / max * 100)) + "%"; bar.style.height = "4%";
        d.append(bar, el("small", "", monthName.format(new Date(x.m + "-15T12:00:00"))));
        ch.append(d);
      });
      s.append(ch);
    }, s => s.querySelectorAll(".chart i").forEach(i => { i.style.height = i.dataset.h; }));

    add(s => {
      const top = +data.top || 100, club = data.club || {};
      if (top <= 50) {
        s.append(el("p", "k", "مكانك بين المتطوعين"));
        s.append(el("h2", "", top <= 10 ? "أنت من نخبة النادي 🔥" : "أنت من الأكثر عطاءً ⭐"));
        s.append(el("p", "", "ساعاتك تحطك ضمن أعلى " + top + "٪ من متطوعي النادي."));
        const r = el("div", "ring");
        r.innerHTML = '<svg viewBox="0 0 200 200"><circle class="t" cx="100" cy="100" r="88"/><circle class="v" cx="100" cy="100" r="88"/></svg>';
        const b = el("b", "", top + "٪"); b.append(el("small", "", "الأعلى عطاءً"));
        r.append(b);
        s.append(r);
        s.dataset.ring = Math.max(.06, 1 - top / 100);
      } else {
        s.append(el("p", "k", "مع بعض نصنع الفرق"));
        s.append(el("h2", "", "كل ساعة منك فرقت 💛"));
      }
      if (club.volunteers) s.append(el("p", "", "ومعك " + club.volunteers + " متطوع، قدمنا هالفصل " + club.hours + " ساعة لطلاب الجامعة."));
    }, s => { const v = s.querySelector(".ring .v"); if (v) v.style.strokeDashoffset = 553 - 553 * +s.dataset.ring; });

    add(s => {
      s.append(el("p", "k", "خلّها ذكرى"));
      s.append(el("h2", "", "شكراً يا " + name + " 🤍"));
      const img = el("img", "share-img"); img.alt = "بطاقة ملخّص فصلك"; img.id = "shareImg";
      s.append(img);
      const acts = el("div", "acts");
      const sh = el("button", "btn btn-gold", "شارك البطاقة"); sh.type = "button"; sh.id = "shareBtn";
      const dl = el("button", "btn btn-line", "حمّل الصورة"); dl.type = "button"; dl.id = "dlBtn";
      const again = el("button", "btn btn-line btn-sm", "↺ من البداية"); again.type = "button";
      again.addEventListener("click", () => go(0));
      acts.append(sh, dl);
      s.append(acts);
      const a2 = el("div", "acts"); a2.append(again); s.append(a2);
      sh.addEventListener("click", share);
      dl.addEventListener("click", download);
    });

    bars.textContent = "";
    slides.forEach(() => bars.append(el("i")));
    gate.hidden = true;
    $("#footNav").hidden = false;
    renderCard().catch(() => {});
    go(0);
  }

  function add(fill, onShow) {
    const s = el("div", "slide");
    fill(s);
    s._show = onShow;
    slidesBox.append(s);
    slides.push(s);
  }

  // من أول شهر في الفصل لين الشهر الحالي
  function monthsRange(list) {
    const map = Object.fromEntries(list.map(x => [x.m, x.min]));
    const now = new Date(), endKey = now.getFullYear() + "-" + String(now.getMonth() + 1).padStart(2, "0");
    const keys = Object.keys(map).sort();
    let start = keys[0] && keys[0] < "2026-09" ? keys[0] : "2026-09";
    let end = keys.length && keys[keys.length - 1] > endKey ? keys[keys.length - 1] : endKey;
    if (end > "2027-01") end = keys.length ? keys[keys.length - 1] : "2026-12";
    const out = [];
    let [y, mo] = start.split("-").map(Number);
    for (let guard = 0; guard < 8; guard++) {
      const k = y + "-" + String(mo).padStart(2, "0");
      if (k > end) break;
      out.push({ m: k, min: map[k] || 0 });
      mo++; if (mo > 12) { mo = 1; y++; }
    }
    return out;
  }

  function go(i) {
    idx = Math.max(0, Math.min(slides.length - 1, i));
    slides.forEach((s, j) => s.classList.toggle("on", j === idx));
    [...bars.children].forEach((b, j) => b.classList.toggle("on", j <= idx));
    story.classList.toggle("final", idx === slides.length - 1);
    $("#pos").textContent = (idx + 1) + " / " + slides.length;
    const s = slides[idx];
    if (s._show) requestAnimationFrame(() => requestAnimationFrame(() => s._show(s)));
  }
  $("#zNext").addEventListener("click", () => go(idx + 1));
  $("#bNext").addEventListener("click", () => go(idx + 1));
  $("#zPrev").addEventListener("click", () => go(idx - 1));
  addEventListener("keydown", e => {
    if (!data) return;
    if (e.key === "ArrowLeft" || e.key === " ") { e.preventDefault(); go(idx + 1); }
    if (e.key === "ArrowRight") go(idx - 1);
  });

  /* ———— بطاقة المشاركة (مقاس ستوري) ———— */
  async function renderCard() {
    const W = 1080, H = 1920;
    const c = document.createElement("canvas"); c.width = W; c.height = H;
    const x = c.getContext("2d");
    try { await Promise.all(['600 120px "Readex Pro"', '500 60px "IBM Plex Sans Arabic"', '600 60px "IBM Plex Sans Arabic"'].map(f => document.fonts.load(f, "عطاء abc 123"))); } catch (e) {}
    const logo = await new Promise(res => { const i = new Image(); i.onload = () => res(i); i.onerror = () => res(null); i.src = "assets/logo-w.webp"; });

    const g = x.createLinearGradient(0, 0, 0, H); g.addColorStop(0, "#0a1d42"); g.addColorStop(1, "#040b1f");
    x.fillStyle = g; x.fillRect(0, 0, W, H);
    const rg = x.createRadialGradient(900, 0, 0, 900, 0, 900); rg.addColorStop(0, "rgba(13,45,84,.95)"); rg.addColorStop(1, "rgba(13,45,84,0)");
    x.fillStyle = rg; x.fillRect(0, 0, W, H);
    const rg2 = x.createRadialGradient(0, H, 0, 0, H, 800); rg2.addColorStop(0, "rgba(220,189,130,.16)"); rg2.addColorStop(1, "rgba(220,189,130,0)");
    x.fillStyle = rg2; x.fillRect(0, 0, W, H);

    const pill = (px, py, w, h, fill, stroke) => {
      x.beginPath(); const r = h / 2;
      x.moveTo(px + r, py); x.arcTo(px + w, py, px + w, py + h, r); x.arcTo(px + w, py + h, px, py + h, r); x.arcTo(px, py + h, px, py, r); x.arcTo(px, py, px + w, py, r); x.closePath();
      if (fill) { x.fillStyle = fill; x.fill(); }
      if (stroke) { x.strokeStyle = stroke; x.lineWidth = 3; x.stroke(); }
    };
    pill(-80, 150, 330, 86, "#0D2D54"); pill(760, 120, 380, 86, "rgba(131,149,168,.22)");
    pill(820, 250, 200, 86, "#dcbd82"); pill(-60, 300, 230, 86, null, "rgba(214,226,245,.18)");
    pill(700, 1680, 440, 86, "#0D2D54"); pill(-90, 1720, 300, 86, "rgba(131,149,168,.18)");

    const cg = x.createRadialGradient(540, 300, 20, 540, 360, 170); cg.addColorStop(0, "#163a6a"); cg.addColorStop(1, "#081a3a");
    x.beginPath(); x.arc(540, 360, 150, 0, Math.PI * 2); x.fillStyle = cg; x.fill();
    x.lineWidth = 3; x.strokeStyle = "rgba(220,189,130,.55)"; x.stroke();
    if (logo) { const lw = 160, lh = lw * logo.height / logo.width; x.drawImage(logo, 540 - lw / 2, 360 - lh / 2 - 6, lw, lh); }

    x.direction = "rtl"; x.textAlign = "center"; x.textBaseline = "alphabetic";
    x.fillStyle = "#dcbd82"; x.font = '600 46px "IBM Plex Sans Arabic"'; x.fillText("ملخّص فصلي · 1448هـ", 540, 640);
    x.fillStyle = "#eef2f8"; x.font = '600 84px "Readex Pro"'; x.fillText(data.name || "", 540, 750);

    const min = +data.minutes || 0, h = Math.floor(min / 60), m = min % 60;
    x.fillStyle = "#dcbd82"; x.font = '600 330px "Readex Pro"'; x.fillText(String(h), 540, 1110);
    x.fillStyle = "#eef2f8"; x.font = '500 54px "IBM Plex Sans Arabic"'; x.fillText(hWord(h) + (m ? " و" + m + " دقيقة" : "") + " تطوعية", 540, 1200);

    const lines = [tWord(+data.tasks) + " أنجزتها"];
    if (data.dept) lines.push("أغلبها مع " + data.dept);
    if (+data.top <= 50) lines.push("من أعلى " + data.top + "٪ من متطوعي النادي");
    lines.forEach((t, i) => {
      const y = 1270 + i * 112;
      pill(170, y, 740, 92, "rgba(255,255,255,.04)", "rgba(214,226,245,.16)");
      x.fillStyle = "#eef2f8"; x.font = '500 42px "IBM Plex Sans Arabic"'; x.fillText(t, 540, y + 60);
    });

    x.fillStyle = "#a3b2c9"; x.font = '500 38px "IBM Plex Sans Arabic"'; x.fillText("نادي الإرشاد الأكاديمي · جامعة الإمام", 540, 1660);
    x.direction = "ltr"; x.fillStyle = "#dcbd82"; x.font = '500 34px "IBM Plex Sans Arabic"'; x.fillText(HOST, 540, 1860);

    shareBlob = await new Promise(r => c.toBlob(r, "image/png"));
    const img = $("#shareImg"); if (img && shareBlob) img.src = URL.createObjectURL(shareBlob);
  }

  async function share() {
    if (!shareBlob) await renderCard();
    const file = new File([shareBlob], "ملخص-فصلي.png", { type: "image/png" });
    if (navigator.canShare && navigator.canShare({ files: [file] })) {
      try { await navigator.share({ files: [file], title: "ملخّص فصلي", text: "فصلي مع نادي الإرشاد الأكاديمي ✨ " + HOST + "/wrapped.html" }); } catch (e) {}
    } else download();
  }
  function download() {
    if (!shareBlob) return;
    const a = document.createElement("a");
    a.href = URL.createObjectURL(shareBlob); a.download = "ملخص-فصلي.png";
    document.body.append(a); a.click(); a.remove();
  }
})();
