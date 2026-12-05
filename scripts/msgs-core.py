import json, os
def w(ns, data):
    for loc in ['ru','uz','en']:
        p=f'messages/{loc}/{ns}.json'
        cur=json.load(open(p)) if os.path.exists(p) else {}
        cur.update(data[loc])
        json.dump(cur, open(p,'w'), ensure_ascii=False, indent=2)

w('common', {
'ru': {
 "tagline": "учись думать, а не запоминать",
 "metaDescription": "Zina превращает любой учебный материал в лестницу понятий и задач, которые заставляют думать. Без готовых ответов.",
 "nav": {"today":"Сегодня","new":"Новый курс","gaps":"Карта пробелов","review":"Повторение","library":"Библиотека","class":"Класс","profile":"Профиль","settings":"Настройки"},
 "floor": "Этаж {n}", "streakTitle": "Серия: {n} дн. подряд", "dailyGoal": "Цель на день",
 "myCourses": "Мои курсы", "close": "Закрыть", "toggleTheme": "Сменить тему", "back": "Назад",
 "guestBanner": "Гостевой режим: прогресс хранится в этом браузере. Курсы можно опубликовать в библиотеку или раздать классу.",
 "start": "Начать", "loading": "Загрузка…", "save": "Сохранить", "cancel": "Отмена", "continue": "Продолжить",
 "notFound": "Не нашли это", "notFoundBody": "Возможно, курс был создан в другом браузере.", "toToday": "На главную",
 "subjects": {"programming":"Программирование","math":"Математика","science":"Естественные науки","language":"Языки","history":"История","literature":"Литература","social_law":"Общество и право","economics":"Экономика","philosophy_critical_thinking":"Философия и критическое мышление","ai_prompting":"AI-промптинг","other":"Другое"},
 "beta": "бета"
},
'uz': {
 "tagline": "yodlashni emas, fikrlashni o'rgan",
 "metaDescription": "Zina har qanday o'quv materialini fikrlashga undaydigan tushunchalar va topshiriqlar zinapoyasiga aylantiradi. Tayyor javoblarsiz.",
 "nav": {"today":"Bugun","new":"Yangi kurs","gaps":"Bo'shliqlar xaritasi","review":"Takrorlash","library":"Kutubxona","class":"Sinf","profile":"Profil","settings":"Sozlamalar"},
 "floor": "{n}-qavat", "streakTitle": "Ketma-ketlik: {n} kun", "dailyGoal": "Kunlik maqsad",
 "myCourses": "Mening kurslarim", "close": "Yopish", "toggleTheme": "Mavzuni almashtirish", "back": "Orqaga",
 "guestBanner": "Mehmon rejimi: natijalar shu brauzerda saqlanadi. Kurslarni kutubxonaga joylash yoki sinfga tarqatish mumkin.",
 "start": "Boshlash", "loading": "Yuklanmoqda…", "save": "Saqlash", "cancel": "Bekor qilish", "continue": "Davom etish",
 "notFound": "Topilmadi", "notFoundBody": "Ehtimol, kurs boshqa brauzerda yaratilgan.", "toToday": "Bosh sahifaga",
 "subjects": {"programming":"Dasturlash","math":"Matematika","science":"Tabiiy fanlar","language":"Tillar","history":"Tarix","literature":"Adabiyot","social_law":"Jamiyat va huquq","economics":"Iqtisodiyot","philosophy_critical_thinking":"Falsafa va tanqidiy fikrlash","ai_prompting":"AI-prompting","other":"Boshqa"},
 "beta": "beta"
},
'en': {
 "tagline": "learn to think, not to memorize",
 "metaDescription": "Zina turns any learning material into a staircase of concepts and tasks that make you think. No ready-made answers.",
 "nav": {"today":"Today","new":"New course","gaps":"Gap map","review":"Review","library":"Library","class":"Class","profile":"Profile","settings":"Settings"},
 "floor": "Floor {n}", "streakTitle": "Streak: {n} days in a row", "dailyGoal": "Daily goal",
 "myCourses": "My courses", "close": "Close", "toggleTheme": "Toggle theme", "back": "Back",
 "guestBanner": "Guest mode: your progress is stored in this browser. Courses can be published to the library or shared with a class.",
 "start": "Get started", "loading": "Loading…", "save": "Save", "cancel": "Cancel", "continue": "Continue",
 "notFound": "Not found", "notFoundBody": "This course may have been created in another browser.", "toToday": "Go to Today",
 "subjects": {"programming":"Programming","math":"Math","science":"Science","language":"Languages","history":"History","literature":"Literature","social_law":"Society & law","economics":"Economics","philosophy_critical_thinking":"Philosophy & critical thinking","ai_prompting":"AI prompting","other":"Other"},
 "beta": "beta"
}})

E = {
'ru': {"retry":"Повторить",
 "generic":{"title":"Что-то пошло не так","body":"Попробуй ещё раз через минуту."},
 "ai_unavailable":{"title":"AI сейчас недоступен","body":"Сервис модели не ответил. Мы не подставляем выдуманные ответы — попробуй ещё раз."},
 "ai_quota":{"title":"Лимит бесплатного AI исчерпан","body":"Бесплатная квота Gemini закончилась на эту минуту или день. Подожди немного и повтори."},
 "ai_key":{"title":"AI не настроен","body":"На сервере нет рабочего ключа модели (GEMINI_API_KEY). Задачи и проверки не работают, пока ключ не добавлен."},
 "ai_billing":{"title":"AI-шлюз не активирован","body":"Для AI Gateway нужно активировать бесплатные кредиты в Vercel."},
 "ai_invalid":{"title":"Модель ответила в неверном формате","body":"Мы повторили запрос, но ответ снова не прошёл проверку. Попробуй ещё раз."},
 "rate_limited":{"title":"Слишком много запросов","body":"Сделай короткую паузу и попробуй снова."},
 "network":{"title":"Нет соединения","body":"Проверь интернет и повтори."},
 "timeout":{"title":"Ответ занял слишком долго","body":"Попробуй ещё раз — иногда модель отвечает медленно."},
 "bad_request":{"title":"Не получилось обработать запрос","body":"Проверь введённые данные."},
 "material_too_short":{"title":"Материала маловато","body":"Добавь хотя бы пару абзацев — из них Zina построит путь."},
 "file_too_large":{"title":"Файл слишком большой","body":"Загрузи файл до 10 МБ или вставь текст."}},
'uz': {"retry":"Qayta urinish",
 "generic":{"title":"Nimadir xato ketdi","body":"Bir daqiqadan so'ng qayta urinib ko'ring."},
 "ai_unavailable":{"title":"AI hozir mavjud emas","body":"Model xizmati javob bermadi. Biz to'qib chiqarilgan javoblarni bermaymiz — qayta urinib ko'ring."},
 "ai_quota":{"title":"Bepul AI limiti tugadi","body":"Gemini bepul kvotasi shu daqiqa yoki kun uchun tugadi. Biroz kuting va qayta urining."},
 "ai_key":{"title":"AI sozlanmagan","body":"Serverda model kaliti (GEMINI_API_KEY) yo'q. Kalit qo'shilmaguncha topshiriqlar va tekshiruvlar ishlamaydi."},
 "ai_billing":{"title":"AI shlyuzi faollashtirilmagan","body":"AI Gateway uchun Vercel'da bepul kreditlarni faollashtirish kerak."},
 "ai_invalid":{"title":"Model noto'g'ri formatda javob berdi","body":"So'rovni takrorladik, lekin javob yana tekshiruvdan o'tmadi. Qayta urinib ko'ring."},
 "rate_limited":{"title":"So'rovlar juda ko'p","body":"Qisqa tanaffus qiling va qayta urining."},
 "network":{"title":"Aloqa yo'q","body":"Internetni tekshiring va qayta urining."},
 "timeout":{"title":"Javob juda uzoq davom etdi","body":"Qayta urinib ko'ring — ba'zan model sekin javob beradi."},
 "bad_request":{"title":"So'rovni qayta ishlab bo'lmadi","body":"Kiritilgan ma'lumotlarni tekshiring."},
 "material_too_short":{"title":"Material kam","body":"Kamida bir-ikki xatboshi qo'shing — Zina ulardan yo'l quradi."},
 "file_too_large":{"title":"Fayl juda katta","body":"10 MB gacha fayl yuklang yoki matnni joylang."}},
'en': {"retry":"Retry",
 "generic":{"title":"Something went wrong","body":"Please try again in a minute."},
 "ai_unavailable":{"title":"AI is unavailable right now","body":"The model service didn't respond. We never fake answers — please try again."},
 "ai_quota":{"title":"Free AI limit reached","body":"The free Gemini quota ran out for this minute or day. Wait a bit and retry."},
 "ai_key":{"title":"AI is not configured","body":"The server has no working model key (GEMINI_API_KEY). Tasks and checks won't work until it's added."},
 "ai_billing":{"title":"AI gateway is not activated","body":"AI Gateway needs free credits activated in Vercel."},
 "ai_invalid":{"title":"The model replied in a wrong format","body":"We retried, but the answer failed validation again. Please try again."},
 "rate_limited":{"title":"Too many requests","body":"Take a short pause and try again."},
 "network":{"title":"No connection","body":"Check your internet and retry."},
 "timeout":{"title":"The answer took too long","body":"Try again — the model is sometimes slow."},
 "bad_request":{"title":"Couldn't process the request","body":"Please check what you entered."},
 "material_too_short":{"title":"Not enough material","body":"Add at least a couple of paragraphs — Zina builds the path from them."},
 "file_too_large":{"title":"File is too large","body":"Upload a file up to 10 MB or paste the text."}}
}
w('errors', E)

G = {
'ru': {"newBadge":"Новый значок","questDone":"Квест выполнен","goalDone":"Цель на сегодня выполнена!","floorUp":"Подъём!","floorN":"Этаж {n}","floorUpBody":"Ты поднялся на новый этаж своей лестницы. Думать — получается.","continue":"Дальше",
 "quests":{"no_hints":"Реши задачу без подсказок","explain_newbie":"Объясни тему новичку","close_weak":"Закрой слабое место","socratic":"Пройди диалог с Сократом","own_words":"Объясни своими словами 2 раза","debate":"Проведи дебаты","reverse_question":"Придумай обратный вопрос","thinking_task":"Реши 2 задачи мышления","honest_bet":"Сделай 3 честные ставки уверенности"},
 "badges":{
  "self_teacher":{"name":"Сам себе учитель","desc":"5 задач подряд без подсказок"},
  "newbie_teacher":{"name":"Учитель новичков","desc":"3 раза объяснил тему «новичку»"},
  "explain_simple":{"name":"Объясняю просто","desc":"«Новичок-ребёнок» понял 3 раза"},
  "socrates":{"name":"Сократ","desc":"5 сократических диалогов"},
  "devils_advocate":{"name":"Адвокат дьявола","desc":"3 дебата"},
  "detective":{"name":"Детектив","desc":"5 найденных ошибок"},
  "historian":{"name":"Историк","desc":"3 анализа источников"},
  "prompt_engineer":{"name":"Промпт-инженер","desc":"Промпт на 9+ из 10 по рубрике"},
  "comeback":{"name":"Возвращение","desc":"Закрыл слабое место"},
  "polyglot":{"name":"Полиглот","desc":"Учился на 2+ языках"},
  "erudite":{"name":"Эрудит","desc":"Курсы по 3+ предметам"},
  "first_floor":{"name":"Первый этаж","desc":"Поднялся на 2-й этаж (200 XP)"},
  "week_streak":{"name":"Неделя подряд","desc":"7 дней серии"}},
 "xpKinds":{"task_solved":"Задача решена","rubric_max":"Рубрика на максимум","explanation_ok":"Объяснение своими словами","newbie_passed":"Новичок понял","socratic_done":"Диалог с Сократом","debate_good":"Сильные доводы в дебатах","prompt_improved":"Промпт стал лучше","review":"Повторение","reverse_question":"Обратный вопрос","first_guess":"Первая догадка","honest_bet":"Честная ставка"}},
'uz': {"newBadge":"Yangi nishon","questDone":"Kvest bajarildi","goalDone":"Bugungi maqsad bajarildi!","floorUp":"Ko'tarilish!","floorN":"{n}-qavat","floorUpBody":"Zinapoyangning yangi qavatiga ko'tarilding. Fikrlash yaxshi ketyapti.","continue":"Davom",
 "quests":{"no_hints":"Topshiriqni yordamsiz yech","explain_newbie":"Mavzuni yangi boshlovchiga tushuntir","close_weak":"Zaif joyni yop","socratic":"Suqrot bilan suhbatdan o't","own_words":"2 marta o'z so'zlaring bilan tushuntir","debate":"Bahs o'tkaz","reverse_question":"Teskari savol o'ylab top","thinking_task":"2 ta fikrlash topshirig'ini yech","honest_bet":"3 ta halol ishonch tikishini qil"},
 "badges":{
  "self_teacher":{"name":"O'zimga o'zim ustoz","desc":"Ketma-ket 5 ta topshiriq yordamsiz"},
  "newbie_teacher":{"name":"Yangilar ustozi","desc":"3 marta «yangi boshlovchi»ga tushuntirdi"},
  "explain_simple":{"name":"Oddiy tushuntiraman","desc":"«Bola-yangi boshlovchi» 3 marta tushundi"},
  "socrates":{"name":"Suqrot","desc":"5 ta suqrotona suhbat"},
  "devils_advocate":{"name":"Shayton advokati","desc":"3 ta bahs"},
  "detective":{"name":"Detektiv","desc":"5 ta topilgan xato"},
  "historian":{"name":"Tarixchi","desc":"3 ta manba tahlili"},
  "prompt_engineer":{"name":"Prompt-muhandis","desc":"Rubrika bo'yicha 10 dan 9+ ball"},
  "comeback":{"name":"Qaytish","desc":"Zaif joyni yopdi"},
  "polyglot":{"name":"Poliglot","desc":"2+ tilda o'qidi"},
  "erudite":{"name":"Bilimdon","desc":"3+ fan bo'yicha kurslar"},
  "first_floor":{"name":"Birinchi qavat","desc":"2-qavatga ko'tarildi (200 XP)"},
  "week_streak":{"name":"Bir hafta ketma-ket","desc":"7 kunlik ketma-ketlik"}},
 "xpKinds":{"task_solved":"Topshiriq yechildi","rubric_max":"Rubrika maksimal","explanation_ok":"O'z so'zlari bilan tushuntirish","newbie_passed":"Yangi boshlovchi tushundi","socratic_done":"Suqrot bilan suhbat","debate_good":"Bahsda kuchli dalillar","prompt_improved":"Prompt yaxshilandi","review":"Takrorlash","reverse_question":"Teskari savol","first_guess":"Birinchi taxmin","honest_bet":"Halol tikish"}},
'en': {"newBadge":"New badge","questDone":"Quest complete","goalDone":"Today's goal reached!","floorUp":"Level up!","floorN":"Floor {n}","floorUpBody":"You climbed to a new floor of your staircase. The thinking is working.","continue":"Continue",
 "quests":{"no_hints":"Solve a task without hints","explain_newbie":"Explain a topic to a newbie","close_weak":"Close a weak spot","socratic":"Finish a Socratic dialog","own_words":"Explain in your own words twice","debate":"Hold a debate","reverse_question":"Invent a reverse question","thinking_task":"Solve 2 thinking tasks","honest_bet":"Make 3 honest confidence bets"},
 "badges":{
  "self_teacher":{"name":"Self-taught","desc":"5 tasks in a row without hints"},
  "newbie_teacher":{"name":"Newbie teacher","desc":"Explained a topic to a newbie 3 times"},
  "explain_simple":{"name":"Keep it simple","desc":"The 10-year-old newbie understood 3 times"},
  "socrates":{"name":"Socrates","desc":"5 Socratic dialogs"},
  "devils_advocate":{"name":"Devil's advocate","desc":"3 debates"},
  "detective":{"name":"Detective","desc":"5 errors found"},
  "historian":{"name":"Historian","desc":"3 source analyses"},
  "prompt_engineer":{"name":"Prompt engineer","desc":"A prompt scoring 9+/10"},
  "comeback":{"name":"Comeback","desc":"Closed a weak spot"},
  "polyglot":{"name":"Polyglot","desc":"Studied in 2+ languages"},
  "erudite":{"name":"Erudite","desc":"Courses in 3+ subjects"},
  "first_floor":{"name":"First floor","desc":"Reached floor 2 (200 XP)"},
  "week_streak":{"name":"Week streak","desc":"A 7-day streak"}},
 "xpKinds":{"task_solved":"Task solved","rubric_max":"Maxed rubric criteria","explanation_ok":"Own-words explanation","newbie_passed":"The newbie understood","socratic_done":"Socratic dialog","debate_good":"Strong debate arguments","prompt_improved":"Prompt improved","review":"Review","reverse_question":"Reverse question","first_guess":"First guess","honest_bet":"Honest bet"}}
}
w('game', G)
print('ok')
