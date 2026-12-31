// תצוגת יחידה בודדת - כותרת, פתיח, ובלוקים דרך ה-renderer הגנרי.
import { auth, data } from "../api.js";
import { allUnits, findUnit } from "../../content/index.js";
import { renderBlock } from "../render/blocks.js";
import { renderSlides } from "../render/slides.js";
import { renderGlossary } from "../render/glossary.js";
import { navigate } from "../router.js";
import { applyMeetingAccent } from "../colors.js";
import { openMapFor, groupOf, applyOpen } from "../openmap.js";

// ניווט במקלדת: חץ שמאלה = הבא, חץ ימינה = הקודם (כמו כיוון הקריאה בעברית).
// גם Page Down = הבא ו־Page Up = הקודם - המקשים ששולחים רוב השלטים למצגות (קליקרים).
// קודם בין השקפים; בשקף האחרון ממשיכים ליחידה הבאה, ובשקף הראשון חוזרים ליחידה הקודמת.
// לא פועל בזמן הקלדה בשדה, עם מקשי Ctrl/Alt/Shift, או כשהמילון פתוח.
let keyNav = null;
let enterAtEnd = false; // חזרה אחורה ביחידות: היחידה הקודמת נפתחת בשקף האחרון שלה
document.addEventListener("keydown", (e) => {
  if (!keyNav || !keyNav.page.isConnected) return;
  const dir = { ArrowLeft: 1, PageDown: 1, ArrowRight: -1, PageUp: -1 }[e.key];
  if (!dir) return;
  if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
  const t = e.target;
  if (t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName))) return;
  if (document.querySelector(".gloss-drawer.open")) return;
  e.preventDefault();
  keyNav.go(dir);
});

export async function unitView(unitId) {
  const user = auth.current();
  const unit = findUnit(unitId);
  const config = await data.getConfig();
  const wrap = document.createElement("main");
  wrap.className = "unit";

  if (!unit) { wrap.innerHTML = `<div class="notice">היחידה לא נמצאה.</div>`; return wrap; }
  // המשתתף/ת רואה את המצב של הקבוצה שלו/ה; המנחה - של הקבוצה הפעילה.
  const openMap = openMapFor(config, user.role === "admin" ? config.activeGroup : groupOf(user));
  if (user.role !== "admin" && !openMap[unit.id]) {
    wrap.innerHTML = `<div class="notice locked"><strong>היחידה עדיין נעולה</strong><p>היא תיפתח בהמשך המפגש, בהנחיית המנחה.</p>
      <button class="text-btn" type="button" onclick="location.hash='#/workshop'">→ חזרה למסע</button></div>`;
    return wrap;
  }

  applyMeetingAccent(wrap, unit.meetingIndex);

  const progress = await data.getProgress(user.uid);
  const saved = document.createElement("span");
  saved.className = "save-status";
  const flashSaved = () => { saved.innerHTML = `<i></i> נשמר`; saved.classList.add("show"); clearTimeout(flashSaved._t); flashSaved._t = setTimeout(() => saved.classList.remove("show"), 1400); };

  const ctx = {
    getAnswer: (k) => progress.answers[k],
    saveAnswer: (k, v) => { progress.answers[k] = v; data.saveAnswer(user.uid, k, v); flashSaved(); },
    getCheck: (k) => progress.checks[k],
    saveCheck: (k, v) => { progress.checks[k] = v; data.saveCheck(user.uid, k, v); flashSaved(); },
  };

  // המנחה מנווט/ת על כל היחידות; משתתפ/ת רק על הפתוחות.
  const navUnits = user.role === "admin" ? allUnits : allUnits.filter((u) => openMap[u.id]);
  const idx = navUnits.findIndex((u) => u.id === unit.id);
  const prev = navUnits[idx - 1];
  const next = navUnits[idx + 1];
  const openUnits = navUnits;

  // השקפים מוצגים לכולם (מנחה ומשתתפים), כדי שיהיה קל לחזור למצגת אחרי המפגש.
  // ביחידה עם שקפים הכותרת היא השקף עצמו; בלי שקפים - כותרת היחידה.
  const showSlides = unit.slides && unit.slides.length;

  const card = document.createElement("article");
  card.className = "unit-card";
  const header = document.createElement("div");
  header.className = "unit-card-head";
  const eyebrow = `<span class="unit-eyebrow">${unit.meetingTitle} · יחידה ${idx + 1} מתוך ${openUnits.length}</span>`;
  header.innerHTML = showSlides
    ? eyebrow
    : `${eyebrow}<h1>${unit.title}</h1>${unit.lead ? `<p class="lead">${unit.lead}</p>` : ""}`;
  card.append(header);

  // בשקף האחרון: "הבא" ממשיך ליחידה הבאה (או חוזר למסע בסוף).
  const deck = showSlides ? renderSlides(unit.slides, next
    ? { label: "ליחידה הבאה", go: () => navigate("/unit/" + next.id) }
    : { label: "חזרה למסע", go: () => navigate("/workshop") }) : null;
  if (deck) { card.append(deck); if (enterAtEnd) deck.toEnd(); }
  enterAtEnd = false;
  keyNav = { page: wrap, go: (d) => {
    if (deck && deck.step(d)) return;
    const to = d > 0 ? next : prev;
    enterAtEnd = d < 0 && !!to;
    navigate(to ? "/unit/" + to.id : "/workshop");
  } };

  // המנחה חושף/ת את ההנחיה למשתתפים ישירות מהיחידה (מתחת לשקפים, מעל ההנחיה).
  if (user.role === "admin") {
    let open = !!openMap[unit.id];
    const toggle = document.createElement("button");
    toggle.type = "button";
    toggle.className = "reveal-toggle";
    const paint = () => {
      toggle.classList.toggle("on", open);
      toggle.innerHTML = `<span class="rt-dot"></span>` + (open ? "פתוח" : "סגור");
      toggle.title = open ? "לחיצה להסתרה מהמשתתפים" : "לחיצה לחשיפה למשתתפים";
    };
    paint();
    toggle.addEventListener("click", async () => {
      open = !open; paint();
      await data.setUnitOpen(unit.id, open, config.activeGroup);
      applyOpen(config, config.activeGroup, { [unit.id]: open });
    });
    card.append(toggle);
  }

  const body = document.createElement("div");
  body.className = "unit-body";
  unit.blocks.forEach((b) => body.append(renderBlock(b, ctx)));
  card.append(body);

  const footer = document.createElement("footer");
  footer.className = "unit-nav";
  const back = document.createElement("button");
  back.className = "text-btn"; back.type = "button";
  back.innerHTML = prev ? `→ ${prev.title}` : "→ חזרה למסע";
  back.addEventListener("click", () => navigate(prev ? "/unit/" + prev.id : "/workshop"));

  const fwd = document.createElement("button");
  fwd.className = "primary"; fwd.type = "button";
  fwd.innerHTML = next ? `הבא <span aria-hidden="true">←</span>` : `סיימתי - למסע <span aria-hidden="true">←</span>`;
  fwd.addEventListener("click", () => navigate(next ? "/unit/" + next.id : "/workshop"));

  footer.append(back, saved, fwd);
  card.append(footer);
  wrap.append(card);
  wrap.append(renderGlossary(unit.id));
  wrap.scrollTo?.(0, 0);
  return wrap;
}
