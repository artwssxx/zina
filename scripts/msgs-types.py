import json, os
def w(ns, data):
    for loc in ['ru','uz','en']:
        p=f'messages/{loc}/{ns}.json'
        cur=json.load(open(p)) if os.path.exists(p) else {}
        cur.update(data[loc])
        json.dump(cur, open(p,'w'), ensure_ascii=False, indent=2)

names = {
'ru': {"short":"Короткий ответ","numeric":"Число","mcq":"Выбор ответа","order":"По порядку","match":"Пары","code":"Код","open":"Объясни почему","why_chain":"Цепочка причин","argument":"Аргумент","compare":"Сравнение","source_analysis":"Анализ источника","what_if":"Что было бы, если…","find_error":"Найди ошибку","explain_levels":"Два уровня","concept_map":"Карта понятий","predict":"Предскажи","debate":"Дебаты","prompt_lab":"Промпт-лаборатория"},
'uz': {"short":"Qisqa javob","numeric":"Son","mcq":"Javob tanlash","order":"Tartib bo'yicha","match":"Juftliklar","code":"Kod","open":"Nega ekanini tushuntir","why_chain":"Sabablar zanjiri","argument":"Dalil","compare":"Taqqoslash","source_analysis":"Manba tahlili","what_if":"Agar… bo'lganda","find_error":"Xatoni top","explain_levels":"Ikki daraja","concept_map":"Tushunchalar xaritasi","predict":"Bashorat qil","debate":"Bahs","prompt_lab":"Prompt-laboratoriya"},
'en': {"short":"Short answer","numeric":"Number","mcq":"Multiple choice","order":"Put in order","match":"Match pairs","code":"Code","open":"Explain why","why_chain":"Why-chain","argument":"Argument","compare":"Compare","source_analysis":"Source analysis","what_if":"What if…","find_error":"Find the error","explain_levels":"Two levels","concept_map":"Concept map","predict":"Predict","debate":"Debate","prompt_lab":"Prompt lab"}}
thinking = {'ru':"Задача мышления",'uz':"Fikrlash topshirig'i",'en':"Thinking task"}
warm = {'ru':"Разминка",'uz':"Qizdirish",'en':"Warm-up"}
T = {
'ru': {"names": names['ru'], "thinking": thinking['ru'], "warmup": warm['ru'],
  "short":{"placeholder":"Твой ответ — слово, термин или дата"},
  "mcq":{"multiple":"Здесь может быть несколько верных вариантов."},
  "open":{"placeholder":"Объясни своими словами: что происходит и почему. 2–5 предложений.","counter":"Предложений: {n}"},
  "why_chain":{"start":"Отправная точка","link":"Звено {n}","cause":"Причина","effect":"Следствие","because":"Почему одно ведёт к другому? Объясни связь","add":"Добавить звено","remove":"Убрать звено"},
  "argument":{"thesis":"Тезис","thesisHint":"Твоя позиция в одном предложении","reason":"Довод {n}","reasonHint":"Почему это так? Используй «потому что»","evidence":"Пример или доказательство","evidenceHint":"Факт или фраза из материала. Можно отметить её в тексте справа"},
  "find_error":{"otherStudent":"Ответ другого ученика","tapHint":"Нажми на предложение, где, по-твоему, ошибка","whatsWrong":"В чём ошибка?","why":"Почему это ошибка и как на самом деле?"}},
'uz': {"names": names['uz'], "thinking": thinking['uz'], "warmup": warm['uz'],
  "short":{"placeholder":"Javobing — so'z, atama yoki sana"},
  "mcq":{"multiple":"Bu yerda bir nechta to'g'ri variant bo'lishi mumkin."},
  "open":{"placeholder":"O'z so'zlaring bilan tushuntir: nima bo'lyapti va nega. 2–5 gap.","counter":"Gaplar: {n}"},
  "why_chain":{"start":"Boshlang'ich nuqta","link":"{n}-bo'g'in","cause":"Sabab","effect":"Oqibat","because":"Nega biri ikkinchisiga olib keladi? Bog'liqlikni tushuntir","add":"Bo'g'in qo'shish","remove":"Bo'g'inni olib tashlash"},
  "argument":{"thesis":"Tezis","thesisHint":"Pozitsiyang bir gapda","reason":"{n}-dalil","reasonHint":"Nega shunday? «chunki» so'zidan foydalan","evidence":"Misol yoki isbot","evidenceHint":"Materialdan fakt yoki ibora. Uni o'ngdagi matnda belgilash mumkin"},
  "find_error":{"otherStudent":"Boshqa o'quvchining javobi","tapHint":"Sening fikringcha xato bor gapni bos","whatsWrong":"Xato nimada?","why":"Nega bu xato va aslida qanday?"}},
'en': {"names": names['en'], "thinking": thinking['en'], "warmup": warm['en'],
  "short":{"placeholder":"Your answer — a word, term or date"},
  "mcq":{"multiple":"More than one option may be correct here."},
  "open":{"placeholder":"Explain in your own words: what happens and why. 2–5 sentences.","counter":"Sentences: {n}"},
  "why_chain":{"start":"Starting point","link":"Link {n}","cause":"Cause","effect":"Effect","because":"Why does one lead to the other? Explain the link","add":"Add a link","remove":"Remove link"},
  "argument":{"thesis":"Thesis","thesisHint":"Your position in one sentence","reason":"Reason {n}","reasonHint":"Why is it so? Use “because”","evidence":"Example or evidence","evidenceHint":"A fact or phrase from the material. You can mark it in the text on the right"},
  "find_error":{"otherStudent":"Another student's answer","tapHint":"Tap the sentence where you think the error is","whatsWrong":"What's the error?","why":"Why is it wrong, and what's actually true?"}}
}
w('types', T)

H = {
'ru': {"kinds":{"socratic":"Наводящий вопрос","focus":"Фокус","decompose":"Разбей на шаги","analogy":"Аналогия","counterexample":"Контрпример","contrast":"Сравни","perspective":"Чужими глазами","misconception_mirror":"Зеркало ошибки","scaffold":"Начало фразы","source_pointer":"Опора в тексте","similar_example":"Похожий пример"},
 "title":"Лестница подсказок","level":"Ступенька {n}","levelNames":{"1":"Лёгкий толчок","2":"Сильнее","3":"Почти пример"},
 "take":"Подняться на ступеньку {n}","another":"Другой намёк","noPenalty":"Подсказки не отнимают XP — просить помощь нормально.",
 "explainFirst":"Сначала: что ты понял своими словами?","explainPlaceholder":"Своими словами: что ты уже понял про задачу и где застрял…","explainCheck":"Проверить понимание","explainOk":"Принято — ступенька открыта","explainNo":"Пока не хватает — попробуй сказать подробнее",
 "thinkFirst":"Сначала подумай сам","thinkTimer":"Ступенька откроется через {s} с — или после первой попытки",
 "honestExit":"Честный выход","honestExitBody":"Разберём ПОХОЖУЮ задачу по шагам, а потом вернёмся к твоей — с чистого листа.","honestExitLocked":"Откроется после 3 подсказок или 3 попыток","fallback":"Перечитай условие и найди в материале абзац, где говорится о главном понятии задачи. Что там связано причиной и следствием?",
 "ownWords":"Похоже на копию текста ({p}% совпадений). Перескажи своими словами — так мысль закрепится."},
'uz': {"kinds":{"socratic":"Yo'naltiruvchi savol","focus":"Diqqat","decompose":"Qadamlarga bo'l","analogy":"O'xshatish","counterexample":"Qarshi misol","contrast":"Solishtir","perspective":"Boshqa nigoh bilan","misconception_mirror":"Xato oynasi","scaffold":"Gap boshi","source_pointer":"Matndagi tayanch","similar_example":"O'xshash misol"},
 "title":"Yordam zinapoyasi","level":"{n}-zina","levelNames":{"1":"Yengil turtki","2":"Kuchliroq","3":"Deyarli misol"},
 "take":"{n}-zinaga ko'tarilish","another":"Boshqa ishora","noPenalty":"Ishoralar XP olib qo'ymaydi — yordam so'rash normal.",
 "explainFirst":"Avval: o'z so'zlaring bilan nimani tushunding?","explainPlaceholder":"O'z so'zlaring bilan: topshiriq haqida nimani tushunding va qayerda to'xtading…","explainCheck":"Tushunishni tekshirish","explainOk":"Qabul qilindi — zina ochildi","explainNo":"Hozircha yetarli emas — batafsilroq aytib ko'r",
 "thinkFirst":"Avval o'zing o'ylab ko'r","thinkTimer":"Zina {s} soniyadan so'ng yoki birinchi urinishdan keyin ochiladi",
 "honestExit":"Halol chiqish","honestExitBody":"O'XSHASH topshiriqni qadamma-qadam ko'rib chiqamiz, keyin o'zingnikiga — toza varaqdan qaytamiz.","honestExitLocked":"3 ta ishora yoki 3 ta urinishdan keyin ochiladi","fallback":"Shartni qayta o'qi va materialda topshiriqning asosiy tushunchasi haqida gapirilgan xatboshini top. U yerda nima sabab va oqibat bilan bog'langan?",
 "ownWords":"Matnning nusxasiga o'xshaydi ({p}% moslik). O'z so'zlaring bilan qayta ayt — fikr shunda mustahkamlanadi."},
'en': {"kinds":{"socratic":"Guiding question","focus":"Focus","decompose":"Break it down","analogy":"Analogy","counterexample":"Counterexample","contrast":"Contrast","perspective":"Another's eyes","misconception_mirror":"Mistake mirror","scaffold":"Sentence starter","source_pointer":"Anchor in the text","similar_example":"Similar example"},
 "title":"Hint staircase","level":"Step {n}","levelNames":{"1":"Light nudge","2":"Stronger","3":"Almost an example"},
 "take":"Climb to step {n}","another":"Another hint","noPenalty":"Hints never cost XP — asking for help is normal.",
 "explainFirst":"First: what have you understood, in your own words?","explainPlaceholder":"In your own words: what you already understand about the task and where you're stuck…","explainCheck":"Check my understanding","explainOk":"Accepted — next step unlocked","explainNo":"Not quite yet — try saying a bit more",
 "thinkFirst":"Think on your own first","thinkTimer":"The step unlocks in {s}s — or after your first attempt",
 "honestExit":"Honest exit","honestExitBody":"We'll walk through a SIMILAR task step by step, then return to yours with a clean slate.","honestExitLocked":"Unlocks after 3 hints or 3 attempts","fallback":"Re-read the task and find the paragraph in the material about the task's key concept. What is linked by cause and effect there?",
 "ownWords":"This looks copied from the text ({p}% overlap). Retell it in your own words — that's how the idea sticks."}
}
w('hints', H)
print('ok')
