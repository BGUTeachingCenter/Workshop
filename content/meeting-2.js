// מפגש 2 - מכלי בודד לאפליקציה מלאה, מפורסמת ומוטמעת
// אותו מודל בלוקים כמו מפגש 1. ניסוח הכי פחות ממוגדר (יחיד לא־ממוגדר, שמות פעולה), כיתוב ממוקד־משימה.

// תרשים ענפים (SVG) - הזמן זורם מימין לשמאל. currentColor: לבן בשקף, צבע המפגש בתוכן.
// stage: "commits" (שורה של נקודות שמירה) · "branch" (ענף) · "merge" (PR ומיזוג)
// ai: false = שיטת העבודה העקרונית (יחידת ניהול הגרסאות); true = הענף שהעוזר פותח
function gitDiagram(stage, ai = false) {
  const dot = (x, y, label, kind = "main") => {
    const c = kind === "main"
      ? `<circle cx="${x}" cy="${y}" r="11" fill="currentColor"/>`
      : kind === "merge"
        ? `<circle cx="${x}" cy="${y}" r="17" fill="none" stroke="currentColor" stroke-width="2.5" opacity=".55"/><circle cx="${x}" cy="${y}" r="11" fill="currentColor"/>`
        : `<circle cx="${x}" cy="${y}" r="10" fill="none" stroke="currentColor" stroke-width="3.5"/>`;
    const t = label ? `<text x="${x}" y="${y + (kind === "branch" ? -24 : 36)}" text-anchor="middle" font-size="16">${label}</text>` : "";
    return c + t;
  };
  const tag = (x, y, text, bold) => `<text x="${x}" y="${y}" text-anchor="middle" font-size="16"${bold ? ' font-weight="800"' : ""}>${text}</text>`;
  const M = 160, B = 80; // גובה הקו של main ושל הענף
  let s = "";
  if (stage === "commits") {
    s += `<line x1="625" y1="${M}" x2="45" y2="${M}" stroke="currentColor" stroke-width="5" stroke-linecap="round"/>`;
    s += dot(560, M, "גרסה ראשונה") + dot(420, M, "כפתור חדש") + dot(280, M, "תיקון צבע") + dot(140, M, "הוספת שאלה");
    s += tag(560, 118, "main - הגרסה הראשית", true);
  } else {
    const merge = stage === "merge";
    s += `<line x1="625" y1="${M}" x2="440" y2="${M}" stroke="currentColor" stroke-width="5" stroke-linecap="round"/>`;
    s += `<line x1="440" y1="${M}" x2="45" y2="${M}" stroke="currentColor" stroke-width="5" stroke-linecap="round"${merge ? "" : ' stroke-dasharray="2 12" opacity=".6"'}/>`;
    s += `<path d="M440 ${M} C 395 ${M} 405 ${B} 360 ${B} L ${merge ? 190 : 205} ${B}${merge ? ` C 140 ${B} 150 ${M} 105 ${M}` : ""}" fill="none" stroke="currentColor" stroke-width="5" stroke-linecap="round"/>`;
    s += dot(570, M, ai ? "העלאת הכלי" : "גרסה ראשונה") + dot(440, M, "גרסה שעובדת");
    s += dot(320, B, ai ? "בקשה ל־AI" : "ניסיון", "branch") + dot(220, B, "תיקון", "branch");
    s += tag(560, 118, "main - הגרסה הראשית", true);
    s += tag(270, 26, ai ? "ענף של העוזר (branch)" : "ענף לניסוי (branch)", true);
    if (merge) {
      s += dot(105, M, "", "merge");
      s += tag(105, 196, "Merge", true) + tag(105, 214, "main מתעדכן");
      s += tag(66, 112, "Pull Request", true) + tag(66, 130, "בדיקה ואישור");
    } else {
      s += tag(220, 196, "main לא משתנה בינתיים");
    }
  }
  s += `<text x="330" y="236" text-anchor="middle" font-size="13" opacity=".7">← הזמן מתקדם</text>`;
  return `<svg class="git-diagram" fill="currentColor" viewBox="0 0 660 242" role="img" aria-label="תרשים: commit, branch ו־merge">${s}</svg>`;
}
const GIT_COMMITS = gitDiagram("commits"), GIT_BRANCH = gitDiagram("branch"), GIT_MERGE = gitDiagram("merge");
const AI_BRANCH = gitDiagram("branch", true), AI_MERGE = gitDiagram("merge", true);

export default {
  id: "m2",
  order: 2,
  title: "מכלי בודד לאפליקציה מלאה",
  subtitle: "מפגש 2",
  summary: "מעבירים את הכלי ל־GitHub, מחברים עוזר AI לפרויקט ועובדים איתו מהאתר, מפרסמים לאתר חי, ומרחיבים לאפליקציה.",
  units: [
    {
      id: "m2-u1",
      title: "פותחים פרויקט ב־GitHub",
      lead: "",
      slides: [
        { title: "מה משתנה במפגש הזה?", body: "במפגש הקודם בנינו קובץ שעובד על המחשב שלנו.<br>היום נעביר אותו ל־<b>פרויקט</b>: מקום מסודר שבו אפשר לשמור קבצים, לפתח, לחזור לגרסאות קודמות ולפרסם." },
        { title: "מה זה GitHub?", body: "GitHub הוא אתר לשמירה ולניהול של פרויקטי קוד.<ul><li>הקבצים נשמרים בענן</li><li>אפשר לראות מה השתנה ומתי</li><li>אפשר לעבוד יחד בלי לדרוס עבודה קודמת</li><li>אפשר לפרסם את הפרויקט כאתר</li></ul>" },
        { title: "מילון קטן: Repository", body: "<b>Repository</b>, או בקיצור <b>repo</b>, הוא התיקייה הראשית של הפרויקט ב־GitHub.<br><br>בתוכה יהיו קובצי הקוד, היסטוריית השינויים וקובץ README שמסביר מהו הפרויקט." }
      ],
      blocks: [
        { kind: "text", html: "GitHub הוא הבית של הפרויקט - משם אפשר לפתח, לפרסם ולשתף. נעביר אליו את הכלי מהמפגש הקודם." },
        {
          kind: "steps",
          items: [
            "כניסה ל־<code>github.com</code> והרשמה לחשבון חינמי (או התחברות, אם כבר יש חשבון).",
            "לחיצה על <b>+</b> בפינה העליונה ← <b>New repository</b>.",
            "בחירת שם (למשל <code>my-tool</code>), סימון <b>Public</b> ו־<b>Add a README</b>, ולחיצה על <b>Create repository</b>.",
            "לחיצה על <b>Add file ← Upload files</b>, גרירת הקובץ <code>tool.html</code> מהמפגש הקודם ואישור ההעלאה."
          ]
        },
        {
          kind: "selfcheck",
          label: "בדיקה עצמית",
          items: [
            "נוצר repository חדש ב־GitHub.",
            "הקובץ tool.html מופיע בתוכו."
          ]
        }
      ]
    },
    {
      id: "m2-u1b",
      title: "ניהול גרסאות: Commit, ענף ומיזוג",
      lead: "",
      slides: [
        { title: "מה זה ניהול גרסאות?", body: "כלי שזוכר כל שלב בעבודה שלנו.<br>במקום לשמור קבצים בשמות כמו ‘גרסה_סופית_2’, ניהול גרסאות שומר כל שינוי כ<b>נקודה מתועדת</b> שאפשר לחזור אליה בכל רגע." },
        { title: "מה זה Commit?", body: "<b>Commit</b> הוא נקודת שמירה מתועדת: תמונת מצב של כל הקבצים, עם תיאור קצר של מה שהשתנה. כל עיגול בתרשים הוא commit.<br>כשהעלינו את הקובץ ל־GitHub - זה כבר היה ה־commit הראשון." + GIT_COMMITS },
        { title: "רשת ביטחון: תמיד אפשר לחזור", body: "לא אוהבים את מה שהשתנה מאז ה־commit האחרון?<br>אפשר פשוט <b>לזרוק את השינויים</b> ולחזור לנקודה האחרונה ששמרנו.<br><br>כל commit הוא מקום בטוח לחזור אליו - אז אפשר להתנסות בלי פחד." },
        { title: "Branch - מסלול עבודה נפרד", body: "רוצים לנסות שינוי בלי לסכן את הגרסה שעובדת? פותחים <b>ענף</b> (branch) - מסלול נפרד שבו עובדים ושומרים commits.<br>הגרסה הראשית, <b>main</b>, לא משתנה בינתיים." + GIT_BRANCH },
        { title: "Pull Request ו־Merge", body: "הניסוי הצליח? מחברים אותו ל־main.<br><b>Pull Request</b> - בקשה לחבר את הענף, ובה רואים בדיוק אילו שורות השתנו. <b>Merge</b> - החיבור עצמו. הניסוי לא הצליח? פשוט לא ממזגים." + GIT_MERGE },
        { title: "שיטת עבודה", body: "<ol><li>main תמיד עובד</li><li>כל שינוי חדש - בענף</li><li>בודקים</li><li>ממזגים ל־main</li></ol>כך עובדים גם צוותי פיתוח גדולים: כל משימה בענף נפרד, ושום דבר לא נכנס ל־main בלי בדיקה." }
      ],
      blocks: [
        { kind: "text", html: "<b>Commit</b> = נקודת שמירה מתועדת. אחרי כל שינוי משמעותי - עושים commit. ואם משהו השתבש מאז ה־commit האחרון, אפשר לזרוק את השינויים ולחזור אליו - שום דבר ששמרת לא הולך לאיבוד." },
        { kind: "text", html: GIT_COMMITS + "<p class='diagram-caption'>כל עיגול הוא commit: תמונת מצב של הפרויקט ותיאור קצר. ב־GitHub, תחת <b>Commits</b>, רואים את כולם ואפשר לחזור לכל אחד.</p>" },
        {
          kind: "text",
          html: "<b>ענף ומיזוג - שיטת עבודה</b>" + GIT_MERGE + "<ul class='diagram-legend'><li><b>main</b> - הגרסה הראשית, זו שתמיד עובדת.</li><li><b>Branch</b> (ענף) - מסלול נפרד לניסוי. שומרים בו commits, ו־main לא משתנה בינתיים.</li><li><b>Pull Request</b> - בקשה לחבר את הענף ל־main. בדף שלו רואים בדיוק מה השתנה.</li><li><b>Merge</b> - החיבור עצמו. הניסוי לא הצליח? פשוט לא ממזגים.</li></ul>"
        }
      ]
    },
    {
      id: "m2-u3",
      title: "מחברים את עוזר ה־AI ל־GitHub",
      lead: "",
      slides: [
        { title: "למה לחבר AI לפרויקט?", body: "במפגש הקודם העתקנו קוד מהשיחה לקובץ - העוזר רק <b>אמר</b> לנו מה לכתוב, ואנחנו הדבקנו בעצמנו.<br>עכשיו הוא <b>עושה</b> את זה בעצמו <b>בתוך הפרויקט</b>: קורא את הקבצים, עורך אותם, ומסביר לנו מה שינה - ואנחנו מכוונים ובודקים." },
        { title: "מתחברים מהאתר - בלי טרמינל", body: "Claude ו־ChatGPT מתחברים לפרויקט ב־GitHub <b>ישר מהאתר שלהם</b>, בכמה לחיצות.<br>בלי להתקין כלום ובלי להקליד פקודות.<ul><li><b>Claude</b> - <code>claude.ai/code</code></li><li><b>ChatGPT</b> - <code>chatgpt.com</code> ← ⋯ ← Codex</li><li><b>Copilot</b> (חינמי) - בתוך ה־Codespace, ביחידה הבאה</li></ul>" },
        { title: "שני אישורים, אחד אחרי השני", body: "<ol><li><b>התחברות לאתר</b> - עם החשבון שלך ב־Claude או ב־ChatGPT.</li><li><b>אישור ב־GitHub</b> - נפתח דף של GitHub שמבקש לתת לכלי גישה. כאן בוחרים <b>Only select repositories</b> ומסמנים <b>רק</b> את ה־repo של הסדנה.</li></ol><b>בלי האישור השני העוזר לא רואה את הפרויקט</b> - זה השלב שבו הכי קל להיתקע." },
        { title: "איך זה עובד מהאתר?", body: "<ol><li>כותבים בקשה באתר, והעוזר עובד על הפרויקט בענן</li><li>הוא שומר את השינוי ב־GitHub, במסלול עבודה נפרד (branch)</li><li>אנחנו בודקים ומחברים את השינוי לגרסה הראשית - והאתר החי מתעדכן</li></ol>" },
        { title: "לפני האישור", body: "עוזר ה־AI יכול להציע ולבצע שינויים בקבצים. האחריות היא עדיין שלנו.<br><br>נקרא את הבקשה, נבדוק את התוצאה, ורק אז נחבר אותה לגרסה הראשית." },
        { title: "התבלבלנו?", body: "בכל רגע אפשר לצלם את המסך ולשאול את ה־AI מה בדיוק לעשות.<br><br>צילום מסך, הדבקה בצ'אט, ושאלה פשוטה: <b>״מה לעשות עכשיו?״</b>" }
      ],
      blocks: [
        { kind: "text", html: "מתחברים מהאתר של הכלי - בלי טרמינל ובלי פקודות. יש לבחור את הטאב לפי המנוי שלך. אין מנוי בתשלום? היחידה הבאה (Copilot) היא בשבילך." },
        {
          kind: "tabs",
          remember: "provider",
          tabs: [
            {
              label: "מנוי Claude",
              blocks: [
                { kind: "steps", items: [
                  "כניסה ל־<code>claude.ai/code</code> והתחברות עם חשבון ה־Claude.",
                  "בכניסה הראשונה, מיד אחרי ההתחברות, Claude מבקש לחבר את GitHub (או מציג כפתור התחברות עם GitHub). לחיצה עליו פותחת דף של GitHub: אישור (<b>Authorize</b>), וחזרה לבד ל־Claude.",
                  "אם מופיעה בקשה להתקין את האפליקציה של Claude ב־GitHub (<b>Install</b>): בחירה ב־<b>Only select repositories</b>, סימון ה־repo של הסדנה, ו־<b>Install</b>. (ל־repo ציבורי, כמו של הסדנה, אפשר גם <b>Skip</b>.)",
                  "בחירת ה־repo בבורר שמתחת לתיבת הכתיבה, ובקשה ראשונה: <code>מה יש בפרויקט הזה?</code>"
                ] },
                { kind: "selfcheck", id: "chk-web-claude", label: "בדיקה עצמית", items: ["Claude באתר מחובר ל־repo שלך וענה על הבקשה הראשונה."] }
              ]
            },
            {
              label: "מנוי ChatGPT",
              blocks: [
                { kind: "steps", items: [
                  "כניסה ל־<code>chatgpt.com</code> הרגיל והתחברות עם חשבון ה־ChatGPT (צריך מנוי בתשלום).",
                  "בסרגל הצד: לחיצה על שלוש הנקודות (<b>⋯</b>) ובחירה ב־<b>Codex</b>.",
                  "לחיצה על <b>Create environment</b>. משם מתחברים ל־GitHub: בדף של GitHub מאשרים ומתקינים את האפליקציה, עם <b>Only select repositories</b> וסימון ה־repo של הסדנה.",
                  "בחזרה ב־Codex: בחירת ה־repo של הסדנה לסביבה ושמירה, בלי לשנות הגדרות.",
                  "מעל תיבת הכתיבה מופיעה הסביבה החדשה (במקום <b>Default environment</b>). בקשה ראשונה: <code>מה יש בפרויקט הזה?</code>"
                ] },
                { kind: "text", html: "<b>לשים לב:</b> החיבור ל־GitHub שבהגדרות של ChatGPT הרגיל מאפשר רק לקרוא קוד. כדי שהעוזר יכתוב וישמור - עובדים ב־<b>Codex</b> (שלוש הנקודות בסרגל הצד ← Codex)." },
                { kind: "selfcheck", id: "chk-web-codex", label: "בדיקה עצמית", items: ["Codex באתר מחובר ל־repo שלך וענה על הבקשה הראשונה."] }
              ]
            },
            {
              label: "Copilot",
              blocks: [
                { kind: "text", html: "<b>Copilot החינמי עובד בתוך ה־Codespace</b>, בלי התקנה ובלי פקודות. ממשיכים ליחידה הבאה." }
              ]
            }
          ]
        },
        {
          kind: "more",
          label: "משהו לא מתחבר? שלושה מקרים נפוצים",
          html: "<p><b>1. לא מופיעה בקשה לחבר את GitHub.</b> כנראה החשבון כבר מחובר - אפשר לדלג לבחירת ה־repo. אם במסך יש רק כפתור התחברות עם GitHub - לוחצים עליו.</p><p><b>2. מופיעה ההודעה ״GitHub access is required for Claude Code cloud sessions״.</b> זה קורה בחשבון Claude של ארגון (Team / Enterprise): מנהל החשבון בארגון צריך להפעיל את GitHub תחת <b>Organization settings ← Connectors</b>, ואז מרעננים את הדף. עד אז אפשר לעבוד עם חשבון Claude אישי.</p><p><b>3. ה־repo לא מופיע ברשימה.</b> מתקנים ב־GitHub עצמו:</p><ol><li>כניסה ל־<code>github.com/settings/installations</code>.</li><li>ליד האפליקציה (Claude או ChatGPT / Codex) - לחיצה על <b>Configure</b>.</li><li>תחת <b>Repository access</b>: סימון ה־repo של הסדנה, ו־<b>Save</b>.</li><li>חזרה לאתר של העוזר ורענון הדף. לפעמים לוקח כמה דקות עד שה־repo מופיע.</li></ol>"
        },
        {
          kind: "task",
          label: "התבלבלנו?",
          html: "בכל רגע אפשר לצלם את המסך ולשאול את ה־AI מה בדיוק לעשות.<br>צילום מסך: <b>Win+Shift+S</b> ב־Windows, <b>Cmd+Shift+4</b> ב־Mac. אחר כך הדבקה (Ctrl+V) בצ'אט עם ה־AI - Claude, ChatGPT או Gemini - ושאלה, למשל:"
        },
        {
          kind: "prompt",
          label: "שאלה עם צילום מסך · בקשה ל־AI",
          code: "צירפתי צילום מסך של מה שמופיע אצלי עכשיו.\nאני מנסה [מה רציתי לעשות].\nמה בדיוק ללחוץ או לעשות עכשיו? אפשר הסבר צעד אחר צעד, בפשטות?"
        }
      ]
    },
    {
      id: "m2-u3b",
      title: "Copilot - אופציה חינמית",
      lead: "",
      slides: [
        { title: "אין מנוי בתשלום? יש פתרון", body: "לא לכולם יש מנוי ל־Claude או ל־ChatGPT.<br>GitHub Copilot נותן שכבה חינמית לכל חשבון GitHub - ולך כבר יש אחד." },
        { title: "מה זה Copilot?", body: "עוזר ה־AI של GitHub. יש לו שכבה חינמית (Copilot Free) שמספיקה להתנסות, והוא עובד בתוך <b>Codespace</b> - עורך קוד שנפתח בדפדפן ישר מה־repo, בלי התקנה ובלי התחברות מסובכת." },
        { title: "לדבר עם הקופיילוט", body: "בתוך ה־Codespace יש פאנל צ'אט של Copilot ישר בעורך.<br>פותחים אותו, עוברים ל<b>מצב סוכן (Agent)</b>, וכותבים בשפה רגילה - והוא קורא, עורך ובודק את הקבצים, בדיוק כמו העוזרים האחרים." }
      ],
      blocks: [
        { kind: "text", html: "קודם מפעילים את Copilot בחשבון שלך (חינם, בלי כרטיס אשראי), ואז פותחים Codespace - עורך קוד בדפדפן - ועובדים איתו שם." },
        {
          kind: "steps",
          items: [
            "כניסה ל־<code>github.com</code> והתחברות.",
            "מעבר ל־<code>github.com/settings/copilot</code> והפעלת התוכנית החינמית (Copilot Free).",
            "ב־repo: הכפתור הירוק <b>Code</b> ← לשונית <b>Codespaces</b> ← <b>Create codespace on main</b>. נפתח עורך (VS Code) בתוך הדפדפן.",
            "פתיחת פאנל ה־Copilot מסרגל הצד (אייקון Copilot).",
            "בראש הפאנל, מעבר למצב <b>Agent</b>."
          ]
        },
        { kind: "text", html: "עכשיו עובדים איתו בדיוק כמו קודם - מבקשים, בודקים, מדייקים, שומרים." },
        {
          kind: "selfcheck",
          label: "בדיקה עצמית",
          items: [
            "פאנל Copilot פתוח בעורך.",
            "הפאנל במצב Agent (ולא רק Chat).",
            "כתבת בקשה אחת וראית שינוי בקבצים."
          ]
        },
        { kind: "text", html: "<b>לתשומת לב:</b> בתוכנית החינמית יש מכסה חודשית מוגבלת (מספר הודעות). מספיקה למפגש - למי שרוצה להמשיך, ההמשך למטה מראה איך מקבלים את הגרסה המלאה בחינם." },
        { kind: "pause", title: "להמשיך אחרי הסדנה (אופציונלי)", html: "לא עכשיו - רק למי שרוצה להמשיך אחר כך.<br>מרצים מקבלים את הגרסה המלאה, <b>Copilot Pro</b>, בחינם.<br>כל ההסברים וההרשמה בלינק:" },
        { kind: "link", href: "https://education.github.com/teachers", label: "GitHub Education למרצים" }
      ]
    },
    {
      id: "m2-u5",
      title: "מפרסמים לאתר עם GitHub Pages",
      lead: "",
      slides: [
        { title: "מקוד לאתר", body: "עד עכשיו האפליקציה חיה בתוך הפרויקט. GitHub Pages מאפשר להפוך את קובצי הפרויקט לאתר עם כתובת שאפשר לפתוח ולשתף.<br><br>נעשה את זה <b>עכשיו</b>, לפני שמשנים את האפליקציה: מי שעובד מהאתר יראה כל שינוי באתר החי." },
        { title: "למה הקובץ נקרא index.html?", body: "כשנכנסים לכתובת של אתר, הדפדפן מחפש את דף הפתיחה שלו.<br>השם המקובל לדף הזה הוא <code>index.html</code>. לכן נוודא שזה שמו של הקובץ הראשי." },
        { title: "מה נפרסם?", body: "נבקש מ־GitHub Pages לפרסם את הגרסה שנמצאת ב־<b>main</b>.<br><br>מכאן והלאה, שינוי חדש יופיע באתר רק לאחר שנשמור ונעביר אותו ל־main." },
        { title: "הפרסום אינו מיידי", body: "אחרי הפעלת GitHub Pages צריך להמתין מעט עד שהאתר נבנה.<br>אם הקישור עדיין לא עובד, לא משנים דבר מיד: מחכים, מרעננים ובודקים שוב." }
      ],
      blocks: [
        { kind: "text", html: "עכשיו נהפוך את ה־repo לאתר חי - קישור ציבורי לשיתוף." },
        {
          kind: "steps",
          items: [
            "ב־GitHub, ב־repo: לחיצה על הקובץ <code>tool.html</code> ← סמל העיפרון (עריכה).",
            "בראש העמוד, שינוי השם ל־<code>index.html</code> ← <b>Commit changes</b>.",
            "ב־GitHub: <b>Settings</b> של ה־repo ← <b>Pages</b>.",
            "תחת <b>Branch</b> - בחירת <b>main</b> ותיקייה <b>/ (root)</b>, ולחיצה על <b>Save</b>.",
            "אחרי כדקה ורענון הדף יופיע קישור: <code>https://&lt;שם־החשבון&gt;.github.io/&lt;שם־ה־repo&gt;</code>"
          ]
        },
        {
          kind: "selfcheck",
          label: "בדיקה עצמית",
          items: [
            "הקישור נפתח ומראה את הכלי.",
            "הקישור נפתח גם במחשב אחר."
          ]
        }
      ]
    },
    {
      id: "m2-u4",
      title: "מנהלים פיתוח עם AI",
      lead: "",
      slides: [
        { title: "לנהל את התהליך", body: "עוזר ה־AI מנהל את הקוד, אבל ההגדרות הן שלנו והתוצאות הן באחריותנו.<br><br>נעבוד בלולאה קצרה: <b>בקשה ← בדיקה ← דיוק ← שמירה</b>.<br>בכל סבב הוא עשוי לבצע כמה צעדים לבד - לקרוא, לשנות ולבדוק - ולחזור אלינו עם תוצאה. אם היא לא מדויקת, מתארים מה לתקן והלולאה חוזרת." },
        { title: "שינוי אחד בכל פעם", body: "כדי לדעת מה עבד ומה לא, לא נבקש הכול בבת אחת.<br>נתחיל ביכולת אחת קטנה, נראה אותה, ורק אחר כך נוסיף את היכולת הבאה." },
        { title: "איפה רואים את השינוי?", body: "<ul><li><b>מהאתר (Claude / ChatGPT)</b> - העוזר שומר את השינוי בענף נפרד. מחברים אותו ל־main (Pull Request ← Merge), ואחרי דקה־שתיים הוא מופיע <b>באתר החי</b></li><li><b>ב־Codespace (Copilot)</b> - בתצוגה מקדימה, מיד</li></ul>" },
        { title: "בודקים לפני שממשיכים", body: "בכל סבב בודקים:<ul><li>האם השינוי מופיע?</li><li>האם הכפתורים עדיין עובדים?</li><li>האם הטקסט ברור?</li></ul>אם לא - מתארים מה קרה ומבקשים תיקון." }
      ],
      blocks: [
        { kind: "text", html: "מכאן אנחנו מנהלים: מבקשים, בודקים, מאשרים. עוזר ה־AI כותב את הקוד. זו לולאה שחוזרת." },
        {
          kind: "prompt",
          label: "בקשה לעוזר ה־AI",
          code: "המשימה: להפוך את הכלי הקיים (index.html) לאפליקציה.\nלהוסיף [היכולת שהייתי רוצה], ולשמור על עיצוב פשוט וברור."
        },
        {
          kind: "tabs",
          remember: "provider",
          tabs: [
            {
              label: "מנוי Claude",
              blocks: [
                { kind: "steps", items: [
                  "תארו לעוזר ה־AI באתר מה להוסיף או לשנות.",
                  "כשהוא מסיים - בקשה: <code>לפתוח Pull Request</code>.",
                  "ב־GitHub: פתיחת ה־Pull Request ← <b>Merge</b>.",
                  "אחרי דקה־שתיים: רענון האתר החי (<b>Ctrl+Shift+R</b>). זה מה שרצית?",
                  "לא? אפשר להסביר מה לתקן ולבקש שוב. כן? מצוין - יש לך גרסה חדשה שעובדת."
                ] }
              ]
            },
            {
              label: "מנוי ChatGPT",
              blocks: [
                { kind: "steps", items: [
                  "תארו לעוזר ה־AI באתר מה להוסיף או לשנות.",
                  "כשהוא מסיים - לחיצה על <b>Create PR</b> (יצירת Pull Request).",
                  "ב־GitHub: פתיחת ה־Pull Request ← <b>Merge</b>.",
                  "אחרי דקה־שתיים: רענון האתר החי (<b>Ctrl+Shift+R</b>). זה מה שרצית?",
                  "לא? אפשר להסביר מה לתקן ולבקש שוב. כן? מצוין - יש לך גרסה חדשה שעובדת."
                ] }
              ]
            },
            {
              label: "Copilot",
              blocks: [
                { kind: "steps", items: [
                  "תארו ל־Copilot (במצב Agent) מה להוסיף או לשנות.",
                  "תנו לו לבצע ובקשו לראות תצוגה מקדימה.",
                  "זה מה שרצית?",
                  "לא? אפשר להסביר מה לתקן ולבקש שוב. כן? מצוין - יש לך גרסה חדשה שעובדת. בשמירתה נעסוק ביחידה הבאה."
                ] }
              ]
            }
          ]
        },
        {
          kind: "more",
          label: "מה בעצם קרה כאן?",
          html: AI_MERGE + "<p>בדיוק שיטת העבודה מיחידת ״ניהול גרסאות״: העוזר שמר את השינוי ב<b>ענף</b> משלו, וה־<b>Merge</b> חיבר אותו ל־main - ורק אז האתר החי התעדכן. על זה ביחידה הבאה.</p>"
        },
        {
          kind: "task",
          label: "הרחבה בשתי יכולות",
          html: "יכולת 1 · <b>פעולה</b> בתוך הכלי · יכולת 2 · <b>משוב</b> או תוצאה בעקבותיה."
        },
        {
          kind: "reflection",
          id: "m2-features",
          label: "מה הוספת?",
          prompt: "אילו יכולות הוספת לכלי?",
          placeholder: "הוספתי אפשרות ל… ומשוב ש…",
          hint: ""
        }
      ]
    },
    {
      id: "m2-u4b",
      title: "העוזר עובד בענף - ואנחנו ממזגים",
      lead: "",
      slides: [
        { title: "העוזר עובד בענף משלו", body: "זוכרים את שיטת העבודה? כל שינוי חדש - בענף.<br>עוזר ה־AI עושה את זה לבד: כל בקשה נשמרת כ־commit ב<b>ענף משלו</b> (בשם כמו <code>claude/…</code> או <code>codex/…</code>). main, והאתר החי, לא משתנים." + AI_BRANCH },
        { title: "כדי שזה יגיע לאתר - ממזגים", body: "השינוי נשאר בענף עד שממזגים אותו.<br>פותחים <b>Pull Request</b> (או מבקשים מהעוזר), בודקים מה השתנה, ולוחצים <b>Merge</b>. רק אז main משתנה, והאתר החי מתעדכן." + AI_MERGE },
        { title: "השינוי לא מופיע באתר?", body: "כנראה שהוא עדיין <b>בענף</b>. האתר החי מציג רק את מה שב־main.<ol><li>ב־GitHub, בלשונית <b>Pull requests</b>: יש PR פתוח? פותחים אותו ← <b>Merge</b>.</li><li>אין PR? מבקשים מהעוזר לפתוח אחד.</li><li>אחרי ה־Merge: דקה־שתיים, ואז רענון (<b>Ctrl+Shift+R</b>).</li></ol>" },
        { title: "תלוי בכלי", body: "<ul><li><b>Claude / Codex מהאתר</b> - שומרים לבד, כל שינוי בענף נפרד. מה שנשאר לנו: Pull Request ← Merge (כבר עשינו את זה ביחידה הקודמת)</li><li><b>Copilot</b> - אפשר לבקש ממנו לשמור, או לשמור דרך כפתורי ה־Source Control בעורך</li></ul>יש לבחור למטה את הטאב של הכלי שלך." }
      ],
      blocks: [
        {
          kind: "text",
          html: "<b>העוזר עובד בענף - ואנחנו ממזגים</b>" + AI_MERGE + "<ul class='diagram-legend'><li>כל בקשה שהעוזר מבצע נשמרת כ־<b>commit</b> ב<b>ענף משלו</b> - כמו בשיטת העבודה מיחידת ״ניהול גרסאות״.</li><li>main, והאתר החי, <b>לא משתנים</b> עד שממזגים.</li><li>כדי שהשינוי יגיע לאתר: <b>Pull Request</b> ← בדיקה ← <b>Merge</b>.</li></ul>"
        },
        {
          kind: "more",
          label: "השינוי לא מופיע באתר החי?",
          html: "<p>כנראה שהוא עדיין <b>בענף</b>. האתר החי מציג רק את מה שב־main.</p><ol><li>ב־GitHub, בלשונית <b>Pull requests</b>: יש PR פתוח? פותחים אותו ← <b>Merge</b>.</li><li>אין PR? מבקשים מהעוזר לפתוח אחד.</li><li>אחרי ה־Merge: דקה־שתיים, ואז רענון (<b>Ctrl+Shift+R</b>).</li></ol>"
        },
        { kind: "text", html: "יש לך גרסה שעובדת. מהאתר היא כבר שמורה; ב־Codespace נשמור אותה עכשיו. יש לבחור את הטאב המתאים." },
        {
          kind: "tabs",
          remember: "provider",
          tabs: [
            {
              label: "מנוי Claude",
              blocks: [
                { kind: "steps", items: [
                  "Claude Code באתר כבר שמר את השינוי (commit + push) בענף משלו - אין צורך לבקש.",
                  "כדי לחבר ל־main: Pull Request ← <b>Merge</b>, כמו ביחידה הקודמת.",
                  "ב־GitHub, תחת <b>Commits</b>, אפשר לראות את כל נקודות השמירה ולחזור לכל אחת מהן."
                ] },
                { kind: "selfcheck", id: "chk-save-claude", label: "בדיקה עצמית", items: ["השינוי מופיע ב־GitHub (ואם פתחת PR - הוא מחובר ל־main)."] }
              ]
            },
            {
              label: "מנוי ChatGPT",
              blocks: [
                { kind: "steps", items: [
                  "Codex באתר שומר את השינוי בענף משלו, ו־<b>Create PR</b> פותח ממנו Pull Request.",
                  "כדי לחבר ל־main: ב־GitHub, פתיחת ה־Pull Request ← <b>Merge</b>, כמו ביחידה הקודמת.",
                  "ב־GitHub, תחת <b>Commits</b>, אפשר לראות את כל נקודות השמירה ולחזור לכל אחת מהן."
                ] },
                { kind: "selfcheck", id: "chk-save-codex", label: "בדיקה עצמית", items: ["השינוי מופיע ב־GitHub (ואם פתחת PR - הוא מחובר ל־main)."] }
              ]
            },
            {
              label: "Copilot",
              blocks: [
                { kind: "text", html: "אפשר לשמור בשתי דרכים - לפי מה שנוח." },
                { kind: "steps", items: [
                  "<b>הדרך הקלה:</b> בקשה מ־Copilot (במצב Agent): ‘לשמור את השינוי (commit) ולשלוח ל־GitHub (push)’.",
                  "<b>או בכפתורים:</b> בעורך - פתיחת לשונית <b>Source Control</b>, כתיבת תיאור קצר, לחיצה על <b>Commit</b> ואז <b>Sync/Push</b>.",
                  "רוצים מסלול בטוח? אפשר לבקש מ־Copilot לפתוח branch ו־Pull Request, ואז ללחוץ ב־GitHub על <b>Merge</b>."
                ] },
                { kind: "selfcheck", id: "chk-save-copilot", label: "בדיקה עצמית", items: ["השינוי מופיע ב־GitHub (ואם פתחת PR - הוא מחובר ל־main)."] }
              ]
            }
          ]
        }
      ]
    },
    {
      id: "m2-u7",
      title: "עוצרים ומשתפים",
      lead: "",
      slides: [
        { title: "מה בנינו היום?", body: "התחלנו מקובץ יחיד וסיימנו עם פרויקט מנוהל ב־GitHub, עוזר AI שעובד ישר מול הפרויקט, ואתר חי." },
        { title: "המסלול שעברנו", body: "<ol><li>פתחנו repository</li><li>חיברנו עוזר AI לפרויקט, ועבדנו איתו מהאתר</li><li>פרסמנו עם GitHub Pages</li><li>פיתחנו ושמרנו גרסאות ב־GitHub</li></ol>" },
        { title: "שלוש שאלות לשיתוף", body: "<ol><li>איזו יכולת הוספת לאפליקציה?</li><li>באיזה שלב הרגשת שיש לך יותר שליטה בתהליך?</li><li>מה היית רוצה לבדוק או לשפר בפעם הבאה?</li></ol>" }
      ],
      blocks: [
        {
          kind: "pause",
          title: "נקודת עצירה",
          html: "יש לך אפליקציה מלאה - בקוד ובאתר חי.<br>זה הזמן לחזור לקבוצה; השלב הבא ייפתח בהנחיית המנחה."
        }
      ]
    },
    {
      id: "m2-u8",
      title: "בונוס · Claude כעוזר אישי",
      lead: "",
      slides: [
        { title: "בונוס: Claude כעוזר אישי", body: "היחידה הזו היא תוספת - נעשה אותה רק אם נשאר זמן.<br><br>אותו עוזר שבונה לנו אפליקציות יכול גם לנהל לנו את העבודה. הסוד: <b>repository פרטי ב־GitHub</b> שמשמש לו זיכרון." },
        { title: "איך זה עובד?", body: "<ul><li>repository פרטי, למשל <code>my-tasks</code></li><li><code>tasks.md</code> - רשימת המשימות</li><li><code>CLAUDE.md</code> - הוראות קבועות לעוזר: מי אני, ואיך לנהל את הרשימה</li></ul>נכנסים ל־<code>claude.ai/code</code>, בוחרים את ה־repo ומדברים בשפה רגילה: ״להוסיף משימה…״, ״מה הכי דחוף השבוע?״, ״סיימתי את…״" },
        { title: "למה דווקא repository?", body: "<ul><li><b>זיכרון</b> - כל שיחה חדשה מתחילה מהקבצים, לא מאפס</li><li><b>היסטוריה</b> - כל שינוי נשמר כ־commit, ואפשר לחזור אחורה</li><li><b>מכל מקום</b> - גם מהטלפון</li></ul>ובלי מידע רגיש על סטודנטים - גם repository פרטי הוא לא המקום לזה." }
      ],
      blocks: [
        { kind: "text", html: "ננסה: repository חדש שהוא רשימת המשימות שלך, ועוזר שמנהל אותה." },
        {
          kind: "steps",
          items: [
            "ב־GitHub: <b>+</b> ← <b>New repository</b>, בשם <code>my-tasks</code>, עם סימון <b>Private</b> ו־<b>Add a README</b>.",
            "ב־<code>claude.ai/code</code>: בחירת ה־repo החדש. לא מופיע ברשימה? צריך לתת ל־Claude גישה גם אליו, בהגדרות החיבור ל־GitHub.",
            "הדבקת הבקשה שלמטה, עם המשימות האמיתיות שלך לשבוע הקרוב."
          ]
        },
        {
          kind: "prompt",
          label: "עוזר אישי · בקשה ל־Claude",
          code: "המשימה: להפוך את ה־repository הזה לעוזר אישי לניהול המשימות שלי בהוראה.\nליצור קובץ tasks.md עם רשימת משימות (משימה, תאריך יעד, סטטוס),\nוקובץ CLAUDE.md עם הוראות קבועות לעוזר: אני מרצה בתחום [התחום שלי]; בכל שיחה קודם לקרוא את tasks.md; כשמשימה נוספת או מסתיימת - לעדכן את הקובץ ולשמור את השינוי ב־main.\nלהתחיל עם המשימות האלה: [שתיים־שלוש משימות אמיתיות לשבוע הקרוב].",
          note: "העוזר שמר בענף נפרד? אפשר לבקש ממנו למזג ל־main."
        },
        { kind: "task", label: "מנסים שיחה חדשה", html: "פותחים שיחה <b>חדשה</b> על אותו repo ושואלים: <code>מה הכי דחוף השבוע?</code> - העוזר עונה מתוך הקבצים, בלי להסביר לו שוב." },
        {
          kind: "selfcheck",
          label: "בדיקה עצמית",
          items: [
            "ב־repo יש <code>tasks.md</code> ו־<code>CLAUDE.md</code>.",
            "בשיחה חדשה העוזר יודע מה ברשימה, בלי להסביר לו שוב."
          ]
        },
        { kind: "text", html: "<b>עם ChatGPT?</b> אותו רעיון עובד גם ב־Codex. שם קובץ ההוראות נקרא <code>AGENTS.md</code>." }
      ]
    }
  ]
};
