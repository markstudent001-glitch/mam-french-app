// Глаголы. Хранятся только «опорные» формы, всё остальное выводит js/conj.js.
// Строка: инфинитив | перевод | présent или тип | participe | основа futur | subjonctif
//   тип: er, ir, re — правильные; иначе шесть форм présent через пробел.
//   ê в начале перевода — вспомогательный être. Пустые поля выводятся по правилу.
export const VERBS_SRC = `
être|быть|suis es est sommes êtes sont|été|ser|sois sois soit soyons soyez soient
avoir|иметь|ai as a avons avez ont|eu|aur|aie aies ait ayons ayez aient
aller|êидти, ехать|vais vas va allons allez vont|allé|ir|aill
faire|делать|fais fais fait faisons faites font|fait|fer|fass!
dire|говорить, сказать|dis dis dit disons dites disent|dit
pouvoir|мочь|peux peux peut pouvons pouvez peuvent|pu|pourr|puiss!
vouloir|хотеть|veux veux veut voulons voulez veulent|voulu|voudr|veuill
devoir|быть должным|dois dois doit devons devez doivent|dû|devr
savoir|знать, уметь|sais sais sait savons savez savent|su|saur|sach!
venir|êприходить|viens viens vient venons venez viennent|venu|viendr
prendre|брать|prends prends prend prenons prenez prennent|pris
mettre|класть, надевать|mets mets met mettons mettez mettent|mis
voir|видеть|vois vois voit voyons voyez voient|vu|verr
parler|говорить|er
aimer|любить|er
habiter|жить (где-то)|er
travailler|работать|er
regarder|смотреть|er
écouter|слушать|er
chercher|искать|er
trouver|находить|er
demander|просить, спрашивать|er
donner|давать|er
penser|думать|er
jouer|играть|er
aider|помогать|er
oublier|забывать|er
étudier|учиться, изучать|er
montrer|показывать|er
expliquer|объяснять|er
gagner|зарабатывать, выигрывать|er
passer|проводить (время)|er
téléphoner|звонить|er
rester|êоставаться|er
arriver|êприбывать|er
entrer|êвходить|er
rentrer|êвозвращаться (домой)|er
tomber|êпадать|er
monter|êподниматься|er
manger|есть|er
changer|менять|er
voyager|путешествовать|er
commencer|начинать|er
acheter|покупать|er
amener|приводить, привозить|er
appeler|звать, звонить|er
préférer|предпочитать|er
espérer|надеяться|er
payer|платить|er
essayer|пробовать, пытаться|er
envoyer|отправлять|er||enverr
finir|заканчивать|ir
choisir|выбирать|ir
réussir|преуспевать, суметь|ir
réfléchir|размышлять|ir
remplir|заполнять|ir
grandir|расти|ir
vendre|продавать|re
attendre|ждать|re
répondre|отвечать|re
perdre|терять|re
entendre|слышать|re
rendre|возвращать, отдавать|re
descendre|êспускаться|re
partir|êуезжать, уходить|pars pars part partons partez partent|parti
sortir|êвыходить|sors sors sort sortons sortez sortent|sorti
dormir|спать|dors dors dort dormons dormez dorment|dormi
servir|служить, подавать|sers sers sert servons servez servent|servi
sentir|чувствовать|sens sens sent sentons sentez sentent|senti
ouvrir|открывать|ouvre ouvres ouvre ouvrons ouvrez ouvrent|ouvert
offrir|дарить, предлагать|offre offres offre offrons offrez offrent|offert
croire|верить, считать|crois crois croit croyons croyez croient|cru
boire|пить|bois bois boit buvons buvez boivent|bu
lire|читать|lis lis lit lisons lisez lisent|lu
écrire|писать|écris écris écrit écrivons écrivez écrivent|écrit
vivre|жить|vis vis vit vivons vivez vivent|vécu
suivre|следовать|suis suis suit suivons suivez suivent|suivi
connaître|знать, быть знакомым|connais connais connaît connaissons connaissez connaissent|connu
conduire|водить (машину)|conduis conduis conduit conduisons conduisez conduisent|conduit
recevoir|получать|reçois reçois reçoit recevons recevez reçoivent|reçu|recevr
tenir|держать|tiens tiens tient tenons tenez tiennent|tenu|tiendr
devenir|êстановиться|deviens deviens devient devenons devenez deviennent|devenu|deviendr
revenir|êвозвращаться|reviens reviens revient revenons revenez reviennent|revenu|reviendr
apprendre|учить, узнавать|apprends apprends apprend apprenons apprenez apprennent|appris
comprendre|понимать|comprends comprends comprend comprenons comprenez comprennent|compris
permettre|позволять|permets permets permet permettons permettez permettent|permis
promettre|обещать|promets promets promet promettons promettez promettent|promis
se lever|вставать|er
se réveiller|просыпаться|er
s'appeler|зваться|er
s'installer|устраиваться, поселиться|er
s'occuper|заниматься, заботиться|er
se souvenir|помнить|souviens souviens souvient souvenons souvenez souviennent|souvenu|souviendr
`;
