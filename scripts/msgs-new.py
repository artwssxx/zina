import json, os
def w(ns, data):
    for loc in ['ru','uz','en']:
        p=f'messages/{loc}/{ns}.json'
        cur=json.load(open(p)) if os.path.exists(p) else {}
        cur.update(data[loc])
        json.dump(cur, open(p,'w'), ensure_ascii=False, indent=2)
w('newCourse', {
'ru': {"title":"Новый курс","subtitle":"Вставь или загрузи любой учебный материал — урок, главу, статью, конспект. Zina построит из него лестницу понятий и задач, которые заставят думать.",
 "samplesTitle":"Попробуй на примере","samplesNote":"Короткие тексты с проверенными фактами",
 "samples":{"silk_road":"Великий шёлковый путь","prompting":"Как писать хорошие запросы к AI","sources":"Как проверять источники","present_perfect":"Present Perfect","percent":"Проценты","python_loops":"Циклы в Python"},
 "open":"Открыть","ownTitle":"Свой материал","courseLanguage":"Язык курса:","pasteLabel":"Учебный материал","placeholder":"Вставь сюда текст урока, главы или статьи — по любому предмету: история, право, экономика, литература, языки, математика…","chars":"{n} символов",
 "materialLanguage":"Язык материала","auto":"Определить автоматически","otherLang":"Другой","upload":"Файл .txt, .md, .pdf","build":"Построить лестницу",
 "languageNote":"Задачи, подсказки и обратная связь будут на языке интерфейса: {lang}. Материал может быть на любом языке.",
 "stages":{"read":"Читаю материал…","subject":"Определяю предмет и главные понятия…","concepts":"Строю ступени понятий…","tasks":"Готовлю задачи мышления…"},
 "buildingNote":"Обычно это занимает 15–40 секунд. Задачи будут появляться по мере готовности."},
'uz': {"title":"Yangi kurs","subtitle":"Istalgan o'quv materialini joylang yoki yuklang — dars, bob, maqola, konspekt. Zina undan fikrlashga undaydigan tushunchalar va topshiriqlar zinapoyasini quradi.",
 "samplesTitle":"Namunada sinab ko'ring","samplesNote":"Tekshirilgan faktlarga ega qisqa matnlar",
 "samples":{"silk_road":"Buyuk ipak yo'li","prompting":"AI uchun yaxshi so'rov yozish","sources":"Manbalarni qanday tekshirish","present_perfect":"Present Perfect","percent":"Foizlar","python_loops":"Python'da sikllar"},
 "open":"Ochish","ownTitle":"O'z materialing","courseLanguage":"Kurs tili:","pasteLabel":"O'quv materiali","placeholder":"Bu yerga dars, bob yoki maqola matnini joylang — istalgan fan bo'yicha: tarix, huquq, iqtisodiyot, adabiyot, tillar, matematika…","chars":"{n} belgi",
 "materialLanguage":"Material tili","auto":"Avtomatik aniqlash","otherLang":"Boshqa","upload":".txt, .md, .pdf fayl","build":"Zinapoya qurish",
 "languageNote":"Topshiriqlar, ishoralar va fikr-mulohazalar interfeys tilida bo'ladi: {lang}. Material istalgan tilda bo'lishi mumkin.",
 "stages":{"read":"Materialni o'qiyapman…","subject":"Fan va asosiy tushunchalarni aniqlayapman…","concepts":"Tushunchalar zinalarini quryapman…","tasks":"Fikrlash topshiriqlarini tayyorlayapman…"},
 "buildingNote":"Odatda bu 15–40 soniya oladi. Topshiriqlar tayyor bo'lishi bilan paydo bo'ladi."},
'en': {"title":"New course","subtitle":"Paste or upload any learning material — a lesson, chapter, article or notes. Zina builds a staircase of concepts and tasks from it that make you think.",
 "samplesTitle":"Try an example","samplesNote":"Short texts with well-established facts",
 "samples":{"silk_road":"The Great Silk Road","prompting":"Writing good AI prompts","sources":"How to check sources","present_perfect":"Present Perfect","percent":"Percentages","python_loops":"Loops in Python"},
 "open":"Open","ownTitle":"Your material","courseLanguage":"Course language:","pasteLabel":"Learning material","placeholder":"Paste the text of a lesson, chapter or article here — any subject: history, law, economics, literature, languages, math…","chars":"{n} characters",
 "materialLanguage":"Material language","auto":"Detect automatically","otherLang":"Other","upload":".txt, .md, .pdf file","build":"Build my staircase",
 "languageNote":"Tasks, hints and feedback will be in the interface language: {lang}. The material can be in any language.",
 "stages":{"read":"Reading the material…","subject":"Detecting the subject and key concepts…","concepts":"Building the concept steps…","tasks":"Preparing thinking tasks…"},
 "buildingNote":"This usually takes 15–40 seconds. Tasks appear as soon as they're ready."}
})
print('ok')
