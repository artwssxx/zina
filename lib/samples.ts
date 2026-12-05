import type { Locale, Subject } from "./types";

export const SAMPLE_IDS = ["silk_road", "prompting", "sources", "present_perfect", "percent", "python_loops"] as const;
export type SampleId = (typeof SAMPLE_IDS)[number];

export interface Sample {
  id: SampleId;
  subject: Subject;
  /** material language per UI locale (uz uses the Russian text: material and UI languages are independent) */
  text: { ru: string; en: string };
}

export const SAMPLES: Sample[] = [
  {
    id: "silk_road",
    subject: "history",
    text: {
      ru: `Великий шёлковый путь — это не одна дорога, а сеть караванных маршрутов, которые связывали Китай со Средней Азией, Ираном, Ближним Востоком и Средиземноморьем. Сам термин «Шёлковый путь» появился только в XIX веке: его ввёл немецкий географ Фердинанд фон Рихтгофен.

Активная торговля по этим маршрутам началась во II веке до нашей эры, когда китайская империя Хань стала налаживать связи с народами Средней Азии. Из Китая везли шёлк, фарфор, бумагу. На запад и на восток двигались пряности, драгоценные камни, кони, стекло, ткани.

Купцы почти никогда не проходили весь путь целиком. Товары переходили из рук в руки на множестве участков, и на каждом участке цена росла. Поэтому большое значение имели города-перекрёстки: Самарканд, Бухара, Мерв, Кашгар. Там были рынки и караван-сараи — постоялые дворы, где караваны могли отдохнуть, напоить животных и обменяться товарами и новостями.

По Шёлковому пути распространялись не только товары, но и идеи: религии (например, буддизм пришёл в Китай через Центральную Азию), технологии (производство бумаги распространилось на запад), языки, музыка и, к сожалению, болезни.

Значение сухопутных маршрутов снизилось, когда в XV–XVI веках европейские мореплаватели открыли морские пути в Азию. Морем можно было перевозить больше груза и с меньшим числом посредников.`,
      en: `The Great Silk Road was not a single road but a network of caravan routes linking China with Central Asia, Iran, the Middle East and the Mediterranean. The term "Silk Road" itself appeared only in the 19th century: it was introduced by the German geographer Ferdinand von Richthofen.

Active trade along these routes began in the 2nd century BC, when China's Han Empire started building ties with the peoples of Central Asia. Silk, porcelain and paper travelled from China. Spices, precious stones, horses, glass and textiles moved west and east.

Merchants almost never travelled the whole route. Goods changed hands on many sections, and the price grew on each one. That is why crossroads cities mattered so much: Samarkand, Bukhara, Merv, Kashgar. They had markets and caravanserais — inns where caravans could rest, water their animals and exchange goods and news.

Not only goods spread along the Silk Road, but also ideas: religions (for example, Buddhism reached China through Central Asia), technologies (papermaking spread westward), languages, music and, unfortunately, diseases.

The overland routes lost importance when, in the 15th–16th centuries, European navigators opened sea routes to Asia. Ships could carry more cargo with fewer middlemen.`,
    },
  },
  {
    id: "prompting",
    subject: "ai_prompting",
    text: {
      ru: `Промпт — это запрос, который человек пишет языковой модели. Модель не читает мысли: она опирается только на то, что написано в запросе, и на общие знания. Поэтому качество ответа сильно зависит от качества промпта.

Хороший промпт обычно содержит несколько элементов.
1. Цель: что именно нужно получить. «Расскажи про Python» — слишком размыто; «Объясни разницу между списком и кортежем в Python» — понятная цель.
2. Контекст: кто читатель, зачем нужен результат, что уже известно. Объяснение для школьника и для программиста будет разным.
3. Формат: как должен выглядеть ответ — список, таблица, план из 5 пунктов, письмо, не больше 100 слов.
4. Ограничения: чего делать не нужно, какой тон, какие источники использовать, какие темы не затрагивать.
5. Примеры: если показать модели образец нужного ответа, она лучше поймёт стиль и уровень.

Работа с моделью — это итерации. Первый ответ редко бывает идеальным. Полезно посмотреть, чего не хватает, и уточнить запрос: добавить контекст, сузить цель или задать формат.

Важно помнить об ограничениях: модель может уверенно ошибаться и придумывать факты. Проверяйте важные сведения по надёжным источникам и не передавайте модели личные данные, пароли и секреты.`,
      en: `A prompt is a request a person writes to a language model. The model can't read minds: it relies only on what is written in the prompt and on general knowledge. So the quality of the answer depends heavily on the quality of the prompt.

A good prompt usually contains several elements.
1. Goal: what exactly you need. "Tell me about Python" is too vague; "Explain the difference between a list and a tuple in Python" is a clear goal.
2. Context: who the reader is, why the result is needed, what is already known. An explanation for a schoolchild and for a programmer will differ.
3. Format: what the answer should look like — a list, a table, a 5-point plan, a letter, no more than 100 words.
4. Constraints: what not to do, which tone, which sources to use, which topics to avoid.
5. Examples: if you show the model a sample of the desired answer, it better understands the style and level.

Working with a model is iterative. The first answer is rarely perfect. It helps to see what is missing and refine the prompt: add context, narrow the goal or set a format.

Remember the limitations: a model can be confidently wrong and make up facts. Check important information against reliable sources, and never give a model personal data, passwords or secrets.`,
    },
  },
  {
    id: "sources",
    subject: "philosophy_critical_thinking",
    text: {
      ru: `Каждый день мы встречаем новости, посты, видео и статьи. Не всё, что выглядит убедительно, правда. Критическое мышление помогает проверять источники, прежде чем им верить и делиться ими.

Первый вопрос — кто автор. Есть ли у него имя, опыт в этой теме, репутация? Анонимный пост без ссылок заслуживает меньше доверия, чем материал специалиста или известного издания.

Второй вопрос — с какой целью создан материал. Информировать, продать, развлечь, убедить? Если текст что-то продаёт или вызывает сильный страх и гнев, стоит быть особенно внимательным. Эмоциональные заголовки часто нужны, чтобы по ним кликали, а не чтобы точно передать факты.

Третий вопрос — на что опирается утверждение. Есть ли данные, ссылки на исследования, документы, свидетельства очевидцев? Можно ли их проверить?

Четвёртый вопрос — когда это опубликовано. Старая новость может выдаваться за свежую.

Полезный приём — «боковое чтение»: не оставаться внутри одного сайта, а открыть другие источники и посмотреть, что пишут о самом авторе и о том же событии. Если независимые источники подтверждают факт, доверие растёт.

Различают первичные источники (документы, исходные данные, свидетельства участников) и вторичные (пересказы и анализ). Первичные ближе к событию, но тоже могут быть неполными или пристрастными.`,
      en: `Every day we see news, posts, videos and articles. Not everything that looks convincing is true. Critical thinking helps us check sources before believing and sharing them.

The first question is who the author is. Do they have a name, experience in the subject, a reputation? An anonymous post without links deserves less trust than material from a specialist or a well-known publication.

The second question is why the material was created. To inform, sell, entertain, persuade? If a text sells something or provokes strong fear or anger, be especially careful. Emotional headlines are often there to get clicks, not to report facts accurately.

The third question is what the claim relies on. Are there data, links to studies, documents, eyewitness accounts? Can they be checked?

The fourth question is when it was published. An old story can be passed off as new.

A useful technique is "lateral reading": don't stay inside one site, but open other sources and see what they say about the author and about the same event. If independent sources confirm a fact, trust grows.

We distinguish primary sources (documents, original data, participants' testimony) and secondary sources (retellings and analysis). Primary sources are closer to the event, but they can also be incomplete or biased.`,
    },
  },
  {
    id: "present_perfect",
    subject: "language",
    text: {
      ru: `Present Perfect — время английского глагола, которое связывает прошлое с настоящим. Оно образуется так: have или has + третья форма глагола (Past Participle). Has используется с he, she, it: She has finished. Для остальных лиц — have: I have finished, they have finished. У правильных глаголов третья форма оканчивается на -ed (worked, played), у неправильных её нужно запомнить (go — gone, see — seen, write — written).

Когда используется Present Perfect:
1. Опыт в жизни, когда неважно, когда именно это было: I have visited Samarkand. Have you ever tried plov?
2. Результат прошлого действия важен сейчас: I have lost my keys (ключей нет сейчас).
3. Действие началось в прошлом и продолжается до сих пор: She has lived in Tashkent for five years. We have known each other since 2015.

Слова-подсказки: ever, never, already, yet, just, for, since.
Отрицание: I have not (haven't) finished yet. Вопрос: Have you finished yet?

Главное отличие от Past Simple: если указано конкретное время в прошлом (yesterday, last week, in 2019, two days ago), используется Past Simple, а не Present Perfect. Правильно: I saw this film yesterday. Неправильно: I have seen this film yesterday.`,
      en: `The Present Perfect is an English verb tense that connects the past with the present. It is formed like this: have or has + the third form of the verb (past participle). Has is used with he, she, it: She has finished. Have is used with the other persons: I have finished, they have finished. Regular verbs take -ed in the third form (worked, played); irregular ones must be learned (go — gone, see — seen, write — written).

When we use the Present Perfect:
1. Life experience, when it doesn't matter exactly when it happened: I have visited Samarkand. Have you ever tried plov?
2. The result of a past action matters now: I have lost my keys (I don't have them now).
3. An action started in the past and continues until now: She has lived in Tashkent for five years. We have known each other since 2015.

Signal words: ever, never, already, yet, just, for, since.
Negative: I have not (haven't) finished yet. Question: Have you finished yet?

The key difference from the Past Simple: if a specific time in the past is mentioned (yesterday, last week, in 2019, two days ago), we use the Past Simple, not the Present Perfect. Correct: I saw this film yesterday. Wrong: I have seen this film yesterday.`,
    },
  },
  {
    id: "percent",
    subject: "math",
    text: {
      ru: `Процент — это одна сотая часть числа. Слово происходит от латинского pro centum — «на сто». Запись 1% означает 1/100, а 25% — это 25/100, то есть четверть.

Как найти процент от числа. Чтобы найти p% от числа N, нужно N умножить на p и разделить на 100. Например, 20% от 300 — это 300 · 20 / 100 = 60.

Как найти число по его проценту. Если известно, что 15% числа равны 45, то 1% равен 45 / 15 = 3, а всё число (100%) равно 3 · 100 = 300.

Какую долю одно число составляет от другого. Чтобы узнать, сколько процентов число a составляет от числа b, нужно a разделить на b и умножить на 100. Например, 30 от 120 — это 30 / 120 · 100 = 25%.

Изменение в процентах. Если цена была 200 и стала 250, то она выросла на 50, а в процентах — на 50 / 200 · 100 = 25%. Изменение всегда считают от исходного значения.

Важная ловушка: последовательные изменения в процентах нельзя просто складывать. Если цену 100 увеличить на 10%, получится 110. Если потом уменьшить на 10%, получится 110 − 11 = 99, а не 100. Второе изменение считается уже от новой величины.

Проценты встречаются везде: скидки в магазине, проценты по вкладу и кредиту, результаты опросов, налоги.`,
      en: `A percent is one hundredth of a number. The word comes from the Latin per centum — "by the hundred". 1% means 1/100, and 25% is 25/100, that is, a quarter.

How to find a percent of a number. To find p% of a number N, multiply N by p and divide by 100. For example, 20% of 300 is 300 · 20 / 100 = 60.

How to find a number from its percent. If 15% of a number equals 45, then 1% equals 45 / 15 = 3, and the whole number (100%) equals 3 · 100 = 300.

What share one number is of another. To find what percent a is of b, divide a by b and multiply by 100. For example, 30 out of 120 is 30 / 120 · 100 = 25%.

Percent change. If a price was 200 and became 250, it rose by 50, or by 50 / 200 · 100 = 25%. Change is always calculated from the original value.

An important trap: successive percentage changes can't simply be added. If a price of 100 rises by 10%, you get 110. If it then falls by 10%, you get 110 − 11 = 99, not 100. The second change is calculated from the new value.

Percentages are everywhere: shop discounts, interest on deposits and loans, poll results, taxes.`,
    },
  },
  {
    id: "python_loops",
    subject: "programming",
    text: {
      ru: `Цикл позволяет выполнять один и тот же блок кода много раз. В Python есть два основных цикла: for и while.

Цикл for перебирает элементы последовательности: списка, строки или диапазона чисел.
for fruit in ["яблоко", "гранат", "дыня"]:
    print(fruit)
Функция range(n) даёт числа от 0 до n − 1. range(1, 6) даёт 1, 2, 3, 4, 5 — правая граница не включается.

Цикл while повторяет блок, пока условие истинно.
count = 3
while count > 0:
    print(count)
    count -= 1
Если забыть изменить переменную в условии, цикл никогда не закончится — это бесконечный цикл.

Частый приём — накопление результата. Заводим переменную до цикла и обновляем её внутри:
total = 0
for n in range(1, 11):
    total += n
После цикла total равно 55 — сумме чисел от 1 до 10.

Оператор break досрочно завершает цикл, а continue пропускает оставшуюся часть текущего шага и переходит к следующему.

Когда что выбирать: for — когда заранее известно, что перебирать; while — когда повторять нужно до наступления какого-то условия, а число повторений заранее неизвестно.`,
      en: `A loop lets you run the same block of code many times. Python has two main loops: for and while.

The for loop goes through the items of a sequence: a list, a string or a range of numbers.
for fruit in ["apple", "pomegranate", "melon"]:
    print(fruit)
The function range(n) gives the numbers from 0 to n − 1. range(1, 6) gives 1, 2, 3, 4, 5 — the right bound is not included.

The while loop repeats a block while a condition is true.
count = 3
while count > 0:
    print(count)
    count -= 1
If you forget to change the variable in the condition, the loop never ends — an infinite loop.

A common technique is accumulating a result. Create a variable before the loop and update it inside:
total = 0
for n in range(1, 11):
    total += n
After the loop total equals 55 — the sum of the numbers from 1 to 10.

The break statement ends a loop early, and continue skips the rest of the current step and moves to the next one.

When to choose which: for — when you know in advance what to iterate over; while — when you need to repeat until some condition occurs and the number of repetitions isn't known in advance.`,
    },
  },
];

export function sampleText(s: Sample, locale: Locale): { text: string; language: string } {
  return locale === "en" ? { text: s.text.en, language: "English" } : { text: s.text.ru, language: "Русский" };
}
