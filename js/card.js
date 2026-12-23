/* بطاقة العضوية */
(function () {
  "use strict";
  const $ = s => document.querySelector(s);
  const el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; };
  const digits = s => String(s || "").replace(/[٠-٩]/g, d => "٠١٢٣٤٥٦٧٨٩".indexOf(d)).replace(/[^\d]/g, "");
  const root = $("#root");
  const KEY = "card-t";
  const isIOS = /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  const isMac = /Macintosh/.test(navigator.userAgent) && !isIOS;
  const params = new URLSearchParams(location.search);
  const scanned = params.get("t");
  let mine = null; try { mine = localStorage.getItem(KEY); } catch (e) {}

  const api = q => fetch("/api/card?" + q).then(async r => ({ status: r.status, body: await r.json().catch(() => ({})) })).catch(() => ({ status: 0, body: {} }));

  function qr(text) {
    const q = qrcode(0, "M"); q.addData(text); q.make();
    const n = q.getModuleCount(), s = 8, c = document.createElement("canvas");
    c.width = c.height = n * s;
    const x = c.getContext("2d"); x.fillStyle = "#06102a";
    for (let r = 0; r < n; r++) for (let k = 0; k < n; k++) if (q.isDark(r, k)) x.fillRect(k * s, r * s, s, s);
    return c;
  }

  function cardEl(c, token) {
    const d = el("div", "mcard" + (c.leader ? " lead" : ""));
    d.append(el("i", "p p1"), el("i", "p p2"), el("i", "p p3"));
    const top = el("div", "mc-top");
    const br = el("div", "mc-brand"); const lg = el("img"); lg.src = "assets/logo-w.webp"; lg.alt = "";
    const bt = el("div"); bt.append(el("b", "", "نادي الإرشاد الأكاديمي"), el("small", "", "جامعة الإمام · " + c.term));
    br.append(lg, bt);
    top.append(br, el("span", "mc-tag", c.leader ? "قيادة النادي" : "عضو"));
    if (!c.active) d.classList.add("off");
    const mid = el("div", "mc-mid");
    mid.append(el("small", "", "بطاقة العضوية"), el("div", "mc-name", c.name));
    if (c.en) mid.append(el("div", "mc-en", c.en));
    const bot = el("div", "mc-bot");
    const meta = el("div", "mc-meta");
    const f = (l, v, cls) => { const x = el("div", cls || ""); x.append(el("small", "", l), el("b", "", v)); return x; };
    meta.append(f("المنصب", c.role), f(c.comLabel || "اللجنة", c.com), f("الرقم الجامعي", c.id));
    const st = el("div", "mc-st" + (c.active ? "" : " off"));
    st.append(el("i"), el("span", "", "العضوية " + c.status));
    meta.append(st);
    const q = el("div", "mc-qr"); q.append(qr(location.origin + "/card.html?t=" + token));
    bot.append(meta, q);
    d.append(top, mid, bot);
    return d;
  }

  const appleSvg = '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M16.37 12.6c-.02-2.2 1.8-3.26 1.88-3.31-1.03-1.5-2.62-1.7-3.18-1.73-1.35-.14-2.64.8-3.33.8-.69 0-1.74-.78-2.87-.76-1.47.02-2.83.86-3.59 2.18-1.53 2.66-.39 6.6 1.1 8.76.73 1.06 1.6 2.24 2.73 2.2 1.1-.04 1.51-.71 2.84-.71 1.32 0 1.7.71 2.86.69 1.18-.02 1.93-1.07 2.65-2.13.84-1.22 1.18-2.41 1.2-2.47-.03-.01-2.3-.88-2.32-3.5zM14.2 6.13c.6-.73 1.01-1.75.9-2.76-.87.04-1.92.58-2.54 1.31-.56.64-1.05 1.67-.92 2.66.97.07 1.96-.5 2.56-1.21z"/></svg>';

  function showCard(c, token, own, wallet) {
    root.textContent = "";
    if (!own) root.append(c.active ? el("p", "ok-badge", "✓ عضوية فعّالة في نادي الإرشاد الأكاديمي") : el("p", "ok-badge bad-badge", "✕ العضوية غير فعّالة"));
    else { root.append(el("h1", "", "هلا " + c.name.split(" ")[0] + " 👋")); root.append(el("p", "lead", "هذي بطاقة عضويتك. احفظها في محفظة جوالك وتكون معك دايم.")); }
    root.append(cardEl(c, token));
    if (!own) return;
    const acts = el("div", "acts");
    if (wallet && c.active) {
      const a = el("a", "wallet"); a.href = "/api/card?pass=" + encodeURIComponent(token);
      a.innerHTML = appleSvg + "<span>أضف إلى Apple Wallet</span>";
      acts.append(a);
      if (!isIOS && !isMac) acts.append(el("p", "wnote", "افتح هالصفحة من جوال آيفون عشان تضيف البطاقة لمحفظتك."));
    } else {
      acts.append(el("p", "wnote", "إضافة البطاقة لـ Apple Wallet بتكون متاحة قريباً. تقدر تفتح بطاقتك من هنا بأي وقت."));
    }
    const out = el("button", "linkish", "مو أنت؟ اعرض بطاقة ثانية"); out.type = "button";
    out.addEventListener("click", () => { try { localStorage.removeItem(KEY); } catch (e) {} gate(); });
    acts.append(out);
    root.append(acts);
  }

  function gate(msg) {
    root.textContent = "";
    root.append(el("p", "kicker", "")); root.lastChild.innerHTML = "<i></i>بطاقة العضوية";
    root.append(el("h1", "", "بطاقة عضويتك في جيبك"));
    root.append(el("p", "lead", "اكتب رقمك الجامعي وآخر 4 أرقام من جوالك المسجّل في النادي، وتطلع لك بطاقتك."));
    const f = el("form", "gate"); f.noValidate = true;
    f.innerHTML = '<label>الرقم الجامعي<input id="cid" inputmode="numeric" autocomplete="off" placeholder="مثال: 445012345"></label>' +
      '<label>آخر 4 أرقام من جوالك<input id="cp4" inputmode="numeric" maxlength="4" autocomplete="off" placeholder="••••"></label>' +
      '<button class="btn btn-gold" id="cgo" type="submit">اعرض بطاقتي</button>' +
      '<p class="msg bad" id="cerr" role="alert" hidden></p>' +
      '<p class="hint">🔒 نتحقق من رقم الجوال عشان ما يقدر أحد يطلّع بطاقتك غيرك.</p>';
    root.append(f);
    const err = t => { const e = $("#cerr"); e.textContent = t; e.hidden = false; };
    if (msg) err(msg);
    f.addEventListener("submit", async e => {
      e.preventDefault(); $("#cerr").hidden = true;
      const id = digits($("#cid").value), p = digits($("#cp4").value);
      if (id.length < 6) return err("اكتب رقمك الجامعي كامل.");
      if (p.length !== 4) return err("اكتب آخر 4 أرقام من جوالك.");
      const b = $("#cgo"); b.disabled = true; b.textContent = "لحظة…";
      const r = await api("id=" + id + "&p=" + p);
      b.disabled = false; b.textContent = "اعرض بطاقتي";
      if (r.status === 200 && r.body.found) {
        try { localStorage.setItem(KEY, r.body.token); } catch (e2) {}
        return showCard(r.body.card, r.body.token, true, r.body.wallet);
      }
      if (r.status === 404) return err("ما لقينا هذا الرقم بين أعضاء النادي. إذا أنت عضو تواصل مع الموارد البشرية.");
      if (r.status === 403) return err("رقم الجوال ما يطابق المسجّل عندنا. تأكد من آخر 4 أرقام.");
      if (r.status === 503) return err("الخدمة بتكون متاحة قريباً.");
      err("تعذّر تحميل البيانات، جرّب بعد شوي.");
    });
    setTimeout(() => $("#cid").focus({ preventScroll: true }), 50);
  }

  async function init() {
    const t = scanned || mine;
    if (!t) return gate();
    root.innerHTML = '<p class="lead">لحظة…</p>';
    const r = await api("t=" + encodeURIComponent(t));
    const own = !!mine && t === mine;
    if (r.status === 200 && r.body.found) return showCard(r.body.card, t, own, r.body.wallet);
    if (scanned && !own) {
      root.textContent = "";
      root.append(el("p", "ok-badge bad-badge", "✕ هذي البطاقة غير صالحة أو العضوية منتهية"));
      const a = el("a", "btn btn-line", "الصفحة الرئيسية"); a.href = "index.html"; root.append(a);
      return;
    }
    try { localStorage.removeItem(KEY); } catch (e) {}
    gate(r.status === 0 ? "تعذّر الاتصال، جرّب بعد شوي." : "");
  }
  const tb = $("[data-theme-btn]");
  if (tb) tb.addEventListener("click", () => {
    const r = document.documentElement;
    const dark = r.dataset.theme === "dark" || (r.dataset.theme !== "light" && !matchMedia("(prefers-color-scheme: light)").matches);
    r.dataset.theme = dark ? "light" : "dark";
    try { localStorage.setItem("theme", r.dataset.theme); } catch (e) {}
  });
  init();
})();
