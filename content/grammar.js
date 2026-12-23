// Конспект. Узел = правило. up — из какого правила выводится, also — на что ещё опирается.
// from  — вывод одной строкой (видно на схеме)
// why   — зачем нужно; say — «русский|французский»
// how   — как образуется, по шагам
// table — строки таблицы, первая — шапка
// not   — где ошибаются
// ex    — «французский|русский», *…* — выделение
// tense + verbs — упражнения на форму; gaps — «предложение с [ответом]|перевод|что дано»
//   внутри [ ] варианты через /
export const SECTIONS = { v: 'Глагол', n: 'Имя', s: 'Фраза' };

export const NODES = [
  // ───────────── ГЛАГОЛ ─────────────
  {
    id: 'base', sec: 'v', lv: 'A1', t: 'Être и avoir', from: 'основа всей системы',
    why: '«Быть» и «иметь». Нужны сами по себе и как вспомогательные во всех составных временах.',
    say: 'Я врач, мне 30 лет.|Je *suis* médecin, j\'*ai* 30 ans.',
    how: ['Выучить наизусть: форм всего 12, а используются они везде.'],
    table: [['', 'être', 'avoir'], ['je', 'suis', 'ai'], ['tu', 'es', 'as'], ['il', 'est', 'a'], ['nous', 'sommes', 'avons'], ['vous', 'êtes', 'avez'], ['ils', 'sont', 'ont']],
    not: ['Возраст, голод, холод, страх идут с avoir: j\'ai 30 ans, j\'ai faim, j\'ai froid, j\'ai peur.', 'Профессия после être без артикля: je suis médecin.'],
    ex: ['Nous *sommes* à Lyon.|Мы в Лионе.', 'Elle *a* deux enfants.|У неё двое детей.', 'Vous *êtes* prêts ?|Вы готовы?'],
    tense: 'pres', verbs: ['être', 'avoir'],
    gaps: ["J'[ai] faim.|Я голоден.|avoir / être", 'Ils [sont] fatigués.|Они устали.|avoir / être', 'Il [a] peur du chien.|Он боится собаки.|avoir / être', 'Nous [sommes] en retard.|Мы опаздываем.|avoir / être', 'Tu [as] raison.|Ты прав.|avoir / être'],
  },
  {
    id: 'pres-er', sec: 'v', lv: 'A1', up: 'base', t: 'Présent: глаголы на -er', from: 'infinitif − er + окончание',
    why: 'Что происходит сейчас или обычно. По этой схеме идёт около 90 % глаголов.',
    say: 'Я работаю в Лионе.|Je travaill*e* à Lyon.',
    how: ['Убрать -er: parler → parl-', 'Добавить окончание по лицу.', 'Звучат только -ons и -ez, остальные немые.'],
    table: [['лицо', 'окончание', 'parler'], ['je', '-e', 'parl*e*'], ['tu', '-es', 'parl*es*'], ['il', '-e', 'parl*e*'], ['nous', '-ons', 'parl*ons*'], ['vous', '-ez', 'parl*ez*'], ['ils', '-ent', 'parl*ent*']],
    not: ['Перед -ons: manger → nous mang*e*ons, commencer → nous commen*ç*ons.', 'Перед немым окончанием: acheter → j\'ach*è*te, appeler → j\'appe*ll*e, préférer → je préf*è*re.', 'Aller не отсюда, он неправильный.'],
    ex: ['Tu parl*es* bien français.|Ты хорошо говоришь по-французски.', 'Nous habit*ons* ici.|Мы живём здесь.', 'Ils achèt*ent* du pain.|Они покупают хлеб.'],
    tense: 'pres', verbs: ['parler', 'habiter', 'chercher', 'manger', 'commencer', 'acheter', 'appeler', 'préférer', 'payer', 'envoyer'],
  },
  {
    id: 'pres-ir', sec: 'v', lv: 'A1', up: 'pres-er', t: 'Présent: -ir и -re', from: 'та же схема, другие окончания',
    why: 'Две остальные правильные группы: finir и vendre.',
    say: 'Мы заканчиваем в шесть.|Nous fin*issons* à six heures.',
    how: ['-ir: во множественном числе появляется -iss-.', '-re: в форме il окончания нет.'],
    table: [['лицо', 'finir', 'vendre'], ['je', 'fin*is*', 'vend*s*'], ['tu', 'fin*is*', 'vend*s*'], ['il', 'fin*it*', 'vend'], ['nous', 'fin*issons*', 'vend*ons*'], ['vous', 'fin*issez*', 'vend*ez*'], ['ils', 'fin*issent*', 'vend*ent*']],
    not: ['Partir, sortir, dormir, ouvrir тоже на -ir, но без -iss-: nous partons.'],
    ex: ['Je chois*is* le menu.|Я выбираю меню.', 'Elle attend le bus.|Она ждёт автобус.', 'Vous réfléch*issez* trop.|Вы слишком много думаете.'],
    tense: 'pres', verbs: ['finir', 'choisir', 'réussir', 'remplir', 'vendre', 'attendre', 'répondre', 'perdre'],
  },
  {
    id: 'pres-irr', sec: 'v', lv: 'A1', up: 'pres-ir', t: 'Présent: неправильные', from: 'своя основа, окончания почти те же',
    why: 'Самые частые глаголы языка неправильные. Зато их формы nous и ils дают основы для других времён.',
    say: 'Я иду домой, мне надо работать.|Je *vais* à la maison, je *dois* travailler.',
    how: ['Обычные окончания: -s, -s, -t, -ons, -ez, -ent.', 'Меняется основа: одна для nous / vous, другая для остальных.', 'Выучи форму nous: из неё выводится imparfait. Форма ils даёт subjonctif.'],
    table: [['', 'je', 'nous', 'ils'], ['aller', 'vais', 'allons', 'vont'], ['faire', 'fais', 'faisons', 'font'], ['pouvoir', 'peux', 'pouvons', 'peuvent'], ['vouloir', 'veux', 'voulons', 'veulent'], ['devoir', 'dois', 'devons', 'doivent'], ['venir', 'viens', 'venons', 'viennent'], ['prendre', 'prends', 'prenons', 'prennent']],
    not: ['Три формы vous без -ez: vous êtes, vous faites, vous dites.', 'Tu vas, но il va.'],
    ex: ['Vous *faites* du sport ?|Вы занимаетесь спортом?', 'Ils *peuvent* venir.|Они могут прийти.', 'Nous *prenons* le train.|Мы едем на поезде.'],
    tense: 'pres', verbs: ['aller', 'faire', 'pouvoir', 'vouloir', 'devoir', 'venir', 'prendre', 'savoir', 'dire', 'mettre', 'voir', 'partir', 'écrire', 'connaître', 'boire'],
  },
  {
    id: 'refl', sec: 'v', lv: 'A1', up: 'pres-er', t: 'Возвратные глаголы', from: 'глагол + me, te, se',
    why: 'Действие на себя: русское «-ся».',
    say: 'Я встаю в семь.|Je *me* lève à sept heures.',
    how: ['Местоимение меняется вместе с лицом и стоит перед глаголом.', 'Перед гласной: m\', t\', s\'.'],
    table: [['лицо', '', 'se lever'], ['je', 'me', '*me* lève'], ['tu', 'te', '*te* lèves'], ['il', 'se', '*se* lève'], ['nous', 'nous', '*nous* levons'], ['vous', 'vous', '*vous* levez'], ['ils', 'se', '*se* lèvent']],
    not: ['Не всякое «-ся» возвратное: учиться → étudier, возвращаться → rentrer.'],
    ex: ['Il *s\'*appelle Laurent.|Его зовут Лоран.', 'Nous *nous* réveillons tôt.|Мы рано просыпаемся.', 'Tu *te* souviens de moi ?|Ты меня помнишь?'],
    tense: 'pres', verbs: ['se lever', "s'appeler", 'se réveiller', "s'occuper", 'se souvenir'],
  },
  {
    id: 'fp', sec: 'v', lv: 'A1', up: 'pres-irr', t: 'Futur proche', from: 'aller в présent + infinitif',
    why: 'Скоро или уже решено: «собираюсь сделать».',
    say: 'Завтра я пойду в кино.|Demain, je *vais aller* au cinéma.',
    how: ['Поставить aller в présent.', 'Добавить infinitif без предлога.'],
    not: ['Возвратное местоимение стоит перед infinitif: je vais *me* lever.', 'Отрицание обхватывает aller: je *ne* vais *pas* venir.'],
    ex: ['On *va manger*.|Сейчас поедим.', 'Ils *vont déménager* en mai.|Они переезжают в мае.', 'Tu *vas* comprendre.|Ты поймёшь.'],
    tense: 'fp', verbs: ['partir', 'faire', 'prendre', 'se lever'],
    gaps: ['Ce soir, nous [allons] regarder un film.|Сегодня вечером мы посмотрим фильм.|futur proche', 'Je vais [me] reposer.|Я отдохну.|se reposer', "Il ne va [pas] venir.|Он не придёт.|отрицание"],
  },
  {
    id: 'pr', sec: 'v', lv: 'A2', up: 'pres-irr', t: 'Passé récent', from: 'venir в présent + de + infinitif',
    why: 'Только что случилось.',
    say: 'Я только что приехал.|Je *viens d\'arriver*.',
    how: ['Поставить venir в présent.', 'Добавить de (d\') и infinitif.'],
    not: ['Без de это «прихожу сделать»: je viens manger = я прихожу поесть.'],
    ex: ['Il *vient de* partir.|Он только что ушёл.', 'Nous *venons de* finir.|Мы только что закончили.'],
    tense: 'pr', verbs: ['finir', 'arriver', 'partir', 'manger'],
  },
  {
    id: 'impv', sec: 'v', lv: 'A1', up: 'pres-irr', t: 'Impératif', from: 'présent без подлежащего',
    why: 'Просьба, совет, приказ.',
    say: 'Подожди меня!|*Attends*-moi !',
    how: ['Взять présent для tu, nous или vous.', 'Убрать подлежащее.', 'У глаголов на -er в форме tu пропадает -s: tu parles → parle !'],
    table: [['', 'tu', 'nous', 'vous'], ['parler', 'parle', 'parlons', 'parlez'], ['finir', 'finis', 'finissons', 'finissez'], ['être', 'sois', 'soyons', 'soyez'], ['avoir', 'aie', 'ayons', 'ayez']],
    not: ['Местоимение идёт после глагола через дефис: donne-*moi*. С отрицанием возвращается вперёд: ne *me* donne pas.'],
    ex: ['*Prenez* la première rue à droite.|Идите по первой улице направо.', 'N\'*oublie* pas tes clés.|Не забудь ключи.', '*Allons*-y !|Пойдём!'],
    tense: 'impv', verbs: ['parler', 'écouter', 'finir', 'attendre', 'faire', 'prendre', 'être', 'venir'],
  },
  {
    id: 'imp', sec: 'v', lv: 'A2', up: 'pres-irr', t: 'Imparfait', from: 'présent nous − ons + ais',
    why: 'Фон, описание, привычка в прошлом: «как было» и «что делал обычно».',
    say: 'Когда я был студентом, я много читал.|Quand j\'ét*ais* étudiant, je lis*ais* beaucoup.',
    how: ['Взять présent с nous: nous finissons.', 'Убрать -ons: finiss-', 'Добавить окончание.'],
    table: [['лицо', 'окончание', 'finir'], ['je', '-ais', 'finiss*ais*'], ['tu', '-ais', 'finiss*ais*'], ['il', '-ait', 'finiss*ait*'], ['nous', '-ions', 'finiss*ions*'], ['vous', '-iez', 'finiss*iez*'], ['ils', '-aient', 'finiss*aient*']],
    not: ['Исключение одно: être → ét-.', 'manger: je mang*e*ais, но nous mangions.'],
    ex: ['Il fais*ait* beau.|Была хорошая погода.', 'Nous all*ions* à la mer chaque été.|Каждое лето мы ездили на море.', 'Ils habit*aient* à Rome.|Они жили в Риме.'],
    tense: 'imp', verbs: ['être', 'avoir', 'faire', 'finir', 'habiter', 'manger', 'prendre', 'aller', 'vouloir', 'boire', 'voir'],
  },
  {
    id: 'pp', sec: 'v', lv: 'A2', up: 'pres-ir', t: 'Participe passé', from: 'infinitif → -é, -i, -u',
    why: 'Причастие. Само по себе не время, но из него строятся все составные.',
    say: 'сделанный, взятый|*fait*, *pris*',
    how: ['-er → -é: parlé', '-ir → -i: fini', '-re → -u: vendu', 'Неправильные учить семьями, а не по одному.'],
    table: [['семья', 'примеры'], ['-u', 'voir → vu, boire → bu, lire → lu, pouvoir → pu, vouloir → voulu, venir → venu'], ['-is', 'prendre → pris, mettre → mis'], ['-it', 'dire → dit, écrire → écrit, conduire → conduit'], ['-ert', 'ouvrir → ouvert, offrir → offert'], ['свои', 'être → été, avoir → eu, faire → fait']],
    not: ['Servir → servi, а не servert: -ert только у ouvrir, offrir, couvrir, souffrir.', 'Производные ведут себя как корень: comprendre → compris, permettre → permis.'],
    ex: ['J\'ai *lu* ce livre.|Я прочитал эту книгу.', 'La porte est *ouverte*.|Дверь открыта.'],
    pp: ['faire', 'être', 'avoir', 'prendre', 'mettre', 'voir', 'boire', 'lire', 'dire', 'écrire', 'ouvrir', 'offrir', 'servir', 'conduire', 'vivre', 'venir', 'pouvoir', 'vouloir', 'savoir', 'devoir', 'connaître', 'recevoir', 'suivre', 'attendre', 'comprendre'],
  },
  {
    id: 'pc', sec: 'v', lv: 'A2', up: 'pp', also: ['base'], t: 'Passé composé с avoir', from: 'avoir в présent + participe passé',
    why: 'Событие в прошлом: началось и закончилось.',
    say: 'Вчера я купил велосипед.|Hier, j\'*ai acheté* un vélo.',
    how: ['Поставить avoir в présent.', 'Добавить participe passé. Он не меняется.'],
    table: [['лицо', 'faire'], ['je', 'j\'*ai* fait'], ['tu', 'tu *as* fait'], ['il', 'il *a* fait'], ['nous', 'nous *avons* fait'], ['vous', 'vous *avez* fait'], ['ils', 'ils *ont* fait']],
    not: ['Отрицание обхватывает avoir: je *n\'*ai *pas* compris.', 'Длительность не важна, важна законченность: j\'ai vécu à Rome pendant deux ans.'],
    ex: ['Nous *avons pris* le train.|Мы поехали на поезде.', 'Tu *as fini* ?|Ты закончил?', 'Ils *ont vu* la mer.|Они увидели море.'],
    tense: 'pc', verbs: ['faire', 'prendre', 'voir', 'acheter', 'finir', 'mettre', 'attendre', 'dire', 'avoir', 'être', 'recevoir', 'ouvrir'],
  },
  {
    id: 'pc-etre', sec: 'v', lv: 'A2', up: 'pc', also: ['refl'], t: 'Passé composé с être', from: 'то же, но être и согласование',
    why: 'Перемещение, смена состояния и все возвратные берут être.',
    say: 'Я приехал в Париж в марте.|Je *suis arrivé* à Paris en mars.',
    how: ['Être в présent + participe passé.', 'Причастие согласуется с подлежащим: elle est arriv*ée*, ils sont arriv*és*.', 'Возвратные: местоимение перед être: je *me* suis levé.'],
    table: [['куда', 'глаголы'], ['туда / обратно', 'aller, venir, revenir, rentrer, retourner'], ['внутрь / наружу', 'entrer, sortir'], ['вверх / вниз', 'monter, descendre, tomber'], ['начало / конец', 'arriver, partir, rester'], ['жизнь', 'naître (né), devenir, mourir (mort)']],
    not: ['Движение без цели берёт avoir: j\'ai marché, j\'ai couru, j\'ai voyagé.', 'С прямым дополнением avoir: j\'ai sorti la poubelle.', 'Elle s\'est lavé les mains: дополнение стоит после, согласования нет.'],
    ex: ['Elle *est partie* hier.|Она уехала вчера.', 'Nous nous *sommes levés* tard.|Мы встали поздно.', 'Il *est né* à Nantes.|Он родился в Нанте.'],
    tense: 'pc', verbs: ['aller', 'venir', 'arriver', 'partir', 'sortir', 'rester', 'tomber', 'rentrer', 'descendre', 'se lever', "s'installer"],
    gaps: ["J'[ai] marché deux heures.|Я шёл два часа.|avoir / être", 'Elle [est] rentrée tard.|Она вернулась поздно.|avoir / être', 'Ils se [sont] réveillés à midi.|Они проснулись в полдень.|avoir / être', "Nous [avons] beaucoup voyagé.|Мы много путешествовали.|avoir / être", 'Il [est] devenu médecin.|Он стал врачом.|avoir / être'],
  },
  {
    id: 'pc-imp', sec: 'v', lv: 'A2', up: 'imp', also: ['pc', 'pc-etre'], t: 'Passé composé или imparfait', from: 'событие против фона',
    why: 'Рассказ о прошлом: imparfait рисует обстановку, passé composé двигает действие.',
    say: 'Я спал, когда зазвонил телефон.|Je *dormais* quand le téléphone *a sonné*.',
    how: ['Что произошло? → passé composé.', 'Как было, что шло, что делал обычно? → imparfait.', 'Сосчитано (deux fois, pendant six ans) → passé composé.'],
    table: [['imparfait', 'passé composé'], ['d\'habitude, chaque jour, le lundi', 'hier, un jour, soudain'], ['souvent, toujours', 'une fois, trois fois'], ['погода, возраст, чувства', 'pendant deux ans, en 2020']],
    not: ['Долго не значит imparfait: j\'*ai vécu* à Rome pendant deux ans.', 'Le lundi (по понедельникам) → imparfait. Lundi (в понедельник) → passé composé.'],
    ex: ['Il *pleuvait*, alors nous *sommes rentrés*.|Шёл дождь, и мы вернулись.', 'Avant, je *fumais*. J\'*ai arrêté* en 2020.|Раньше я курил. Бросил в 2020.'],
    gaps: ["Quand j'[étais] petit, j'habitais à la campagne.|Когда я был маленьким, я жил в деревне.|être", 'Hier, il [a plu] toute la journée.|Вчера весь день шёл дождь.|pleuvoir (plu)', 'Je [dormais] quand tu as appelé.|Я спал, когда ты позвонил.|dormir', 'Soudain, la lumière [s\'est éteinte].|Вдруг свет погас.|s\'éteindre (éteint)', 'Nous [sommes allés/sommes allées] trois fois à Paris.|Мы три раза ездили в Париж.|aller', "D'habitude, elle [prenait] le bus.|Обычно она ездила на автобусе.|prendre", "J'[ai vécu] à Rome pendant deux ans.|Я прожил в Риме два года.|vivre", 'Il [faisait] beau, les enfants jouaient.|Была хорошая погода, дети играли.|faire', "Le lundi, nous [mangions] chez ma grand-mère.|По понедельникам мы ели у бабушки.|manger", 'Lundi, nous [avons mangé] chez ma grand-mère.|В понедельник мы поели у бабушки.|manger', "J'étais fatigué, alors je [suis resté] à la maison.|Я устал, поэтому остался дома.|rester", "Elle [avait] vingt ans quand elle a rencontré Paul.|Ей было двадцать, когда она встретила Поля.|avoir"],
  },
  {
    id: 'pqp', sec: 'v', lv: 'B1', up: 'pc-imp', t: 'Plus-que-parfait', from: 'avoir / être в imparfait + participe passé',
    why: 'Прошлое до прошлого: случилось раньше другого прошедшего события.',
    say: 'Когда я пришёл, поезд уже ушёл.|Quand je suis arrivé, le train *était parti*.',
    how: ['Взять passé composé: il est parti.', 'Вспомогательный глагол перевести в imparfait: il *était* parti.'],
    not: ['Согласование с être такое же: elle était part*ie*.'],
    ex: ['J\'ai perdu le livre que tu m\'*avais donné*.|Я потерял книгу, которую ты мне дал.', 'Il était fatigué, il *avait travaillé* toute la nuit.|Он устал: работал всю ночь.'],
    tense: 'pqp', verbs: ['faire', 'partir', 'voir', 'finir', 'prendre', 'arriver', 'ouvrir', 'conduire'],
  },
  {
    id: 'fut', sec: 'v', lv: 'A2', up: 'pres-er', also: ['fp'], t: 'Futur simple', from: 'infinitif + окончания avoir',
    why: 'Будущее подальше: план, обещание, прогноз.',
    say: 'Через год я буду говорить лучше.|Dans un an, je parler*ai* mieux.',
    how: ['Взять infinitif целиком. У -re убрать -e: vendr-', 'Добавить окончания: это avoir в présent без av-.', 'Перед окончанием всегда -r-.'],
    table: [['лицо', 'окончание', 'parler'], ['je', '-ai', 'parler*ai*'], ['tu', '-as', 'parler*as*'], ['il', '-a', 'parler*a*'], ['nous', '-ons', 'parler*ons*'], ['vous', '-ez', 'parler*ez*'], ['ils', '-ont', 'parler*ont*']],
    not: ['Особые основы: être ser-, avoir aur-, aller ir-, faire fer-, venir viendr-, voir verr-, pouvoir pourr-, vouloir voudr-, devoir devr-, savoir saur-, envoyer enverr-.', 'После si будущее не ставится: si j\'*ai* le temps, je viendr*ai*.'],
    ex: ['Il ser*a* là demain.|Он будет завтра.', 'Nous ir*ons* en Italie.|Мы поедем в Италию.', 'Quand tu arriver*as*, appelle-moi.|Когда приедешь, позвони мне.'],
    tense: 'fut', verbs: ['parler', 'finir', 'prendre', 'être', 'avoir', 'aller', 'faire', 'venir', 'voir', 'pouvoir', 'devoir', 'acheter'],
  },
  {
    id: 'cond', sec: 'v', lv: 'A2', up: 'fut', also: ['imp'], t: 'Conditionnel', from: 'основа futur + окончания imparfait',
    why: 'Русское «бы»: вежливая просьба, желание, совет.',
    say: 'Я бы хотел кофе.|Je voudr*ais* un café.',
    how: ['Основа как в futur simple: voudr-', 'Окончания как в imparfait: -ais, -ais, -ait, -ions, -iez, -aient.', 'Новых форм учить не надо.'],
    not: ['Je ser*ai* = буду, je ser*ais* = был бы. На слух почти одинаково, смотри на смысл.', 'После si ставится imparfait: si j\'*avais* le temps, je viendr*ais*.'],
    ex: ['Tu devr*ais* dormir.|Тебе следовало бы поспать.', 'Pourr*iez*-vous m\'aider ?|Не могли бы вы мне помочь?', 'J\'aimer*ais* habiter à la montagne.|Я хотел бы жить в горах.'],
    tense: 'cond', verbs: ['vouloir', 'pouvoir', 'devoir', 'aimer', 'être', 'avoir', 'faire', 'aller', 'préférer'],
  },
  {
    id: 'subj', sec: 'v', lv: 'B1', up: 'pres-irr', also: ['imp'], t: 'Subjonctif', from: 'présent ils − ent + e',
    why: 'После «надо, чтобы», «хочу, чтобы», «боюсь, что»: не факт, а отношение к нему.',
    say: 'Надо, чтобы ты пришёл.|Il faut que tu vienn*es*.',
    how: ['Взять présent с ils: ils viennent.', 'Убрать -ent: vienn-', 'Добавить -e, -es, -e, -ent.', 'Nous и vous совпадают с imparfait: venions, veniez.'],
    table: [['', 'je', 'nous'], ['être', 'sois', 'soyons'], ['avoir', 'aie', 'ayons'], ['aller', 'aille', 'allions'], ['faire', 'fasse', 'fassions'], ['pouvoir', 'puisse', 'puissions'], ['savoir', 'sache', 'sachions']],
    not: ['Espérer que и penser que берут обычное время: je pense qu\'il *vient*.', 'Один и тот же субъект → infinitif: je veux *partir*, а не «que je parte».'],
    ex: ['Je veux que tu *viennes*.|Я хочу, чтобы ты пришёл.', 'Il faut que je *finisse* ce rapport.|Мне надо закончить этот отчёт.', 'Bien qu\'il *soit* tard, on continue.|Хотя уже поздно, мы продолжаем.'],
    tense: 'subj', verbs: ['venir', 'finir', 'être', 'avoir', 'faire', 'aller', 'pouvoir', 'prendre', 'partir'],
  },
  {
    id: 'gov', sec: 'v', lv: 'A2', up: 'pres-irr', t: 'Управление: à, de или без предлога', from: 'предлог принадлежит глаголу',
    why: 'Предлог после глагола не переводится с русского, его надо знать вместе с глаголом.',
    say: 'Я жду автобус и думаю об отпуске.|J\'attends le bus et je pense *aux* vacances.',
    how: ['Учи глагол сразу с хвостом: penser *à*, avoir besoin *de*.', 'à + le = au, à + les = aux; de + le = du, de + les = des.', 'Полный список глаголов: Словарь → Управление.'],
    table: [['без предлога', 'à', 'de'], ['attendre qqn', 'penser à', 'parler de'], ['chercher qqch', 'répondre à', 'avoir besoin de'], ['regarder qqch', 'réussir à', 'se souvenir de'], ['écouter qqn', 'téléphoner à', 's\'occuper de']],
    not: ['Лишний предлог: attendre, chercher, regarder, écouter, demander qqch идут без него.', 'Manquer наоборот: *tu me* manques = я по тебе скучаю.', 'Jouer *au* foot, но jouer *de la* guitare.'],
    ex: ['Elle téléphone *à* sa mère.|Она звонит маме.', 'J\'ai besoin *d\'*aide.|Мне нужна помощь.', 'Il essaie *de* comprendre.|Он пытается понять.'],
    gov: true,
  },
  // ───────────── ИМЯ ─────────────
  {
    id: 'genre', sec: 'n', lv: 'A1', t: 'Род', from: 'свойство каждого существительного',
    why: 'От рода зависит артикль, прилагательное, местоимение. Поэтому слово учится сразу с артиклем.',
    say: 'дом, стол|*la* maison, *le* bureau',
    how: ['Род часто виден по концу слова.', 'Перед гласной le и la превращаются в l\', род прячется. Проверяй через un / une.'],
    table: [['le', 'la'], ['-age: le voyage', '-tion, -sion: la question'], ['-ment: le moment', '-té: la santé'], ['-eau: le bureau', '-ette: la fourchette'], ['-isme: le tourisme', '-ure: la voiture'], ['-oir: le tiroir', '-ie, -ée: la vie, la journée']],
    not: ['Исключения: *la* page, *la* plage, *l\'*eau (ж), *le* musée, *le* problème.', 'Русский род не помогает: *la* table — стол, *le* livre — книга.'],
    ex: ['*une* assiette|тарелка', '*un* évier|раковина', '*la* cuillère|ложка'],
    genre: true,
  },
  {
    id: 'art', sec: 'n', lv: 'A1', up: 'genre', t: 'Артикли', from: 'род + известно ли, о чём речь',
    why: 'Артикль отвечает на вопрос: «какой-то», «тот самый» или «сколько-то».',
    say: 'Я купил хлеб. Хлеб свежий.|J\'ai acheté *du* pain. *Le* pain est frais.',
    how: ['Впервые, один из многих → un, une, des.', 'Тот самый или вообще всё такое → le, la, les.', 'Сколько-то неисчисляемого → du, de la, de l\'.'],
    table: [['', 'м', 'ж', 'мн'], ['какой-то', 'un', 'une', 'des'], ['тот самый', 'le', 'la', 'les'], ['сколько-то', 'du', 'de la', 'des']],
    not: ['Любить, предпочитать, ненавидеть → le, la, les: j\'aime *le* café. Но пить → du: je bois *du* café.'],
    ex: ['Il y a *un* chat dans le jardin.|В саду какой-то кот.', 'Je voudrais *de l\'*eau.|Я хотел бы воды.', 'J\'adore *les* montagnes.|Обожаю горы.'],
    gaps: ["J'aime [le] chocolat.|Я люблю шоколад.|артикль, chocolat (м)", 'Je mange [du] chocolat.|Я ем шоколад.|артикль, chocolat (м)', 'Tu veux [de la] salade ?|Хочешь салата?|артикль, salade (ж)', "Il boit [de l']eau.|Он пьёт воду.|артикль, eau (ж)", "J'ai [une] question.|У меня вопрос.|артикль, question (ж)", 'Ferme [la] porte, s\'il te plaît.|Закрой дверь, пожалуйста.|артикль, porte (ж)', 'Nous avons [des] amis à Lyon.|У нас есть друзья в Лионе.|артикль, amis (мн)', 'Elle déteste [les] araignées.|Она ненавидит пауков.|артикль, araignées (мн)'],
  },
  {
    id: 'art-de', sec: 'n', lv: 'A2', up: 'art', also: ['neg'], t: 'Когда артикль становится de', from: 'артикль → de после «нет» и «сколько»',
    why: 'После отрицания и количества un, une, du, de la, des превращаются в de.',
    say: 'У меня нет времени.|Je n\'ai pas *de* temps.',
    how: ['Pas, plus, jamais → de.', 'Beaucoup, peu, trop, assez, un kilo, une bouteille → de.', 'Перед гласной d\'.'],
    not: ['Le, la, les не меняются: je n\'aime pas *le* café.', 'После être тоже не меняется: ce n\'est pas *un* problème.'],
    ex: ['Il n\'y a plus *de* lait.|Молока больше нет.', 'J\'ai beaucoup *de* travail.|У меня много работы.', 'une bouteille *d\'*eau|бутылка воды'],
    gaps: ["Je n'ai pas [de] voiture.|У меня нет машины.|une voiture → …", 'Il y a beaucoup [de] monde.|Много народу.|количество', "Elle ne mange pas [de] viande.|Она не ест мясо.|de la viande → …", "Je n'aime pas [la] viande.|Я не люблю мясо.|la viande → …", 'Un kilo [de] tomates, s\'il vous plaît.|Килограмм помидоров, пожалуйста.|количество', "Ce n'est pas [un] problème.|Это не проблема.|un problème → …", "Nous n'avons plus [de] pain.|У нас больше нет хлеба.|du pain → …"],
  },
  {
    id: 'contr', sec: 'n', lv: 'A1', up: 'art', t: 'Слияние: au, du, aux, des', from: 'à / de + le / les',
    why: 'Предлоги à и de сливаются с le и les.',
    say: 'Я иду на рынок.|Je vais *au* marché.',
    how: ['Сливаются только le и les.', 'La и l\' остаются: à la, à l\', de la, de l\'.'],
    table: [['', 'le', 'les', 'la', "l'"], ['à', '*au*', '*aux*', 'à la', "à l'"], ['de', '*du*', '*des*', 'de la', "de l'"]],
    ex: ['Il parle *du* film.|Он говорит о фильме.', 'Je vais *à l\'*hôpital.|Я иду в больницу.', 'près *des* montagnes|рядом с горами'],
    gaps: ['Je vais [au] bureau.|Я иду в офис.|à + le', 'Elle revient [du] marché.|Она возвращается с рынка.|de + le', 'Il parle [aux] enfants.|Он говорит с детьми.|à + les', "Nous sommes [à la] gare.|Мы на вокзале.|à + la", "C'est la voiture [des] voisins.|Это машина соседей.|de + les", "Je sors [de l']école.|Я выхожу из школы.|de + l'"],
  },
  {
    id: 'plur', sec: 'n', lv: 'A1', up: 'genre', t: 'Множественное число', from: 'слово + s',
    why: 'Число слышно по артиклю, а видно по окончанию.',
    say: 'дома|les maison*s*',
    how: ['Добавить -s. Оно не звучит.', '-eau, -eu → +x: les bureau*x*.', '-al → -aux: le journal → les journ*aux*.', 'Уже есть -s, -x, -z → не меняется: le prix → les prix.'],
    not: ['un œil → des yeux.', 'Les gens, les vacances бывают только во множественном.'],
    ex: ['des couteau*x*|ножи', 'des anim*aux*|животные'],
    gaps: ['deux [bureaux]|два стола|bureau', 'les [journaux]|газеты|journal', 'trois [prix]|три цены|prix', 'des [animaux]|животные|animal', 'les [yeux]|глаза|œil', 'des [gâteaux]|пирожные|gâteau', 'quatre [chaises]|четыре стула|chaise'],
  },
  {
    id: 'adj', sec: 'n', lv: 'A1', up: 'plur', also: ['genre'], t: 'Прилагательные', from: 'род и число существительного',
    why: 'Прилагательное копирует род и число своего слова.',
    say: 'маленький дом|une petit*e* maison',
    how: ['Женский род: +e. Множественное: +s.', 'Обычно стоит после: une table ronde.', 'Перед словом стоят короткие и частые: petit, grand, beau, bon, jeune, vieux, nouveau, joli, gros.'],
    table: [['м', 'ж', 'пример'], ['-eux', '-euse', 'heureux → heureuse'], ['-f', '-ve', 'sportif → sportive'], ['-er', '-ère', 'cher → chère'], ['-en, -on', '-enne, -onne', 'bon → bonne'], ['свои', '', 'beau → belle, vieux → vieille, nouveau → nouvelle, blanc → blanche']],
    not: ['Перед гласной в м. р.: un *bel* homme, un *vieil* ami, un *nouvel* an.'],
    ex: ['Elle est content*e*.|Она довольна.', 'des villes ancienn*es*|старинные города'],
    gaps: ['une [grande] ville|большой город|grand', 'Elle est très [heureuse].|Она очень счастлива.|heureux', 'une [belle] journée|прекрасный день|beau', 'une chemise [blanche]|белая рубашка|blanc', 'Ces chaussures sont [chères].|Эти туфли дорогие.|cher', 'une [nouvelle] voiture|новая машина|nouveau', 'des filles [sportives]|спортивные девушки|sportif', 'un [vieil] ami|старый друг|vieux'],
  },
  {
    id: 'comp', sec: 'n', lv: 'A2', up: 'adj', t: 'Сравнение', from: 'plus / moins / aussi + прилагательное + que',
    why: 'Больше, меньше, так же.',
    say: 'Тулуза меньше Парижа.|Toulouse est *plus petite que* Paris.',
    how: ['Качество: plus, moins, aussi … que.', 'Количество: plus de, moins de, autant de … que.', 'Самый: le plus, la plus, les plus.'],
    not: ['bon → *meilleur*, bien → *mieux*. «Plus bon» не существует.', 'Meilleur описывает предмет, mieux описывает действие.'],
    ex: ['Il est *aussi* grand *que* moi.|Он такого же роста, как я.', 'J\'ai *moins de* temps *que* toi.|У меня меньше времени, чем у тебя.', 'C\'est *la plus belle* ville.|Это самый красивый город.'],
    gaps: ['Ce vin est [meilleur] que l\'autre.|Это вино лучше того.|bon, +', 'Elle chante [mieux] que moi.|Она поёт лучше меня.|bien, +', 'Le train est plus rapide [que] le bus.|Поезд быстрее автобуса.|чем', "J'ai autant [de] travail que toi.|У меня столько же работы, сколько у тебя.|количество", 'Il est [aussi] grand que son père.|Он такого же роста, как отец.|=', "C'est [la plus] haute montagne.|Это самая высокая гора.|haut, самый"],
  },
  {
    id: 'poss', sec: 'n', lv: 'A1', up: 'genre', t: 'Mon, ce: чей и какой', from: 'род и число предмета, а не владельца',
    why: 'Показать предмет или владельца. Стоит вместо артикля.',
    say: 'его сестра, её брат|*sa* sœur, *son* frère',
    how: ['Смотри на род предмета. Son frère: «её брат» и «его брат».', 'Перед гласной ma, ta, sa → mon, ton, son: *mon* amie.'],
    table: [['', 'м', 'ж', 'мн'], ['мой', 'mon', 'ma', 'mes'], ['твой', 'ton', 'ta', 'tes'], ['его, её', 'son', 'sa', 'ses'], ['наш', 'notre', 'notre', 'nos'], ['ваш', 'votre', 'votre', 'vos'], ['их', 'leur', 'leur', 'leurs'], ['этот', 'ce (cet)', 'cette', 'ces']],
    not: ['Cet перед гласной в м. р.: *cet* homme, *cet* hôtel.', 'Ce / se: ce livre (эта книга), il se lève (он встаёт).'],
    ex: ['*Mon* adresse n\'a pas changé.|Мой адрес не изменился.', '*Cette* rue est calme.|Эта улица тихая.'],
    gaps: ['Elle cherche [son] téléphone.|Она ищет свой телефон.|её, téléphone (м)', "C'est [mon] amie Julie.|Это моя подруга Жюли.|мой, amie (ж)", '[Cet] hôtel est cher.|Эта гостиница дорогая.|этот, hôtel (м)', 'Ils vendent [leur] maison.|Они продают свой дом.|их, maison (ед)', '[Ces] photos sont belles.|Эти фотографии красивые.|этот, photos (мн)', 'Il parle avec [sa] mère.|Он говорит с мамой.|его, mère (ж)'],
  },
  // ───────────── ФРАЗА ─────────────
  {
    id: 'neg', sec: 's', lv: 'A1', t: 'Отрицание', from: 'ne + глагол + pas',
    why: 'Сказать «не», «никогда», «больше не», «ничего», «никто».',
    say: 'Я не понимаю.|Je *ne* comprends *pas*.',
    how: ['Обхватить спрягаемый глагол: ne … pas.', 'Перед гласной n\'.', 'Pas заменяется на другое слово, ne остаётся.'],
    table: [['pas', 'не'], ['jamais', 'никогда'], ['plus', 'больше не'], ['rien', 'ничего'], ['personne', 'никто, никого'], ['pas encore', 'ещё не'], ['ne … que', 'только']],
    not: ['Два отрицания подряд не ставятся: je ne vois *rien*, без pas.', 'В passé composé: je n\'ai *rien* vu, но je n\'ai vu *personne*.', 'В речи ne часто пропадает: j\'sais pas. На письме нужен.'],
    ex: ['Il *ne* travaille *plus* ici.|Он здесь больше не работает.', 'Je *n\'*ai *jamais* vu la neige.|Я никогда не видел снега.', 'Je *n\'*ai *que* dix euros.|У меня только десять евро.'],
    gaps: ['Je ne fume [plus].|Я больше не курю.|больше не', "Il n'y a [personne] dans la rue.|На улице никого нет.|никого", "Je n'ai [rien] compris.|Я ничего не понял.|ничего", "Nous n'allons [jamais] au théâtre.|Мы никогда не ходим в театр.|никогда", "Je [ne] sais pas.|Я не знаю.|отрицание", "Il n'est [pas encore] arrivé.|Он ещё не приехал.|ещё не", "Elle n'a [que] deux jours.|У неё только два дня.|только"],
  },
  {
    id: 'quest', sec: 's', lv: 'A1', up: 'neg', t: 'Вопрос', from: 'est-ce que + обычный порядок слов',
    why: 'Три способа спросить, отличаются только тоном.',
    say: 'Ты придёшь?|*Est-ce que* tu viens ?',
    how: ['Разговорно: интонация. Tu viens ?', 'Нейтрально: est-ce que. Порядок слов не меняется.', 'Официально: инверсия. Viens-tu ?', 'Вопросительное слово ставится перед est-ce que: Où est-ce que tu vas ?'],
    table: [['où', 'где, куда'], ['quand', 'когда'], ['comment', 'как'], ['pourquoi', 'почему'], ['combien (de)', 'сколько'], ['qui', 'кто, кого'], ['que / quoi', 'что'], ['quel, quelle', 'какой']],
    not: ['Что ты делаешь? → *Qu\'est-ce que* tu fais ?', 'Quel согласуется: quel*le* heure, quel*s* jours.', 'Ответ «да» на вопрос с отрицанием: *si*.'],
    ex: ['*Pourquoi est-ce que* tu ris ?|Почему ты смеёшься?', '*Quelle* heure est-il ?|Который час?', 'Tu ne viens pas ? — *Si* !|Ты не придёшь? — Приду!'],
    gaps: ['[Où] est-ce que tu habites ?|Где ты живёшь?|вопросительное слово', "[Quelle] est ton adresse ?|Какой у тебя адрес?|какой, adresse (ж)", "[Combien] ça coûte ?|Сколько это стоит?|вопросительное слово", "Qu'[est-ce que] tu fais ce soir ?|Что ты делаешь вечером?|что", '[Pourquoi] tu apprends le français ?|Почему ты учишь французский?|вопросительное слово', 'Depuis [quand] vous habitez ici ?|С каких пор вы здесь живёте?|вопросительное слово'],
  },
  {
    id: 'cod', sec: 's', lv: 'A2', up: 'quest', also: ['art'], t: 'Местоимения le, la, les', from: 'артикль + существительное → местоимение',
    why: 'Не повторять слово: «его, её, их». Заменяет прямое дополнение, без предлога.',
    say: 'Ты видишь Поля? — Да, я его вижу.|Tu vois Paul ? — Oui, je *le* vois.',
    how: ['Смотри на артикль слова: le → le, la → la, les → les.', 'Поставь перед глаголом. Перед гласной l\'.', 'Если есть infinitif, перед ним: je vais *le* faire.'],
    table: [['меня', 'me'], ['тебя', 'te'], ['его, её', 'le, la, l\''], ['нас', 'nous'], ['вас', 'vous'], ['их', 'les']],
    not: ['В passé composé стоит перед avoir, причастие согласуется: la lettre, je l\'ai écrit*e*.', 'Écouter, regarder, attendre, chercher берут le / la / les: предлога нет.'],
    ex: ['Cette robe, je *la* prends.|Это платье я беру.', 'Je ne *les* connais pas.|Я их не знаю.', 'Tu peux *m\'*aider ?|Можешь мне помочь?'],
    gaps: ["Tu connais Marie ? — Oui, je [la] connais.|Знаешь Мари? — Да, знаю.|Marie", 'Le bus ? Je [l\']attends.|Автобус? Я его жду.|le bus', "Mes clés ? Je ne [les] trouve pas.|Ключи? Не могу их найти.|mes clés", 'Ce film, je vais [le] regarder ce soir.|Этот фильм я посмотрю вечером.|ce film', "La lettre, je l'ai [écrite] hier.|Письмо я написал вчера.|écrire, la lettre", 'Il [nous] invite samedi.|Он приглашает нас в субботу.|нас'],
  },
  {
    id: 'coi', sec: 's', lv: 'A2', up: 'cod', also: ['gov'], t: 'Местоимения lui, leur', from: 'à + человек → lui, leur',
    why: '«Ему, ей, им». Заменяет человека после à.',
    say: 'Я звоню маме. Я ей звоню.|Je téléphone à ma mère. Je *lui* téléphone.',
    how: ['Глагол требует à + человек → lui (ему и ей), leur (им).', 'Место то же: перед глаголом.', 'Me, te, nous, vous не меняются.'],
    not: ['Решает французское управление, а не русский падеж: aider qqn → je *l\'*aide (помогаю ему).', 'Penser à qqn → je pense à *lui*, не «je lui pense».', 'Leur без -s: je leur parle. С -s это «их»: leurs amis.'],
    ex: ['Je *lui* ai donné ton numéro.|Я дал ему твой номер.', 'Tu *leur* as écrit ?|Ты им написал?'],
    gaps: ['Je téléphone à Paul. Je [lui] téléphone.|Я звоню Полю. Я ему звоню.|à Paul', 'Il parle à ses parents. Il [leur] parle.|Он говорит с родителями. Он с ними говорит.|à ses parents', "J'aide ma sœur. Je [l']aide.|Я помогаю сестре. Я ей помогаю.|ma sœur", 'Elle répond au client. Elle [lui] répond.|Она отвечает клиенту. Она ему отвечает.|au client', 'Nous attendons nos amis. Nous [les] attendons.|Мы ждём друзей. Мы их ждём.|nos amis', 'Ça [te] plaît ?|Тебе нравится?|тебе'],
  },
  {
    id: 'yen', sec: 's', lv: 'A2', up: 'coi', also: ['art-de', 'contr'], t: 'Y и en', from: 'à + предмет или место → y, de + … → en',
    why: 'Y = «туда, об этом». En = «этого, оттуда, об этом».',
    say: 'Ты идёшь на рынок? — Да, иду.|Tu vas au marché ? — Oui, j\'*y* vais.',
    how: ['Место или à + предмет → y.', 'De + предмет, du / de la / des → en.', 'Количество остаётся в конце: j\'*en* ai *deux*.'],
    not: ['Для людей после à нужно lui / leur, а не y.', 'Il y en a = этого есть. Je m\'en vais = я ухожу.'],
    ex: ['J\'*en* ai besoin.|Мне это нужно.', 'Du café ? Non, je n\'*en* bois pas.|Кофе? Нет, я его не пью.', 'Tu penses à ton avenir ? — J\'*y* pense.|Думаешь о будущем? — Думаю.'],
    gaps: ["Tu vas à Lyon ? — Oui, j'[y] vais demain.|Едешь в Лион? — Да, завтра.|à Lyon", "Tu as des enfants ? — Oui, j'[en] ai deux.|У тебя есть дети? — Да, двое.|des enfants", "Du pain ? Il n'y [en] a plus.|Хлеб? Его больше нет.|du pain", "Il parle de son travail ? — Il [en] parle toujours.|Он говорит о работе? — Всегда.|de son travail", "Tu as répondu à la question ? — Oui, j'[y] ai répondu.|Ты ответил на вопрос? — Да.|à la question"],
  },
  {
    id: 'rel', sec: 's', lv: 'A2', up: 'cod', t: 'Qui, que, où: «который»', from: 'два предложения → одно',
    why: 'Склеить две фразы. Русскому «который» соответствуют разные слова.',
    say: 'Человек, который говорит. Человек, которого я вижу.|L\'homme *qui* parle. L\'homme *que* je vois.',
    how: ['Дальше сразу глагол → qui.', 'Дальше подлежащее → que (qu\').', 'Место или время → où.', 'De + … → dont.'],
    not: ['Qui не сокращается: l\'ami qui arrive. Que сокращается: l\'ami qu\'il attend.'],
    ex: ['Le train *qui* part à midi.|Поезд, который уходит в полдень.', 'Le livre *que* tu m\'as donné.|Книга, которую ты мне дал.', 'La ville *où* elle est née.|Город, где она родилась.'],
    gaps: ["C'est un ami [qui] habite à Lyon.|Это друг, который живёт в Лионе.|который", 'Le film [que] nous avons vu était long.|Фильм, который мы видели, был длинным.|который', 'Le jour [où] je suis arrivé, il pleuvait.|В день, когда я приехал, шёл дождь.|когда', "La maison [qu']il a achetée est grande.|Дом, который он купил, большой.|который", 'La fille [qui] parle est ma sœur.|Девушка, которая говорит, — моя сестра.|который', "C'est le livre [dont] j'ai besoin.|Это книга, которая мне нужна.|avoir besoin de"],
  },
  {
    id: 'time', sec: 's', lv: 'A2', up: 'quest', also: ['pc'], t: 'Depuis, il y a, pendant, dans', from: 'от точки «сейчас» назад и вперёд',
    why: 'Предлог времени диктует время глагола.',
    say: 'Я живу здесь год. Приехал год назад.|J\'habite ici *depuis* un an. Je suis arrivé *il y a* un an.',
    how: ['Продолжается сейчас → depuis + présent.', 'Назад от сейчас → il y a + passé composé.', 'Весь отрезок, закончен → pendant + passé composé.', 'Вперёд от сейчас → dans + futur.'],
    table: [['слово', 'смысл', 'время'], ['depuis', 'уже … (и сейчас)', 'présent'], ['il y a', '… назад', 'passé composé'], ['pendant', 'в течение', 'passé composé'], ['dans', 'через', 'futur'], ['en', 'за (потрачено)', 'любое']],
    not: ['По-русски «живу год», по-французски тоже présent: j\'*habite* ici depuis un an.', 'Il y a значит ещё и «есть, имеется».'],
    ex: ['Je travaille ici *depuis* mai.|Я работаю здесь с мая.', 'Le train part *dans* dix minutes.|Поезд уходит через десять минут.', 'J\'ai lu ce livre *en* deux jours.|Я прочитал эту книгу за два дня.'],
    gaps: ["J'apprends le français [depuis] deux ans.|Я учу французский два года.|и сейчас учу", 'Elle est partie [il y a] une heure.|Она ушла час назад.|назад', "J'ai vécu à Rome [pendant] deux ans.|Я прожил в Риме два года.|весь отрезок", 'Je reviens [dans] cinq minutes.|Вернусь через пять минут.|через', "J'ai fait cet exercice [en] dix minutes.|Я сделал это упражнение за десять минут.|за сколько", 'Il est malade [depuis] lundi.|Он болеет с понедельника.|и сейчас болеет'],
  },
  {
    id: 'prep', sec: 's', lv: 'A1', up: 'quest', also: ['contr'], t: 'Где и куда: à, en, chez, dans', from: 'предлог зависит от места',
    why: 'Французский не различает «где» и «куда»: предлог один.',
    say: 'Я живу во Франции, в Лионе.|J\'habite *en* France, *à* Lyon.',
    how: ['Город → à.', 'Страна женского рода или на гласную → en.', 'Страна мужского рода → au, во множественном → aux.', 'К человеку → chez.', 'Внутри → dans, на поверхности → sur.'],
    table: [['откуда', 'где / куда'], ['de Paris', 'à Paris'], ['de France', 'en France'], ['du Japon', 'au Japon'], ['des États-Unis', 'aux États-Unis'], ['de chez moi', 'chez moi']],
    not: ['Страны на -e обычно женского рода. Исключения: le Mexique, le Cambodge.', 'К врачу → *chez* le médecin, не «à».'],
    ex: ['Il va *chez* le dentiste.|Он идёт к стоматологу.', 'Je viens *de* Belgique.|Я из Бельгии.', 'Le livre est *sur* la table.|Книга на столе.'],
    gaps: ["J'habite [à] Lyon.|Я живу в Лионе.|город", 'Il est né [en] Italie.|Он родился в Италии.|l\'Italie', 'Il travaille [au] Japon.|Он работает в Японии.|le Japon', 'Ce soir, je dîne [chez] un ami.|Вечером я ужинаю у друга.|у человека', 'Les verres sont [dans] le placard.|Стаканы в шкафу.|внутри', 'Elle part [aux] États-Unis.|Она уезжает в США.|les États-Unis'],
  },
  {
    id: 'si', sec: 's', lv: 'A2', up: 'time', also: ['fut', 'cond', 'imp'], t: 'Si: если', from: 'время после si на шаг раньше',
    why: 'Условие: реальное или воображаемое.',
    say: 'Если будет время, приду. Если бы было время, пришёл бы.|Si j\'*ai* le temps, je *viendrai*. Si j\'*avais* le temps, je *viendrais*.',
    how: ['Реально: si + présent, дальше futur.', 'Нереально: si + imparfait, дальше conditionnel.'],
    table: [['после si', 'вторая часть'], ['présent', 'futur simple (présent, impératif)'], ['imparfait', 'conditionnel']],
    not: ['После si никогда не бывает futur и conditionnel. «Les si n\'aiment pas les -rais».', 'Si + il = s\'il, но si elle.'],
    ex: ['S\'il *pleut*, on *restera* ici.|Если пойдёт дождь, останемся здесь.', 'Si j\'*étais* toi, je *partirais*.|На твоём месте я бы уехал.'],
    gaps: ["Si tu [veux], on ira au cinéma.|Если хочешь, пойдём в кино.|vouloir", "Si j'[avais] plus d'argent, je voyagerais.|Будь у меня больше денег, я бы путешествовал.|avoir", "S'il fait beau, nous [irons] à la plage.|Если будет хорошая погода, пойдём на пляж.|aller", "Si j'étais riche, j'[achèterais] une maison.|Будь я богат, купил бы дом.|acheter", "Si vous [prenez] le train, vous arriverez à midi.|Если поедете на поезде, приедете в полдень.|prendre", "Si elle [savait], elle serait triste.|Если бы она знала, расстроилась бы.|savoir"],
  },
  {
    id: 'link', sec: 's', lv: 'A2', up: 'rel', t: 'Связки', from: 'фраза + связка + фраза',
    why: 'Превращают набор фраз в текст. Нужны в письме и для мнения.',
    say: 'Я устал, поэтому остаюсь дома.|Je suis fatigué, *donc* je reste chez moi.',
    how: ['Выбрать смысл → взять связку.', 'После bien que нужен subjonctif, после même si обычное время.'],
    table: [['смысл', 'связки'], ['причина', 'parce que, car, comme, grâce à, à cause de'], ['следствие', 'donc, alors, c\'est pourquoi'], ['против', 'mais, pourtant, par contre, même si'], ['порядок', 'd\'abord, ensuite, enfin'], ['добавить', 'en plus, aussi'], ['цель', 'pour + infinitif, pour que + subjonctif'], ['мнение', 'à mon avis, je pense que']],
    not: ['Grâce à = благодаря (хорошо), à cause de = из-за (плохо).', 'Comme в начале фразы, parce que в середине.', 'Pourquoi = почему, parce que = потому что.'],
    ex: ['*D\'abord* je mange, *ensuite* je travaille.|Сначала ем, потом работаю.', '*À mon avis*, c\'est une bonne idée.|По-моему, это хорошая идея.'],
    gaps: ["Je reste chez moi [parce que/parce qu'/car] je suis malade.|Я остаюсь дома, потому что болею.|причина", 'Il pleut, [donc/alors] je prends un parapluie.|Идёт дождь, поэтому я беру зонт.|следствие', "[Grâce à] toi, j'ai réussi.|Благодаря тебе я справился.|благодаря", '[À cause de] la pluie, le match est annulé.|Из-за дождя матч отменён.|из-за', "J'apprends le français [pour] travailler ici.|Я учу французский, чтобы здесь работать.|цель", '[Comme] il est tard, je rentre.|Так как уже поздно, я иду домой.|причина в начале', "C'est cher, [mais/pourtant] c'est bon.|Это дорого, но вкусно.|против"],
  },
];

/** Управление: глагол | предлог (à, de, пусто) | перевод | пример с [ответом], 0 = без предлога */
export const GOV_SRC = `
penser|à|думать о|Je pense [à] mes vacances.|Я думаю об отпуске.
répondre|à|отвечать на|Il répond [à] ma question.|Он отвечает на мой вопрос.
téléphoner|à|звонить|Elle téléphone [à] sa mère.|Она звонит маме.
réussir|à|суметь|J'ai réussi [à] ouvrir la porte.|Мне удалось открыть дверь.
commencer|à|начинать (делать)|Il commence [à] pleuvoir.|Начинается дождь.
apprendre|à|учиться (делать)|J'apprends [à] conduire.|Я учусь водить.
aider qqn|à|помогать (делать)|Il m'aide [à] déménager.|Он помогает мне переехать.
s'intéresser|à|интересоваться|Je m'intéresse [à] la musique.|Я интересуюсь музыкой.
participer|à|участвовать в|Nous participons [à] la réunion.|Мы участвуем в собрании.
demander qqch|à|просить у|Demande [à] ton voisin.|Спроси у соседа.
continuer|à|продолжать|Il continue [à] travailler.|Он продолжает работать.
jouer (спорт)|à|играть в|On joue [au] foot.|Мы играем в футбол.
s'habituer|à|привыкать к|Je m'habitue [à] cette ville.|Я привыкаю к этому городу.
faire attention|à|быть внимательным к|Fais attention [à] la voiture !|Осторожно, машина!
ressembler|à|быть похожим на|Il ressemble [à] son père.|Он похож на отца.
avoir besoin|de|нуждаться в|J'ai besoin [de] ton aide.|Мне нужна твоя помощь.
avoir envie|de|хотеть|J'ai envie [de] dormir.|Мне хочется спать.
avoir peur|de|бояться|Elle a peur [de] parler.|Она боится говорить.
se souvenir|de|помнить|Tu te souviens [de] cet hôtel ?|Ты помнишь эту гостиницу?
s'occuper|de|заниматься, заботиться о|Je m'occupe [de] mon chat.|Я забочусь о своём коте.
parler|de|говорить о|Nous parlons [de] notre projet.|Мы говорим о нашем проекте.
essayer|de|пытаться|J'essaie [de] comprendre.|Я пытаюсь понять.
finir|de|заканчивать (делать)|J'ai fini [de] manger.|Я закончил есть.
arrêter|de|переставать|Il a arrêté [de] fumer.|Он бросил курить.
oublier|de|забывать (сделать)|N'oublie pas [de] fermer la porte.|Не забудь закрыть дверь.
décider|de|решать|Ils ont décidé [de] partir.|Они решили уехать.
accepter|de|соглашаться|Il accepte [de] venir.|Он соглашается прийти.
refuser|de|отказываться|Elle refuse [de] signer.|Она отказывается подписывать.
rêver|de|мечтать о|Je rêve [de] voyager.|Я мечтаю путешествовать.
jouer (инструмент)|de|играть на|Il joue [de] la guitare.|Он играет на гитаре.
se servir|de|пользоваться|Je me sers [de] mon téléphone.|Я пользуюсь телефоном.
changer|de|сменить|J'ai changé [de] travail.|Я сменил работу.
permettre à qqn|de|позволять|Il me permet [de] sortir.|Он разрешает мне выйти.
venir|de|быть из; только что|Je viens [de] Nantes.|Я из Нанта.
attendre||ждать|J'attends [0] le bus.|Я жду автобус.
chercher||искать|Je cherche [0] mes clés.|Я ищу ключи.
regarder||смотреть на|Il regarde [0] la mer.|Он смотрит на море.
écouter||слушать|Nous écoutons [0] la radio.|Мы слушаем радио.
demander||просить (что-то)|Elle demande [0] un café.|Она просит кофе.
payer||платить за|Je paie [0] les billets.|Я плачу за билеты.
aider||помогать (кому-то)|J'aide [0] mon frère.|Я помогаю брату.
remercier||благодарить|Je remercie [0] mes collègues.|Я благодарю коллег.
aimer||любить (делать)|J'aime [0] cuisiner.|Я люблю готовить.
vouloir||хотеть (делать)|Je veux [0] partir.|Я хочу уехать.
devoir||быть должным|Je dois [0] travailler.|Я должен работать.
espérer||надеяться|J'espère [0] revenir.|Я надеюсь вернуться.
`;
export const GOV = GOV_SRC.trim().split('\n').map((l) => {
  const [v, prep, ru, ex, exRu] = l.split('|');
  return { id: v + (prep ? ' ' + prep : ''), v, prep, ru, ex, exRu };
});

const byId = new Map(NODES.map((n) => [n.id, n]));
export const node = (id) => byId.get(id);
export const children = (id) => NODES.filter((n) => n.up === id || (n.also || []).includes(id));
