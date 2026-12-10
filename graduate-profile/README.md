# דמות הבוגר — עמוד למרצים / מחלקות

`https://bguteachingcenter.github.io/Workshop/graduate-profile/`

עמוד אחד (`index.html`): המחלקה עונה על כמה שאלות → Gemini מנסח דמות בוגר, מפרק ל-6–9 מיומנויות (סוג · תיאור · מדדים נצפים · איפה מפתחים) ומציע שאלות לדיון. העתקה / הדפסה ל-PDF.

- **תשתית:** אותו Apps Script ואותו מפתח Gemini של `problem-solving/` (`apps-script/Code.gs`, פעולה `profile` ב-`doPost`). העיצוב נטען מ-`../problem-solving/styles.css`.
- **רישום:** כל ניסוח נרשם בלשונית **"דמות הבוגר"** באותו גיליון (`SHEET_ID`). הלשונית נוצרת לבד בפעם הראשונה.
- **אחרי שינוי ב-`Code.gs`:** להדביק בעורך Apps Script → Deploy → Manage deployments → ✎ → Version: **New version** (הכתובת לא משתנה).
- השאלות וההנחיה למודל: `GP_Q` ו-`graduateProfile_` ב-`Code.gs`; השדות בטופס — `GP_FIELDS` ב-`index.html` (שמות זהים).
