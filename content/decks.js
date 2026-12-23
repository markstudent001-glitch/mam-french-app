// Встроенные колоды. @id|название|уровень|тип, дальше строки: французский|русский|пример|картинка|подтема
export const DECKS_SRC = `
@kitchen|Кухня|A1|words
la cuisine|кухня (комната)|La cuisine est petite mais très claire.||место
la fourchette|вилка|Je mange les pâtes avec une fourchette.|🍴|столовые приборы
le couteau|нож|Le couteau est à droite de l'assiette.|🔪|столовые приборы
la cuillère|ложка (столовая)|Il prend une cuillère pour manger la soupe.|🥄|столовые приборы
la cuillère à café|чайная ложка|Je mélange le sucre avec une cuillère à café.||столовые приборы
l'assiette|тарелка|Elle met le gâteau dans une assiette.|🍽️|посуда
le bol|миска, пиала|Le matin, je bois un bol de chocolat chaud.|🥣|посуда
le verre|стакан|Je voudrais un verre d'eau, s'il vous plaît.||посуда
la tasse|чашка|Une tasse de thé, ça te dit ?|☕|посуда
la casserole|кастрюля|L'eau chauffe dans la casserole.||посуда
la poêle|сковорода|Je fais une omelette dans la poêle.|🍳|посуда
la bouteille|бутылка|La bouteille de lait est dans le frigo.|🍾|предметы
la serviette|салфетка (за столом)|Prends une serviette, tu as de la sauce sur les doigts.||предметы
la nappe|скатерть|La nappe est blanche et rouge.||предметы
le plateau|поднос|Elle apporte les cafés sur un plateau.||предметы
le torchon|кухонное полотенце|Je sèche les verres avec un torchon.||предметы
la planche à découper|разделочная доска|Coupe les tomates sur la planche à découper.||предметы
la poubelle|мусорное ведро|Jette les épluchures à la poubelle.|🗑️|предметы
l'évier|раковина (на кухне)|Les assiettes sales sont dans l'évier.||предметы
le robinet|кран|Ferme le robinet, s'il te plaît.|🚰|предметы
le réfrigérateur; le frigo|холодильник|Le beurre est dans le réfrigérateur.||техника
le congélateur|морозилка|La glace est dans le congélateur.||техника
le four|духовка|Le poulet cuit dans le four.||техника
le micro-ondes|микроволновка|Je réchauffe la soupe au micro-ondes.||техника
la cuisinière|плита|Il y a deux casseroles sur la cuisinière.||техника
le lave-vaisselle|посудомоечная машина|Mets les verres dans le lave-vaisselle.||техника
la bouilloire|электрочайник|La bouilloire fait beaucoup de bruit.||техника
la cafetière|кофеварка|La cafetière est sur le plan de travail.||техника
le grille-pain|тостер|Le pain est dans le grille-pain.||техника
la table|стол|Nous déjeunons à la table de la cuisine.||мебель
la chaise|стул|Il y a quatre chaises autour de la table.|🪑|мебель
le tabouret|табурет|Le petit garçon monte sur le tabouret.||мебель
le placard|шкаф (кухонный)|Les tasses sont dans le placard.||мебель
le tiroir|выдвижной ящик|Les cuillères sont dans le tiroir.||мебель
l'étagère|полка|Le sel est sur l'étagère, à gauche.||мебель
le plan de travail|столешница|Je coupe les légumes sur le plan de travail.||мебель
@work|Работа и документы|A2|words
le stage|стажировка|Elle fait un stage dans une banque.
l'embauche|приём на работу|L'embauche est prévue en mars.
la réunion|собрание, совещание|La réunion commence à neuf heures.
le poste|должность, рабочее место|Il a trouvé un poste de comptable.
le contrat|договор, контракт|J'ai signé mon contrat hier.
le salaire|зарплата|Son salaire est bon.
le collègue|коллега|Mon collègue parle anglais.
l'entreprise|компания, предприятие|Cette entreprise vend des logiciels.
gagner|зарабатывать; выигрывать|Il gagne deux mille euros par mois.
licencier|увольнять|L'entreprise a licencié dix personnes.
à temps plein|на полный день|Je travaille à temps plein.
à temps partiel|на неполный день|Elle travaille à temps partiel.
le courrier|письмо, корреспонденция|Le courrier arrive le matin.
le formulaire|форма, бланк|Remplissez ce formulaire, s'il vous plaît.
remplir|заполнять|Il faut remplir ce document.
signer|подписывать|Vous devez signer ici.
vérifier|проверять|Je vérifie mon adresse.
confirmer|подтверждать|Pouvez-vous confirmer le rendez-vous ?
renvoyer|отправить обратно|Je dois renvoyer ce colis.
le rendez-vous|встреча, запись (на приём)|J'ai rendez-vous à la préfecture.|📅
le guichet|окошко, касса|Présentez-vous au guichet numéro trois.
la file d'attente|очередь|La file d'attente est longue.
la réclamation|претензия, жалоба|J'écris une réclamation au magasin.
la garantie|гарантия|La garantie est valable deux ans.
@city|Город и дорога|A1|words
la rue|улица|Cette rue est calme.
la gare|вокзал|Le train entre en gare.
l'arrêt|остановка|Je descends au prochain arrêt.|🚏
le billet|билет|J'achète un billet de train.|🎫
le vélo|велосипед|Je vais au travail à vélo.|🚲
la voiture|машина|Sa voiture est en panne.|🚗
l'avion|самолёт|L'avion part à midi.|✈️
le train|поезд|Le train est en retard.|🚆
le bus|автобус|Je prends le bus pour aller au centre.|🚌
le pont|мост|Il y a un pont sur la Garonne.|🌉
la place|площадь; место|La place de la mairie est au centre.
le quartier|район|J'aime mon quartier.
l'étage|этаж|J'habite au troisième étage.
la tour|башня, высотка|La tour a trente étages.|🗼
la clé|ключ|J'ai perdu ma clé.|🔑
le carrefour|перекрёсток|Tournez à gauche au carrefour.
le trottoir|тротуар|Il marche sur le trottoir.
tout droit|прямо|Continuez tout droit.
à droite|направо, справа|La poste est à droite.
à gauche|налево, слева|Tournez à gauche.
la foule|толпа|Il y a une foule devant le stade.
le passant|прохожий|Un passant m'a aidé.
se promener|гулять|Je me promène dans le parc.
partout|везде, повсюду|Il y a des vélos partout.
@food|Еда и магазин|A1|words
le pain|хлеб|J'achète du pain chaque matin.|🍞
le fromage|сыр|Ce fromage vient des Pyrénées.|🧀
le lait|молоко|Il n'y a plus de lait.|🥛
l'œuf|яйцо|Je voudrais un œuf.|🥚
la viande|мясо|Elle ne mange pas de viande.|🥩
le poisson|рыба|Le poisson est frais.|🐟
la pomme|яблоко|Cette pomme est verte.|🍏
la fraise|клубника|La fraise est mon fruit préféré.|🍓
le citron|лимон|Mets du citron dans le thé.|🍋
la carotte|морковь|Le lapin mange une carotte.|🥕
la pomme de terre|картофель|Une pomme de terre, s'il vous plaît.|🥔
l'oignon|лук|Je coupe un oignon.|🧅
le champignon|гриб|J'ai trouvé un champignon.|🍄
le beurre|масло (сливочное)|Je mets du beurre sur le pain.|🧈
le sel|соль|Il manque du sel.|🧂
le vin|вино|Ce vin est excellent.|🍷
la caisse|касса|Payez à la caisse.
le panier|корзина|Mon panier est plein.|🧺
cher|дорогой|C'est trop cher.
gratuit|бесплатный|L'entrée est gratuite.
la monnaie|мелочь, сдача|Vous avez de la monnaie ?
l'addition|счёт (в кафе)|L'addition, s'il vous plaît !
goûter|пробовать (еду)|Tu veux goûter ce gâteau ?
la livraison|доставка|La livraison est rapide.
@people|Люди и чувства|A2|words
fatigué|уставший|Je suis fatigué ce soir.
déçu|разочарованный|Il est déçu par le film.
surpris|удивлённый|Elle est surprise par ta réponse.
inquiet|обеспокоенный|Mon père est inquiet.
distrait|рассеянный|Excuse-moi, je suis distrait.
enchanté|очень приятно; в восторге|Enchanté de vous connaître !
passionnant|увлекательный|Ce livre est passionnant.
fier|гордый|Je suis fier de toi.
en colère|злой, в гневе|Ne sois pas en colère.
gentil|добрый, милый|Ton voisin est très gentil.
la naissance|рождение|Félicitations pour la naissance de votre fils !
élever|воспитывать|Ils élèvent trois enfants.
aîné|старший|C'est mon frère aîné.
le voisin|сосед|Mon voisin est sympathique.
l'enfance|детство|J'ai passé mon enfance à la mer.
rencontrer|встретить, познакомиться|J'ai rencontré Paul à Lyon.
se disputer|ссориться|Ils se disputent souvent.
rire|смеяться|Tu me fais rire.
pleurer|плакать|Le bébé pleure.
s'ennuyer|скучать (от безделья)|Tu vas t'ennuyer ici.
la santé|здоровье|Le sport est bon pour la santé.
malade|больной|Il est malade depuis lundi.
le médecin|врач|Je vais chez le médecin.
la douleur|боль|Je sens une douleur au dos.
@talk|Фразы: разговор|A1|phrases
s'il te plaît|пожалуйста (просьба, на ты)|Passe-moi le sel, s'il te plaît.
je vous en prie|пожалуйста, не за что (на вы)|Merci ! — Je vous en prie.
ça ne fait rien|ничего страшного|Tu es en retard, mais ça ne fait rien.
ça dépend|смотря как, зависит|Tu aimes le vin ? — Ça dépend.
tant pis|ну и ладно, тем хуже|Il ne vient pas ? Tant pis !
tant mieux|тем лучше|Tu vas mieux ? Tant mieux !
d'accord|хорошо, согласен|On se voit demain ? — D'accord.
bien sûr|конечно|Tu viens ? — Bien sûr !
ça marche|договорились|À huit heures ? — Ça marche !
j'en ai marre|мне надоело|J'en ai marre de la pluie.
ça vaut le coup|оно того стоит|Va à Foix, ça vaut le coup.
avoir l'air|выглядеть, казаться|Elle veut avoir l'air calme.
en fait|на самом деле|En fait, je ne suis pas français.
du coup|в итоге, поэтому (разг.)|Il pleut, du coup je reste ici.
tout de suite|сразу, сейчас же|J'arrive tout de suite.
de toute façon|в любом случае|De toute façon, c'est trop tard.
ça me plaît|мне это нравится|J'ai vu ton appartement, ça me plaît.
je n'en sais rien|понятия не имею|Où est-il ? — Je n'en sais rien.
volontiers|охотно, с удовольствием|Un café ? — Volontiers !
faire des travaux|делать ремонт|Les voisins veulent faire des travaux.
@letter|Фразы: письмо|A2|phrases
Madame, Monsieur|уважаемые дамы и господа (начало письма)|Madame, Monsieur, je vous écris au sujet de ma commande.
je vous écris au sujet de|я пишу вам по поводу|Je vous écris au sujet de ma cafetière.
suite à notre conversation|по итогам нашего разговора|Suite à notre conversation, je vous envoie le document.
malheureusement|к сожалению|Malheureusement, l'appareil ne fonctionne plus.
je n'ai reçu aucune réponse|я не получил никакого ответа|Depuis trois semaines, je n'ai reçu aucune réponse.
je vous rappelle que|напоминаю вам, что|Je vous rappelle que la garantie est valable.
je vous demande de|прошу вас|Je vous demande de résoudre ce problème.
pourriez-vous|не могли бы вы|Pourriez-vous me répondre rapidement ?
de votre part|с вашей стороны|J'attends une réponse de votre part.
vous trouverez ci-joint|во вложении вы найдёте|Vous trouverez ci-joint la facture.
dans l'attente de votre réponse|в ожидании вашего ответа|Dans l'attente de votre réponse, je reste disponible.
merci par avance|заранее спасибо|Merci par avance pour votre aide.
cordialement|с уважением|Cordialement, Paul Martin
je te remercie pour|благодарю тебя за|Je te remercie pour ton invitation.
je suis désolé, mais|мне жаль, но|Je suis désolé, mais je ne peux pas venir.
à bientôt|до скорого|Je t'embrasse, à bientôt !
@time|Время и частота|A2|words
bientôt|скоро|Les vacances arrivent bientôt.
déjà|уже|Il est déjà parti.
encore|ещё; снова|Tu dors encore ?
toujours|всегда; всё ещё|Il est toujours en retard.
souvent|часто|Je vais souvent à la montagne.
parfois|иногда|Parfois, je travaille le samedi.
rarement|редко|Il mange rarement au restaurant.
actuellement|в настоящее время|Actuellement, je cherche un appartement.
depuis peu|недавно (и сейчас)|J'habite ici depuis peu.
dès que|как только|Appelle-moi dès que tu arrives.
la veille|накануне|La veille, il était malade.
le lendemain|на следующий день|Le lendemain, il est parti.
tôt|рано|Je me lève tôt.
tard|поздно|Il est trop tard.
autrefois|когда-то, раньше|Autrefois, il y avait une usine ici.
tout à coup|вдруг|Tout à coup, il a commencé à pleuvoir.
en même temps|одновременно|Ils sont arrivés en même temps.
même|даже; тот же самый|Même mon père aime ce film.
`;
export const DECKS = [];
for (const line of DECKS_SRC.trim().split('\n')) {
  if (line[0] === '@') {
    const [id, name, level, kind] = line.slice(1).split('|');
    DECKS.push({ id: 'b-' + id, name, level, kind, words: [] });
  } else {
    const [fr, ru, example, img = '', notes = ''] = line.split('|');
    DECKS[DECKS.length - 1].words.push({ fr, ru, example, img, notes });
  }
}

/** Род слов, где артикль l' его прячет. */
export const GENDER = {
  "l'assiette": 'f', "l'évier": 'm', "l'étagère": 'f', "l'embauche": 'f', "l'entreprise": 'f', "l'arrêt": 'm',
  "l'avion": 'm', "l'étage": 'm', "l'œuf": 'm', "l'oignon": 'm', "l'addition": 'f', "l'enfance": 'f',
};
