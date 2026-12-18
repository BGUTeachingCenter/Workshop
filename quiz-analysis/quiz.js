// לוח ניתוח שאלות לבוחן.
// הקובץ נקרא בדפדפן בלבד (FileReader). אין fetch, אין localStorage, אין שליחה לשרת:
// הנתונים חיים רק בזיכרון של העמוד, ונעלמים בניקוי, ברענון או בסגירה.
// עמודות של שמות, אימייל ומספר זהות לא נקראות בכלל.
(function () {
  "use strict";

  const $ = (id) => document.getElementById(id);
  const fileInput = $("file"), pickBtn = $("pick"), clearBtn = $("clear"), drop = $("drop");
  const msg = $("msg"), out = $("out");

  const MAX_BYTES = 20 * 1024 * 1024;
  const GROUP_SHARE = 0.27;          // קבוצה עליונה/תחתונה: 27% (השיטה המקובלת)
  const D_GOOD = 0.3, D_WEAK = 0.2;  // ספי מדד ההבחנה
  const EASY = 0.9;                  // מעל זה כמעט כולם צודקים - אין מה להבחין
  const SMALL_CLASS = 20;

  // ---------- קריאת הקובץ ----------

  pickBtn.addEventListener("click", () => fileInput.click());
  fileInput.addEventListener("change", () => { if (fileInput.files[0]) handleFile(fileInput.files[0]); });
  clearBtn.addEventListener("click", clearAll);

  ["dragenter", "dragover"].forEach((t) => drop.addEventListener(t, (e) => { e.preventDefault(); drop.classList.add("over"); }));
  ["dragleave", "drop"].forEach((t) => drop.addEventListener(t, (e) => { e.preventDefault(); drop.classList.remove("over"); }));
  drop.addEventListener("drop", (e) => { const f = e.dataTransfer?.files?.[0]; if (f) handleFile(f); });
  // גרירה שמחטיאה את האזור לא תפתח את הקובץ בלשונית
  window.addEventListener("dragover", (e) => e.preventDefault());
  window.addEventListener("drop", (e) => e.preventDefault());

  function clearAll() {
    model = null;
    fileInput.value = "";
    out.hidden = true;
    ["stats", "summary", "cards"].forEach((id) => { $(id).innerHTML = ""; });
    clearBtn.hidden = true;
    setMsg("");
  }

  function setMsg(text, kind) {
    msg.textContent = text;
    msg.className = "qa-msg" + (kind ? " " + kind : "");
  }

  function handleFile(file) {
    clearAll();
    if (!/\.csv$/i.test(file.name) && file.type && !/csv|text|excel/i.test(file.type)) {
      setMsg("הקובץ שנבחר אינו קובץ CSV. יש לבחור את קובץ התגובות שיוצא ממודל בפורמט CSV.", "err"); return;
    }
    if (file.size > MAX_BYTES) { setMsg("הקובץ גדול מדי (מעל 20MB).", "err"); return; }
    const reader = new FileReader();
    reader.onerror = () => setMsg("לא הצלחנו לקרוא את הקובץ.", "err");
    reader.onload = () => {
      try {
        const text = decode(reader.result);
        prepare(parseCSV(text));
        render();
        clearBtn.hidden = false;
      } catch (err) {
        setMsg(err.message || "משהו השתבש בקריאת הקובץ.", "err");
      }
    };
    reader.readAsArrayBuffer(file);
  }

  // UTF-8 (ייצוא ממודל), ואם לא - windows-1255 (קובץ שנשמר מחדש באקסל בעברית)
  function decode(buf) {
    try { return new TextDecoder("utf-8", { fatal: true }).decode(buf); }
    catch { return new TextDecoder("windows-1255").decode(buf); }
  }

  // ---------- CSV ----------

  function detectDelimiter(text) {
    const firstLine = text.split(/\r?\n/, 1)[0] || "";
    const counts = { ",": 0, ";": 0, "\t": 0 };
    let inQ = false;
    for (const ch of firstLine) {
      if (ch === '"') inQ = !inQ;
      else if (!inQ && ch in counts) counts[ch]++;
    }
    return Object.keys(counts).reduce((a, b) => (counts[b] > counts[a] ? b : a), ",");
  }

  function parseCSV(text) {
    text = text.replace(/^﻿/, "");
    const d = detectDelimiter(text);
    const rows = [];
    let row = [], field = "", inQ = false;
    for (let i = 0; i < text.length; i++) {
      const ch = text[i];
      if (inQ) {
        if (ch === '"') {
          if (text[i + 1] === '"') { field += '"'; i++; } else inQ = false;
        } else field += ch;
      } else if (ch === '"') inQ = true;
      else if (ch === d) { row.push(field); field = ""; }
      else if (ch === "\n" || ch === "\r") {
        if (ch === "\r" && text[i + 1] === "\n") i++;
        row.push(field); rows.push(row); row = []; field = "";
      } else field += ch;
    }
    if (field !== "" || row.length) { row.push(field); rows.push(row); }
    return rows.filter((r) => r.some((c) => c.trim() !== ""));
  }

  // ---------- זיהוי עמודות ----------

  const norm = (s) => String(s ?? "").replace(/ /g, " ").replace(/\s+/g, " ").trim();
  const lower = (s) => norm(s).toLowerCase();

  function findColumns(header) {
    const cols = { grade: -1, gradeMax: null, state: -1, questions: {} };
    header.forEach((raw, i) => {
      const h = lower(raw);
      const numM = h.match(/(\d+)\s*$/);
      const n = numM ? +numM[1] : null;
      if (n != null && /(right|correct|נכונ)/.test(h)) {
        (cols.questions[n] ||= {}).right = i;
      } else if (n != null && /^(response|answer|תגובה|תשובה)(\s|\d|$)/.test(h)) {
        (cols.questions[n] ||= {}).resp = i;
      } else if (n != null && /^(question|שאלה)(\s|\d|$)/.test(h)) {
        (cols.questions[n] ||= {}).text = i;
      } else if (cols.grade < 0 && /^(grade|ציו[ןנ])/.test(h)) {
        cols.grade = i;
        const m = h.match(/\/\s*([\d.,]+)/);
        if (m) cols.gradeMax = toNum(m[1]);
      } else if (cols.state < 0 && /^(state|status|מצב)/.test(h)) {
        cols.state = i;
      }
    });
    return cols;
  }

  function toNum(s) {
    s = norm(s);
    if (!s || s === "-") return null;
    if (!s.includes(".") && /^\-?\d+,\d+$/.test(s)) s = s.replace(",", ".");
    const v = Number(s);
    return Number.isFinite(v) ? v : null;
  }

  const isBlank = (v) => v === "" || v === "-" || v === "–";

  // תשובה רב־ברירה: "A; B" ו־"B; A" הן אותה בחירה. מסדרים את החלקים לסדר קבוע.
  function canon(v) {
    v = norm(v);
    if (!v.includes(";")) return v;
    return v.split(/\s*;\s*/).filter(Boolean).sort((a, b) => a.localeCompare(b, "he")).join("; ");
  }

  function sameAnswer(a, b) {
    if (a === b) return true;
    const x = toNum(a), y = toNum(b);
    return x != null && y != null && Math.abs(x - y) < 1e-9;
  }

  const most = (list) => {
    const m = new Map();
    list.forEach((v) => m.set(v, (m.get(v) || 0) + 1));
    return [...m.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] || "";
  };

  // ---------- ניתוח ----------

  // המודל נשמר רק בזיכרון של העמוד (משתנה), ונמחק בניקוי
  let model = null;

  function prepare(rows) {
    if (rows.length < 2) throw new Error("הקובץ ריק, או שיש בו רק שורת כותרות.");
    const cols = findColumns(rows[0]);
    const qNums = Object.keys(cols.questions).map(Number)
      .filter((n) => cols.questions[n].resp != null)
      .sort((a, b) => a - b);
    if (!qNums.length) {
      throw new Error("לא נמצאו בקובץ עמודות של תגובות (למשל Response 1 או תגובה 1). יש לייצא ממודל את דוח התגובות (Responses) ולא את דוח הציונים.");
    }

    let skippedState = 0;
    const students = [];
    for (const r of rows.slice(1)) {
      // שורת "ממוצע כללי" שמודל מוסיף בסוף הקובץ
      if (r.some((c) => /overall average|ממוצע כולל|ממוצע כללי/i.test(c))) continue;
      if (cols.state >= 0) {
        const st = lower(r[cols.state]);
        if (st && /(in progress|never submitted|overdue|abandoned|בתהליך|לא הוגש|באיחור|ננטש)/.test(st)) { skippedState++; continue; }
      }
      const answers = qNums.map((n) => {
        const q = cols.questions[n];
        const resp = isBlank(norm(r[q.resp])) ? "" : canon(r[q.resp]);
        const right = q.right != null && !isBlank(norm(r[q.right])) ? canon(r[q.right]) : "";
        return { resp, right };
      });
      const grade = cols.grade >= 0 ? toNum(r[cols.grade]) : null;
      if (answers.every((a) => !a.resp) && grade == null) continue;
      students.push({ answers, grade });
    }
    if (!students.length) throw new Error("לא נמצאו בקובץ ניסיונות שהוגשו.");

    const n = students.length;
    const hasKey = qNums.map((_, qi) => students.some((s) => s.answers[qi].right));
    const maxGrade = cols.gradeMax || Math.max(0, ...students.map((s) => s.grade ?? 0)) || null;
    const hasGrades = !!maxGrade && students.some((s) => s.grade != null);
    if (!hasGrades && !hasKey.some(Boolean)) {
      throw new Error("בקובץ אין עמודת ציון ואין עמודות של תשובות נכונות, ולכן אי אפשר לדעת מה נכון. במודל, בדוח התגובות, יש לסמן ״תשובה נכונה״ (Right answer) ולהוריד שוב.");
    }

    // ניחוש של התשובה הנכונה כשאין עמודת תשובה נכונה:
    // התשובה הנפוצה ביותר אצל בעלי הציונים הגבוהים
    const k = Math.max(1, Math.round(n * GROUP_SHARE));
    const byGrade = hasGrades ? students.filter((s) => s.grade != null).sort((a, b) => b.grade - a.grade) : students;
    const guess = qNums.map((_, qi) => hasKey[qi] ? null
      : most(byGrade.slice(0, hasGrades ? k : n).map((s) => s.answers[qi].resp).filter(Boolean)));

    model = { qNums, students, n, k, hasKey, guess, override: qNums.map(() => null), maxGrade, hasGrades, skippedState };
  }

  // התשובה הנכונה לסטודנט בשאלה: מהקובץ, או מה שסומן/נוחש
  const keyFor = (qi, a) => model.override[qi] ?? (model.hasKey[qi] ? a.right : model.guess[qi]);
  const isCorrect = (qi, a) => !!a.resp && !!keyFor(qi, a) && sameAnswer(a.resp, keyFor(qi, a));

  function compute() {
    const { students, qNums, n, k } = model;
    students.forEach((s) => {
      const nCorrect = s.answers.filter((a, qi) => isCorrect(qi, a)).length;
      s.score = model.hasGrades && s.grade != null ? s.grade / model.maxGrade : nCorrect / qNums.length;
    });
    const sorted = students.map((s, i) => ({ s, i })).sort((a, b) => b.s.score - a.s.score || a.i - b.i).map((x) => x.s);
    const upper = sorted.slice(0, k), lower_ = sorted.slice(-k);

    const questions = qNums.map((num, qi) => {
      const counts = new Map();
      let blanks = 0, correct = 0;
      students.forEach((s) => {
        const a = s.answers[qi];
        if (!a.resp) { blanks++; return; }
        const c = counts.get(a.resp) || { answer: a.resp, count: 0, correct: false };
        c.count++;
        if (isCorrect(qi, a)) { c.correct = true; correct++; }
        counts.set(a.resp, c);
      });
      // התשובה הנכונה מופיעה בגרף גם אם אף אחד לא בחר בה
      const key = model.override[qi] ?? (model.hasKey[qi] ? most(students.map((s) => s.answers[qi].right).filter(Boolean)) : model.guess[qi]);
      if (key && ![...counts.values()].some((c) => c.correct)) counts.set(key, { answer: key, count: 0, correct: true });

      const options = [...counts.values()].sort((a, b) => b.count - a.count || (b.correct - a.correct));
      const wrong = options.filter((o) => !o.correct && o.count > 0);
      const topCount = wrong.length ? wrong[0].count : 0;
      options.forEach((o) => { o.top = !o.correct && o.count > 0 && o.count === topCount; });

      const pUpper = upper.filter((s) => isCorrect(qi, s.answers[qi])).length / upper.length;
      const pLower = lower_.filter((s) => isCorrect(qi, s.answers[qi])).length / lower_.length;
      const D = pUpper - pLower;
      const p = correct / n;
      const tops = options.filter((o) => o.top);
      const topUpper = tops.length ? upper.filter((s) => s.answers[qi].resp === tops[0].answer).length / upper.length : 0;

      let status;
      if (D < 0) status = "reverse";
      else if (D < D_WEAK) status = p >= EASY ? "easy" : "weak";
      else if (D < D_GOOD) status = "fair";
      else status = "good";

      const keySource = model.override[qi] != null ? "manual" : model.hasKey[qi] ? "file" : "guess";
      return { qi, num, p, correct, blanks, options, tops, topUpper, pUpper, pLower, D, status, keySource };
    });

    const minP = Math.min(...questions.map((q) => q.p));
    questions.forEach((q) => { q.hardest = q.p === minP && questions.length > 1; });

    const avg = students.reduce((a, s) => a + s.score, 0) / n;
    return { n, questions, avg, skippedState: model.skippedState, anyGuess: model.hasKey.some((h) => !h) };
  }

  // ---------- תצוגה ----------

  const MAX_BARS = 8;
  const pct = (x) => Math.round(x * 100) + "%";
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  const STATUS = {
    good: { tag: "good", label: "מבחינה" },
    fair: { tag: "weak", label: "הבחנה בינונית" },
    weak: { tag: "bad", label: "לא מבחינה" },
    reverse: { tag: "bad", label: "הבחנה הפוכה" },
    easy: { tag: "hard", label: "קלה מאוד" },
  };
  const flagged = (q) => q.status === "weak" || q.status === "reverse";

  // לחיצה על תשובה בשאלה בלי מפתח: מסמנת אותה כנכונה (בזיכרון בלבד)
  $("cards").addEventListener("click", (e) => {
    const b = e.target.closest("button[data-qi]");
    if (!b || !model) return;
    const qi = +b.dataset.qi;
    model.override[qi] = b.dataset.reset != null ? null : model.lastOptions[qi][+b.dataset.oi];
    render(true);
  });

  function render(keepScroll) {
    const y = window.scrollY;
    const res = compute();
    model.lastOptions = res.questions.map((q) => q.options.map((o) => o.answer));
    const flaggedCount = res.questions.filter(flagged).length;
    $("stats").innerHTML = [
      [res.n, "סטודנטים שהגישו"],
      [res.questions.length, "שאלות"],
      [pct(res.avg), "ציון ממוצע"],
      [flaggedCount, "שאלות שלא מבחינות"],
    ].map(([v, l]) => `<div class="qa-stat"><b>${v}</b><span>${l}</span></div>`).join("");

    const notes = [];
    if (res.anyGuess) notes.push("בקובץ אין עמודות של תשובה נכונה, ולכן התשובה הנכונה בכל שאלה היא ניחוש: התשובה שבחרו הכי הרבה סטודנטים עם ציון גבוה. אם הניחוש שגוי, אפשר ללחוץ על התשובה הנכונה בגרף. כדי לקבל את התשובות הנכונות מהקובץ: במודל, בדוח התגובות, מסמנים ״תשובה נכונה״ ומורידים שוב.");
    if (res.skippedState) notes.push(`${res.skippedState} ניסיונות שלא הוגשו לא נכללו בניתוח.`);
    if (res.n < SMALL_CLASS) notes.push(`בקובץ ${res.n} סטודנטים בלבד, ולכן מדד ההבחנה פחות יציב.`);
    setMsg(notes.join(" "), notes.length ? "info" : "");

    $("summary").innerHTML = `
      <thead><tr><th>שאלה</th><th>אחוז הצלחה</th><th>המסיח הכי נפוץ</th><th>הצלחה: עליונים / תחתונים</th><th>מדד הבחנה</th><th></th></tr></thead>
      <tbody>${res.questions.map((q) => {
        const st = STATUS[q.status];
        const top = q.tops.length ? `<bdi class="qa-cell-ans">${esc(q.tops[0].answer)}</bdi> (${pct(q.tops[0].count / res.n)})` : "—";
        return `<tr>
          <td><a href="#q-${q.num}">שאלה ${q.num}</a>${q.hardest ? ` <span class="qa-tag hard">הכי קשה</span>` : ""}</td>
          <td class="num">${pct(q.p)}<span class="qa-mini" aria-hidden="true"><i style="width:${q.p * 100}%"></i></span></td>
          <td title="${q.tops.length ? esc(q.tops[0].answer) : ""}">${top}</td>
          <td class="num">${pct(q.pUpper)} / ${pct(q.pLower)}</td>
          <td class="num"><bdi>${q.D.toFixed(2)}</bdi></td>
          <td><span class="qa-tag ${st.tag}">${st.label}</span></td>
        </tr>`;
      }).join("")}</tbody>`;

    $("cards").innerHTML = res.questions.map((q) => card(q, res)).join("");
    out.hidden = false;
    if (keepScroll) window.scrollTo(0, y);
  }

  function card(q, res) {
    const st = STATUS[q.status];
    const pickable = q.keySource !== "file";
    // תמיד מוצגות: הנכונה והמסיח הנפוץ. השאר: עד MAX_BARS, והיתר מקובצות
    const shown = [], rest = [];
    q.options.forEach((o, oi) => {
      const item = { o, oi };
      if (o.correct || o.top || shown.length < MAX_BARS) shown.push(item); else rest.push(item);
    });
    const max = Math.max(1, ...q.options.map((o) => o.count), q.blanks);
    const rows = shown.map(({ o, oi }) => bar({
      answer: o.answer, count: o.count, n: res.n, max,
      cls: o.correct ? "ok" : o.top ? "top" : "",
      badge: o.correct ? (q.keySource === "guess" ? "נכונה (משוער)" : "נכונה") : o.top ? "מסיח נפוץ" : "",
      pick: pickable && !o.correct ? `data-qi="${q.qi}" data-oi="${oi}"` : "",
    }));
    if (rest.length) {
      const c = rest.reduce((a, x) => a + x.o.count, 0);
      rows.push(bar({ answer: `${rest.length} תשובות אחרות`, count: c, n: res.n, max, cls: "", isLabel: true }));
    }
    if (q.blanks) rows.push(bar({ answer: "לא ענו", count: q.blanks, n: res.n, max, cls: "blank", isLabel: true }));

    let note = "";
    if (q.keySource === "guess") {
      note += `<p class="qa-note">התשובה הנכונה כאן היא ניחוש. אם הוא שגוי, לוחצים על התשובה הנכונה בגרף.</p>`;
    } else if (q.keySource === "manual") {
      note += `<p class="qa-note">התשובה הנכונה סומנה ידנית. <button type="button" class="qa-link" data-qi="${q.qi}" data-reset>חזרה לניחוש</button></p>`;
    }
    if (q.status === "weak") {
      note += `<p class="qa-note bad"><b>לא מבחינה:</b> בקבוצה העליונה ${pct(q.pUpper)} צדקו, ובתחתונה ${pct(q.pLower)}. הסטודנטים החזקים טועים כאן כמעט כמו האחרים. כדאי לבדוק את הניסוח ואת המסיחים.</p>`;
    } else if (q.status === "reverse") {
      note += `<p class="qa-note bad"><b>הבחנה הפוכה:</b> בקבוצה העליונה רק ${pct(q.pUpper)} צדקו, ובתחתונה ${pct(q.pLower)}. כדאי לבדוק את מפתח התשובות ואת הניסוח.</p>`;
    } else if (q.status === "easy") {
      note += `<p class="qa-note">כמעט כולם צדקו, ולכן השאלה לא מבדילה בין הסטודנטים. זה בסדר לשאלת בסיס.</p>`;
    }
    if (q.tops.length && q.topUpper >= 0.25) {
      note += `<p class="qa-note warn">המסיח <bdi>${esc(q.tops[0].answer)}</bdi> מושך גם ${pct(q.topUpper)} מהקבוצה העליונה: ייתכן שמאחוריו תפיסה שגויה נפוצה.</p>`;
    }

    return `<article class="qa-card${flagged(q) ? " flag" : ""}" id="q-${q.num}">
      <div class="qa-card-head">
        <h3>שאלה ${q.num}</h3>
        <span class="qa-tag ${st.tag}">${st.label}</span>
        ${q.hardest ? `<span class="qa-tag hard">הכי קשה</span>` : ""}
        <span class="qa-pct" title="אחוז ההצלחה">${pct(q.p)}</span>
      </div>
      <p class="qa-card-sub">${q.correct} מתוך ${res.n} ענו נכון · עליונים ${pct(q.pUpper)} · תחתונים ${pct(q.pLower)} · מדד הבחנה <bdi>${q.D.toFixed(2)}</bdi></p>
      <ul class="qa-bars" aria-label="פיזור התשובות בשאלה ${q.num}">${rows.join("")}</ul>
      ${note}
    </article>`;
  }

  function bar({ answer, count, n, max, cls, badge, isLabel, pick }) {
    const w = (count / max) * 100;
    const inside = w > 62; // ערך בתוך העמודה כשהיא ארוכה, אחריה כשהיא קצרה
    const valStyle = inside ? `inset-inline-end:${100 - w}%;color:#fff` : `inset-inline-start:${w}%`;
    const label = isLabel ? esc(answer) : `<bdi class="ans" dir="auto">${esc(answer)}</bdi>`;
    const tag = pick ? "button" : "span";
    const tip = esc(answer) + `: ${count} (${pct(count / n)})` + (pick ? " · לחיצה מסמנת כתשובה הנכונה" : "");
    return `<li class="qa-bar-row ${cls}">
      <${tag} class="qa-bar-in" title="${tip}" ${pick ? `type="button" ${pick}` : ""}>
        <span class="qa-bar-label">${label}</span>
        <span class="qa-bar-track">
          <span class="qa-bar-fill" style="width:${w}%"></span>
          <span class="qa-bar-val" style="${valStyle}">${count} · ${pct(count / n)}${badge ? ` <em>${badge}</em>` : ""}</span>
        </span>
      </${tag}>
    </li>`;
  }
})();
