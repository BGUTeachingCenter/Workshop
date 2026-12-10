/**
 * "רעיון לשיעור" + "דמות הבוגר" — מתווך קטן בין האתר ל-Gemini API.
 * המפתח נשמר כאן (Script Properties) ולא באתר, כך שלא נחשף לגולשים.
 *
 * הגדרה חד-פעמית (ראו SETUP.md):
 *   Project Settings → Script Properties:
 *     GEMINI_API_KEY = המפתח מ-Google AI Studio
 *     GEMINI_MODEL   = שם המודל (ברירת מחדל: gemini-3.8-flash)
 *     GEMINI_FALLBACK_MODEL = מודל גיבוי, אם הראשי עמוס או לא זמין (ברירת מחדל: gemini-3.5-flash-lite)
 *     DAILY_LIMIT    = מקסימום בקשות ביום (ברירת מחדל: 100)
 *     SHEET_ID       = מזהה גיליון Google: לשונית ראשונה = רישום הרעיונות, לשונית "דוגמאות" = מאגר הדוגמאות
 *                      (הלשונית נוצרת לבד; מסמנים ✓ בעמודה "מאושר" כדי שהדוגמה תופיע באתר)
 *   Deploy → New deployment → Web app → Execute as: Me · Who has access: Anyone
 */

var STAGE_NAMES = ["זיהוי הבעיה", "איסוף נתונים וחקר", "חיפוש חלופות", "הערכה ובחירה", "תכנון ויישום", "בקרה, רפלקציה ושיפור"];

function doGet(e) {
  var p = (e && e.parameter) || {};
  if (p.action === "examples") {
    try { return json_({ examples: listExamples_() }); }
    catch (err) { return json_({ error: String(err.message || err) }); }
  }
  try {
    checkLimits_();
    var stage = parseInt(p.stage, 10);
    if (!(stage >= 1 && stage <= 6)) return json_({ error: "שלב לא תקין" });
    var input = {
      course: clip_(p.course, 120), field: clip_(p.field, 80), year: clip_(p.year, 30),
      when: clip_(p.when, 40), tool: clip_(p.tool, 40), stage: stage
    };
    if (!input.course) return json_({ error: "חסר שם קורס" });
    var idea = askGemini_(input);
    logIdea_(input, idea);
    return json_({ idea: idea });
  } catch (err) {
    return json_({ error: String(err.message || err) });
  }
}

function askGemini_(x) {

  var prompt =
    "את/ה יועץ/ת פדגוגי/ת למרצים באקדמיה. הצע/י רעיון אחד, קונקרטי ומעשי, לפיתוח מיומנות פתרון בעיות אצל סטודנטים.\n" +
    "המיומנות מחולקת לשישה שלבים: " + STAGE_NAMES.map(function (n, i) { return (i + 1) + ". " + n; }).join(" · ") + ".\n" +
    "הרעיון מתמקד בשלב " + x.stage + ": " + STAGE_NAMES[x.stage - 1] + ".\n\n" +
    "פרטי ההקשר:\n" +
    "- קורס: " + x.course + "\n" +
    (x.field ? "- תחום: " + x.field + "\n" : "") +
    (x.year ? "- שנת לימוד: " + x.year + "\n" : "") +
    (x.when ? "- מתי בסמסטר: " + x.when + "\n" : "") +
    (x.tool ? "- כלי: " + x.tool + "\n" : "") +
    "\nכתוב/י בעברית, בשפה פשוטה, בלי ז'רגון. הרעיון צריך להיות ישים כבר בשבוע הבא, בתוכן של הקורס הזה.\n" +
    "החזר/י JSON בלבד, בדיוק עם השדות: " +
    "title (כותרת קצרה), lecturer (מה המרצה עושה, 2–3 משפטים), students (מה הסטודנטים עושים, 2–3 משפטים), " +
    "feedback (היגד משוב אחד לסטודנטים על המיומנות ולא על התוצר), time (משך משוער).";

  var idea = callGemini_(prompt, 0.9, 1200);
  if (!idea.title && idea._raw) idea = { title: "רעיון", lecturer: idea._raw, model: idea.model };
  return idea;
}

/* קריאה כללית ל-Gemini: מחזירה את ה-JSON שהמודל החזיר (+ model). משמשת את "רעיון לשיעור" ואת "דמות הבוגר". */
function callGemini_(prompt, temperature, maxTokens) {
  var props = PropertiesService.getScriptProperties();
  var key = props.getProperty("GEMINI_API_KEY") || props.getProperty("Gemini API key");
  if (key) key = key.trim();
  if (!key) throw new Error("החלונית עוד לא הוגדרה (חסר מפתח).");
  var models = [props.getProperty("GEMINI_MODEL") || "gemini-3.8-flash",
                props.getProperty("GEMINI_FALLBACK_MODEL") || "gemini-3.5-flash-lite"];
  var payload = JSON.stringify({
    contents: [{ role: "user", parts: [{ text: prompt }] }],
    generationConfig: { temperature: temperature, maxOutputTokens: maxTokens, responseMimeType: "application/json" }
  });
  /* קודם Gemini API (מפתחות של AI Studio — AIza או AQ.), ואם נדחה — Vertex AI (express mode). */
  var endpoints = [
    function (m) { return { url: "https://generativelanguage.googleapis.com/v1beta/models/" + encodeURIComponent(m) + ":generateContent",
                            headers: { "x-goog-api-key": key } }; },
    function (m) { return { url: "https://aiplatform.googleapis.com/v1/publishers/google/models/" + encodeURIComponent(m) + ":generateContent?key=" + encodeURIComponent(key),
                            headers: {} }; }
  ];
  var lastCode = 0, lastMsg = "", errs = [];
  for (var e = 0; e < endpoints.length; e++) {
    for (var i = 0; i < models.length; i++) {
      var ep = endpoints[e](models[i]);
      var opts = { method: "post", contentType: "application/json", muteHttpExceptions: true, headers: ep.headers, payload: payload };
      var res = UrlFetchApp.fetch(ep.url, opts);
      lastCode = res.getResponseCode();
      if (lastCode === 503 || lastCode === 429) {   /* עומס רגעי: ניסיון חוזר אחד אחרי 2 שניות */
        Utilities.sleep(2000);
        res = UrlFetchApp.fetch(ep.url, opts);
        lastCode = res.getResponseCode();
      }
      if (lastCode !== 200) {
        try { lastMsg = (JSON.parse(res.getContentText()).error || {}).message || ""; } catch (x) { lastMsg = ""; }
        errs.push((e === 0 ? "Gemini API" : "Vertex") + " " + lastCode + ": " + lastMsg.slice(0, 160));
        if (lastCode === 401 || lastCode === 403) break;   /* המפתח לא מתאים לשירות הזה → השירות הבא */
        continue;                                           /* עומס / מודל לא קיים / תקלה → מודל הגיבוי */
      }
      var data = JSON.parse(res.getContentText());
      var parts = (((data.candidates || [])[0] || {}).content || {}).parts;
      var text = parts && parts[0] && parts[0].text;
      if (!text) continue;
      var out;
      try { out = JSON.parse(text); } catch (x2) { out = { _raw: text }; }
      out.model = models[i];
      return out;
    }
  }
  Logger.log(errs.join(" | "));
  if (errs.some(function (x) { return / (503|429): /.test(x); }))
    throw new Error("יש כרגע עומס על שירות ה-AI. נסו שוב בעוד דקה.");
  throw new Error("השירות לא זמין כרגע. " + errs.join(" | "));
}

/* מגבלות: לא יותר מ-10 בקשות בדקה, ותקרה יומית. */
function checkLimits_() {
  var cache = CacheService.getScriptCache();
  var minuteKey = "m" + Math.floor(Date.now() / 60000);
  var m = parseInt(cache.get(minuteKey) || "0", 10);
  if (m >= 10) throw new Error("יש כרגע הרבה בקשות. נסו שוב בעוד דקה.");
  cache.put(minuteKey, String(m + 1), 120);

  var props = PropertiesService.getScriptProperties();
  var today = Utilities.formatDate(new Date(), "Asia/Jerusalem", "yyyy-MM-dd");
  var limit = parseInt(props.getProperty("DAILY_LIMIT") || "100", 10);
  var lock = LockService.getScriptLock(); lock.waitLock(5000);
  try {
    var used = props.getProperty("USED_" + today);
    used = used ? parseInt(used, 10) : 0;
    if (used >= limit) throw new Error("הגענו למכסה היומית של הדגמה. נסו שוב מחר.");
    props.setProperty("USED_" + today, String(used + 1));
  } finally { lock.releaseLock(); }
}

/* רישום כל רעיון בגיליון (אם הוגדר SHEET_ID). תקלה ברישום לא עוצרת את התשובה למרצה. */
function logIdea_(x, idea) {
  var id = PropertiesService.getScriptProperties().getProperty("SHEET_ID");
  if (!id) return;
  try {
    var sh = SpreadsheetApp.openById(id.trim()).getSheets()[0];
    if (sh.getLastRow() === 0) {
      sh.appendRow(["תאריך ושעה", "קורס", "תחום", "שנה", "שלב", "מתי בסמסטר", "כלי",
                    "כותרת", "מה המרצה עושה", "מה הסטודנטים עושים", "היגד משוב", "משך", "מודל"]);
      sh.setFrozenRows(1);
    }
    sh.appendRow([new Date(), x.course, x.field, x.year, x.stage + ". " + STAGE_NAMES[x.stage - 1], x.when, x.tool,
                  idea.title || "", idea.lecturer || "", idea.students || "", idea.feedback || "", idea.time || "", idea.model || ""]);
  } catch (err) { Logger.log("logIdea_: " + err); }
}

/* להרצה ידנית פעם אחת מהעורך, כדי לאשר הרשאות (Gemini + גיליון). */
function authorize() {
  UrlFetchApp.fetch("https://www.google.com", { muteHttpExceptions: true });
  var id = PropertiesService.getScriptProperties().getProperty("SHEET_ID");
  if (id) SpreadsheetApp.openById(id.trim()).getName();
}

/* ===== מאגר הדוגמאות: האתר שולח (POST), ענבל מאשרת בגיליון, האתר מציג רק מאושרות ===== */
var EX_TAB = "דוגמאות";
var EX_HEAD = ["תאריך", "מאושר", "שם הדוגמה", "ממלא/ת ומוסד", "קורס וקהל יעד", "תחום", "סוג הבעיה", "שלבים",
               "היקף", "משך זמן", "מה המרצה עושה", "מה הסטודנטים עושים", "משוב על המיומנות", "מה עבד ומה פחות",
               "התאמה לקורס אחר", "חומרים מצורפים"];
var EX_KEYS = ["title", "by", "course", "field", "ptype", "stages", "scope", "duration", "lecturer", "students",
               "feedback", "worked", "adapt", "materials"];

function exSheet_() {
  var id = PropertiesService.getScriptProperties().getProperty("SHEET_ID");
  if (!id) throw new Error("המאגר עוד לא הוגדר (חסר SHEET_ID).");
  var ss = SpreadsheetApp.openById(id.trim());
  var sh = ss.getSheetByName(EX_TAB);
  if (!sh) {
    sh = ss.insertSheet(EX_TAB);
    sh.appendRow(EX_HEAD); sh.setFrozenRows(1);
    sh.getRange("B2:B1000").insertCheckboxes();
  }
  return sh;
}

function doPost(e) {
  try {
    var d = JSON.parse((e && e.postData && e.postData.contents) || "{}");
    if (d.website) return json_({ ok: true });                 /* מלכודת לבוטים: שדה נסתר שבני אדם לא ממלאים */
    if (d.action === "profile") return json_(graduateProfile_(d));
    if (!clip_(d.title, 200) || !clip_(d.by, 200)) return json_({ error: "חסרים שם הדוגמה או שם הממלא/ת." });
    checkSubmitLimit_();
    var row = [new Date(), false].concat(EX_KEYS.map(function (k) { return clip_(d[k], 3000); }));
    exSheet_().appendRow(row);
    return json_({ ok: true });
  } catch (err) {
    return json_({ error: String(err.message || err) });
  }
}

function listExamples_() {
  var cache = CacheService.getScriptCache(), hit = cache.get("examples");
  if (hit) return JSON.parse(hit);
  var rows = exSheet_().getDataRange().getValues().slice(1);
  var out = rows.filter(function (r) { return r[1] === true || /^(v|✓|כן|yes|true)$/i.test(String(r[1]).trim()); })
    .map(function (r) {
      var o = {}; EX_KEYS.forEach(function (k, i) { o[k] = String(r[i + 2] || ""); });
      o.date = r[0] instanceof Date ? Utilities.formatDate(r[0], "Asia/Jerusalem", "yyyy-MM-dd") : "";
      return o;
    });
  cache.put("examples", JSON.stringify(out), 120);
  return out;
}

function checkSubmitLimit_() {
  var props = PropertiesService.getScriptProperties();
  var today = Utilities.formatDate(new Date(), "Asia/Jerusalem", "yyyy-MM-dd");
  var n = parseInt(props.getProperty("SUBMIT_" + today) || "0", 10);
  if (n >= 50) throw new Error("התקבלו היום הרבה דוגמאות. נסו שוב מחר.");
  props.setProperty("SUBMIT_" + today, String(n + 1));
}

/* ===== דמות הבוגר: מחלקה עונה על כמה שאלות → Gemini מנסח דמות בוגר ומפרק למיומנויות ===== */
var GP_TAB = "דמות הבוגר";
var GP_Q = [
  ["program",  "תוכנית / מחלקה", 150],
  ["field",    "תחום", 80],
  ["degree",   "תואר", 40],
  ["where",    "איפה הבוגרים עובדים או ממשיכים", 1500],
  ["dayone",   "מה בוגר/ת צריך/ה לדעת לעשות כבר ביום הראשון", 1500],
  ["values",   "ערכים ועמדות שחשוב שיאפיינו את הבוגרים", 1500],
  ["unique",   "מה מייחד את הבוגרים לעומת תוכניות דומות", 1500],
  ["gaps",     "מה חסר היום לבוגרים (משוב ממעסיקים / מהשטח)", 1500]
];

function graduateProfile_(d) {
  try {
    var x = {}; GP_Q.forEach(function (q) { x[q[0]] = clip_(d[q[0]], q[2]); });
    if (!x.program) return { error: "חסר שם התוכנית או המחלקה." };
    if (!x.where && !x.dayone) return { error: "צריך לענות לפחות על שאלה אחת על הבוגרים." };
    checkLimits_();
    var answers = GP_Q.filter(function (q) { return x[q[0]]; })
      .map(function (q) { return "- " + q[1] + ": " + x[q[0]]; }).join("\n");
    var prompt =
      "את/ה יועץ/ת פדגוגי/ת בכיר/ה באוניברסיטה, מומחה/ית לפיתוח תוכניות לימודים ולניסוח \"דמות הבוגר\" (Graduate Profile).\n" +
      "צוות של מחלקה ענה על השאלות הבאות:\n" + answers + "\n\n" +
      "המשימה: (1) נסח/י דמות בוגר/ת לתוכנית — פסקה אחת של 4–6 משפטים, בגוף שלישי (\"בוגר/ת התוכנית...\"), שמבוססת על התשובות ולא כללית. " +
      "(2) פרק/י את דמות הבוגר ל-6 עד 9 מיומנויות. לכל מיומנות: " +
      "name (שם קצר), type (אחד מ: \"ידע\", \"מיומנות\", \"עמדה וערכים\"), description (משפט אחד: מה זה אומר בתוכנית הזו), " +
      "indicators (מערך של 2–3 התנהגויות נצפות ומדידות — מה רואים כשסטודנט/ית שולט/ת בזה), " +
      "where (באיזה שלב בתואר ובאיזה סוג קורס או פעילות כדאי לפתח אותה, משפט קצר). " +
      "(3) questions — מערך של 2–3 שאלות לדיון בצוות המחלקה, על מה שעדיין לא ברור או שכדאי להכריע בו.\n" +
      "כתוב/י בעברית, בשפה פשוטה וברורה, בלי ז'רגון. אל תמציא/י עובדות על התוכנית שלא נאמרו.\n" +
      "החזר/י JSON בלבד, בדיוק עם השדות: profile (מחרוזת), skills (מערך), questions (מערך מחרוזות).";
    var out = callGemini_(prompt, 0.6, 4096);
    if (!out.profile && out._raw) out = { profile: out._raw, skills: [], questions: [], model: out.model };
    logProfile_(x, out);
    return { result: out };
  } catch (err) {
    return { error: String(err.message || err) };
  }
}

function logProfile_(x, out) {
  var id = PropertiesService.getScriptProperties().getProperty("SHEET_ID");
  if (!id) return;
  try {
    var ss = SpreadsheetApp.openById(id.trim());
    var sh = ss.getSheetByName(GP_TAB);
    if (!sh) {
      sh = ss.insertSheet(GP_TAB);
      sh.appendRow(["תאריך ושעה"].concat(GP_Q.map(function (q) { return q[1]; }), ["דמות הבוגר", "מיומנויות", "שאלות לדיון", "מודל"]));
      sh.setFrozenRows(1);
    }
    var skills = (out.skills || []).map(function (k) {
      return "• " + (k.name || "") + " (" + (k.type || "") + "): " + (k.description || "") +
             ((k.indicators || []).length ? " | מדדים: " + k.indicators.join("; ") : "") + (k.where ? " | איפה: " + k.where : "");
    }).join("\n");
    sh.appendRow([new Date()].concat(GP_Q.map(function (q) { return x[q[0]]; }),
                 [out.profile || "", skills, (out.questions || []).join("\n"), out.model || ""]));
  } catch (err) { Logger.log("logProfile_: " + err); }
}

function clip_(s, n) { return String(s || "").trim().slice(0, n); }
function json_(obj) { return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON); }
