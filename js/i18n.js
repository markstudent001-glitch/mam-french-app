// Язык интерфейса: ключ — русская строка, значение — французский перевод.
// t('…') возвращает строку на текущем языке; {n} и т. п. подставляются из vars.
let lang = 'ru';
try { lang = localStorage.getItem('uiLang') || (navigator.language || '').startsWith('fr') && 'fr' || 'ru'; } catch { /* ignore */ }

export const LANGS = { ru: 'Русский', fr: 'Français' };
export const getLang = () => lang;
export function setLang(l) {
  lang = LANGS[l] ? l : 'ru';
  try { localStorage.setItem('uiLang', lang); } catch { /* ignore */ }
  document.documentElement.lang = lang;
}
document.documentElement.lang = lang;

const FR = {
  // навигация
  'Слова': 'Mots', 'Выражения': 'Expressions', 'Глаголы': 'Verbes', 'Времена': 'Temps', 'Настройки': 'Réglages',
  // главная
  '{w} · {d}': '{w} · {d}',
  'Сегодня': 'Aujourd’hui', 'На сегодня всё': 'C’est tout pour aujourd’hui', 'Колода': 'Paquet',
  'Импорт': 'Importer', 'Новая колода': 'Nouveau paquet',
  'Создай первую колоду или импортируй слова из Anki / Quizlet.': 'Crée ton premier paquet ou importe des mots depuis Anki / Quizlet.',
  'Например: Еда, Глаголы 1 группы…': 'Par ex. : Nourriture, Verbes du 1er groupe…',
  'к повтору': 'à revoir', 'новых': 'nouveaux',
  // синхронизация
  'синхронизация выкл.': 'synchro désactivée', 'синхронизация': 'synchro', 'синхронизирую…': 'synchronisation…',
  'синхр. {t}': 'synchro {t}', 'нет сети': 'hors ligne', 'ошибка синхронизации': 'erreur de synchro',
  'ещё не было': 'jamais', 'только что': 'à l’instant', '{n} мин назад': 'il y a {n} min', '{n} ч назад': 'il y a {n} h',
  // колода
  'Колоды': 'Paquets', 'Словарь': 'Lexique', 'Перевод': 'Traduction', 'Контекст': 'En contexte', 'Образы': 'En images',
  'все слова, правка и добавление': 'tous les mots, modifier et ajouter',
  'пишешь слово целиком': 'écrire le mot en entier',
  'вставь слово в предложение': 'compléter la phrase',
  'угадай по картинке': 'deviner d’après l’image',
  'скоро': 'bientôt', 'нет примеров': 'pas d’exemples', 'всё повторено': 'tout est revu',
  'Переименовать': 'Renommer', 'Импорт в колоду': 'Importer dans ce paquet', 'Удалить колоду': 'Supprimer le paquet',
  'Удалить колоду?': 'Supprimer le paquet ?', '«{name}» и {n} слов вместе с прогрессом.': '« {name} » et {n} mots, avec la progression.',
  'Удалить': 'Supprimer', 'Колода удалена': 'Paquet supprimé', 'Ещё': 'Plus',
  'Режим «Образы» появится, когда у слов будут картинки. Сейчас в разработке.': 'Le mode « En images » arrivera quand les mots auront des images. En cours de développement.',
  'Контекст строится из примеров: слово в примере заменяется пропуском. Добавь пример к слову в «Словаре».': 'Le mode contexte utilise les exemples : le mot y est remplacé par un trou. Ajoute un exemple au mot dans le « Lexique ».',
  // словарь
  'Поиск по колоде…': 'Rechercher…', 'Ничего не найдено': 'Aucun résultat', 'Пока пусто — добавь первое слово': 'Vide pour l’instant — ajoute un premier mot',
  'новое': 'nouveau', 'учится': 'en cours', 'повторяется': 'en révision', 'выучено': 'appris',
  'слово': 'mot', 'слова': 'mots', 'слов': 'mots',
  // редактор
  'Французский (с артиклем для существительных)': 'Français (avec l’article pour les noms)',
  'Русский (варианты через запятую)': 'Russe (variantes séparées par des virgules)',
  'Пример': 'Exemple', 'Заметки': 'Notes',
  'Пример: J\'habite dans une petite maison.': 'Exemple : J\'habite dans une petite maison.',
  'Заметки: род, исключения, ассоциации…': 'Notes : genre, exceptions, associations…',
  'Подсказка: необязательную часть пиши в скобках — «à côté (de)», варианты во французском — через «;».': 'Astuce : mets la partie facultative entre parenthèses — « à côté (de) », sépare les variantes françaises par « ; ».',
  'Пример со словом даёт карточку «Контекст».': 'Un exemple contenant le mot crée une carte « En contexte ».',
  'Отмена': 'Annuler', 'Ещё одно': 'Encore un', 'Сохранить': 'Enregistrer', 'Удалено': 'Supprimé',
  'Добавлено: {w}': 'Ajouté : {w}', 'Редактировать': 'Modifier', 'Новое слово': 'Nouveau mot',
  'Нужны и французский, и русский': 'Il faut le français et le russe',
  // тренировка
  'Выйти': 'Quitter', 'Сессия завершена': 'Séance terminée', 'Сейчас нечего повторять': 'Rien à revoir pour l’instant',
  'Все колоды': 'Tous les paquets',
  'Новые карточки на сегодня закончились, а повторения ещё не подошли.': 'Plus de nouvelles cartes pour aujourd’hui, et les révisions ne sont pas encore dues.',
  'ответов': 'réponses', 'точность': 'précision', 'ошибок': 'erreurs', 'Готово': 'Terminé', '+10 новых': '+10 nouvelles',
  'Напиши по-русски…': 'Écris en russe…', 'Écris en français…': 'Écris en français…',
  'Проверить': 'Vérifier', 'Не знаю': 'Je ne sais pas', 'Дальше': 'Suivant', 'Засчитать': 'Compter juste',
  'Легко · {t}': 'Facile · {t}', 'снова через {t}': 'à revoir dans {t}',
  'Верно': 'Correct', 'Почти: ошибка в диакритике': 'Presque : erreur d’accent', 'Опечатка': 'Faute de frappe',
  'Правильный ответ': 'Bonne réponse', 'Неверно': 'Incorrect', 'Не тот артикль': 'Mauvais article',
  'Ты написал': 'Ta réponse', 'Правильно': 'Correct',
  'Вставь слово': 'Complète la phrase',
  'диакритика': 'accents', 'написание': 'orthographe', 'артикль/род': 'article/genre', 'не то слово': 'mauvais mot',
  'мин': 'min', 'ч': 'h', 'дн': 'j', 'мес': 'mois', 'г': 'an',
  // импорт
  'Поддерживается: экспорт Anki («Notes in Plain Text», .txt), Quizlet (термин TAB определение), CSV, и бэкап этого приложения (.json). Сторона FR/RU определяется автоматически.':
    'Formats : export Anki (« Notes in Plain Text », .txt), Quizlet (terme TAB définition), CSV et sauvegarde de cette appli (.json). Le côté FR/RU est détecté automatiquement.',
  'Файл не выбран': 'Aucun fichier', 'Выбрать файл': 'Choisir un fichier', 'или вставь текст': 'ou colle du texte',
  'Выбери файл или вставь текст': 'Choisis un fichier ou colle du texte', 'Не удалось разобрать: {e}': 'Lecture impossible : {e}',
  'Восстановить из бэкапа?': 'Restaurer la sauvegarde ?',
  'В файле {n} слов. Данные объединятся с текущими: по каждой записи остаётся более свежая версия.': '{n} mots dans le fichier. Les données seront fusionnées : la version la plus récente de chaque élément est conservée.',
  'Объединить': 'Fusionner', 'Готово: обновлено {w} слов, {r} ответов': 'Fait : {w} mots et {r} réponses mis à jour',
  'Не нашёл ни одной пары слов': 'Aucune paire de mots trouvée', '→ «{n}»': '→ « {n} »', '+ новая колода «{n}»': '+ nouveau paquet « {n} »',
  'Найдено {n} слов': '{n} mots trouvés', 'Первые строки:': 'Premières lignes :', 'Пропущено строк: {n}': 'Lignes ignorées : {n}',
  'Импортировать': 'Importer', 'Добавлено {n} слов': '{n} mots ajoutés', ' (дубликатов пропущено: {n})': ' (doublons ignorés : {n})',
  'Бэкап сохранён': 'Sauvegarde enregistrée',
  // настройки
  'Язык интерфейса': 'Langue de l’interface', 'Тренировка': 'Entraînement', 'Новых карточек в день': 'Nouvelles cartes par jour',
  'Направления перевода': 'Sens de traduction', 'Нужно хотя бы одно направление': 'Il faut au moins un sens', 'Сохранено': 'Enregistré',
  'Статистика за 30 дней': 'Statistiques sur 30 jours', 'Мои слабые места:': 'Mes points faibles :',
  'Синхронизация': 'Synchronisation', 'Данные': 'Données', 'Экспорт бэкапа (.json)': 'Exporter une sauvegarde (.json)',
  'Данные хранятся на этом устройстве. Последний бэкап: {t}.': 'Les données sont stockées sur cet appareil. Dernière sauvegarde : {t}.',
  'ещё не делался': 'jamais', 'Опасная зона': 'Zone dangereuse', 'Стереть всё': 'Tout effacer',
  'Стереть все данные на этом устройстве?': 'Effacer toutes les données de cet appareil ?',
  'Слова, колоды и прогресс будут удалены. Сначала сделай экспорт бэкапа.': 'Mots, paquets et progression seront supprimés. Exporte d’abord une sauvegarde.',
  'Стереть': 'Effacer', 'Данные стёрты': 'Données effacées',
  'Репозиторий: {r}': 'Dépôt : {r}', 'Синхронизировать сейчас': 'Synchroniser maintenant', 'Отключить': 'Déconnecter',
  'Отключить синхронизацию?': 'Désactiver la synchro ?',
  'Данные на устройстве и в GitHub останутся. Токен будет удалён с этого устройства.': 'Les données restent sur l’appareil et sur GitHub. Le jeton sera supprimé de cet appareil.',
  ': получено записей {n}': ' : {n} éléments reçus', ', изменения отправлены': ', modifications envoyées',
  'Синхронизация недоступна': 'Synchro indisponible',
  'Данные хранятся в отдельном приватном репозитории (файл data.json). Токен остаётся только на этом устройстве. Как получить токен — в README репозитория приложения, раздел «Синхронизация».':
    'Les données sont dans un dépôt privé séparé (fichier data.json). Le jeton reste uniquement sur cet appareil. Comment obtenir un jeton : README du dépôt de l’appli, section « Synchronisation ».',
  'Владелец': 'Propriétaire', 'Репозиторий с данными (приватный)': 'Dépôt de données (privé)', 'Fine-grained токен': 'Jeton fine-grained',
  'Подключить': 'Connecter', 'Заполни все три поля': 'Remplis les trois champs', 'Репозиторий публичный': 'Le dépôt est public',
  'Твои слова и прогресс будут видны всем. Лучше сделать его приватным. Всё равно продолжить?': 'Tes mots et ta progression seront visibles par tous. Mieux vaut le rendre privé. Continuer quand même ?',
  'Продолжить': 'Continuer', 'Подключено': 'Connecté', 'логин на GitHub': 'identifiant GitHub',
  'Доступна новая версия': 'Nouvelle version disponible', 'Обновить': 'Mettre à jour', 'Позже': 'Plus tard',
  // экзамен, история, группы
  'проверка': 'bilan',
  'Экзамен': 'Examen',
  'История': 'Historique',
  'последний: {p}%': 'dernier : {p} %',
  'пока пусто': 'vide pour l’instant',
  'Группы': 'Groupes',
  'Все': 'Tous',
  'Без группы': 'Sans groupe',
  'Новая группа': 'Nouveau groupe',
  'Группа': 'Groupe',
  'Например: A1, A2, Еда, Работа…': 'Par ex. : A1, A2, Nourriture, Travail…',
  'Группа создана. Колоду в неё можно перенести через меню ⋯ колоды.': 'Groupe créé. Déplace un paquet dedans via le menu ⋯ du paquet.',
  'Колоды при удалении группы не удаляются.': 'Supprimer un groupe ne supprime pas ses paquets.',
  'или новая: A1, A2…': 'ou un nouveau : A1, A2…',
  'Группа колоды': 'Groupe du paquet',
  '{q} из {d}': '{q} sur {d}',
  'Начать': 'Commencer',
  'все': 'tous',
  'микс': 'mixte',
  'Направление': 'Sens',
  'Слов из каждой колоды': 'Mots par paquet',
  'Срез по выбранным колодам. Приложение берёт из каждой колоды несколько слов: сначала те, что давно не проверялись и где были ошибки, так что за несколько экзаменов пройдёшь всё. На интервальное повторение не влияет.': 'Bilan sur les paquets choisis. L’appli prend quelques mots de chaque paquet : d’abord ceux qui n’ont pas été vérifiés depuis longtemps ou qui ont posé problème, pour tout couvrir en quelques examens. Sans effet sur la répétition espacée.',
  'Прервать экзамен?': 'Abandonner l’examen ?',
  'Результат не сохранится.': 'Le résultat ne sera pas enregistré.',
  'Прервать': 'Abandonner',
  'Пока нет экзаменов': 'Pas encore d’examen',
  'Пройди первый срез — здесь появятся результаты и слабые темы.': 'Passe un premier examen : les résultats et les points faibles apparaîtront ici.',
  'Динамика': 'Évolution',
  'Что повторять: колоды (последние 10 экзаменов)': 'À revoir : paquets (10 derniers examens)',
  'По группам': 'Par groupe',
  'Типы ошибок': 'Types d’erreurs',
  'Все экзамены': 'Tous les examens',
  '{c} из {n} верно': '{c} sur {n} justes',
  'По колодам': 'Par paquet',
  'Ошибки': 'Erreurs',
  'На повторение': 'À revoir',
  'Отправлено на повторение: {n}': 'Envoyé en révision : {n}',
  'Эти слова ещё не начаты — они и так в новых': 'Ces mots ne sont pas encore commencés : ils sont déjà dans les nouveaux',
  'Без ошибок. Bravo !': 'Aucune erreur. Bravo !',
  'Ещё экзамен': 'Nouvel examen',
  // корзина
  '«{name}» ({n}) переместится в корзину. Восстановить можно в Настройки → Корзина.': '« {name} » ({n}) sera mis à la corbeille. Tu pourras le restaurer dans Réglages → Corbeille.',
  'В корзину': 'À la corbeille',
  'Колода в корзине': 'Paquet mis à la corbeille',
  'Слово в корзине': 'Mot mis à la corbeille',
  'Корзина': 'Corbeille',
  'Удалённые колоды и слова лежат здесь вместе с прогрессом. Восстановить можно в любой момент; удаление из корзины — окончательное.': 'Les paquets et mots supprimés restent ici avec leur progression. Tu peux les restaurer à tout moment ; supprimer depuis la corbeille est définitif.',
  'Корзина пуста': 'La corbeille est vide',
  'из «{d}»': 'de « {d} »',
  'Восстановлено': 'Restauré',
  'Восстановить': 'Restaurer',
  'Удалить навсегда': 'Supprimer définitivement',
  'Удалить навсегда?': 'Supprimer définitivement ?',
  '«{n}» будет удалено без возможности восстановления.': '« {n} » sera supprimé sans possibilité de restauration.',
  'Очистить корзину?': 'Vider la corbeille ?',
  'Всё содержимое корзины ({n}) будет удалено без возможности восстановления.': 'Tout le contenu de la corbeille ({n}) sera supprimé définitivement.',
  'Очистить': 'Vider',
  'Корзина очищена': 'Corbeille vidée',
  'Очистить корзину': 'Vider la corbeille',
  'Подсказка': 'Indice',
  // заглушки
  'Управление глаголов': 'Rection des verbes', 'Устойчивые обороты по той же системе упражнений.': 'Expressions figées, avec le même système d’exercices.',
  'Глагол + предлог: penser à, avoir besoin de, manquer à…': 'Verbe + préposition : penser à, avoir besoin de, manquer à…',
  'Интерактивные схемы образования и употребления времён.': 'Schémas interactifs de formation et d’emploi des temps.',
  'Раздел в разработке.': 'Section en cours de développement.', 'Ошибка: {e}': 'Erreur : {e}',
};

export function t(key, vars) {
  let s = lang === 'fr' ? (FR[key] ?? key) : key;
  if (vars) s = s.replace(/\{(\w+)\}/g, (_, k) => (vars[k] ?? ''));
  return s;
}

/** Число + существительное в правильной форме для текущего языка. */
export function count(n, ru, fr) {
  if (lang === 'fr') return `${n} ${n > 1 ? fr[1] : fr[0]}`;
  const a = Math.abs(n) % 100, b = a % 10;
  const form = a > 10 && a < 20 ? ru[2] : b === 1 ? ru[0] : b > 1 && b < 5 ? ru[1] : ru[2];
  return `${n} ${form}`;
}
