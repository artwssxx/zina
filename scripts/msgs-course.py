import json, os
def w(ns, data):
    for loc in ['ru','uz','en']:
        p=f'messages/{loc}/{ns}.json'
        cur=json.load(open(p)) if os.path.exists(p) else {}
        cur.update(data[loc])
        json.dump(cur, open(p,'w'), ensure_ascii=False, indent=2)

w('course', {
'ru': {"staircase":"Лестница понятий","bottomUp":"снизу вверх","tasksN":"{n, plural, one {# задача} few {# задачи} other {# задач}}","conceptsN":"{n, plural, one {# понятие} few {# понятия} other {# понятий}}",
 "tasksError":"Задачи не построились","tasksBuilding":"Строю задачи…","tasksBuildingLong":"Zina готовит задачи для этой ступени. Пока можно прочитать объяснение и сделать первую догадку.",
 "selfSolved":"Сам!","inProgress":"В процессе · подсказок: {n}","sample":"Пример","thinkingShare":"{p}% — задачи мышления","stepsDone":"{done} из {total} ступенек",
 "stepN":"Ступень {n}","tabs":{"understand":"Понять","tasks":"Задачи","think":"Думать"},"toTasks":"К задачам",
 "yourGuess":"Твоя первая догадка","guessCompare":"сравни её с тем, что прочитаешь",
 "ownWordsTitle":"Объясни своими словами","ownWordsBody":"Ключевые идеи загораются, пока ты их объясняешь. Текст скрыт — его нужно «раскрыть» своими словами.","ownWordsContext":"Объясни главную мысль понятия своими словами","ownWordsCheck":"Проверить объяснение","ownWordsPlaceholder":"Как бы ты объяснил это понятие однокласснику? Своими словами, без копирования.",
 "modes":{"newbie":{"title":"Объясни новичку","body":"Zina играет ребёнка, одноклассника или скептика. Объясни так, чтобы понял."},"socratic":{"title":"Сократ","body":"Только вопросы — ни одного утверждения. Вывод ты сформулируешь сам."},"debate":{"title":"Дебаты","body":"Zina спорит с тобой. Сначала перескажи её позицию честно — потом опровергай."},"prompt_lab":{"title":"Промпт-лаборатория","body":"Добейся от AI нужного результата и улучши свой промпт за 3 попытки."}},
 "delete":"Удалить курс","deleteConfirm":"Удалить курс и весь прогресс по нему из этого браузера?",
 "translate":"Перевести курс","translating":"Перевожу… {done}/{total}","translateBody":"Курс написан на языке «{from}», а интерфейс — «{to}». Перевести материалы курса?"},
'uz': {"staircase":"Tushunchalar zinapoyasi","bottomUp":"pastdan yuqoriga","tasksN":"{n} ta topshiriq","conceptsN":"{n} ta tushuncha",
 "tasksError":"Topshiriqlar qurilmadi","tasksBuilding":"Topshiriqlar qurilmoqda…","tasksBuildingLong":"Zina bu zina uchun topshiriqlar tayyorlamoqda. Hozircha tushuntirishni o'qib, birinchi taxminni qilish mumkin.",
 "selfSolved":"O'zim!","inProgress":"Jarayonda · ishoralar: {n}","sample":"Namuna","thinkingShare":"{p}% — fikrlash topshiriqlari","stepsDone":"{total} tadan {done} ta zina",
 "stepN":"{n}-zina","tabs":{"understand":"Tushunish","tasks":"Topshiriqlar","think":"Fikrlash"},"toTasks":"Topshiriqlarga",
 "yourGuess":"Birinchi taxmining","guessCompare":"uni o'qiganing bilan solishtir",
 "ownWordsTitle":"O'z so'zlaring bilan tushuntir","ownWordsBody":"Asosiy g'oyalar ularni tushuntirganingda yonadi. Matn yashirin — uni o'z so'zlaring bilan «ochish» kerak.","ownWordsContext":"Tushunchaning asosiy fikrini o'z so'zlaring bilan tushuntir","ownWordsCheck":"Tushuntirishni tekshirish","ownWordsPlaceholder":"Bu tushunchani sinfdoshingga qanday tushuntirarding? O'z so'zlaring bilan, nusxa ko'chirmasdan.",
 "modes":{"newbie":{"title":"Yangi boshlovchiga tushuntir","body":"Zina bola, sinfdosh yoki skeptik rolini o'ynaydi. Tushunadigan qilib tushuntir."},"socratic":{"title":"Suqrot","body":"Faqat savollar — birorta ham tasdiq yo'q. Xulosani o'zing shakllantirasan."},"debate":{"title":"Bahs","body":"Zina sen bilan bahslashadi. Avval uning pozitsiyasini halol qayta ayt — keyin rad et."},"prompt_lab":{"title":"Prompt-laboratoriya","body":"AI'dan kerakli natijaga erish va promptingni 3 urinishda yaxshila."}},
 "delete":"Kursni o'chirish","deleteConfirm":"Kurs va undagi barcha natijalar shu brauzerdan o'chirilsinmi?",
 "translate":"Kursni tarjima qilish","translating":"Tarjima qilinmoqda… {done}/{total}","translateBody":"Kurs «{from}» tilida, interfeys esa «{to}». Kurs materiallarini tarjima qilaylikmi?"},
'en': {"staircase":"Concept staircase","bottomUp":"bottom to top","tasksN":"{n, plural, one {# task} other {# tasks}}","conceptsN":"{n, plural, one {# concept} other {# concepts}}",
 "tasksError":"Tasks failed to build","tasksBuilding":"Building tasks…","tasksBuildingLong":"Zina is preparing tasks for this step. Meanwhile, read the explanation and make your first guess.",
 "selfSolved":"Solo!","inProgress":"In progress · hints: {n}","sample":"Example","thinkingShare":"{p}% thinking tasks","stepsDone":"{done} of {total} steps",
 "stepN":"Step {n}","tabs":{"understand":"Understand","tasks":"Tasks","think":"Think"},"toTasks":"Go to tasks",
 "yourGuess":"Your first guess","guessCompare":"compare it with what you read",
 "ownWordsTitle":"Explain in your own words","ownWordsBody":"Key ideas light up as you explain them. The text is hidden — you have to “unlock” it in your own words.","ownWordsContext":"Explain the main idea of the concept in your own words","ownWordsCheck":"Check my explanation","ownWordsPlaceholder":"How would you explain this concept to a classmate? In your own words, no copying.",
 "modes":{"newbie":{"title":"Explain to a newbie","body":"Zina plays a kid, a classmate or a skeptic. Explain so they get it."},"socratic":{"title":"Socrates","body":"Only questions — not a single statement. You'll draw the conclusion yourself."},"debate":{"title":"Debate","body":"Zina argues with you. First restate her position fairly — then rebut it."},"prompt_lab":{"title":"Prompt lab","body":"Get the result you need from an AI and improve your prompt in 3 tries."}},
 "delete":"Delete course","deleteConfirm":"Delete this course and all its progress from this browser?",
 "translate":"Translate course","translating":"Translating… {done}/{total}","translateBody":"The course is in {from}, the interface is in {to}. Translate the course content?"}
})

w('methods', {
'ru': {"ideaMeter":{"title":"Ключевые идеи","count":"{done} из {total}","warm":"Теплее… ты рядом с этой идеей","hidden":"Идея {n} — ещё не раскрыта"},
 "pasteBlocked":"Вставка длинного текста отключена: здесь важны твои собственные слова. Напиши, как понимаешь сам.","misconceptionSeen":"Похоже на частую ошибку",
 "firstGuess":{"badge":"Сначала догадка","body":"Ответь, как думаешь, ДО того как читать. Ошибаться можно и нужно — так мозг лучше запоминает правильный ответ.","placeholder":"Моя догадка…","save":"Сохранить догадку и читать","skip":"Пропустить"},
 "reverse":{"title":"Обратный вопрос","body":"Ответ уже известен. Придумай вопрос к нему — лучше «почему» или «как», а не «что это».","answerIs":"Ответ","placeholder":"Мой вопрос…","check":"Оценить вопрос","notFits":"Этот ответ не подходит к твоему вопросу","levels":{"recall":"Вспомнить","understanding":"Понять","deep":"Глубоко"}},
 "muddiest":{"title":"Что осталось самым мутным?","body":"Одна фраза: что пока непонятно. Это попадёт в карту пробелов (и учителю, если ты в классе).","placeholder":"Пока не понимаю, почему…","save":"Сохранить","saved":"Сохранено в карту пробелов"},
 "beforeAfter":{"title":"Было → Стало","before":"Я думал","after":"Теперь думаю","reflect":"Что изменилось в моём понимании?"},
 "confidence":{"title":"Ставка уверенности","body":"Насколько ты уверен в ответе? Честная оценка учит понимать, что ты знаешь.","levels":{"1":"Угадываю","2":"Думаю, да","3":"Уверен"},"honest":"Честная оценка"},
 "thinkTimer":"Пауза на подумать"},
'uz': {"ideaMeter":{"title":"Asosiy g'oyalar","count":"{total} tadan {done}","warm":"Iliqroq… bu g'oyaga yaqinsan","hidden":"{n}-g'oya — hali ochilmagan"},
 "pasteBlocked":"Uzun matnni joylash o'chirilgan: bu yerda o'z so'zlaring muhim. O'zing qanday tushunsang, shunday yoz.","misconceptionSeen":"Keng tarqalgan xatoga o'xshaydi",
 "firstGuess":{"badge":"Avval taxmin","body":"O'qishdan OLDIN qanday o'ylasang, shunday javob ber. Xato qilish mumkin va kerak — shunda miya to'g'ri javobni yaxshiroq eslab qoladi.","placeholder":"Mening taxminim…","save":"Taxminni saqlab, o'qish","skip":"O'tkazib yuborish"},
 "reverse":{"title":"Teskari savol","body":"Javob ma'lum. Unga savol o'ylab top — «bu nima» emas, «nega» yoki «qanday» yaxshiroq.","answerIs":"Javob","placeholder":"Mening savolim…","check":"Savolni baholash","notFits":"Bu javob savolingga mos kelmaydi","levels":{"recall":"Eslash","understanding":"Tushunish","deep":"Chuqur"}},
 "muddiest":{"title":"Nima hali ham eng noaniq?","body":"Bir gap: hozircha nima tushunarsiz. Bu bo'shliqlar xaritasiga (sinfda bo'lsang, o'qituvchiga ham) tushadi.","placeholder":"Hali tushunmayapman, nega…","save":"Saqlash","saved":"Bo'shliqlar xaritasiga saqlandi"},
 "beforeAfter":{"title":"Edi → Bo'ldi","before":"Men o'ylardim","after":"Endi o'ylayman","reflect":"Tushunishimda nima o'zgardi?"},
 "confidence":{"title":"Ishonch tikishi","body":"Javobingga qanchalik ishonasan? Halol baho nimani bilishingni anglashga o'rgatadi.","levels":{"1":"Taxmin qilaman","2":"Menimcha, ha","3":"Ishonchim komil"},"honest":"Halol baho"},
 "thinkTimer":"O'ylash uchun pauza"},
'en': {"ideaMeter":{"title":"Key ideas","count":"{done} of {total}","warm":"Warmer… you're close to this idea","hidden":"Idea {n} — not unlocked yet"},
 "pasteBlocked":"Pasting long text is off here: your own words matter. Write it the way you understand it.","misconceptionSeen":"Looks like a common mistake",
 "firstGuess":{"badge":"Guess first","body":"Answer what you think BEFORE reading. Being wrong is fine and useful — your brain remembers the right answer better afterwards.","placeholder":"My guess…","save":"Save my guess and read","skip":"Skip"},
 "reverse":{"title":"Reverse question","body":"The answer is known. Invent a question for it — “why” or “how” beats “what is”.","answerIs":"Answer","placeholder":"My question…","check":"Rate my question","notFits":"This answer doesn't fit your question","levels":{"recall":"Recall","understanding":"Understand","deep":"Deep"}},
 "muddiest":{"title":"What's still the muddiest?","body":"One sentence: what's still unclear. It goes to your gap map (and to your teacher if you're in a class).","placeholder":"I still don't get why…","save":"Save","saved":"Saved to the gap map"},
 "beforeAfter":{"title":"Then → Now","before":"I used to think","after":"Now I think","reflect":"What changed in my understanding?"},
 "confidence":{"title":"Confidence bet","body":"How sure are you? Honest self-assessment teaches you to know what you know.","levels":{"1":"Guessing","2":"I think so","3":"Sure"},"honest":"Honest bet"},
 "thinkTimer":"Thinking pause"}
})

w('explain', {
'ru': {"title":"Объясни мне…","modes":{"newbie":"как новичку","analogy":"через аналогию","story":"через историю","steps":"по шагам","mistake":"через частую ошибку","exam":"как на экзамене","diagram":"схемой","local":"на местном примере"},"nowYou":"А теперь ты","oneSentence":"Объясни одной-двумя фразами своими словами…","accepted":"Принято! +5 XP за объяснение своими словами."},
'uz': {"title":"Menga tushuntir…","modes":{"newbie":"yangi boshlovchiga","analogy":"o'xshatish orqali","story":"hikoya orqali","steps":"qadamma-qadam","mistake":"keng tarqalgan xato orqali","exam":"imtihondagidek","diagram":"sxema bilan","local":"mahalliy misolda"},"nowYou":"Endi sen","oneSentence":"Bir-ikki gap bilan o'z so'zlaring bilan tushuntir…","accepted":"Qabul qilindi! O'z so'zlaring bilan tushuntirish uchun +5 XP."},
'en': {"title":"Explain it to me…","modes":{"newbie":"like I'm new","analogy":"with an analogy","story":"with a story","steps":"step by step","mistake":"via a common mistake","exam":"like on an exam","diagram":"as a diagram","local":"with a local example"},"nowYou":"Now you","oneSentence":"Explain it in one or two sentences, in your own words…","accepted":"Accepted! +5 XP for explaining in your own words."}
})
print('ok')
