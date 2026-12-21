/* Olympien — langage naturel : aliments, nombres dits à l'oral, mesures usuelles, sports.
   Dépend de la logique existante (DB, PORTIONS, MET, S). Doit être chargé avant np7-ui.js. */
(function(){
'use strict';

/* ================= normalisation ================= */
function prep(t){
  let s=String(t==null?'':t).toLowerCase().replace(/œ/g,'oe').replace(/æ/g,'ae').normalize('NFD').replace(/[\u0300-\u036f]/g,'');
  s=s.replace(/(\d)[,.](\d)/g,'$1.$2').replace(/\d+(?:\.\d+)?\s*(?:%|pour cent)/g,' ').replace(/[,;\n]+/g,' | ');
  s=s.replace(/[’'`´]/g,' ').replace(/-/g,' ').replace(/[^a-z0-9. |]+/g,' ');
  s=s.replace(/(^|[^0-9])\.|\.(?![0-9])/g,'$1 ').replace(/\s+/g,' ').trim();
  return s;
}
window.np7Prep=prep;
// utilisée par la recherche Ciqual et l'estimation de restaurants (n'était définie nulle part)
window.day=function(){return foods()};
window.fmt=function(n){return (Math.round((+n||0)*10)/10).toLocaleString('fr-FR')};
window.normalize=function(s){return String(s==null?'':s).toLowerCase().replace(/œ/g,'oe').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]+/g,' ').trim()};

/* ---- nombres écrits en toutes lettres (dictée vocale) : « cent cinquante » → 150 ---- */
const NUM={zero:0,deux:2,trois:3,quatre:4,cinq:5,six:6,sept:7,huit:8,neuf:9,dix:10,onze:11,douze:12,treize:13,quatorze:14,quinze:15,seize:16,vingt:20,vingts:20,trente:30,quarante:40,cinquante:50,soixante:60};
function frNumbers(s){
  const w=s.split(' ');const out=[];let run=null;
  const flush=()=>{if(run){out.push(String(run.total+run.cur));run=null}};
  for(let i=0;i<w.length;i++){
    const t=w[i];
    if(/^\d/.test(t)){flush();out.push(t);continue}
    const next=w[i+1];
    if(t in NUM){
      if(!run)run={total:0,cur:0,last:''};
      if((t==='vingt'||t==='vingts')&&run.last==='quatre'&&run.cur===4)run.cur=80;else run.cur+=NUM[t];
      run.last=t;continue;
    }
    if(run&&(t==='un'||t==='une')){run.cur+=1;run.last=t;continue}
    if(run&&t==='et'&&(next==='un'||next==='une'||next==='onze')){continue}
    if(t==='cent'||t==='cents'){if(!run)run={total:0,cur:0,last:''};run.cur=(run.cur||1)*100;run.last=t;continue}
    if(t==='mille'){if(!run)run={total:0,cur:0,last:''};run.total+=(run.cur||1)*1000;run.cur=0;run.last=t;continue}
    flush();out.push(t);
  }
  flush();return out.join(' ');
}
window.np7FrNumbers=frNumbers;

function normUnits(s){
  return s
   .replace(/\bdemi kilo(?:gramme)?s?\b/g,'500 g').replace(/\bdemi litre\b/g,'500 ml')
   .replace(/\b(?:un|une) (?:kilo|kilos|kilogramme|kilogrammes)\b/g,'1 kg').replace(/\b(?:un|une) litre\b/g,'1 l')
   .replace(/(\d)\s*(?:grammes?|grs?|gram)\b/g,'$1 g').replace(/(\d)\s*(?:kilos?|kilogrammes?)\b/g,'$1 kg')
   .replace(/(\d)\s*(?:millilitres?)\b/g,'$1 ml').replace(/(\d)\s*(?:centilitres?)\b/g,'$1 cl')
   .replace(/(\d)\s*(?:decilitres?)\b/g,'$1 dl').replace(/(\d)\s*(?:litres?)\b/g,'$1 l')
   .replace(/(\d+(?:\.\d+)?) (kg|l) et demie?\b/g,(m,a,u)=>(+a+.5)+' '+u);
}
const FILLER=/\b(?:je viens de|j ai|je vais|ajoute|ajouter|rajoute|rajouter|note|noter|enregistre|mange|manger|mangee|mangees|pris|prendre|bu|boire|bois|au petit dejeuner|petit dejeuner|au dejeuner|dejeuner|au diner|diner|au gouter|gouter|comme collation|en collation|collation|ce matin|ce midi|ce soir|hier soir|hier|aujourd hui|environ|a peu pres|presque|un peu de|un peu d|quelques|beaucoup de|avec|dans mon repas|mon repas|repas)\b/g;

/* ================= liste d'aliments courants (pour 100 g, tel que consommé) =================
   alias;alias | nom affiché | kcal | prot | gluc | lip | poids d'une pièce (g, facultatif)            */
const COMMON=`
couscous royal;couscous complet;couscous viande|Couscous complet (viande, légumes, semoule)|130|7|16|4|450
tajine de poulet;tajine poulet;tajine|Tajine de poulet|110|10|7|5|400
tajine d agneau|Tajine d'agneau|150|11|8|8|400
pot au feu|Pot-au-feu|90|9|5|3.5|450
blanquette de veau;blanquette|Blanquette de veau|130|11|5|7|350
boeuf bourguignon;bourguignon|Bœuf bourguignon|140|14|4|7|350
coq au vin|Coq au vin|140|13|3|8|350
choucroute;choucroute garnie|Choucroute garnie|140|9|5|9|450
raclette plat;raclette complete|Raclette (fromage, charcuterie, pommes de terre)|250|13|13|16|450
tartiflette|Tartiflette|200|8|12|13|400
fondue savoyarde;fondue au fromage|Fondue savoyarde|270|15|3|22|250
gratin de pates;gratin de macaronis|Gratin de pâtes|170|7|20|7|350
gratin de legumes|Gratin de légumes|90|3|8|5|300
croque monsieur|Croque-monsieur|260|13|22|13|160
steak frites;steak-frites|Steak frites|200|13|17|9|400
moules frites;moules marinieres|Moules frites|160|9|17|6|500
poulet frites|Poulet frites|190|14|16|8|450
poulet curry;curry de poulet|Poulet au curry (sauce)|130|11|5|7|300
poulet basquaise|Poulet basquaise|110|12|4|5|350
poulet roti pommes de terre|Poulet rôti et pommes de terre|140|13|10|6|400
chili sin carne|Chili sin carne|100|5|14|2.5|350
dal;daal;dahl|Dal de lentilles|110|6|16|3|300
poulet tikka masala;tikka masala|Poulet tikka masala|150|12|6|9|350
butter chicken|Butter chicken|160|11|6|10|350
naan;naans|Naan|290|9|50|5|90
samoussa;samossa;samoussas|Samoussa|260|6|28|14|60
bo bun|Bo bun|140|8|18|4|450
pad thai|Pad thaï|170|8|24|5|400
riz sauce soja;riz saute|Riz sauté|160|4|26|4|300
nouilles sautees|Nouilles sautées|160|5|25|5|300
ramen;ramens|Ramen|110|6|13|3.5|550
pho;soupe pho|Pho (soupe vietnamienne)|60|5|8|1|550
soupe miso;miso|Soupe miso|30|2|3|1|250
gyoza;gyozas;raviolis japonais|Gyoza|200|8|24|8|25
nems poulet;nem poulet;rouleau de printemps;rouleaux de printemps|Nem / rouleau de printemps|210|7|26|9|60
beignets de crevettes|Beignets de crevettes|240|9|25|12|60
poulet general tao;poulet aigre doux;porc aigre doux|Poulet aigre-doux|190|10|22|7|300
canard laque|Canard laqué|240|18|8|15|150
chawarma;shawarma|Shawarma|230|12|22|10|300
falafel;falafels|Falafels|330|13|32|18|20
assiette de falafels|Assiette de falafels (houmous, crudités)|220|8|22|11|350
taboule;taboulé|Taboulé|140|3|20|5|200
salade de pates|Salade de pâtes|150|4|19|6.5|250
salade de riz|Salade de riz|140|4|20|5|250
salade nicoise;nicoise|Salade niçoise|110|7|5|7|350
salade caesar;caesar salad;salade cesar|Salade César|170|10|8|11|350
salade chevre chaud|Salade de chèvre chaud|180|8|11|11|300
salade de chevre chaud|Salade de chèvre chaud|180|8|11|11|300
salade de tomates mozzarella;tomate mozzarella|Tomates mozzarella|140|7|3|11|200
salade composee|Salade composée|120|6|8|7|350
carpaccio de boeuf;carpaccio|Carpaccio de bœuf|120|18|1|5|120
tartare de boeuf;tartare|Tartare de bœuf|190|18|2|12|180
saucisse lentilles|Saucisse-lentilles|150|9|11|8|400
petit sale aux lentilles|Petit salé aux lentilles|160|10|12|8|400
pizza 4 fromages;pizza quatre fromages|Pizza 4 fromages|270|12|28|12|350
pizza calzone;calzone|Calzone|240|11|27|9|350
pizza pepperoni;pizza chorizo|Pizza pepperoni|280|12|28|13|350
pizza napolitaine|Pizza napolitaine|240|10|30|9|350
pizza orientale;pizza merguez|Pizza orientale|270|11|28|12|350
pizza regina|Pizza reine|235|11|27|9|350
pates a la carbonara;carbonara|Pâtes carbonara|190|8|22|8|350
pates bolognaise;spaghetti bolognaise;spaghettis bolognaise;pates a la bolognaise|Pâtes bolognaise|150|7|19|5|400
pates au pesto|Pâtes au pesto|190|6|24|8|300
pates au saumon|Pâtes au saumon (crème)|180|8|20|8|350
pates au thon;pates thon tomate|Pâtes au thon et tomate|140|8|20|3|350
pates 4 fromages;pates quatre fromages|Pâtes 4 fromages|210|9|21|10|350
mac and cheese;mac n cheese|Mac and cheese|200|8|22|9|300
risotto|Risotto|150|4|23|4.5|350
risotto aux champignons|Risotto aux champignons|150|4|22|5|350
lasagnes bolognaise;lasagne bolognaise;lasagnes;lasagne|Lasagnes bolognaise|150|8|14|7|400
cannelloni;cannellonis|Cannelloni|140|7|13|6|350
ravioli;raviolis;ravioli en boite|Ravioli sauce tomate|95|4|14|2.5|300
paella;paella valencienne|Paella|150|8|18|5|400
burrito;burritos|Burrito|200|9|25|7|300
quesadilla;quesadillas|Quesadilla|260|12|25|13|200
fajitas;fajita|Fajitas|180|11|19|6|250
nachos|Nachos (fromage, sauce)|330|7|35|18|150
tacos mexicain;taco mexicain|Taco mexicain|210|9|20|10|90
tacos francais;tacos 1 viande;tacos 2 viandes;tacos 3 viandes;french tacos|Tacos français|230|11|24|10|400
double cheese;mcdo;big mac;bigmac|Burger fast-food (type Big Mac)|250|13|20|13|215
cheeseburger fast food|Cheeseburger fast-food|260|13|28|10|120
mcnuggets;nuggets mcdo|Nuggets (fast-food)|250|15|15|15|17
wings;chicken wings;ailes de poulet|Wings de poulet|240|20|6|15|35
poulet frit;poulet kfc;fried chicken|Poulet frit|260|18|11|16|120
hot dog;hotdog;hot-dog|Hot-dog|250|10|21|14|150
panini;paninis|Panini jambon fromage|270|13|28|12|250
sandwich poulet crudites;sandwich poulet|Sandwich poulet crudités|210|11|24|7|230
sandwich thon;sandwich au thon|Sandwich thon mayonnaise|230|10|24|10|220
sandwich club;club sandwich|Club sandwich|230|11|22|11|250
sandwich americain;americain|Sandwich américain (steak, frites)|250|10|27|11|350
croissant jambon fromage|Croissant jambon fromage|280|12|22|16|140
pain au chocolat;pains au chocolat|Pain au chocolat|420|8|45|23|70
pain aux raisins|Pain aux raisins|330|6|50|12|100
chausson aux pommes|Chausson aux pommes|330|4|40|17|100
eclair;eclair au chocolat|Éclair au chocolat|260|6|30|13|100
tarte tatin|Tarte Tatin|240|2|34|11|130
tarte au citron;tarte citron meringuee|Tarte au citron|270|4|38|11|130
paris brest|Paris-Brest|350|7|30|23|120
tiramisu|Tiramisu|280|5|28|16|120
cheesecake|Cheesecake|320|6|26|22|120
fondant au chocolat;moelleux au chocolat|Fondant au chocolat|400|6|42|23|100
creme brulee|Crème brûlée|290|4|22|21|120
profiteroles|Profiteroles|300|5|27|19|130
crepe sucre;crepe au sucre|Crêpe au sucre|230|6|36|7|80
crepe nutella|Crêpe au Nutella|340|6|45|15|110
crepe jambon fromage;galette complete|Galette complète (jambon, œuf, fromage)|190|11|17|8|250
galette saucisse|Galette-saucisse|230|11|20|11|230
omelette nature;omelette|Omelette nature|170|11|1|14|120
omelette fromage|Omelette au fromage|220|14|1|18|140
oeufs brouilles|Œufs brouillés|165|10|2|13|120
oeufs au plat|Œufs au plat|190|13|1|15|100
oeuf poche|Œuf poché|145|12|1|10|60
avocado toast;tartine avocat|Toast à l'avocat|190|4|18|11|130
porridge|Porridge (flocons d'avoine au lait)|90|3.5|14|2|300
overnight oats|Overnight oats|120|5|17|3.5|250
bowl de yaourt granola;yaourt granola|Yaourt et granola|140|5|20|4|200
acai bowl|Açaï bowl|140|2|22|5|350
poke bowl;pokebowl;poke|Poké bowl|140|8|19|4|450
buddha bowl;bowl vegetarien|Buddha bowl|130|5|17|5|450
soupe de poisson|Soupe de poisson|50|4|4|2|300
soupe de poireaux pommes de terre|Soupe poireaux-pommes de terre|50|1.2|8|1.3|300
soupe a l oignon;soupe oignon gratinee|Soupe à l'oignon gratinée|80|4|8|3.5|300
gaspacho|Gaspacho|40|1|5|2|250
salade de fruits|Salade de fruits|60|0.7|14|0.2|200
fruits de mer;plateau de fruits de mer|Plateau de fruits de mer|85|13|3|2|400
huitres;huitre|Huîtres|70|9|4|2|12
sushi saumon;sushis saumon|Sushi saumon (nigiri)|150|7|27|1.5|30
california rolls;california roll|California roll|150|4|27|3|30
sashimi;sashimis;sashimi saumon|Sashimi de saumon|140|20|0|6.5|20
plateau de sushis;plateau sushi;plateau de sushi;plateau sushis|Plateau de sushis (assortiment)|150|6|25|2.5|300
donuts;donut|Donut|420|5|50|22|60
barbe a papa|Barbe à papa|390|0|100|0|40
churros|Churros|400|5|45|22|30
glace boule;boule de glace|Glace (boule)|200|3.5|23|10|50
cornet de glace;cornet glace|Cornet de glace (2 boules)|200|3.5|24|10|120
milkshake|Milkshake|110|3|18|3|400
chocolat chaud|Chocolat chaud|85|3|12|3|250
cappuccino|Cappuccino|40|2.2|3.5|2|180
latte;cafe au lait;cafe creme|Café au lait|40|2|3.5|2|250
mojito|Mojito|90|0|11|0|250
spritz|Spritz|90|0|9|0|200
cocktail|Cocktail alcoolisé|130|0|12|0|200
whisky;vodka;rhum;gin|Alcool fort|230|0|0|0|40
aperitif;apero|Apéritif (chips, cacahuètes)|520|10|40|35|60
planche apero;planche charcuterie fromage|Planche charcuterie-fromage|350|18|2|30|200
riz complet;riz brun|Riz complet cuit|123|2.7|25.6|1
riz basmati;riz thai;riz long;riz blanc|Riz cuit|130|2.7|28.2|0.3
semoule;couscous;graines de couscous|Semoule cuite|112|3.8|23|0.2
boulgour;boulghour|Boulgour cuit|83|3.1|18.6|0.2
quinoa|Quinoa cuit|120|4.4|21.3|1.9
lentilles;lentille;lentilles vertes;lentilles corail|Lentilles cuites|116|9|20|0.4
pois chiches;pois chiche|Pois chiches cuits|164|8.9|27.4|2.6
haricots rouges;haricot rouge|Haricots rouges cuits|127|8.7|22.8|0.5
haricots blancs;haricot blanc;flageolets;flageolet|Haricots blancs cuits|139|9.7|25|0.5
pates completes;pate complete|Pâtes complètes cuites|124|5.3|25|0.5
spaghetti;spaghettis;tagliatelles;tagliatelle;penne;fusilli;macaroni;macaronis;coquillettes;coquillette;farfalle;rigatoni|Pâtes cuites|158|5.8|30.9|0.9
nouilles;nouille;nouilles chinoises;vermicelles|Nouilles cuites|138|4.5|25|2.1
gnocchis;gnocchi|Gnocchis|170|4|35|1
pommes de terre;pomme de terre;patates;patate|Pomme de terre cuite|86|1.8|19|0.1|150
puree;puree de pommes de terre|Purée de pommes de terre|90|2|15|2.5
frites;frite;frites de patate|Frites|312|3.8|41|15
patate douce;patates douces|Patate douce cuite|90|2|20.7|0.2|150
mais;mais doux;epi de mais|Maïs|96|3.4|21|1.5
muesli;granola|Muesli|370|9|66|6
corn flakes;cereales;cereales petit dejeuner;special k;chocapic|Céréales petit-déjeuner|378|7|84|0.9
pain complet;pain aux cereales;pain de campagne;pain complet tranche|Pain complet|247|9|41|3.4|30
baguette;baguettes;demi baguette|Baguette|270|9|55|1|250
pain de mie;toast;toasts|Pain de mie|265|8|49|3.5|25
biscotte;biscottes|Biscotte|400|11|72|6|9
tortilla;tortillas;wrap;wraps;galette de ble|Wrap / tortilla|300|8|50|7|60
pizza;pizzas;pizza margherita;pizza reine|Pizza|250|11|33|8|
croissant;croissants|Croissant|406|8|45|21|60
brioche;brioches|Brioche|380|8|50|17|50
crepe;crepes|Crêpe|200|6|28|7|60
gaufre;gaufres|Gaufre|320|6|40|15|75
pancake;pancakes|Pancake|230|6|32|9|50
boeuf;viande rouge;entrecote;rumsteck;bavette;rosbif;viande de boeuf;boeuf cuit|Bœuf cuit|250|26|0|16
steak hache;steaks haches;viande hachee|Steak haché|250|26|0|17|125
jambon blanc;jambon cuit;jambon de paris|Jambon blanc|115|20|0.5|3|35
jambon cru;jambon de bayonne;jambon sec;prosciutto;jambon de pays|Jambon cru|220|26|0.3|12|20
lardons;lardon;bacon;poitrine fumee|Lardons|300|18|0.5|25
saucisse;saucisses;knacki;knackis;chipolata;chipolatas;saucisse de toulouse|Saucisse|300|13|2|27|50
saucisson;saucisson sec;rosette|Saucisson sec|400|25|2|32|5
merguez|Merguez|290|15|1|25|50
porc;filet mignon;cote de porc;roti de porc;escalope de porc|Porc cuit|190|27|0|8.5
veau;escalope de veau;roti de veau|Veau cuit|150|28|0|4
agneau;gigot;gigot d agneau;cotelettes d agneau|Agneau cuit|250|25|0|17
canard;magret;magret de canard;confit de canard|Canard cuit|200|24|0|11
lapin|Lapin cuit|160|25|0|6.5
nuggets;nugget;nuggets de poulet|Nuggets de poulet|250|15|16|14|18
cuisse de poulet;cuisses de poulet;pilon;pilons;pilon de poulet|Cuisse de poulet cuite|210|26|0|12|120
poulet roti|Poulet rôti|190|27|0|9
thon;thon en boite;thon naturel;thon au naturel;thon en conserve|Thon au naturel|110|25|0|1
saumon fume|Saumon fumé|180|22|0|10|30
cabillaud;colin;merlu;lieu;poisson blanc;dorade;bar;sole|Poisson blanc cuit|105|23|0|1
truite|Truite cuite|150|22|0|7
sardine;sardines;sardines a l huile|Sardines en conserve|210|25|0|12
maquereau;maquereaux|Maquereau|240|22|0|17
crevette;crevettes;gambas|Crevettes cuites|99|21|0.2|1.1
surimi;batonnets de surimi|Surimi|100|8.5|9|1|15
moules;moule|Moules cuites|172|24|7|4.5
poisson pane;poissons panes;fish and chips|Poisson pané|230|12|20|11
blanc d oeuf;blancs d oeufs;blanc d oeufs|Blanc d'œuf|52|11|0.7|0.2|33
tofu|Tofu|130|14|2|7.5
tempeh|Tempeh|190|19|9|11
seitan|Seitan|120|24|4|2
steak vegetal;steaks vegetaux;steak de soja|Steak végétal|200|18|10|9|100
proteine;proteines;shaker;shaker de proteine;proteine en poudre;proteines en poudre;poudre de proteine|Protéine en poudre|400|80|8|6|30
lait entier|Lait entier|64|3.3|4.7|3.6
lait ecreme;lait demi ecreme|Lait écrémé|35|3.4|5|0.1
lait d amande|Lait d'amande|20|0.5|2.5|1.1
lait de soja|Lait de soja|40|3.3|2.5|1.8
lait d avoine|Lait d'avoine|45|1|7|1.5
yaourt grec;yaourt a la grecque|Yaourt grec|115|5.5|4.5|8|125
yaourt aux fruits;yaourt sucre;yaourt vanille|Yaourt aux fruits|90|3.5|14|2|125
yaourt nature;yaourts nature;yaourts;yaourt;yogourt;yogurt|Yaourt nature|50|4|4.5|1.5|125
skyr|Skyr|63|11|4|0.2|150
fromage blanc;faisselle|Fromage blanc|75|7|4|3
petit suisse;petits suisses|Petit-suisse|115|9|3.5|7.5|60
emmental;gruyere;comte;cantal;edam;gouda;fromage rape;fromage a pate dure;mimolette;tomme|Fromage à pâte dure|390|28|1|30|25
mozzarella|Mozzarella|250|18|1.5|19|125
parmesan;grana padano|Parmesan|400|36|0|28
camembert;coulommiers|Camembert|275|19|0.5|22
brie|Brie|330|20|0.5|27
chevre;fromage de chevre;buche de chevre;chevre frais|Fromage de chèvre|270|18|1|21
feta|Feta|265|14|4|21
raclette;fromage a raclette|Fromage à raclette|330|22|0.5|26
creme fraiche;creme;creme epaisse|Crème fraîche|300|2.3|3|30
creme legere;creme fraiche legere|Crème légère|160|3|4|15
beurre|Beurre|740|0.6|0.7|82|10
margarine|Margarine|720|0.2|0.7|80|10
glace;glaces;creme glacee|Glace|200|3.5|24|10
orange;oranges|Orange|47|0.9|11.8|0.1|130
clementine;clementines|Clémentine|47|0.9|12|0.2|60
mandarine;mandarines|Mandarine|53|0.8|13|0.3|70
poire;poires|Poire|57|0.4|15|0.1|170
fraise;fraises|Fraises|33|0.7|7.7|0.3|15
framboise;framboises|Framboises|52|1.2|12|0.7
myrtille;myrtilles|Myrtilles|57|0.7|14.5|0.3
raisin;raisins|Raisin|69|0.7|18|0.2
cerise;cerises|Cerises|63|1|16|0.2|8
peche;peches;nectarine;nectarines|Pêche|39|0.9|9.5|0.3|150
abricot;abricots|Abricot|48|1.4|11|0.4|45
prune;prunes;pruneaux|Prune|46|0.7|11|0.3|35
kiwi;kiwis|Kiwi|61|1.1|14.7|0.5|75
ananas|Ananas|50|0.5|13|0.1
mangue;mangues|Mangue|60|0.8|15|0.4|200
melon|Melon|34|0.8|8|0.2
pasteque|Pastèque|30|0.6|7.6|0.2
citron;citrons|Citron|29|1.1|9|0.3|80
pamplemousse|Pamplemousse|42|0.8|11|0.1|250
avocat;avocats|Avocat|160|2|8.5|14.7|150
datte;dattes|Datte|282|2.5|75|0.4|10
figue;figues|Figue|74|0.8|19|0.3|50
raisins secs|Raisins secs|299|3|79|0.5
compote;compote de pomme;compote de pommes|Compote de pomme|70|0.3|16|0.2|100
fruits rouges|Fruits rouges|45|0.9|9|0.4
amande;amandes|Amandes|580|21|22|50
noix;noix de grenoble|Noix|650|15|10|65
noisette;noisettes|Noisettes|630|15|17|61
cacahuete;cacahuetes;cacahouetes;arachides|Cacahuètes|580|26|16|49
noix de cajou;cajou;cajous|Noix de cajou|580|18|30|44
pistache;pistaches|Pistaches|560|20|28|45
beurre de cacahuete;beurre d arachide;peanut butter|Beurre de cacahuète|590|25|20|50
carotte;carottes|Carotte|41|0.9|9.6|0.2|80
brocoli;brocolis|Brocoli cuit|35|2.4|7|0.4
courgette;courgettes|Courgette|17|1.2|3|0.3|200
tomate;tomates|Tomate|18|0.9|3.9|0.2|120
tomates cerises;tomate cerise|Tomates cerises|18|0.9|3.9|0.2|15
concombre;concombres|Concombre|15|0.7|3.6|0.1|300
salade;salade verte;laitue;mesclun;roquette;mache;batavia;endive;endives|Salade verte|15|1.4|2.9|0.2
epinards;epinard|Épinards cuits|23|3|3.6|0.3
haricots verts;haricot vert|Haricots verts|31|1.8|4.7|0.2
poivron;poivrons|Poivron|31|1|6|0.3|150
oignon;oignons|Oignon|40|1.1|9|0.1|100
champignon;champignons;champignons de paris|Champignons|22|3.1|3.3|0.3|20
chou fleur;choux fleur|Chou-fleur|25|1.9|5|0.3
chou;chou rouge;choux de bruxelles;chou blanc|Chou|25|1.5|5|0.2
aubergine;aubergines|Aubergine|25|1|6|0.2|250
poireau;poireaux|Poireau|31|1.5|7|0.3
radis|Radis|16|0.7|3.4|0.1|8
betterave;betteraves|Betterave cuite|44|1.7|10|0.2
courge;potiron;butternut;citrouille|Courge cuite|26|1|6.5|0.1
petits pois;petit pois|Petits pois cuits|80|5.4|14|0.4
asperge;asperges|Asperges|20|2.2|3.9|0.1|20
ratatouille|Ratatouille|60|1.2|6|3
legumes;legume;legumes vapeur;poelee de legumes;legumes grilles|Légumes mélangés|35|2|5|0.4
soupe;soupe de legumes;veloute|Soupe de légumes|35|1|5|1
olive;olives|Olives|145|1|4|15|4
cornichon;cornichons|Cornichons|12|0.5|2|0.1|10
guacamole|Guacamole|150|2|6|14
houmous;hummus|Houmous|265|8|10|20
huile;huile d olive;huile de tournesol;huile de colza;huile de coco|Huile|900|0|0|100
mayonnaise;mayo|Mayonnaise|700|1|2|77
ketchup|Ketchup|110|1.2|24|0.2
moutarde|Moutarde|65|4|5|4
vinaigrette|Vinaigrette|350|0.3|4|37
sauce tomate;coulis de tomate|Sauce tomate|40|1.5|7|0.8
pesto|Pesto|450|5|6|45
sauce bolognaise;bolognaise|Sauce bolognaise|100|7|6|5.5
sauce soja|Sauce soja|60|6|5|0
sucre;sucre en poudre;sucre blanc;morceau de sucre;morceaux de sucre|Sucre|400|0|100|0|6
miel|Miel|305|0.3|82|0
confiture|Confiture|250|0.4|62|0.1
nutella;pate a tartiner;pate a tartiner chocolat noisette|Pâte à tartiner chocolat-noisette|540|6|58|31
chocolat noir|Chocolat noir|570|8|35|41|5
chocolat au lait;chocolat|Chocolat au lait|535|7.5|58|30|5
madeleine;madeleines|Madeleine|450|6|55|23|25
muffin;muffins|Muffin|380|5|50|18|110
brownie;brownies|Brownie|450|5|52|25|60
gateau;gateaux;cake;part de gateau|Gâteau|400|5|50|20
biscuit;biscuits;sable;sables;petit beurre|Biscuit|470|6|66|20|10
cookie;cookies|Cookie|480|5|64|23|30
barre de cereales;barres de cereales|Barre de céréales|400|6|68|11|25
barre proteinee;barres proteinees|Barre protéinée|380|30|35|12|55
chips;chips de pomme de terre|Chips|540|6|50|35
popcorn;pop corn|Popcorn|380|12|74|4
bonbon;bonbons;haribo|Bonbons|380|0|90|0|4
eau;eau plate;eau gazeuse|Eau|0|0|0|0|200
cafe;cafes;expresso;espresso;cafe noir|Café noir|2|0.1|0|0|100
the;the vert;the noir;infusion;tisane|Thé|1|0|0.2|0|200
jus d orange;jus de pomme;jus de fruit;jus de raisin;jus;jus multifruits|Jus de fruit|45|0.6|10.5|0.2
coca;coca cola;cola;soda;limonade;fanta;sprite;orangina;ice tea|Soda|42|0|10.6|0
coca zero;coca light;soda zero;boisson zero|Soda zéro|0|0|0|0
biere;bieres;pinte;demi de biere|Bière|43|0.5|3.6|0
vin;vin rouge;vin blanc;vin rose;champagne|Vin|83|0.1|2.6|0
smoothie;smoothies|Smoothie|55|0.6|12|0.3
boisson energisante;red bull;monster|Boisson énergisante|45|0|11|0
burger;hamburger;cheeseburger|Burger|250|13|24|11|200
kebab;kebabs;sandwich kebab;grec|Kebab (sandwich)|215|12|20|10|350
tacos;taco|Tacos|220|11|22|10|300
sushi;sushis;maki;makis;california roll|Sushi|150|6|28|1.5|30
lasagne;lasagnes|Lasagnes|150|8|14|7
quiche;quiche lorraine|Quiche|270|9|20|17
hachis parmentier|Hachis parmentier|125|7|11|6
croque monsieur;croque madame|Croque-monsieur|280|13|22|15|150
sandwich;sandwichs;sandwich jambon beurre;jambon beurre|Sandwich jambon-beurre|250|11|30|9|200
paella|Paëlla|150|8|17|5
chili con carne;chili|Chili con carne|120|9|11|4.5
carbonara;pates carbonara|Pâtes carbonara|180|8|22|7
nems;nem|Nems|220|7|24|11|70
riz cantonais|Riz cantonais|160|6|23|5
raviolis;ravioli|Raviolis sauce tomate|95|4|15|2
cassoulet|Cassoulet|150|9|10|8
tarte aux pommes;tarte;tartelette;tarte aux fruits|Tarte aux pommes|240|3|35|10
flan;flan patissier|Flan pâtissier|130|4|20|4
mousse au chocolat|Mousse au chocolat|190|5|22|9
riz au lait|Riz au lait|120|3.5|20|2.5
creme dessert;danette|Crème dessert|110|3|19|2.5|125
gratin dauphinois|Gratin dauphinois|140|3|13|8
crousty;krousty;crousty poulet|Crousty (poulet pané, riz, sauce)|220|8.5|25|9.5|450
smash burger;smashburger|Smash burger|290|14|18|18|200
double smash burger|Smash burger double|295|17|14|19|250
burger poulet croustillant;chicken burger;burger au poulet|Burger au poulet pané|247|12|25|11|210
burger vegetarien;veggie burger;burger veggie|Burger végétarien|234|8|28|10|210
bagel saumon;bagel au saumon|Bagel saumon fumé cream cheese|237|12|27|9|190
bagel poulet|Bagel au poulet|232|14|26|8|200
bagel;bagels|Bagel nature|266|10|53|1.6|90
wrap poulet;wrap au poulet|Wrap au poulet|204|11|22|8|220
wrap thon|Wrap au thon|204|11|22|8|210
pan bagnat|Pan bagnat|213|9|24|9|260
croque provencal|Croque provençal|231|11|22|11|180
bruschetta;bruschettas|Bruschetta|212|7|28|8|120
focaccia;focaccias|Focaccia|293|8|45|9|100
piadina|Piadina garnie (jambon cru, fromage)|285|14|28|13|210
arancini;arancinis|Arancini|230|7|28|10|80
minestrone|Minestrone|54|2|8|1.5|300
osso bucco;osso buco|Osso buco|126|14|4|6|350
saltimbocca|Saltimbocca|191|21|2|11|180
vitello tonnato|Vitello tonnato|184|17|2|12|180
pates arrabbiata;penne arrabbiata;pates a l arrabbiata|Pâtes all'arrabbiata|150|4.5|24|4|350
pates a la truffe;pates truffe|Pâtes à la truffe (crème)|223|7|24|11|350
cacio e pepe|Cacio e pepe|229|9|28|9|320
pates vongole;spaghetti vongole|Spaghetti aux palourdes|165|8|22|5|380
burrata|Burrata|267|13|2|23|125
panna cotta|Panna cotta|228|3|18|16|130
cannoli;cannolis|Cannoli|342|7|38|18|80
gelato|Gelato|190|3.5|26|8|100
moussaka|Moussaka|150|7|8|10|350
gyros;pita gyros|Gyros pita|218|12|20|10|300
souvlaki;souvlakis|Souvlaki|169|19|3|9|150
tzatziki;tsatsiki|Tzatziki|90|5|4|6|60
tarama|Tarama|484|5|8|48|40
feuilles de vigne;dolma;dolmas|Feuilles de vigne farcies|164|3|20|8|30
salade grecque|Salade grecque|117|4|5|9|300
baklava;baklavas|Baklava|456|6|45|28|50
kefta;keftas;boulettes kefta|Kefta (boulettes de bœuf)|241|18|4|17|35
brochette de poulet;brochettes de poulet|Brochette de poulet|162|25|2|6|100
brochette de boeuf;brochettes de boeuf|Brochette de bœuf|194|24|2|10|100
brochette d agneau;brochettes d agneau|Brochette d'agneau|231|22|2|15|100
lahmacun;pizza turque|Lahmacun (pizza turque)|240|10|32|8|170
pide|Pide turc|275|12|32|11|250
borek;boreks|Börek|296|10|28|16|120
iskender;iskender kebab|Iskender kebab|204|13|11|12|450
manakish;manouche;manakich|Manakish au zaatar|347|8|45|15|150
fattouche;fattoush|Fattouche|111|2|10|7|250
kibbeh;kebbe|Kibbeh|241|11|20|13|60
moutabal;baba ganoush;caviar d aubergine|Caviar d'aubergine|144|2|7|12|80
mezze;mezzes;assiette libanaise|Assiette de mezzés|213|8|16|13|400
shakshuka;chakchouka|Chakchouka|98|5|6|6|350
harira|Harira|78|4|11|2|350
pastilla;pastilla poulet;pastilla au poulet|Pastilla au poulet|270|13|23|14|250
brick;bricks;brik;brick a l oeuf|Brick à l'œuf|243|10|17|15|120
mloukhia|Mloukhia|186|11|4|14|350
chorba|Chorba|75|4|8|3|350
msemen|Msemen|334|7|45|14|90
baghrir|Baghrir|206|6|42|1.5|60
corne de gazelle;cornes de gazelle|Corne de gazelle|406|9|52|18|35
makrout;makrouts|Makrout|422|5|60|18|40
kefteji|Kefteji|146|4|10|10|300
lablabi|Lablabi|141|6|18|5|400
rfissa|Rfissa|179|11|18|7|450
mafe;mafe poulet;mafe boeuf|Mafé (sauce arachide)|163|10|6|11|350
poulet yassa;yassa;yassa poulet|Poulet yassa|139|13|6|7|350
thieboudienne;tiep;thieb;tieboudienne|Thiéboudiène (riz au poisson)|166|8|20|6|450
attieke;attieke poisson|Attiéké|147|1.5|33|1|200
alloco;alloko;bananes plantain frites|Alloco (banane plantain frite)|254|1.5|35|12|150
ndole|Ndolé|177|10|5|13|350
poulet dg|Poulet DG|178|11|11|10|400
poulet braise|Poulet braisé|221|25|1|13|250
garba|Garba (attiéké, thon frit)|221|11|24|9|400
foutou|Foutou banane|142|1.5|33|0.4|300
jollof;riz jollof;jollof rice|Riz jollof|170|4|25|6|350
injera|Injera|135|4|28|0.8|150
bobotie|Bobotie|183|13|8|11|300
rougail saucisse;rougail saucisses|Rougail saucisse|204|11|4|16|300
cari poulet;carry poulet|Cari poulet|144|14|4|8|300
colombo de poulet;colombo;colombo poulet|Colombo de poulet|130|12|7|6|350
accras;accra;accras de morue|Accras de morue|258|9|24|14|20
boudin creole;boudin antillais|Boudin créole|255|9|12|19|60
bokit;bokit poulet|Bokit au poulet|291|11|28|15|250
poulet boucane;poulet fume|Poulet boucané|216|26|1|12|200
griot|Griot haïtien|266|23|3|18|200
achards|Achards de légumes|120|1.5|6|10|80
bouchon reunionnais;bouchons reunionnais|Bouchons réunionnais|214|13|18|10|20
biryani;biryani poulet;poulet biryani|Biryani au poulet|170|9|20|6|450
poulet tandoori;tandoori|Poulet tandoori|163|22|3|7|200
poulet korma;korma|Poulet korma|171|11|7|11|350
vindaloo;poulet vindaloo|Poulet vindaloo|140|12|5|8|350
agneau rogan josh;rogan josh|Rogan josh (agneau)|167|13|4|11|350
palak paneer;saag paneer|Palak paneer|147|7|5|11|300
aloo gobi|Aloo gobi|99|2.5|11|5|300
chana masala;pois chiches curry|Chana masala|133|6|16|5|300
cheese naan;naan fromage;naan au fromage|Cheese naan|342|12|42|14|130
pakora;pakoras|Pakora|284|7|28|16|30
raita|Raïta|59|3|5|3|80
gulab jamun|Gulab jamun|338|5|48|14|45
lassi;lassi mangue|Lassi à la mangue|84|2.5|14|2|300
momo;momos|Momos (raviolis népalais)|191|10|22|7|25
kottu;kottu roti|Kottu roti|205|9|22|9|400
curry vert;curry vert poulet;curry thai|Curry vert thaï au poulet|142|8|5|10|350
curry rouge;curry rouge poulet|Curry rouge thaï au poulet|146|8|6|10|350
massaman|Curry massaman|184|8|11|12|350
tom yam;tom yum|Soupe tom yam|58|5|4|2.5|400
tom kha;tom kha kai|Soupe tom kha|108|5|4|8|400
som tam;salade de papaye|Salade de papaye|79|3|10|3|250
pad kra pao;boeuf basilic;poulet basilic|Sauté au basilic thaï|161|14|6|9|300
riz gluant;sticky rice|Riz gluant|149|2.5|34|0.3|180
mango sticky rice;riz gluant mangue|Riz gluant à la mangue|216|2.5|38|6|250
brochettes satay;satay;poulet satay|Brochettes satay|216|19|8|12|150
nasi goreng|Nasi goreng|187|7|24|7|400
mie goreng|Mie goreng|187|7|24|7|400
rendang;boeuf rendang|Bœuf rendang|240|18|6|16|250
laksa|Laksa|127|5|11|7|500
banh mi;bahn mi|Bánh mì|228|11|28|8|280
banh cuon|Bánh cuốn|140|6|20|4|300
rouleaux de printemps crevettes;rouleau de printemps crevettes|Rouleau de printemps crevettes (frais)|110|6|18|1.5|90
bun cha|Bún chả|150|8|16|6|500
porc au caramel|Porc au caramel|241|16|15|13|300
loc lac;boeuf loc lac|Bœuf loc lac|167|11|15|7|450
amok|Amok de poisson|145|11|5|9|350
dim sum;dim sums|Dim sum|199|9|25|7|25
ha kao;har gow|Ha kao (crevettes)|155|8|24|3|25
siu mai;siu mai porc;shumai|Siu mai|211|12|16|11|25
bao;baos;gua bao|Bao garni|241|10|30|9|110
xiao long bao|Xiao long bao|201|9|21|9|28
canard pekin|Canard pékinois|313|19|12|21|200
porc sauce aigre douce|Porc sauce aigre-douce|209|10|22|9|300
boeuf aux oignons;boeuf oignons|Bœuf aux oignons|152|13|7|8|300
poulet aux noix de cajou|Poulet aux noix de cajou|191|14|9|11|300
poulet kung pao;kung pao|Poulet kung pao|182|14|9|10|300
mapo tofu|Mapo tofu|129|8|4|9|300
chow mein|Chow mein|171|7|20|7|350
nouilles dan dan;dan dan|Nouilles dan dan|202|8|20|10|400
biang biang|Nouilles biang biang|203|7|28|7|450
fondue chinoise|Fondue chinoise|113|12|5|5|500
omelette fu yung;foo yong|Omelette foo yong|164|10|4|12|250
chips de crevette;chips de crevettes|Chips de crevette|522|3|60|30|2
perles de coco;perle de coco|Perle de coco|234|3|42|6|40
bibimbap|Bibimbap|145|7|18|5|500
bulgogi|Bulgogi|172|17|8|8|250
kimchi|Kimchi|28|2|4|0.5|60
kimbap;gimbap|Kimbap|160|5|26|4|28
tteokbokki;tteokbokkis|Tteokbokki|179|4|34|3|300
japchae|Japchae|162|4|23|6|300
korean fried chicken;poulet frit coreen;poulet coreen|Poulet frit coréen|284|17|18|16|250
corn dog;corn dogs;corndog;hot dog coreen|Corn dog coréen|303|9|33|15|130
barbecue coreen|Barbecue coréen|249|20|4|17|300
katsu curry;poulet katsu curry;curry japonais|Katsu curry|192|9|21|8|550
katsudon|Katsudon|179|9|20|7|500
tonkatsu|Tonkatsu|285|18|15|17|180
chicken katsu;poulet katsu|Poulet katsu|253|19|15|13|180
karaage|Karaage|250|18|13|14|30
oyakodon|Oyakodon|144|8|19|4|500
gyudon|Gyudon|175|8|20|7|450
donburi saumon;chirashi;chirashi saumon|Chirashi saumon|177|10|23|5|400
yakitori;yakitoris|Yakitori|172|19|6|8|40
yakisoba|Yakisoba|166|7|21|6|350
udon;udons|Udon en bouillon|85|4|15|1|500
soba;sobas|Soba|108|5|21|0.5|250
okonomiyaki|Okonomiyaki|190|8|17|10|300
takoyaki;takoyakis|Takoyaki|184|7|21|8|30
tempura;tempuras;tempura crevettes|Tempura de crevettes|241|10|21|13|25
onigiri;onigiris|Onigiri|170|4|34|2|110
edamame;edamames|Edamame|125|11|9|5|100
salade de chou japonaise;salade de chou|Salade de chou assaisonnée|73|1.2|8|4|100
salade wakame;wakame|Salade wakame|86|1.5|11|4|80
brochette boeuf fromage;brochettes boeuf fromage|Brochette bœuf-fromage|250|18|4|18|35
mochi;mochis|Mochi|239|3|50|3|40
mochi glace;mochis glaces|Mochi glacé|260|2|45|8|35
dorayaki;dorayakis|Dorayaki|283|7|57|3|75
matcha latte;latte matcha|Matcha latte|56|2.5|6|2.5|300
bubble tea|Bubble tea au lait et perles|64|0.8|12|1.4|500
burrito bowl;bowl mexicain|Burrito bowl|150|9|15|6|450
enchiladas;enchilada|Enchiladas|186|9|15|10|350
tamales;tamal|Tamales|201|6|24|9|140
empanada;empanadas|Empanada|278|10|28|14|90
ceviche|Ceviche|94|13|6|2|250
feijoada|Feijoada|165|10|11|9|400
moqueca|Moqueca|128|10|4|8|350
pao de queijo|Pão de queijo|320|6|38|16|30
lomo saltado|Lomo saltado|168|11|13|8|400
arepa;arepas|Arepa garnie|229|10|27|9|200
churrasco|Churrasco|235|25|0|15|250
choripan|Choripán|329|13|22|21|200
pulled pork;porc effiloche|Porc effiloché BBQ|215|20|9|11|180
sandwich pulled pork|Sandwich pulled pork|233|14|24|9|260
ribs;travers de porc;spare ribs|Ribs de porc|292|22|6|20|350
brisket|Brisket de bœuf|274|27|1|18|200
pastrami;sandwich pastrami|Sandwich pastrami|225|14|22|9|250
philly cheesesteak;cheesesteak|Philly cheesesteak|235|14|20|11|300
lobster roll|Lobster roll|240|11|22|12|200
clam chowder|Clam chowder|110|5|9|6|350
poutine|Poutine|232|7|24|12|450
onion rings;rondelles d oignon|Onion rings|341|4.5|38|19|15
mozzarella sticks;batonnets de mozzarella|Bâtonnets de mozzarella|318|14|25|18|25
frites cheddar;cheddar fries;frites cheddar bacon|Frites cheddar bacon|306|8|28|18|300
potatoes;country potatoes|Potatoes|210|3|27|10|150
coleslaw|Coleslaw|140|1.2|9|11|100
gaufre liegeoise|Gaufre liégeoise|412|6|52|20|100
gaufre nutella|Gaufre au Nutella|405|6|48|21|120
pancakes sirop d erable;pancakes sirop|Pancakes au sirop d'érable|264|5|43|8|200
pain perdu|Pain perdu|242|8|30|10|130
french toast|French toast|251|8|30|11|130
cinnamon roll;cinnamon rolls;roule a la cannelle|Roulé à la cannelle|359|6|50|15|100
banana bread|Banana bread|337|5|50|13|80
carrot cake|Carrot cake|385|4|45|21|120
red velvet|Red velvet|379|4|48|19|120
crookie|Crookie (croissant-cookie)|447|6|45|27|120
scone;scones|Scone|346|7|48|14|70
pastel de nata;pasteis de nata;pastel de natas|Pastel de nata|299|5|36|15|60
bacalhau;morue a la bras|Morue à la Brás|187|12|10|11|350
francesinha|Francesinha|213|13|11|13|500
tapas;assiette de tapas|Assiette de tapas|226|11|14|14|300
patatas bravas|Patatas bravas|188|2.5|22|10|200
tortilla espagnole;tortilla de patatas|Tortilla espagnole|175|6|13|11|150
croquetas;croquetas jambon|Croquetas au jambon|259|8|23|15|30
calamars frits;calamars a la romaine;calamars|Calamars à la romaine|223|13|18|11|150
fideua|Fideuà|174|9|21|6|350
goulash|Goulash|126|12|6|6|350
schnitzel;escalope viennoise|Escalope viennoise|240|19|14|12|180
currywurst|Currywurst|282|11|10|22|200
bretzel;bretzels|Bretzel|304|9|58|4|90
pierogi;pierogis|Pierogi|194|6|29|6|35
bortsch|Bortsch|60|2.5|7|2.5|350
boeuf stroganoff;stroganoff|Bœuf Stroganoff|175|13|6|11|300
boulettes suedoises|Boulettes suédoises (sauce)|224|12|8|16|200
khatchapouri;khachapuri|Khatchapouri|310|13|33|14|250
khinkali;khinkalis|Khinkali|204|9|24|8|55
fish pie|Fish pie|126|8|10|6|350
shepherd s pie;shepherds pie|Shepherd's pie|139|8|11|7|350
english breakfast;petit dejeuner anglais|Petit déjeuner anglais|214|11|11|14|450
oeufs benedicte;eggs benedict|Œufs Bénédicte|262|12|13|18|230
flammekueche;tarte flambee;flamiche alsacienne|Flammekueche|266|9|26|14|330
welsh|Welsh|283|14|14|19|350
carbonade;carbonade flamande|Carbonade flamande|147|14|7|7|350
waterzooi;waterzoi|Waterzooï|114|10|5|6|400
vol au vent;bouchee a la reine|Bouchée à la reine|223|10|12|15|250
fricadelle|Fricadelle|262|12|13|18|85
quenelle;quenelles|Quenelles sauce|170|7|13|10|250
andouillette|Andouillette|238|18|1|18|160
boudin noir|Boudin noir|316|13|3|28|120
boudin blanc|Boudin blanc|244|11|5|20|120
aligot|Aligot|214|9|13|14|250
truffade|Truffade|217|9|16|13|300
garbure|Garbure|88|6|7|4|400
axoa|Axoa de veau|135|15|3|7|300
bouillabaisse|Bouillabaisse|83|10|4|3|450
brandade;brandade de morue|Brandade de morue|166|10|9|10|300
aioli garni;grand aioli|Grand aïoli|181|9|7|13|400
pissaladiere|Pissaladière|229|6|31|9|150
socca|Socca|218|8|24|10|120
petits farcis;tomates farcies;tomate farcie|Tomates farcies|137|8|6|9|200
daube;daube de boeuf|Daube de bœuf|139|15|4|7|350
navarin d agneau;navarin|Navarin d'agneau|140|11|6|8|350
gigot flageolets|Gigot aux flageolets|168|15|9|8|400
magret pommes sarladaises;pommes sarladaises|Pommes sarladaises|186|3|21|10|200
confit de canard pommes de terre|Confit de canard et pommes de terre|235|15|10|15|400
endives au jambon|Endives au jambon|120|7|5|8|350
gratin de courgettes|Gratin de courgettes|103|5|5|7|300
gratin de chou fleur|Gratin de chou-fleur|107|5|6|7|300
parmentier de canard|Parmentier de canard|170|9|11|10|350
poule au pot|Poule au pot|105|11|4|5|450
lapin a la moutarde|Lapin à la moutarde|170|18|2|10|250
rognons;rognons de veau|Rognons de veau|143|17|3|7|200
tete de veau|Tête de veau|181|15|1|13|250
tripes|Tripes|109|13|3|5|250
ris de veau|Ris de veau|201|15|6|13|180
foie gras|Foie gras|475|10|3|47|40
escargots;escargot|Escargots au beurre persillé|268|11|2|24|10
cuisses de grenouille|Cuisses de grenouille|192|17|4|12|180
pate en croute|Pâté en croûte|319|12|16|23|100
terrine;pate de campagne;terrine de campagne|Terrine de campagne|306|15|3|26|50
rillettes|Rillettes|399|16|0.5|37|40
oeuf mayonnaise;oeufs mayonnaise;oeuf mayo|Œuf mayonnaise|262|10|1.5|24|120
poireaux vinaigrette|Poireaux vinaigrette|124|1.2|5|11|180
celeri remoulade|Céleri rémoulade|178|1.2|5|17|120
salade lyonnaise|Salade lyonnaise|200|9|5|16|250
salade perigourdine;salade landaise|Salade landaise|217|12|4|17|300
sole meuniere|Sole meunière|178|18|4|10|200
saumon grille;pave de saumon|Saumon cuit|205|22|0|13|150
saumon teriyaki;teriyaki saumon|Saumon teriyaki|207|19|8|11|180
poulet teriyaki|Poulet teriyaki|166|18|10|6|200
coquilles saint jacques;saint jacques;noix de saint jacques|Noix de Saint-Jacques poêlées|133|18|4|5|25
poulpe grille;poulpe|Poulpe grillé|170|25|4|6|150
fish tacos;tacos de poisson|Tacos de poisson|202|9|19|10|110
bowl saumon;saumon bowl|Bowl au saumon|162|8|19|6|450
bowl poulet;chicken bowl|Bowl au poulet|161|10|19|5|450
salade quinoa;salade de quinoa|Salade de quinoa|135|4.5|18|5|300
salade de lentilles|Salade de lentilles|134|7|13|6|250
risotto aux fruits de mer|Risotto aux fruits de mer|153|7|20|5|350
gratin de fruits de mer|Gratin de fruits de mer|154|10|6|10|250
parmigiana;aubergines parmigiana|Aubergines à la parmesane|151|6|7|11|350
pizza truffe;pizza a la truffe|Pizza à la truffe|277|11|29|13|380
pizza vegetarienne|Pizza végétarienne|224|9|29|8|380
pizza chevre miel|Pizza chèvre-miel|289|11|32|13|360
pizza raclette;pizza savoyarde|Pizza savoyarde|282|11|28|14|380
pizza kebab|Pizza kebab|268|12|28|12|400
pizza saumon|Pizza au saumon|264|11|28|12|380
pizza hawaienne;pizza ananas|Pizza hawaïenne|245|11|30|9|380
ile flottante;iles flottantes|Île flottante|138|4.5|22|3.5|180
baba au rhum|Baba au rhum|257|4|40|9|130
mille feuille;millefeuille|Mille-feuille|313|4|36|17|130
religieuse|Religieuse au chocolat|278|6|32|14|110
saint honore|Saint-honoré|328|5|32|20|130
fraisier|Fraisier|267|4|29|15|130
foret noire|Forêt-noire|288|4|32|16|130
tarte tropezienne;tropezienne|Tarte tropézienne|365|6|38|21|120
clafoutis|Clafoutis|182|5|27|6|150
far breton|Far breton|206|6|32|6|150
kouign amann|Kouign-amann|436|5|50|24|90
canele;caneles|Canelé|299|5|54|7|60
financier;financiers|Financier|441|8|46|25|30
macaron;macarons|Macaron|444|8|58|20|18
crepe suzette|Crêpe Suzette|269|5|33|13|150
cafe gourmand|Café gourmand|342|5|40|18|120
affogato|Affogato|160|3|19|8|110
frappuccino;cafe frappe|Café frappé crème|128|2|20|4.5|380
latte macchiato|Latte macchiato|57|3|4.5|3|300
flat white|Flat white|62|3|4.5|3.5|180
chai latte|Chai latte|80|2.5|12|2.5|350
`.trim().split('\n');

const UNIT={},PORT={};
const REG=[];                      // [{key,re,v,unit}]
function addCommon(){
  if(typeof DB==='undefined')return;
  COMMON.forEach(line=>{
    const f=line.split('|');if(f.length<6)return;
    const v=[f[1],+f[2],+f[3],+f[4],+f[5]],u=f[6]?+f[6]:0;
    f[0].split(';').forEach(a=>{const k=prep(a);if(!k)return;
      if(!REG.some(r=>r.key===k))REG.push({key:k,v,unit:u,src:'common'});
    });
  });
  // aliments d'origine de l'application (DB) : on garde leurs valeurs, sans écraser
  Object.keys(DB).forEach(k0=>{const k=prep(k0);if(!k||REG.some(r=>r.key===k))return;const v=DB[k0];REG.push({key:k,v:Array.isArray(v)?v:[v.name,v.kcal,v.prot,v.carbs,v.fat],unit:0,src:'db',orig:k0})});
  REG.forEach(r=>{r.re=new RegExp('(^| )'+r.key.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')+'(?:s|x)?(?= |$)')});
  REG.sort((a,b)=>b.key.length-a.key.length);
  if(typeof PORTIONS!=='undefined')Object.keys(PORTIONS).forEach(k=>{PORT[prep(k)]=PORTIONS[k]});
  // poids usuels des aliments d'origine
  Object.assign(UNIT,{oeuf:60,yaourt:125,pomme:150,banane:120,fromage:25,pain:30,jambon:35,'pain au chocolat':70});
}

/* ================= repères de la main, adaptés à la morphologie ================= */
const HAND_BASE={palm:110,fist:150,cup:30,thumb:12};   // pour une personne de 170 cm
function handFactor(){
  const p=(typeof S!=='undefined'&&S.p)||{};const h=+p.h||170;
  const sx=p.sex==='female'?.96:1.04;
  return Math.min(1.4,Math.max(.7,Math.pow(h/170,2.5)*sx));
}
function handValues(){
  const f=handFactor();let cal={};try{cal=JSON.parse(localStorage.getItem('np7_hand_v1')||'{}')}catch(e){}
  const out={factor:f};
  Object.keys(HAND_BASE).forEach(k=>{
    const c=+cal[k]>0;const v=HAND_BASE[k]*f;
    out[k]=c?Math.round(+cal[k]):(k==='thumb'?Math.round(v):Math.round(v/5)*5);
    out[k+'Cal']=c;
  });
  return out;
}
window.np7Hand=handValues;

/* ================= mesures du quotidien ================= */
const MEAS_RE=/(?:(\d+(?:\.\d+)?|un|une|deux|trois)\s+)?(demi\s+)?(paumes?|poings?|pouces?|mains? en coupe|creux de (?:la )?main|cuilleres? a soupe|cuilleres? a cafe|cuilleres? a dessert|c a s|c a c|cas|cac|verres?|bols?|tasses?|poignees?|tranches?|pots?|canettes?|boules?|carres?|parts?|portions?|scoops?|doses?|assiettes?)(?:\s+(?:de|d))?(?= |$)/;
function measureGrams(unit,key,r){
  if(/^portion/.test(unit))return (r&&r.unit)||0;
  if(/^(paume|poing|pouce|main|creux|poignee)/.test(unit)){
    const H=handValues();
    if(/^paume/.test(unit))return H.palm;
    if(/^poing/.test(unit))return /riz|pates|spaghetti|semoule|couscous|boulgour|quinoa|lentille|pois chiche|haricots (rouge|blanc)|pomme de terre|puree|gnocchi|nouille|mais|patate|frites/.test(key)?H.fist:Math.round(H.fist*.7);
    if(/^pouce/.test(unit))return /fromage|emmental|comte|cantal|gouda|edam|parmesan|camembert|brie|feta|chevre|mozzarella|raclette/.test(key)?H.thumb*2:H.thumb;
    return H.cup;
  }
  const tbsp=()=>/huile/.test(key)?13:/sucre/.test(key)?12:/miel|confiture|nutella|tartiner/.test(key)?20:/cacahuete|arachide/.test(key)?16:/beurre/.test(key)?14:/rape|parmesan/.test(key)?8:/proteine|whey/.test(key)?30:15;
  if(/soupe|^c a s$|^cas$/.test(unit))return tbsp();
  if(/cafe|dessert|^c a c$|^cac$/.test(unit))return Math.round(tbsp()/3*10)/10;
  if(/^verre/.test(unit))return /vin|champagne/.test(key)?125:200;
  if(/^bol/.test(unit))return /cereale|muesli|avoine|granola|flocons/.test(key)?40:250;
  if(/^tasse/.test(unit))return /cafe|expresso|espresso/.test(key)?100:150;
  if(/^tranche/.test(unit))return /jambon/.test(key)?35:/fromage|emmental|comte|cantal|gouda|edam/.test(key)?25:/saumon/.test(key)?30:/pizza/.test(key)?120:30;
  if(/^pot/.test(unit))return /skyr/.test(key)?150:125;
  if(/^canette/.test(unit))return 330;
  if(/^boule/.test(unit))return 50;
  if(/^carre/.test(unit))return 5;
  if(/^(scoop|dose)/.test(unit))return 30;
  if(/^part/.test(unit))return /pizza/.test(key)?120:/quiche|tarte/.test(key)?150:/gateau|cake/.test(key)?80:0;
  if(/^assiette/.test(unit))return /soupe/.test(key)?300:/pates|riz|semoule|boulgour|quinoa|lentille/.test(key)?200:250;
  return 0;
}
function pieceWeight(r){
  if(/^oeuf$/.test(r.key)||/oeuf/.test(r.key)&&!/blanc/.test(r.key))return 60;
  if(r.unit)return r.unit;
  const p=PORT[r.key];if(p&&p.length)return p[Math.min(1,p.length-1)][1];
  return UNIT[r.key]||0;
}

/* ================= recherche Ciqual (3 484 aliments) pour tout le reste ================= */
const STOP=new Set('de du des d la le les l au aux a en et un une bio frais fraiche fraiches petit petite petits grand grande gros grosse mon ma mes ce cette de la sans avec pour'.split(' '));
const stem=t=>t.length>3&&/[sx]$/.test(t)?t.slice(0,-1):t;
let IDX=null,IDXN=0;
function buildIdx(){
  if(typeof CIQUAL==='undefined'||!CIQUAL.length)return false;
  if(IDX&&IDXN===CIQUAL.length)return true;
  IDX=CIQUAL.map(x=>{const n=prep(x.n),toks=n.split(' ').map(stem);return{x,n,toks,set:new Set(toks)}});IDXN=CIQUAL.length;return true;
}
function shortName(n){const p=String(n).split(',').map(s=>s.trim()).filter(Boolean);let s=p.slice(0,3).join(', ');return s.length>58?s.slice(0,57)+'…':s}
function ciqualFind(phrase){
  if(!buildIdx())return null;
  const q=prep(phrase).split(' ').filter(t=>t&&!STOP.has(t)&&!/^\d/.test(t)).map(stem);
  if(!q.length)return null;
  const raw=q.includes('cru')||q.includes('crue');
  let best=null,bs=-1e9;
  for(const it of IDX){
    if(!q.every(t=>it.set.has(t)))continue;
    let s=100-(it.toks.length-q.length)*6;
    if(it.toks[0]===q[0])s+=25;
    if(!raw&&it.set.has('cuit'))s+=8;
    if(it.n.includes('aliment moyen'))s+=10;
    if(/\b(sec|seche|poudre|deshydrate|lyophilise|concentre|instantane|farine)\b/.test(it.n)&&!q.some(t=>/sec|poudre|farine/.test(t)))s-=14;
    if(/\b(pour|rayon|preemballe|prepare|surgele|conserve|appertise)\b/.test(it.n))s-=4;
    if(s>bs){bs=s;best=it.x}
  }
  return best;
}
window.np7CiqualFind=ciqualFind;

/* poids cru / sec -> poids cuit (les valeurs de la base sont celles des aliments cuits) */
const RAW_RE=/\b(cru|crue|crus|crues|seche|seches|secs?|avant cuisson|non cuite?s?)\b/;
function rawFactor(key){
  if(/saucisson|jambon|fruits? sec/.test(key))return 0;
  if(/riz/.test(key))return 2.5;
  if(/pates|spaghetti|tagliatelle|penne|fusilli|macaroni|coquillette|farfalle|rigatoni|nouille|vermicelle/.test(key))return 2.2;
  if(/semoule|couscous|boulgour/.test(key))return 2.5;
  if(/quinoa/.test(key))return 3;
  if(/lentille|pois chiche|haricots? (rouge|blanc)|flageolet/.test(key))return 2.5;
  if(/poulet|boeuf|steak|porc|veau|agneau|dinde|canard|lapin|viande|entrecote|rumsteck|bavette|filet mignon/.test(key))return .75;
  if(/poisson|saumon|cabillaud|colin|merlu|truite|dorade|lieu|thon/.test(key))return .85;
  if(/epinard/.test(key))return .5;
  return 0;
}

/* portion standard quand aucune quantité n'est donnée (signalée à l'utilisateur) */
function defaultServing(name){
  const s=prep(name);
  if(/huile/.test(s))return 10;if(/beurre|margarine/.test(s))return 10;if(/^sucre/.test(s))return 6;
  if(/miel|confiture|tartiner/.test(s))return 15;if(/mayonnaise|ketchup|moutarde|vinaigrette|pesto|sauce/.test(s))return 20;
  if(/cafe|^the|infusion/.test(s))return 120;if(/^eau|soda|jus|biere|^vin|smoothie|boisson/.test(s))return 200;
  if(/fromage blanc|yaourt|skyr|creme dessert|petit suisse/.test(s))return 125;
  if(/fromage|emmental|comte|parmesan|camembert|brie|feta|chevre|mozzarella|raclette/.test(s))return 30;
  if(/^lait/.test(s))return 200;
  if(/poulet|boeuf|steak|porc|veau|agneau|dinde|canard|lapin|jambon|saucisse|poisson|saumon|thon|cabillaud|crevette|truite|sardine|maquereau|tofu|seitan|tempeh|moules|merguez|lardons|nuggets|surimi/.test(s))return 120;
  if(/frites|chips/.test(s))return 150;
  if(/riz|pates|semoule|boulgour|quinoa|lentille|pois chiche|haricots rouges|haricots blancs|pomme de terre|puree|gnocchi|nouilles|mais|patate/.test(s))return 180;
  if(/salade|legume|brocoli|courgette|epinard|carotte|haricots verts|tomate|concombre|chou|aubergine|poivron|ratatouille|soupe|champignon|poireau|betterave|courge|asperge/.test(s))return 150;
  if(/amande|noix|noisette|cacahu|cajou|pistache|olive/.test(s))return 30;
  if(/chocolat|biscuit|gateau|cookie|bonbon|barre|glace|brioche|croissant|madeleine|muffin/.test(s))return 40;
  return 100;
}

/* ================= analyse d'une phrase ================= */
const COMPOSITE=/^(sandwich|burger|hamburger|cheeseburger|croque|kebab|tacos|taco|pizza|quiche|lasagne|lasagnes|paella|chili|carbonara|hachis|cassoulet|tarte|nems?|sushis?|maki|wrap)/;
function splitByQty(seg){
  const re=/(\d+(?:\.\d+)?)\s*(?:kg|g|ml|cl|dl|l)\b/g;const pos=[];let m;while((m=re.exec(seg)))pos.push([m.index,m.index+m[0].length]);
  if(pos.length<2)return[seg];
  const cuts=/^\s*$/.test(seg.slice(0,pos[0][0]))?pos.slice(1).map(p=>p[0]):pos.slice(0,-1).map(p=>p[1]);
  const parts=[];let last=0;cuts.forEach(c=>{parts.push(seg.slice(last,c));last=c});parts.push(seg.slice(last));return parts.filter(x=>x.trim());
}
const SEP=/\s*(?:\||\+|&|\bet\b|\bpuis\b|\bplus\b|\baussi\b)\s*/;
const QTY=/(\d+(?:\.\d+)?)\s*(kg|g|ml|cl|dl|l)\b/;
function toGrams(n,u){n=+n;return u==='kg'?n*1000:u==='cl'?n*10:u==='dl'?n*100:u==='l'?n*1000:n}
const NUMW={un:1,une:1,deux:2,trois:3};


/* ---------- tolérance aux fautes de frappe ---------- */
function lev(a,b,max){
  if(Math.abs(a.length-b.length)>max)return max+1;
  let prev=Array.from({length:b.length+1},(_,i)=>i);
  for(let i=1;i<=a.length;i++){
    const cur=[i];let rowMin=i;
    for(let j=1;j<=b.length;j++){
      const c=Math.min(prev[j]+1,cur[j-1]+1,prev[j-1]+(a[i-1]===b[j-1]?0:1));
      cur[j]=c;if(c<rowMin)rowMin=c;
    }
    if(rowMin>max)return max+1;prev=cur;
  }
  return prev[b.length];
}
function fuzzyReg(phrase){
  const words=phrase.split(' ').filter(w=>w.length>=4);
  let best=null,bestD=9;
  const cands=[phrase].concat(words);
  for(const w of cands){
    const max=w.length>=9?2:1;
    for(const r of REG){
      if(Math.abs(r.key.length-w.length)>max)continue;
      const sing=r.key.replace(/ /g,'');
      if(r.key.indexOf(' ')>=0&&w!==phrase)continue;
      const d=Math.min(lev(w,r.key,max),lev(w,r.key+'s',max));
      if(d<=max&&d<bestD){best=r;bestD=d}
    }
    if(best&&bestD<=1)break;
  }
  return best;
}
/* ---------- tailles : « un peu de », « grosse portion de »… ---------- */
const SIZE_SMALL=/\b(?:un peu d|une petite (?:portion|assiette|part|ration) d|petite (?:portion|assiette|part) d|demi portion d|mini portion d)e?\b/g;
const SIZE_BIG=/\b(?:beaucoup d|une (?:grosse|grande|enorme|belle|double|copieuse) (?:portion|assiette|part|ration) d|(?:grosse|grande|enorme|belle|double|copieuse) (?:portion|assiette|part|ration) d|double portion d|gros plat d)e?\b/g;

/* correction orthographique des mots inconnus (« poullet », « spagetti », « rizz »…) */
let VOCAB=null;
const NOFIX=new Set('avec sans dans pour plus puis aussi tranche tranches portion portions assiette assiettes verre verres bol bols tasse tasses cuillere cuilleres soupe cafe petit petite petits grand grande grosse gros demi demie crue cru crus cuit cuite cuits morceau morceaux boite boites part parts poing paume pouce main coupe litre litres gramme grammes grammes kilo kilos'.split(' '));
function buildVocab(){VOCAB=new Set();REG.forEach(r=>r.key.split(' ').forEach(w=>{if(w.length>=3)VOCAB.add(w)}))}
function fixTypos(str){
  if(!VOCAB)buildVocab();
  const list=[...VOCAB];
  return str.split(' ').map(w=>{
    if(w.length<4||VOCAB.has(w)||NOFIX.has(w)||/\d|@/.test(w))return w;
    const base=w.replace(/(s|x)$/,'');if(VOCAB.has(base)||NOFIX.has(base))return w;
    try{if(ciqualFind(w))return w}catch(e){}
    const max=w.length>=9?2:1;let best=null,bd=9,tie=false;
    for(const k of list){if(Math.abs(k.length-w.length)>max)continue;const d=lev(w,k,max);if(d<=max){if(d<bd){best=k;bd=d;tie=false}else if(d===bd&&k!==best)tie=true}}
    return best&&!tie?best:w;
  }).join(' ');
}

function parseText(text){
  if(!REG.length)addCommon();
  let s=normUnits(frNumbers(prep(text)));
  s=s.replace(SIZE_SMALL,' zzpetit ').replace(SIZE_BIG,' zzgrand ');
  s=s.replace(FILLER,' ').replace(/\s+/g,' ').trim();
  s=fixTypos(s);
  const custom=Object.values((typeof S!=='undefined'&&S.custom)||{}).map(c=>{const k=prep(c.name);return{key:k,v:[c.name,+c.k||0,+c.pr||0,+c.ca||0,+c.f||0],unit:+c.u||0,src:'custom',re:new RegExp('(^| )'+k.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')+'(?:s|x)?(?= |$)')}}).filter(r=>r.key);
  const keys=custom.concat(REG).sort((a,b)=>b.key.length-a.key.length);
  const out=[],unmatched=[],est=[],rawConv=[];
  const push=(v,q,estimated)=>{
    const ex=out.find(x=>x.v[0]===v[0]);
    if(ex){if(ex.q!=null&&q!=null)ex.q+=q;else if(q!=null)ex.q=q;return}
    out.push({v,q:q==null?null:Math.round(q)});if(estimated&&q!=null)est.push(v[0]);
  };
  s.split(SEP).filter(Boolean).flatMap(splitByQty).forEach(seg=>{
    let sizeF=1;if(/\bzzpetit\b/.test(seg))sizeF=.6;else if(/\bzzgrand\b/.test(seg))sizeF=1.5;
    seg=seg.replace(/\bzz(?:petit|grand)\b/g,' ').replace(/\s+/g,' ').trim();
    let work=' '+seg+' ';
    let qty=null,meas=null;
    let m=work.match(QTY);if(m){qty=toGrams(m[1],m[2]);work=work.replace(m[0],' @ ')}
    if(qty==null){const mm=work.match(MEAS_RE);if(mm){const n=mm[1]?(NUMW[mm[1]]||+mm[1]):1;meas={n:n*(mm[2]?.5:1),unit:mm[3]};work=work.replace(mm[0],' @ ')}}
    const found=[];
    for(const r of keys){const mt=r.re.exec(work);if(!mt)continue;found.push({r,idx:mt.index});work=work.replace(r.re,' ')}
    found.sort((a,b)=>a.idx-b.idx);
    if(found.length>1){const comp=found.find(f=>COMPOSITE.test(f.r.key));if(comp){found.length=0;found.push(comp)}}
    if(found.length){
      // la quantité (g, ml, cuillère…) va à l'aliment qui suit (« 150 g de riz ») sinon à celui qui précède (« riz 150 g »)
      const qi=work.indexOf(' @ ');let target=-1;
      if(qi>=0){target=found.findIndex(f=>f.idx>qi);if(target<0)target=found.length-1}
      found.forEach((f,i)=>{
        const r=f.r;let q=null,e=false;
        if(i===target&&qty!=null)q=qty;
        else if(i===target&&meas){const g=measureGrams(meas.unit,r.key,r);if(g){q=g*meas.n*sizeF;e=true}}
        if(q==null){
          const pw=pieceWeight(r);
          if(pw){
            const pre=work.slice(0,f.idx),cm=pre.match(/(\d+(?:\.\d+)?|un|une)((?: [a-z]+){0,2})\s*$/);
            let c=cm&&!/@/.test(cm[2])?(NUMW[cm[1]]||+cm[1]):1;
            if(/\bdemi\b/.test(pre.slice(-18)))c*=.5;
            q=pw*c*sizeF;e=true;
          }
        }
        if(q!=null&&i===target&&qty!=null&&RAW_RE.test(seg)&&!RAW_RE.test(r.key)&&!/\bcru\b|\bsec\b/.test(prep(r.v[0]))){const rf=rawFactor(r.key);if(rf){q*=rf;rawConv.push(r.v[0])}}
        if(q==null&&sizeF!==1){q=defaultServing(r.v[0])*sizeF;e=true}
        push(r.v,q,e);
      });
      return;
    }
    // inconnu de la liste : recherche dans la base Ciqual
    const phrase=work.replace(/\b(?:cuilleres? a soupe|cuilleres? a cafe|verres?|bols?|tasses?|portions?|morceaux?|boites?|barquettes?|sachets?)\b/g,' ').replace(/\s+/g,' ').trim();
    const hit=phrase&&ciqualFind(phrase);
    if(hit){
      const q=qty!=null?qty:meas?(measureGrams(meas.unit,prep(phrase))*meas.n||null):null;
      push([shortName(hit.n),+hit.k||0,+hit.p||0,+hit.gld||0,+hit.l||0],q,!!meas&&q!=null);
    }else if(phrase&&/[a-z]{3}/.test(phrase)){
      const fz=fuzzyReg(phrase);
      if(fz){
        let q=qty!=null?qty:meas?(measureGrams(meas.unit,fz.key,fz)*meas.n||null):null,e=q!=null&&qty==null;
        if(q==null){const pw=pieceWeight(fz);q=(pw||defaultServing(fz.v[0]))*sizeF;e=true}
        push(fz.v,q,e);
      }else unmatched.push(phrase)
    }
  });
  out.forEach(o=>{if(o.q==null){o.q=defaultServing(o.v[0]);if(!est.includes(o.v[0]))est.push(o.v[0])}});
  window.__np7Unmatched=unmatched;window.__np7Est=est;window.__np7Raw=rawConv;
  return out;
}
window.parse=parseText;
window.np7ParseDebug=parseText;

/* ================= sports ================= */
const SPORTS=[
['muscu','Musculation',5,'musculation;muscu;salle;poids;fonte;salle de sport;developpe couche;squat;halteres'],
['circuit','Circuit training',8,'circuit training;circuit;cardio training'],
['running','Course à pied',9.8,'course;courir;cours;couru;courais;jogging;running;footing;course a pied'],
['trail','Trail',9,'trail'],
['athle','Athlétisme / sprint',8,'athletisme;sprint;fractionne'],
['walking','Marche',3.5,'marche;marcher;balade;promenade;se promener'],
['marche_rapide','Marche rapide',4.3,'marche rapide;marche active;marche soutenue'],
['marche_nordique','Marche nordique',6.8,'marche nordique'],
['dog','Promenade du chien',3,'promener le chien;promenade du chien;balade du chien'],
['hiking','Randonnée',6,'randonnee;rando;randonner;randonne'],
['cycling','Vélo',7.5,'velo;cyclisme;cycling;cycliste;faire du velo;pedale;pedalais;route'],
['vtt','VTT',8.5,'vtt;velo tout terrain'],
['velo_app','Vélo d’appartement',7,'velo d appartement;home trainer;velo stationnaire'],
['spinning','Spinning / RPM',8.5,'spinning;rpm;biking;cycle indoor'],
['velo_elec','Vélo électrique',4.5,'velo electrique;velo a assistance'],
['elliptique','Vélo elliptique',5,'elliptique;velo elliptique;cross trainer'],
['swimming','Natation',8,'natation;nage;nager;nageais;piscine;crawl;brasse;papillon'],
['aquagym','Aquagym',5.3,'aquagym;aqua gym;aquafitness'],
['football','Football',8,'football;foot;match de foot'],
['futsal','Futsal',8,'futsal;foot en salle'],
['basketball','Basketball',7.5,'basket;basketball'],
['handball','Handball',8,'handball;hand'],
['volley','Volley-ball',4,'volley;volleyball;volley ball'],
['beach_volley','Beach-volley',8,'beach volley;volley de plage'],
['rugby','Rugby',9,'rugby'],
['tennis','Tennis',7,'tennis'],
['padel','Padel',6,'padel'],
['badminton','Badminton',6,'badminton;bad'],
['squash','Squash',12,'squash'],
['pingpong','Tennis de table',4,'ping pong;tennis de table;pingpong'],
['golf','Golf',4.8,'golf'],
['baseball','Baseball',5,'baseball;softball'],
['hockey','Hockey',8,'hockey'],
['combat','Jiu-jitsu brésilien / grappling',8.5,'jiu jitsu;jjb;bjj;grappling;combat;sambo'],
['judo','Judo',10,'judo'],
['karate','Karaté',10,'karate'],
['taekwondo','Taekwondo',10,'taekwondo;taekwon do'],
['aikido','Aïkido',5,'aikido'],
['lutte','Lutte',6,'lutte'],
['boxing','Boxe',9,'boxe;boxing;sac de frappe;shadow boxing'],
['kickboxing','Kick-boxing / Muay Thaï',10,'kick boxing;kickboxing;muay thai;boxe thai;boxe pieds poings'],
['mma','MMA',11,'mma'],
['krav','Krav-maga',8,'krav maga;krav'],
['escrime','Escrime',6,'escrime'],
['crossfit','CrossFit',8.5,'crossfit;cross fit'],
['hiit','HIIT',9,'hiit;tabata;intervalles'],
['kettlebell','Kettlebell',9.8,'kettlebell'],
['callisthenics','Callisthénie / street workout',6,'callisthenie;street workout;pompes;tractions;barres'],
['abdos','Abdos / gainage',3.8,'abdos;abdominaux;gainage;planche'],
['jump_rope','Corde à sauter',11,'corde a sauter;corde'],
['step','Step',8.5,'step'],
['aerobic','Aérobic',7,'aerobic;aerobique'],
['zumba','Zumba',6.5,'zumba'],
['dance','Danse',5,'danse;danser;salsa;bachata;rock;valse;classique;modern jazz'],
['hiphop','Danse hip-hop',6,'hip hop;hiphop;breakdance'],
['yoga','Yoga',2.5,'yoga;hatha'],
['vinyasa','Yoga dynamique',4,'vinyasa;power yoga;ashtanga;yoga dynamique'],
['pilates','Pilates',3,'pilates'],
['stretching','Étirements',2.3,'etirements;stretching;souplesse'],
['taichi','Tai-chi',3,'tai chi;taichi;qi gong'],
['rowing','Aviron / rameur',7,'aviron;rameur;rowing;ergometre'],
['kayak','Canoë / kayak',5,'canoe;kayak;pagaie'],
['sup','Stand-up paddle',6,'stand up paddle;paddle;sup'],
['surf','Surf',3,'surf;surfe;bodyboard'],
['voile','Voile',3,'voile;catamaran'],
['escalade','Escalade',8,'escalade;bloc;varappe;grimpe;grimper'],
['ski','Ski alpin',6,'ski;skie;ski alpin;piste'],
['ski_fond','Ski de fond',9,'ski de fond'],
['snowboard','Snowboard',5.3,'snowboard;snow'],
['patin','Patinage',7,'patin a glace;patinage;patinoire;patine'],
['roller','Roller',7.5,'roller;rollers;patins a roulettes;skate;trottinette'],
['equitation','Équitation',5.5,'equitation;cheval;poney'],
['stairs','Escaliers',8.8,'escaliers;monter les escaliers;stairmaster'],
['trampoline','Trampoline',3.5,'trampoline'],
['gym','Gymnastique',3.8,'gymnastique;gym'],
['triathlon','Triathlon',10,'triathlon'],
['bowling','Bowling',3,'bowling'],
['billard','Billard',2.5,'billard'],
['petanque','Pétanque',3,'petanque'],
['menage','Ménage',3.3,'menage;nettoyage;ranger;passer l aspirateur'],
['jardin','Jardinage',4,'jardinage;jardin;tondre;bechage'],
['bricolage','Bricolage',3.5,'bricolage;bricoler;travaux'],
['demenage','Déménagement',7.5,'demenagement;demenager;porter des cartons']
].map(([key,name,met,al])=>({key,name,met,aliases:al.split(';').map(prep)}));
window.NP7_SPORTS=SPORTS;
SPORTS.forEach(s=>{if(typeof MET!=='undefined'&&!(s.key in MET))MET[s.key]=s.met});
// valeurs d'origine conservées pour les clés historiques
window.findSportAI=function(text){
  const t=' '+normUnits(frNumbers(prep(text)))+' ';let best=null,bl=0;
  SPORTS.forEach(sp=>sp.aliases.forEach(a=>{
    if(!a)return;const re=new RegExp('(^| )'+a.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')+'(?:s|e|es)?(?= )');
    if(re.test(t)&&a.length>bl){bl=a.length;best=sp}
  }));
  return best?{key:best.key,name:best.name,met:best.met,aliases:best.aliases}:undefined;
};
window.parseSportDuration=function(text){
  let s=normUnits(frNumbers(prep(text)));
  let m;
  if((m=s.match(/(\d+)\s*h\s*(\d{1,2})\b/)))return +m[1]*60+ +m[2];
  if(/\bune heure et demie?\b|\b1 heure et demi/.test(s))return 90;
  if((m=s.match(/(\d+(?:\.\d+)?)\s*(?:h|heures?|hr)\b/)))return Math.round(parseFloat(m[1])*60);
  if(/\bun quart d heure\b|\bquart d heure\b/.test(s))return 15;
  if(/\bdemi heure\b/.test(s))return 30;
  if(/\bune heure\b/.test(s))return 60;
  if((m=s.match(/(\d+)\s*(?:min|minutes?|mn)\b/)))return +m[1];
  if((m=s.match(/\b(\d+)\b/)))return +m[1];
  return 0;
};
})();
