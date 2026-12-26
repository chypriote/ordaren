// Places, roads and lands. The numbers are the ones of the world atlas (1200 x 680), which is only a scheme.
// ex() makes the land of the crevices about three times as wide, so this map is 1500 x 680. The left and right edges join.
const ex=x=>{const K=[[70,70],[104,122],[222,475],[250,550]];if(x<=70)return x;if(x>=250)return x+300;for(let i=1;i<4;i++)if(x<=K[i][0]){const[a,b]=K[i-1],[c,d]=K[i];return b+(x-a)*(d-b)/(c-a)}};
// Facts come from the decided project notes. "Proposal" marks what nobody has decided.
const PLACES=[
// name, type, x, y, kind, text, order
['Lumera','stilt',545,342,'Stilt town on an island of the Mere','One of the three towns on the islands of the Mere. In the old language it was Lumerast. The name wore down, as the names of all cities did.'],
['Perla','stilt',478,296,'Stilt town on an island of the Mere','A town on the north-west island. The deep water, where the safe fish live, is near.'],
['Nerisa','stilt',690,331,'Stilt town on an island of the Mere','A town on the east island, at the edge of the deep water.'],
['Silvara','shore',397,270,'City on the shore of the Mere','The road Virshon goes through this city, between the great forest and the tides.'],
['Tidora','stilt',412,292,'Stilt town on the shore of the Mere','At low tide it stands on mud, and at high tide on water. Life follows the tide, not the light.'],
['Runela','stilt',425,352,'Stilt town on the shore of the Mere','A town on the west shore, near the fortress Fulmand.'],
['Ponteva','stilt',688,382,'Stilt town on the shore of the Mere','It stands near the place where the river Vell leaves the Mere.'],
['Jovana','stilt',766,318,'Stilt town on the shore of the Mere','The most eastern town of the Mere, below the fortress Tremond.'],
['','stilt',462,374,'Stilt village without a name','The south shore has several villages like this one.'],
['','stilt',520,392,'Stilt village without a name','The south shore has several villages like this one.'],
['','stilt',590,398,'Stilt village without a name','The south shore has several villages like this one.'],
['','stilt',655,390,'Stilt village without a name','The south shore has several villages like this one.'],
['Dovala','shore',735,418,'City at the river Vell','Here the road Fershon crosses the river Vell. A branch of the road goes south to Dervand.'],
['Estula','shore',800,460,'City on the shore of Mirova','It stands on the north-west shore of the small sea, near the mouth of the Vell.'],
['Brinella','shore',884,502,'City on the shore of Mirova','The road Brashon passes here on its way to Ondrant.'],
['Ferrun','mine',322,432,'Town of miners and blacksmiths','Metal ore comes from the rim of the old crater. All the world needs this metal, so much of it leaves the town raw.'],
['Bonavo','farm',44,214,'Farm city','The road Lumshon starts here and goes straight through the crevices to the Mere.'],
['Ventaro','farm',44,352,'Farm city','A city in the farmlands, on the free road Granshon.'],
['Orzello','farm',1160,214,'Farm city','The road Cinshon ends here, after the volcano pass. In the old language the city was Orzellond.'],
['Palumo','farm',1160,410,'Farm city','A city in the farmlands, on the free road Granshon, near the busy road Orshon.'],
['Pluvi','enclave',352,240,'Enclave of the Olmiri','The Olmiri built it around a sacred tree. They fight for these trees.'],
['Umbri','enclave',452,236,'Enclave of the Olmiri','It stands deep in the forest, below the high range. The leaves of the sacred tree shine at night.'],
['Zenri','enclave',742,236,'Enclave of the Olmiri','It stands around a sacred tree with white bark. Only the oldest trees have roots that reach the magic water.'],
['Amari','enclave',842,246,'Enclave of the Olmiri','The most eastern enclave, near the feet of the volcanoes.'],
['Sorenamai','ruin',765,545,'Ruined city','The ancestors of the Sorenai built it on the old coast, before the southern sea died. The road Salshon ends here.'],
['Lianoramai','soren',978,549,'Settlement of the Sorenai','The north settlement. Very old lava became good soil here. Warlords of the Ondavan try to take it.'],
['Izumeramai','soren',905,571,'Settlement of the Sorenai','The middle settlement, on the good soil around an extinct volcano.'],
['Baranomai','soren',888,598,'Settlement of the Sorenai','The south settlement, where the volcano range ends in the Dry Sea.'],
['Fulmand','fort',331,314,'Main fortress of Belisond','The road Lumshon ends here, on the rim of the Mere.','Belisond'],
['Grallant','fort',366,394,'Main fortress of Severast','The road Fonshon climbs to this fortress, on the rim of the Mere.','Severast'],
['Tremond','fort',835,314,'Main fortress of Tessalorn','Three roads meet here: Cinshon, Brashon and Virshon.','Tessalorn'],
['Morgand','fort',800,394,'Main fortress of Luctarond','The road Orshon ends here, and Fershon begins.','Luctarond'],
['Dervand','fort',762,498,'Main fortress of Quintavorn','It stands on the west shore of Mirova.','Quintavorn'],
['Lirand','fort',772,264,'Main fortress of Ambrast','It stands on the north-east rim of the Mere, at the edge of the forest.','Ambrast'],
['Ondrant','fort',842,524,'Main fortress of Galbrond','It stands on the south shore of Mirova, at the end of the road Brashon.','Galbrond'],
['Bassand','fort',434,480,'Main fortress of Dolmarast','It stands at the west end of the old low range. The road Salshon passes it on the way to the Dry Sea.','Dolmarast'],
['Sordant','knight',222,450,'Settlement of Severast','It stands east of the crevices, on the road Fonshon.','Severast'],
['Ravand','knight',100,462,'Settlement of Severast','It stands west of the crevices, on the road Fonshon.','Severast'],
['Vitrand','knight',180,216,'Settlement of Belisond','It stands on the road Lumshon, where the crevices end.','Belisond'],
['Pulsant','knight',905,466,'Settlement of Luctarond','The busiest gate of Ordaren. The roads Orshon and Brashon meet here.','Luctarond'],
['Dorand','knight',1022,474,'Settlement of Luctarond','It watches the side of the farmlands, south of the lava fields.','Luctarond'],
['Norvant','knight',925,164,'Settlement of Tessalorn','It stands between the active volcanoes and the high range.','Tessalorn'],
['Cendrand','knight',890,382,'Settlement of Galbrond','It stands at the feet of the volcanoes, on the road Brashon.','Galbrond'],
['Calmand','knight',570,432,'Settlement of Quintavorn','It stands on the safe road Fershon, south of the Mere.','Quintavorn'],
['Sombrand','knight',420,257,'Settlement of Ambrast','It stands on the dark forest shore, on the road Virshon.','Ambrast'],
['Selmand','knight',560,533,'Settlement of Dolmarast','It stands where the grassland becomes the Dry Sea. On most days, a patrol meets nobody.','Dolmarast'],
].map(([n,t,x,y,k,d,o])=>({n,t,x:ex(x),y,k,d,o}));
// Fortresses and settlements that hide the name of a huge beast (decided; the knights forgot it)
const HIDDEN={Fulmand:'Storm carrier',Grallant:'Stilt walker',Tremond:'Tremor',Pulsant:'Tremor',Morgand:'Mirage',Dervand:'Drifter',Sordant:'Silence',Vitrand:'Shatterer'};
const ROADS=[
['Fonshon','Severast',4,[[-10,456],[60,452],[100,462],[130,464],[222,450],[290,412],[366,396]]],
['Fershon','Quintavorn',2.4,[[366,396],[430,422],[520,430],[570,433],[650,430],[735,419],[800,396]]],
['Fershon','Quintavorn',2.4,[[735,419],[718,445],[726,472],[762,498]]],
['Orshon','Luctarond',4,[[800,396],[860,430],[905,466],[950,472],[1022,474],[1080,484],[1150,478],[1210,456]]],
['Lumshon','Belisond',4,[[44,214],[100,208],[180,217],[250,254],[300,292],[331,315]]],
['Brashon','Galbrond',2.8,[[835,315],[876,344],[890,383],[898,428],[905,466],[900,488],[884,503],[866,520],[842,525]]],
['Salshon','Dolmarast',2.2,[[442,424],[430,450],[434,481],[470,522],[560,534],[660,541],[760,547]]],
['Virshon','Ambrast',2.2,[[331,313],[360,290],[397,271],[420,258],[500,224],[583,216],[666,224],[730,246],[772,265],[806,290],[835,314]]],
['Cinshon','Tessalorn',2.8,[[835,314],[880,290],[908,250],[914,200],[925,165],[960,148],[1000,146],[1060,148],[1120,168],[1160,214]]],
['Granshon','',2.2,[[44,214],[50,280],[44,352],[52,400],[48,452]]],
['Granshon','',2.2,[[1160,214],[1150,300],[1160,410],[1156,440],[1160,476]]],
['Granshon','',2.2,[[1160,214],[1185,205],[1215,206],[1244,214]]]];
const COLOR={Severast:'#a11d22',Luctarond:'#c08a14',Belisond:'#8a3a1c',Tessalorn:'#4a5d6b',Galbrond:'#00664f',Quintavorn:'#2a4aa8',Ambrast:'#1c3866',Dolmarast:'#33302c','':'#6a5a40'};
const RIVERS=[
['',[[438,176],[446,205],[432,226],[452,250],[462,268]]],['',[[655,180],[646,204],[662,222],[650,250]]],['',[[716,180],[728,208],[708,236],[718,262]]],
['',[[36,112],[20,170],[36,235],[16,300],[34,370],[18,440],[26,500]]],['',[[1168,112],[1180,170],[1172,235],[1184,300],[1172,370],[1184,440],[1172,500]]],
['Vell',[[706,366],[728,388],[736,416],[770,430],[778,452],[808,474]]],
['',[[120,640],[128,620],[150,604],[165,590]]],['',[[235,640],[222,622],[200,606],[185,590]]],['',[[985,640],[994,622],[1016,604],[1030,590]]],['',[[1050,640],[1044,620],[1046,604],[1040,592]]],['',[[1105,640],[1092,622],[1070,606],[1052,590]]]];
for(const r of ROADS)r[3].forEach(q=>q[0]=ex(q[0]));for(const r of RIVERS)r[1].forEach(q=>q[0]=ex(q[0]));
// the rivers of the rift, already in the wide numbers
RIVERS.push(['',[[112,112],[96,134],[118,150],[142,171]]],['',[[312,112],[262,138],[208,146],[151,171]]],['',[[430,116],[418,142],[436,172],[424,206],[440,238],[452,262]]]);
const LANDS=[
// id, label, x, y, size, text, picture, more label positions
['ash','Ash waste',600,62,30,'A harsh desert behind the high range, all around the north pole. Ash falls like rain and it burns. The clouds clash, and this makes acid rain, lightning and all the magic of the world. Thick ash buries the old ice.','ash-waste.jpg'],
['range','High range',985,112,15,'The young, sharp mountains stand along the whole edge of the ash waste, on both faces of the world. Rain and snow here feed the rivers that go to the Mere, the rift lakes and the farmlands.','',[[150,112],[600,172]]],
['forest','Great forest',600,224,24,'Giant trees stand above a thick jungle, and rain falls almost all the time. The wood builds the houses and the stilts. The biggest trees are magical, and sacred to the Olmiri.','forest-sacred-tree.jpg'],
['mere','The Mere',596,316,34,'One huge, shallow lake in an old impact crater, with very strong tides. The same place is water, then ground. Flat rafts carry people and goods, because the way over water is faster than the way over land.','mere-low-tide.jpg'],
['rim','Crater rim',300,350,11,'A broken ring of cliffs around the Mere, rich in metal ore. Most main fortresses of the knights stand here.',''],
['grass','Grassland',250,512,17,'Green grass with deep roots, between the Mere and the Dry Sea. The plain grazer lives here, the most common large animal.','',[[610,514]]],
['low','Old low range',590,482,13,'Two plates collided here long ago. The mountains are old, low and round now.',''],
['rift','Rift lakes and crevices',165,335,20,'The plates pull apart here. Hot water rises through the cracks, and magical stones grow on the walls. Bandits hide in the crevices, and large monsters hunt there.','rift-crevices.jpg'],
['volcano','Volcanoes',964,352,14,'A belt of active volcanoes with round crater lakes. The range goes far south and ends slowly in the Dry Sea, where the volcanoes are extinct.',''],
['lava','Lava fields',1068,300,16,'Black, young lava. Very old lava breaks down into rich, dark soil.',''],
['farm','Farmlands',1158,320,14,'The population center of the world, on old lava soil. People work the fields by hand. There are two harvests in each year.','farmlands.jpg',[[36,290]]],
['mirova','Mirova',838,484,13,'A small, salty sea in a second impact crater. It holds the last water of the dead southern sea. The Ondavan fight each other over it.',''],
['drysea','Dry Sea',560,592,30,'The floor of a sea that died: salt, bare stone and old ruins. Cold, dry wind falls from the south ice and uncovers what the sea left.','dry-sea.jpg'],
['trunks','Stone forest',375,566,11,'River mud buried the forest of the old coast. Its trunks turned to stone, and the wind uncovered them.',''],
['salt','Salt flat',172,585,11,'The last water of the sea stood here and left its salt. In the warm season, meltwater rivers from the ice end here.','',[[1038,585]]],
['ice','South ice',600,664,16,'The world became colder, and the ice took the water of the southern sea.','']
].map(([id,n,x,y,s,d,img,more=[]])=>({id,n,s,d,img,at:[[x,y],...more].map(q=>[ex(q[0]),q[1]])}));
const BEASTS=[
// people's word, name from the ash, picture, places, land, text, mark on people
['Stilt walker','Undamur','stilt-walker.jpg',[[420,52]],'Ash waste','Its legs are as tall as towers, and its small body is lost in the clouds. One stride can cross a village.','The roads in its country zigzag, and nobody remembers why.'],
['Storm carrier','Zurragan','storm-carrier.jpg',[[790,48]],'Ash waste','Nobody sees a body, only one dark storm that moves against the wind.','Knights still bury their swords before a storm, as a ceremony.'],
['Shatterer','Issurit','shatterer.jpg',[[95,300],[1090,40]],'Ash waste and crevices','The only fast one. It runs on dozens of glass legs that break at each step and grow again.','Sweepers with brooms walk behind the caravans.'],
['Silence','Ur','silence.jpg',[[205,395],[250,36]],'Ash waste and crevices','A vast throat that eats sound. A valley stays quiet for days after it passes.','Knights still practice hand signals, as a ceremony.'],
['Mirage','Amuruma','mirage.jpg',[[420,606]],'Ash waste and Dry Sea','Its heat bends the light. It looks small and far away when it is near.','Parents use it to frighten children who are not nice.'],
['Tremor','Domurdom','tremor.jpg',[[1010,196]],'Volcano range','Low and very wide. Each of its steps is a small earthquake, and a volcano may answer.','People think that it is only an earthquake and an eruption.'],
['Drifter','Eolur','drifter.jpg',[[1130,600]],'Dry Sea','It is swollen with gas and floats low on the wind. Its six long legs tear off roofs.','After it passes, people think that it was a storm.']
].map(([n,a,img,at,land,d,mark])=>({n,a,img,at:at.map(q=>[ex(q[0]),q[1]]),land,d,mark}));
