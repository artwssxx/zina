import json, os
def w(ns, data):
    for loc in ['ru','uz','en']:
        p=f'messages/{loc}/{ns}.json'
        cur=json.load(open(p)) if os.path.exists(p) else {}
        cur.update(data[loc])
        json.dump(cur, open(p,'w'), ensure_ascii=False, indent=2)
w('task', {
'ru': {"check":"Проверить","betFirst":"Сначала сделай ставку уверенности","evidenceN":"Опора в тексте: {n}",
 "status":{"solved_self":"Решено сам","solved_with_hints":"Решено с подсказками","solved_after_walkthrough":"Решено после разбора","in_progress":"В процессе"},
 "correctTitle":"Получилось!","almostTitle":"Почти!","almostBody":"Посмотри ещё раз на условие и материал — ты на верном пути.",
 "inPlace":"На своём месте: {n} из {total}","pairsRight":"Верных пар: {n} из {total}","mcqHits":"Верных выбрано: {n} из {need}",
 "strongest":"Сильнее всего","whereToLook":"Куда посмотреть","goDeeper":"Копни глубже",
 "rubric":{"accuracy":"Точность","reasoning":"Логика","evidence":"Опора","own_words":"Свои слова","depth":"Глубина"},
 "calibration":{"sureRight":"ты был уверен — и прав. Отличная калибровка.","sureWrong":"ты был уверен, но ошибся — это «опасная зона». Такие места стоит перепроверять.","guessRight":"ты сомневался, но оказался прав — скрытое знание! Доверяй себе чуть больше.","guessWrong":"честно сказал, что угадываешь. Это помогает понять, что повторить.","midRight":"осторожная уверенность оправдалась.","midWrong":"сомнение было не зря — разберись, где именно."},
 "pastedTitle":"Объясни своими словами","pastedBody":"Похоже, ответ был вставлен целиком без попыток. Объясни его своими словами — тогда задача засчитается.",
 "next":"Следующая задача","backToCourse":"К лестнице курса","explainNewbie":"Объясни новичку",
 "material":"Материал курса","evidenceHint":"Отметь фразы-опоры: нажми на предложение, на которое опирается твой ответ",
 "exit":{"badge":"Честный выход","title":"Разберём похожую задачу","similar":"Похожая задача","fadedNote":"Первый шаг показан. Каждый следующий — сначала попробуй сам, потом сравни.","step":"Шаг {n}","tryNext":"Как думаешь, какой следующий шаг?","tryPlaceholder":"Мой следующий шаг…","reveal":"Сравнить с разбором","yourTry":"Твоя версия","result":"Итог похожей задачи","back":"Вернуться к своей задаче с чистого листа"}},
'uz': {"check":"Tekshirish","betFirst":"Avval ishonch tikishini qil","evidenceN":"Matndagi tayanch: {n}",
 "status":{"solved_self":"O'zi yechdi","solved_with_hints":"Ishoralar bilan yechildi","solved_after_walkthrough":"Tahlildan keyin yechildi","in_progress":"Jarayonda"},
 "correctTitle":"Uddalading!","almostTitle":"Deyarli!","almostBody":"Shart va materialga yana bir qara — to'g'ri yo'ldasan.",
 "inPlace":"O'z joyida: {total} tadan {n}","pairsRight":"To'g'ri juftliklar: {total} tadan {n}","mcqHits":"To'g'ri tanlangan: {need} tadan {n}",
 "strongest":"Eng kuchli joyi","whereToLook":"Qayerga qarash kerak","goDeeper":"Chuqurroq qazi",
 "rubric":{"accuracy":"Aniqlik","reasoning":"Mantiq","evidence":"Tayanch","own_words":"O'z so'zlari","depth":"Chuqurlik"},
 "calibration":{"sureRight":"ishonching komil edi — va to'g'ri chiqding. Ajoyib kalibrovka.","sureWrong":"ishonching komil edi, lekin xato qilding — bu «xavfli zona». Bunday joylarni qayta tekshirish kerak.","guessRight":"ikkilanding, lekin to'g'ri chiqding — yashirin bilim! O'zingga biroz ko'proq ishon.","guessWrong":"taxmin qilayotganingni halol aytding. Bu nimani takrorlashni tushunishga yordam beradi.","midRight":"ehtiyotkor ishonch o'zini oqladi.","midWrong":"shubha bejiz emas edi — aynan qayerda ekanini aniqla."},
 "pastedTitle":"O'z so'zlaring bilan tushuntir","pastedBody":"Javob urinishlarsiz to'liq joylanganga o'xshaydi. Uni o'z so'zlaring bilan tushuntir — shunda topshiriq hisoblanadi.",
 "next":"Keyingi topshiriq","backToCourse":"Kurs zinapoyasiga","explainNewbie":"Yangi boshlovchiga tushuntir",
 "material":"Kurs materiali","evidenceHint":"Tayanch iboralarni belgila: javobing tayanadigan gapni bos",
 "exit":{"badge":"Halol chiqish","title":"O'xshash topshiriqni ko'rib chiqamiz","similar":"O'xshash topshiriq","fadedNote":"Birinchi qadam ko'rsatilgan. Har bir keyingisini avval o'zing sinab ko'r, keyin solishtir.","step":"{n}-qadam","tryNext":"Sening fikringcha, keyingi qadam qanday?","tryPlaceholder":"Mening keyingi qadamim…","reveal":"Tahlil bilan solishtirish","yourTry":"Sening varianting","result":"O'xshash topshiriq natijasi","back":"O'z topshirig'imga toza varaqdan qaytish"}},
'en': {"check":"Check","betFirst":"Make your confidence bet first","evidenceN":"Anchors in the text: {n}",
 "status":{"solved_self":"Solved solo","solved_with_hints":"Solved with hints","solved_after_walkthrough":"Solved after walkthrough","in_progress":"In progress"},
 "correctTitle":"You got it!","almostTitle":"Almost!","almostBody":"Take another look at the task and the material — you're on the right track.",
 "inPlace":"In place: {n} of {total}","pairsRight":"Correct pairs: {n} of {total}","mcqHits":"Correct picks: {n} of {need}",
 "strongest":"Strongest part","whereToLook":"Where to look","goDeeper":"Dig deeper",
 "rubric":{"accuracy":"Accuracy","reasoning":"Reasoning","evidence":"Evidence","own_words":"Own words","depth":"Depth"},
 "calibration":{"sureRight":"you were sure — and right. Great calibration.","sureWrong":"you were sure but wrong — that's the “danger zone”. Double-check spots like this.","guessRight":"you doubted yourself but were right — hidden knowledge! Trust yourself a bit more.","guessWrong":"you honestly said you were guessing. That shows exactly what to review.","midRight":"cautious confidence paid off.","midWrong":"your doubt was justified — find out where exactly."},
 "pastedTitle":"Explain it in your own words","pastedBody":"It looks like the answer was pasted in without any attempts. Explain it in your own words and the task will count.",
 "next":"Next task","backToCourse":"Back to the staircase","explainNewbie":"Explain to a newbie",
 "material":"Course material","evidenceHint":"Mark your anchors: tap the sentence your answer relies on",
 "exit":{"badge":"Honest exit","title":"Let's work through a similar task","similar":"Similar task","fadedNote":"The first step is shown. For each next one, try it yourself first, then compare.","step":"Step {n}","tryNext":"What do you think the next step is?","tryPlaceholder":"My next step…","reveal":"Compare with the walkthrough","yourTry":"Your version","result":"Result of the similar task","back":"Back to my task with a clean slate"}}
})
print('ok')
