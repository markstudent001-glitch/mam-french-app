// Язык интерфейса. Ключ — русская строка. Конспект остаётся на русском.
let lang = 'ru';
try { lang = localStorage.getItem('next.lang') || 'ru'; } catch { /* хранилище недоступно */ }
export const getLang = () => lang;
export function setLang(l) { lang = l; try { localStorage.setItem('next.lang', l); } catch { /* */ } }
export const FR = {
  'Сегодня': 'Aujourd’hui', 'Схема': 'Schéma', 'Словарь': 'Lexique', 'Прогресс': 'Progrès', 'Настройки': 'Réglages',
  'Глагол': 'Verbe', 'Имя': 'Nom', 'Фраза': 'Phrase', 'Повторить': 'À revoir', 'Новое': 'Nouveau', 'Начать': 'Commencer', 'Ещё новое': 'Encore du nouveau',
  'На сегодня всё': 'C’est tout pour aujourd’hui', 'Следующее правило': 'Règle suivante', 'Слабое место': 'Point faible', 'верно {n} %': '{n} % juste',
  'Что ты уже знаешь?': 'Que sais-tu déjà ?', 'Отмечу это на схеме, чтобы не начинать с нуля.': 'Je le marquerai sur le schéma pour ne pas repartir de zéro.',
  'Начинаю с нуля': 'Je débute', 'Знаю A1': 'Je connais le A1', 'Знаю A1 и A2': 'Je connais le A1 et le A2',
  'Каждое правило выведено из того, что над ним.': 'Chaque règle découle de celle au-dessus.',
  'Как образуется': 'Formation', 'Вывести форму': 'Construire une forme', 'Примеры': 'Exemples', 'Где ошибаются': 'Pièges', 'Опирается на': 'S’appuie sur', 'Открывает': 'Ouvre',
  'Тренировать': 'S’entraîner', 'Уже знаю': 'Je connais déjà', 'Отмечено как известное': 'Marqué comme connu',
  'Списком': 'En liste', 'Деревом': 'En arbre', 'Нужно ещё': 'Il faut aussi', 'Пригодится в': 'Sert pour', 'Закрыть': 'Fermer', 'выучено': 'acquis', 'в работе': 'en cours', 'можно учить': 'disponible', 'пока рано': 'trop tôt',
  'Колоды': 'Paquets', 'Глаголы': 'Verbes', 'Управление': 'Prépositions', 'Слово, перевод или форма глагола': 'Mot, traduction ou forme verbale', 'Ничего не найдено': 'Aucun résultat',
  'Все': 'Tous', 'Колода': 'Paquet', 'Новая колода': 'Nouveau paquet', 'Название': 'Nom', 'Группа (A1, A2, работа…)': 'Groupe (A1, A2, travail…)',
  'Учить каждый день': 'Apprendre chaque jour', 'Перевод': 'Traduction', 'Контекст': 'Contexte', 'Образы': 'Images', 'На слух': 'À l’oreille', 'Слово': 'Mot', 'Найти в колоде': 'Chercher',
  'Пока пусто. Добавь первое слово.': 'Vide. Ajoute un premier mot.', 'Для этого режима нет подходящих слов': 'Aucun mot pour ce mode',
  'Изменить': 'Modifier', 'Импорт': 'Importer', 'Удалить': 'Supprimer', 'В корзине': 'Dans la corbeille', 'Новое слово': 'Nouveau mot',
  'Французский, существительные с артиклем': 'Français, noms avec article', 'Русский, варианты через запятую': 'Russe, variantes séparées par des virgules', 'Пример, в котором есть это слово': 'Exemple contenant ce mot',
  'Заметка': 'Note', 'Картинка (эмодзи)': 'Image (émoji)', 'Род': 'Genre', 'мужской': 'masculin', 'женский': 'féminin', 'Нужны французский и русский': 'Il faut le français et le russe',
  'Отмена': 'Annuler', 'Сохранить': 'Enregistrer', 'Сохранить и ещё': 'Enregistrer et continuer',
  'без предлога': 'sans préposition', 'Проверить': 'Vérifier', 'Не знаю': 'Je ne sais pas', 'Дальше': 'Suivant', 'Засчитать': 'Compter juste', 'Подсказка': 'Indice', 'Выйти': 'Quitter',
  'Верно': 'Juste', 'Ошибка в диакритике': 'Erreur d’accent', 'Опечатка': 'Faute de frappe', 'Неверно': 'Faux', 'Правильный ответ': 'Bonne réponse', 'Правило': 'Règle', 'Послушать': 'Écouter',
  'верно': 'juste', 'Вернуться к тренировке': 'Reprendre l’exercice', 'Готово': 'Terminé', 'Ошибки': 'Erreurs', 'Без ошибок': 'Sans faute', 'Повторить ошибки': 'Refaire les erreurs', 'Продолжить': 'Continuer',
  'Экзамен': 'Examen', 'История': 'Historique', 'Слабые места': 'Points faibles', 'Типы ошибок за 30 дней': 'Types d’erreurs sur 30 jours', 'Появятся после первых тренировок.': 'Ils apparaîtront après les premiers exercices.',
  'Заданий из каждого раздела': 'Questions par section', 'Правила': 'Règles', 'Выбери хотя бы один раздел': 'Choisis au moins une section', 'Начать: {n}': 'Commencer : {n}', 'Экзаменов ещё не было': 'Pas encore d’examen',
  'Прервать экзамен?': 'Abandonner l’examen ?', 'Результат не сохранится.': 'Le résultat ne sera pas enregistré.', 'Прервать': 'Abandonner', 'Ошибки в план на сегодня': 'Erreurs au programme du jour', 'Добавлено в план': 'Ajouté au programme', 'По разделам': 'Par section',
  'Язык интерфейса': 'Langue', 'Нового в день': 'Nouveautés par jour', 'Заданий за раз': 'Questions par séance', 'Синхронизация': 'Synchronisation', 'Подключить': 'Connecter', 'Отключить': 'Déconnecter', 'Синхронизировать': 'Synchroniser',
  'Владелец': 'Propriétaire', 'Репозиторий с данными': 'Dépôt de données', 'Токен': 'Jeton', 'Подключено': 'Connecté', 'Корзина': 'Corbeille', 'Корзина пуста': 'La corbeille est vide', 'Восстановить': 'Restaurer', 'Удалить навсегда?': 'Supprimer définitivement ?', 'Восстановить будет нельзя.': 'Impossible de restaurer ensuite.',
  'Экспорт': 'Exporter', 'Данные': 'Données', 'Стереть всё': 'Tout effacer', 'Стереть все данные на этом устройстве?': 'Effacer toutes les données de cet appareil ?', 'Файл': 'Fichier', 'Файл или текст: Anki, Quizlet, CSV, бэкап приложения': 'Fichier ou texte : Anki, Quizlet, CSV, sauvegarde', 'Не удалось прочитать файл': 'Lecture impossible', 'Добавлено слов: {n}': 'Mots ajoutés : {n}',
  'Доступна новая версия': 'Nouvelle version', 'Обновить': 'Mettre à jour', 'синхронизировано': 'synchronisé', 'синхронизирую…': 'synchronisation…', 'нет сети': 'hors ligne', 'ошибка': 'erreur', 'выключена': 'désactivée', 'Ещё': 'Plus',
};
export function t(key, vars) {
  let s = lang === 'fr' ? FR[key] ?? key : key;
  if (vars) s = s.replace(/\{(\w+)\}/g, (_, k) => vars[k] ?? '');
  return s;
}
