<!-- Made from README.be.md by scripts/site-sync.ts. Edit that file, then run "npm run site:sync". -->
<h1 align="center">Multitrack Switcher dla DaVinci Resolve<br><sub>Biaspłatny aŭtamatyčny šmatkamierny mantaž z adkrytym kodam, i ŭ biaspłatnym Resolve taksama</sub></h1>

<p align="center">
  <a href="https://github.com/it-beard/multitrack-switcher/blob/main/README.be-latn.md"><img src="docs/images/premiere.svg" alt="Multitrack Switcher · Premiere Pro ↗"></a>
  <img src="docs/images/resolve.svg" alt="Biahučy redaktar — DaVinci Resolve">
</p>

<p align="center"><a href="README.md">English</a> · <a href="README.be.md">Беларуская</a> · <b>Łacinka</b> · <a href="README.pl.md">Polski</a></p>

<p align="center">
  <b>Aŭtamatyčny šmatkamierny mantaž padkastaŭ i intervju ŭ DaVinci Resolve.</b><br>
  Instrumient słuchaje kožny mikrafon i pieraklučaje kamieru na taho, chto havoryć. Biez padpiski, bieź licenzijnaha kluča, a kožnaje rašeńnie možna padładzić pad siabie.
</p>

<p align="center">
  <a href="https://it-beard.github.io/multitrack-switcher-davinci/app/?lang=be-Latn"><img src="https://img.shields.io/badge/open-the%20page-2ea44f" alt="Adkryć staronku dla biaspłatnaha DaVinci Resolve"></a>
  <a href="https://github.com/it-beard/multitrack-switcher-davinci/releases/latest"><img src="https://img.shields.io/github/v/release/it-beard/multitrack-switcher-davinci?label=Studio%20plugin&color=2ea44f" alt="Apošni reliz płahina dla Resolve Studio"></a>
  <a href="LICENSE"><img src="https://img.shields.io/github/license/it-beard/multitrack-switcher-davinci" alt="Licenzija Apache-2.0"></a>
  <img src="https://img.shields.io/badge/DaVinci%20Resolve-21-ff5a5a" alt="DaVinci Resolve 21">
  <img src="https://img.shields.io/badge/price-free-brightgreen" alt="Biaspłatna">
  <a href="https://github.com/it-beard/multitrack-switcher-davinci/stargazers"><img src="https://img.shields.io/github/stars/it-beard/multitrack-switcher-davinci?style=flat&color=e3b341" alt="Zorki na GitHub"></a>
</p>

<p align="center">
  <img src="docs/images/hero.be-latn.png" width="880" alt="Multitrack Switcher dla DaVinci Resolve: biaspłatny instrumient z adkrytym kodam, jaki słuchaje kožny mikrafon i pieraklučaje šmatkamierny padkast na taho, chto havoryć">
</p>

Multitrack Switcher dla DaVinci Resolve — heta biaspłatny instrumient z adkrytym zychodnym kodam, jaki aŭtamatyčna manciruje šmatkamiernyja padkasty i intervju. Jon vymiaraje huk ź mikrafona kožnaha ŭdzielnika, vyznačaje, chto i kali havoryć, i adpaviedna pieraklučaje kamiery: kamiera ŭdzielnika, pakul jon havoryć, ahulny płan, kali ludzi havorać adnačasova, i karotkaja pierabiŭka, kali adzin čałaviek havoryć daŭžej za 35 siekund.

Jon isnuje ŭ dvuch varyjantach z adnym ruchavikom. Dla **biaspłatnaha DaVinci Resolve** heta [veb-staronka](https://it-beard.github.io/multitrack-switcher-davinci/app/?lang=be-Latn): vy ekspartujecie tajmłajn z Resolve, pieraciahvajecie jaho na staronku i impartujecie zmantavany tajmłajn nazad. Dla **DaVinci Resolve Studio** heta płahin, jaki robić toje samaje ŭnutry Resolve dźviuma knopkami. Abodva pracujuć na vašym kampjutary, ničoha nie kaštujuć, ich zychodny kod apublikavany pad licenzijaj Apache-2.0, i im nie patrebny ni ŭlikovy zapis, ni licenzijny kluč.

Heta adpaviednik [Multitrack Switcher dla Adobe Premiere Pro](https://github.com/it-beard/multitrack-switcher/blob/main/README.be-latn.md) dla DaVinci Resolve, i mantaž jon robić taki samy.

**[Adkryć staronku dla biaspłatnaha Resolve](https://it-beard.github.io/multitrack-switcher-davinci/app/?lang=be-Latn)** · **[Spampavać płahin dla Studio](https://github.com/it-beard/multitrack-switcher-davinci/releases/latest)** · [Sajt](https://it-beard.github.io/multitrack-switcher-davinci/be-latn/) · [Jaki varyjant?](#jaki-varyjant-mnie-patrebny) · [Chutki start](#chutki-start-jak-zmantavać-vypusk) · [Nałady](#što-možna-naładzić-u-multitrack-switcher) · [Paraŭnańnie z AutoPod](#čym-multitrack-switcher-adroźnivajecca-ad-autopod) · [Chutkaść](#nakolki-chutki-multitrack-switcher) · [Pytańni](#častyja-pytańni)

| Koratka | |
| --- | --- |
| Cana | Biaspłatna ($0) |
| Licenzija | [Apache-2.0](LICENSE), adkryty zychodny kod |
| Biahučaja viersija | 1.1.0 |
| Pracuje z | DaVinci Resolve 21 i DaVinci Resolve Studio 21 |
| Biaspłatny Resolve | [Veb-staronka](https://it-beard.github.io/multitrack-switcher-davinci/app/?lang=be-Latn): ničoha nie treba ŭstaloŭvać, vašy fajły zastajucca ŭ braŭziery |
| Resolve Studio | Płahin Workflow Integration, u mieniu **Workspace > Workflow Integrations** |
| Pravierana | Staronka: u Chrome na macOS ź biaspłatnym DaVinci Resolve 21.2.2. Płahin dla Studio: tolki aŭtamatyčnymi testami, [u sapraŭdnym Resolve Studio jašče nie](#has-the-studio-plugin-been-tested) |
| Chutkaść | 6 s na analiz vypusku praciahłaściu 2 h 25 chv ź mikrafonami ŭ WAV, mienš za 0,1 s na mantaž ([jak vymiarałasia](#nakolki-chutki-multitrack-switcher)) |
| Nałady | 3 presiety tempu i 9 naład, z papiarednim prahladam mantažu |
| Movy paneli | Anhlijskaja, biełaruskaja (kirylicaj abo łacinkaj) i polskaja, pieraklučajucca ŭ samoj paneli |
| Internet | Adkrytaja staronka bolš ničoha nie prosić u internecie. Płahin tolki praviaraje i spampoŭvaje svaje abnaŭleńni. Vaš huk zastajecca na vašym kampjutary |

Nazvy knopak i naład padadzieny tut tak, jak jany napisany ŭ biełaruskaj paneli. Panel adkryvajecca pa-anhlijsku: kab pieraklučyć movu, vybierycie **Łacinka** ŭ poli **Language · Мова · Język** unizie paneli. Mieniu samoha DaVinci Resolve zastajucca anhlijskimi.

## Navošta patrebny Multitrack Switcher?

<img src="docs/images/panel-demo.be-latn.gif" align="right" width="350" alt="Panel Multitrack Switcher u pracy: čytańnie fajła tajmłajna, vymiareńnie mikrafonaŭ i prymierka stylaŭ «Uraŭnavažany», «Žvavy» i «Spakojny» da płana mantažu">

Multitrack Switcher biare na siabie samuju marudnuju častku šmatkamiernaha mantažu — pieraklučeńnie kamier uručnuju — i pakidaje rašeńni za vami.

- **Biaspłatna, i ŭ biaspłatnym Resolve taksama.** Ni padpiski, ni probnaha pieryjadu, jaki zakančvajecca, ni licenzijnaha kluča, ni ŭlikovaha zapisu. Resolve Studio nie patrebny.
- **Adkryty zychodny kod.** Apache-2.0. Možna pračytać, jak instrumient prymaje rašeńni, źmianić jaho i sabrać ułasnuju viersiju.
- **Chutka.** Dvuchkamierny vypusk na 2 h 25 chv ź mikrafonami ŭ WAV analizujecca za 6 siekund i režacca za dolu siekundy. [Jak heta vymiarałasia](#nakolki-chutki-multitrack-switcher).
- **Hnutkija nałady.** Presiet tempu dla chutkaha startu i dzieviać naład za im: najkaraciejšy płan, pierabiŭki, adnačasovaja havorka, adčuvalnaść da maŭleńnia, čužy hołas u mikrafonie i inšaje.
- **Mantaž vidać zahadzia.** Panel maluje płan mantažu jak tajmłajn ź ličbami. Źmianicie styl — i płan adrazu abnovicca, biez paŭtornaha vymiareńnia huku.
- **Vaš mantaž u biaśpiecy.** Vynik zaŭsiody źjaŭlajecca jak novy tajmłajn, a toj, što byŭ, zastajecca takim, jak byŭ.
- **Ničoha nie renderycca.** Mikrafony vymiarajucca prosta ŭ vašych miedyjafajłach, tamu nie treba čakać, pakul Resolve adrenderyć huk.
- **Pradkazalna.** Toj samy huk i tyja samyja nałady zaŭsiody dajuć adnolkavy mantaž. Ničoha vypadkovaha.
- **Pryvatna.** Usio pracuje na vašym kampjutary. Staroncy zabaroniena što-niebudź kudy-niebudź adpraŭlać, a płahin źviartajecca tolki da GitHub, kab znajści i spampavać svaje abnaŭleńni.

<sub>Animacyja pakazvaje sapraŭdnuju staronku z vydumanaj razmovaj.</sub>

<br clear="right">

## Jaki varyjant mnie patrebny?

Kali ŭ vas biaspłatny DaVinci Resolve, karystajciesia veb-staronkaj, a kali DaVinci Resolve Studio — płahinam. Staronka pracuje i z Resolve Studio.

| | Biaspłatny DaVinci Resolve | DaVinci Resolve Studio |
| --- | --- | --- |
| Što heta | [Veb-staronka](https://it-beard.github.io/multitrack-switcher-davinci/app/?lang=be-Latn) | Płahin Workflow Integration |
| Ustalavańnie | Nie patrebna | Skapiravać adnu papku ([jak](#jak-ustalavać-multitrack-switcher)) |
| Jak traplaje tajmłajn | Vy ekspartujecie jaho: **File > Export > Timeline…**, jak fajł `.drt` | Płahin čytaje adkryty tajmłajn |
| Jak čytajecca huk | Vy dadajacie na staronku miedyjafajły abo ich papku | Płahin čytaje fajły z vašaha dyska |
| Jak viartajecca mantaž | Vy impartujecie fajł, jaki daje staronka: **File > Import > Timeline…** | Novy tajmłajn źjaŭlajecca ŭ vašym prajekcie |
| Markiery zamiest mantažu | Kopija tajmłajna z markieram na kožnaj zapłanavanaj sklejcy | Markiery na samim tajmłajnie |
| Abnaŭleńni | Zaŭsiody najnoŭšaja viersija: heta veb-staronka | Płahin ustaloŭvaje ich sam |

Čamu varyjant dla biaspłatnaha Resolve pracuje praz fajły: u biaspłatnym DaVinci Resolve nie moža pracavać nijaki płahin. Pačynajučy ź viersii 19.1 skrypt nie moža adkryć tam panel, a pačynajučy ź viersii 21.1 inšyja prahramy nie mohuć im kiravać; ciapier dla abodvuch patrebny Resolve Studio. Fajł tajmłajna — adzinyja dźviery, jakija zastalisia adčynienymi, i ŭłasny farmat tajmłajnaŭ Resolve (`.drt`) pranosić praź ich mantaž, nie hublajučy ničoha z taho, što jašče jość na tajmłajnie.

## Jak pracuje Multitrack Switcher?

Vy dajacie jamu sinchranizavany tajmłajn, pakazvajecie, jaki mikrafon adpaviadaje jakoj kamiery, i naciskajecie dźvie knopki. Astatniaje Multitrack Switcher robić sam, za piać krokaŭ.

1. **Pieradajcie tajmłajn.** U biaspłatnym Resolve ekspartujcie jaho jak fajł `.drt` i pieraciahnicie na staronku razam ź miedyjafajłami. U Resolve Studio adkryjcie płahin: jon čytaje adkryty tajmłajn.
2. **Pakažycie, chto dzie.** Adznačcie aŭdyjadarožki, jakija źjaŭlajucca mikrafonami, i pakažycie paneli, kaho zdymaje kožnaja kamiera abo što heta ahulny płan. Panel sama prapanuje pary `V1`/`A1`, `V2`/`A2` i hetak dalej, tamu časta mianiać ničoha nie treba.
3. **Naciśnicie Analizavać.** Panel vymiaraje kožny mikrafon u jaho miedyjafajle i maluje płan: pa adnoj pałasie na kožnuju kamieru i na kožnaha ŭdzielnika, z kolkaściu sklejek i siaredniaj daŭžynioj płana.
4. **Vybierycie styl.** «Spakojny», «Uraŭnavažany» abo «Žvavy», ź pierabiŭkami abo biez. Płan pieramaloŭvajecca adrazu, tamu varyjanty možna paraŭnać, pakul ničoha nie parezana.
5. **Naciśnicie Zmantavać.** Vy atrymlivajecie novy tajmłajn, zmantavany płan za płanam: u Resolve Studio — adrazu ŭ prajekcie, u biaspłatnym Resolve — jak fajł dla impartu.

Jašče sumniavajeciesia? **Tolki markiery** zamiest mantažu stavić markier na kožnaj zapłanavanaj sklejcy, kab płan možna było pravieryć na sapraŭdnym tajmłajnie.

<p align="center">
  <img src="docs/images/resolve-timeline.png" width="880" alt="Tajmłajn DaVinci Resolve z vypuskam na 2 h 25 chv paśla mantažu ŭ Multitrack Switcher: dźvie darožki kamier razrezany na kožnaj źmienie ŭdzielnika, kamiera pa-za kadram adklučana">
</p>
<p align="center"><sub>Testavy tajmłajn na 2 h 25 chv u biaspłatnym DaVinci Resolve 21 adrazu paśla impartu mantažu: abiedźvie darožki kamier razrezany na kožnaj źmienie płana, a kamiera, jakoj niama ŭ kadry, adklučana.</sub></p>

## Dla čaho pryznačany Multitrack Switcher?

Multitrack Switcher zrobleny dla zapisaŭ, dzie ŭ kožnaha ŭdzielnika jość svaja mikrafonnaja darožka:

- **Videapadkasty** z asobnaj kamieraj na kožnaha viadoŭcu i hościa, z ahulnym płanam abo bieź jaho.
- **Intervju** i razmovy, źniatyja na dźvie ci try kamiery.
- **Kruhłyja stały i panelnyja dyskusii** ź niekalkimi ŭdzielnikami, u kožnaha ź jakich svoj mikrafon.
- **Dystancyjnyja zapisy**, dzie kožny ŭdzielnik prychodzić asobnaj videa- i aŭdyjadarožkaj.
- **Doŭhija vypuski.** Dźvie z pałovaj hadziny analizujucca za siekundy.

Vy vybirajecie temp, praviarajecie płan da taho, jak niešta budzie parezana, i paśla ŭsio roŭna možacie źmianić lubuju asobnuju sklejku, jak u lubym inšym tajmłajnie.

## Jak ustalavać Multitrack Switcher?

Dla biaspłatnaha DaVinci Resolve ustaloŭvać ničoha nie treba: adkryjcie [staronku](https://it-beard.github.io/multitrack-switcher-davinci/app/?lang=be-Latn). Dla DaVinci Resolve Studio skapirujcie papku płahina ŭ papku płahinaŭ Resolve i pierazapuścicie Resolve.

### Biaspłatny DaVinci Resolve

Adkryjcie **<https://it-beard.github.io/multitrack-switcher-davinci/app/?lang=be-Latn>** u braŭziery. Heta ŭsio.

WAV-fajły čytaje luby sučasny braŭzier. Kab pračytać huk unutry fajłaŭ kamier (AAC u MOV abo MP4), staroncy patrebny braŭzier, jaki ŭmieje dekadavać dla jaje aŭdyja, naprykład Chrome abo Edge. Staronka praviarałasia ŭ Chrome.

### DaVinci Resolve Studio

1. Spampujcie `multitrack-switcher-resolve-studio-<viersija>.zip` z [apošniaha reliza](https://github.com/it-beard/multitrack-switcher-davinci/releases/latest) i raspakujcie archiŭ.
2. Pieraniasicie papku `com.itbeard.multitrackswitcher` u papku Resolve dla płahinaŭ Workflow Integration. Kali takoj papki jašče niama, stvarycie jaje.
   - macOS: `/Library/Application Support/Blackmagic Design/DaVinci Resolve/Workflow Integration Plugins/`
   - Windows: `%PROGRAMDATA%\Blackmagic Design\DaVinci Resolve\Support\Workflow Integration Plugins\`
3. Pierazapuścicie DaVinci Resolve Studio i vybierycie **Workspace > Workflow Integrations > Multitrack Switcher**.

Płahin razmaŭlaje z Resolve praz ułasny modul Blackmagic `WorkflowIntegration.node`, jaki jon biare z vašaj ustaloŭki Resolve. U archiŭ dla spampoŭvańnia hety fajł nie ŭvachodzić.

<a id="has-the-studio-plugin-been-tested"></a>**Ci praviaraŭsia płahin dla Studio?** U sapraŭdnym DaVinci Resolve Studio jašče nie: u aŭtara jość tolki biaspłatnaja viersija. Usio, što robić sam płahin, pakryta aŭtamatyčnymi testami, jakija zapuskajuć jaho ź imitacyjaj Resolve, a fajły tajmłajnaŭ jon zapisvaje tyja samyja, što i staronka, i jany pravierany ŭ sapraŭdnym Resolve. Kali ŭ vašym Resolve Studio niešta nie pracuje, kali łaska, [stvarycie issue](https://github.com/it-beard/multitrack-switcher-davinci/issues); tym časam staronka pracuje i z Resolve Studio.

## Chutki start: jak zmantavać vypusk?

Sinchranizujcie kamiery i mikrafony ŭ tajmłajnie, pieradajcie tajmłajn Multitrack Switcher, pakažycie, chto dzie, naciśnicie **Analizavać**, a potym **Zmantavać**.

### 1. Padrychtujcie tajmłajn

Sinchranizujcie kamiery i mikrafony tak, jak rabili b dla ručnoha mantažu. Kožnamu ŭdzielniku patrebny mikrafon na asobnaj aŭdyjadarožcy, bo mienavita tak panel vyznačaje, chto havoryć.

Panel umieje rezać tajmłajny dvuch vidaŭ. Vybar pamiž imi — u poli **Što rezać** uviersie paneli.

| Vaš tajmłajn | Vybar u poli **Što rezać** | Što atrymajecca |
| --- | --- | --- |
| Kamiery lažać adna nad adnoj na videadarožkach tajmłajna (`V1`, `V2`, ...) | Darožki kamier hetaha tajmłajna | Novy tajmłajn z nazvaj `<vaš tajmłajn> - cut`, razrezany na kožnaj źmienie płana, dzie kamiery pa-za kadram adklučany abo vydaleny |
| U tajmłajnie lažyć šmatkamierny klip | Šmatkamierny klip | Novy tajmłajn z nazvaj `<vaš tajmłajn> - multicam cut`, u jakim šmatkamierny klip mianiaje rakurs na kožnaj sklejcy |

Dla šmatkamiernaha klipa mikrafony — heta huk jaho rakursaŭ: pa adnym udzielniku na rakurs abo pa adnym na aŭdyjadarožku ŭnutry šmatkamiernaha klipa. Klip moža pačynacca ŭ lubym miescy tajmłajna i być abrezanym.

### 2. Mantaž u biaspłatnym DaVinci Resolve

1. U Resolve vyłučycie tajmłajn i vybierycie **File > Export > Timeline…**. Vybierycie typ fajła **DaVinci Resolve Timeline Files (\*.drt)** i zachavajcie fajł.
2. Adkryjcie [staronku](https://it-beard.github.io/multitrack-switcher-davinci/app/?lang=be-Latn) i pieraciahnicie na jaje fajł `.drt`.
3. U raździele **Miedyjafajły** dadajcie fajły, jakija pieraličvaje staronka, abo prosta papku, u jakoj jany lažać. Jany tolki čytajucca, u vašym braŭziery; ničoha nikudy nie adpraŭlajecca.
4. U raździele **Mikrafony** adznačcie aŭdyjadarožki, na jakich zapisany mikrafon adnaho čałavieka. U raździele **Kamiery** pakažycie, chto ŭ kadry kožnaj kamiery: udzielnik, ahulny płan abo heta ŭvohule nie kamiera.
5. Naciśnicie **Analizavać**, a potym padbiarycie **Styl**, pakul płan nie budzie vyhladać jak treba.
6. Naciśnicie **Zmantavać**. Staronka addaść vam fajł `<vaš tajmłajn> - cut.drt`.
7. Viarniciesia ŭ Resolve i ŭ tym samym prajekcie vybierycie **File > Import > Timeline…** i pakažycie hety fajł. Mantaž źjavicca jak novy tajmłajn, źviazany ź miedyjafajłami, jakija ŭžo jość u vašym prajekcie.

### 2. Mantaž u DaVinci Resolve Studio

1. Adkryjcie tajmłajn i vybierycie **Workspace > Workflow Integrations > Multitrack Switcher**. Kali piarojdziecie da inšaha tajmłajna, naciśnicie **Abnavić**.
2. U raździełach **Mikrafony** i **Kamiery** pakažycie, chto dzie.
3. Naciśnicie **Analizavać**, a potym padbiarycie **Styl**, pakul płan nie budzie vyhladać jak treba.
4. Naciśnicie **Zmantavać** abo **Tolki markiery**. Novy tajmłajn adkryjecca ŭ vašym prajekcie.

Karysna viedać:

- **Uziać WAV…** pobač ź mikrafonam vymiaraje fajł, jaki vy vybierycie, zamiest miedyjafajłaŭ samoj darožki. Jon musić pačynacca tam, dzie pačynajecca tajmłajn z kamierami. Karystajciesia hetym, kali miedyjafajły darožki pračytać niemahčyma: aŭdyjafarmat, jakoha panel nie viedaje, abo klip, jaki nie źjaŭlajecca miedyjafajłam.
- Panel čytaje huk z fajłaŭ WAV, a taksama z fajłaŭ MOV, MP4 i M4A ź niaścisnutym hukam abo hukam AAC. Klip prajhraje tyja kanały, jakija prajhraje jaho darožka: levy kanał stereafajła moža być adnym udzielnikam, a pravy — druhim.
- Adklučanyja klipy na darožcy mikrafona ličacca cišynioj.
- Impartujcie mantaž u toj prajekt, ź jakoha ekspartavaŭsia tajmłajn. Resolve źviazvaje novy tajmłajn z klipami, jakija ŭžo jość u Media Pool, tamu ničoha nie impartujecca dvojčy.
- Usio astatniaje na vašym tajmłajnie — kolerakarekcyja, efiekty, citry, aŭdyjadarožki — viartajecca takim, jak było: panel źmianiaje tolki klipy kamier.
- Panel razmaŭlaje pa-anhlijsku, pa-biełarusku (kirylicaj abo łacinkaj) i pa-polsku. Adkryvajecca jana pa-anhlijsku; kab pieraklučyć, vybierycie movu ŭ poli **Language · Мова · Język** unizie paneli. Vybar zapaminajecca.
- Klipy sa źmienienaj chutkaściu pakul nie padtrymlivajucca: panel ličyć, što jany prajhrajucca sa zvyčajnaj chutkaściu.
- Pakul što mantaž praviaraŭsia ŭ Resolve na tajmłajnach 24 kadry/s, dzie častata kadraŭ miedyjafajłaŭ takaja samaja, jak u tajmłajna. Kali ŭ vašych fajłach kamier inšaja častata kadraŭ, čym u tajmłajna, prahladzicie paśla impartu niekalki sklejek.

## Što možna naładzić u Multitrack Switcher?

U Multitrack Switcher try presiety tempu — «Spakojny», «Uraŭnavažany» i «Žvavy», — dzieviać naład za imi i dva paramietry taho, u jakim vyhladzie addajecca vynik. Pry źmienie nałady stylu płan pieramaloŭvajecca adrazu, biez paŭtornaha vymiareńnia huku.

<p align="center">
  <img src="docs/images/panel-settings.be-latn.png" width="430" alt="Tonkija nałady Multitrack Switcher: najkaraciejšy płan, ihnaravańnie karotkich replik, apiaredžańnie sklejki, ahulny płan pry adnačasovaj havorcy, momant i daŭžynia pierabiŭki, adčuvalnaść da maŭleńnia i adsiačeńnie čužoha hołasu ŭ mikrafonie">
</p>

Nałady zapaminajucca pamiž sieansami. **Skinuć nałady** viartaje značeńni z tablicy nižej.

| Nałada | Pa zmaŭčańni | Što robić |
| --- | --- | --- |
| Temp | Uraŭnavažany | «Spakojny», «Uraŭnavažany» abo «Žvavy». Adrazu zadaje čatyry značeńni času z tablicy pad hetaj. |
| Pierabiŭki | Surazmoŭca i ahulny płan | Što pakazvać, kali adzin čałaviek havoryć doŭha: surazmoŭcu (taho, chto słuchaje), ahulny płan, abodva pa čarzie abo ničoha. |
| Najkaraciejšy płan | 2 s | Nivodzin płan nie byvaje karaciejšy. |
| Nie zvažać na repliki, karaciejšyja za | 1 s | «Aha» abo śmiech nie vyklikajuć pieraklučeńnia. |
| Sklejka raniej za pieršaje słova na | 150 ms | Sklejka stavicca krychu raniej, čym čałaviek pačynaje havaryć, — tak, jak pastaviŭ by jaje mantažor. |
| Ahulny płan, kali havorać adnačasova daŭžej za | 1,5 s | Kali ludzi havorać adnačasova daŭžej, pakazvajecca ahulny płan. `0` vyklučaje heta. |
| Pierabiŭka, kali płan daŭžejšy za | 35 s | Kolki moža doŭžycca adzin płan da pierabiŭki. |
| Daŭžynia pierabiŭki | 3,5 s | Kolki doŭžycca pierabiŭka, pierš čym mantaž vierniecca da taho, chto havoryć. |
| Adčuvalnaść da maŭleńnia | 0 dB (aŭtamatyčna) | Pavialičcie, kali prapuskajecca cichaje maŭleńnie; źmienšycie, kali za maŭleńnie prymajecca šum. |
| Adsiačeńnie čužoha hołasu | 6 dB | Nakolki hučniejšy musić być hołas u svaim mikrafonie, čym u astatnich, kab ličycca maŭleńniem hetaha čałavieka. |
| Kamiery pa-za kadram (darožki kamier) | Adklučać | Abo vydalać klipy, jakich niama ŭ kadry. |
| Vynik (Resolve Studio) | Novy tajmłajn u hetym prajekcie | Abo fajł tajmłajna (`.drt`), jaki vy impartujecie sami. |

Što zadajuć presiety tempu:

| Temp | Najkaraciejšy płan | Nie zvažać na repliki, karaciejšyja za | Pierabiŭka, kali płan daŭžejšy za | Daŭžynia pierabiŭki |
| --- | --- | --- | --- | --- |
| Spakojny | 3,5 s | 1,8 s | 50 s | 4,5 s |
| Uraŭnavažany | 2 s | 1 s | 35 s | 3,5 s |
| Žvavy | 1,2 s | 0,6 s | 20 s | 2,5 s |

## Čym Multitrack Switcher adroźnivajecca ad AutoPod?

Multitrack Switcher biaspłatny, maje adkryty zychodny kod i pracuje ź ciapierašnim biaspłatnym DaVinci Resolve; [AutoPod](https://www.autopod.fm/), viadomy płatny płahin dla aŭtamatyčnaha šmatkamiernaha mantažu padkastaŭ, kaštuje $29 u miesiac, a ŭ biaspłatnym Resolve patrabuje viersiju 19.0.3 abo starejšuju. Abodva aŭtamatyčna mancirujuć šmatkamiernyja padkasty. AutoPod taksama pracuje ŭ Adobe Premiere Pro, robić klipy dla sacsietak i vyrazaje paŭzy (jump cuts); Multitrack Switcher robić tolki šmatkamierny mantaž.

| | Multitrack Switcher | AutoPod |
| --- | --- | --- |
| Cana | Biaspłatna | $29 u miesiac za licenziju; 30 dzion probnaha pieryjadu na miesiačnym płanie; pry apłacie za hod adzin miesiac biaspłatna |
| Košt za hod | $0 | $348 na miesiačnym płanie |
| Zychodny kod | Adkryty, Apache-2.0 | Zakryty |
| Licenzija | Nie patrebna: biez kluča, biez ulikovaha zapisu, na luboj kolkaści kampjutaraŭ | Licenzijny kluč, adzin kampjutar na licenziju |
| Biaspłatny DaVinci Resolve | Tak, viersija 21, praz veb-staronku i fajły tajmłajnaŭ | "For the Free version you must be on Resolve 19.0.3 or earlier" |
| DaVinci Resolve Studio | Płahin, [u sapraŭdnym Resolve Studio jašče nie praviaraŭsia](#has-the-studio-plugin-been-tested); veb-staronka taksama pracuje | "It works on all versions of Resolve Studio" |
| Nałady mantažu | Presiet tempu, krynica pierabivak, najkaraciejšy płan, ihnaravańnie karotkich replik, apiaredžańnie sklejki, ahulny płan pry adnačasovaj havorcy, momant i daŭžynia pierabiŭki, adčuvalnaść da maŭleńnia, adsiačeńnie čužoha hołasu ŭ mikrafonie | Na jaho sajcie nazvany mietad mantažu, častata ahulnych płanaŭ i zachavanyja presiety |
| Jak robicca mantaž | Novy tajmłajn: darožki kamier razrezany, a kamiery pa-za kadram adklučany abo vydaleny; abo šmatkamierny klip, jaki pieraklučaje rakursy; abo tolki markiery | Na jaho staroncy pra Resolve nie apisana |
| Chutkaść | Vypusk na 2 h 25 chv: 6 s na analiz ź mikrafonami ŭ WAV, mienš za 0,1 s na mantaž ([vymierana](#nakolki-chutki-multitrack-switcher)) | Apublikavanych ličbaŭ niama |
| Kamiery | Lubaja kolkaść kamier i mikrafonaŭ; kožnaja kamiera — heta płan adnaho ŭdzielnika abo ahulny płan | Da 10 kamier i 10 mikrafonaŭ |
| Inšyja redaktary | Adobe Premiere Pro, [asobnym płahinam](https://github.com/it-beard/multitrack-switcher/blob/main/README.be-latn.md) | Adobe Premiere Pro |
| Inšyja instrumienty | Niama: tolki šmatkamierny mantaž i bolš ničoha | Na jaho staroncy cen nazvany taksama Social Clip Creator i Jump Cut Editor |

Vybirajcie Multitrack Switcher, kali mancirujecie ŭ biaspłatnym DaVinci Resolve, kali vam patrebny šmatkamierny mantaž biez padpiski, kali chočacie bačyć i naładžvać, jak prymajucca rašeńni, abo mieć mahčymaść źmianić sam instrumient. AutoPod padydzie lepš, kali vam patrebny jaho instrumienty dla klipaŭ u sacsietki i vyrazańnia paŭz abo płahin dla Resolve Studio, užo vyprabavany ŭ realnaj pracy.

<sub>Krynicy: słupok AutoPod uziaty sa <a href="https://www.autopod.fm/pricing">staronki cen</a>, <a href="https://www.autopod.fm/">hałoŭnaj staronki</a> i <a href="https://www.autopod.fm/davinci-resolve">staronki pra DaVinci Resolve</a> AutoPod u tym vyhladzie, jaki jany mieli 25 śniežnia 2026 hoda; dva skazy ŭ dvukośsi — cytaty sa staronki pra DaVinci Resolve, a $348 — heta dvanaccać miesiačnych płaciažoŭ pa $29. Kali tam niešta źmianiłasia, kali łaska, stvarycie issue. Multitrack Switcher — niezaležny prajekt, nie źviazany z AutoPod.</sub>

## Nakolki chutki Multitrack Switcher?

Multitrack Switcher praanalizavaŭ dvuchkamierny tajmłajn praciahłaściu 2 hadziny 25 chvilin za 6 siekund, kali mikrafony byli WAV-fajłami, i prykładna za 80 siekund, kali huk treba było dekadavać z fajłaŭ kamier. Sam mantaž zaniaŭ mienš za dziasiatuju dolu siekundy, a Resolve impartavaŭ zmantavany tajmłajn prykładna za 1 siekundu.

| Krok | Čas |
| --- | --- |
| Vymiareńnie dvuch mikrafonaŭ u WAV (48 kHc, 24 bity, pa 1,25 HB) | pa 3 s na kožny |
| Vymiareńnie huku AAC unutry dvuch fajłaŭ kamier zamiest hetaha | ad 30 da 40 s na kožny |
| Płanavańnie 483 źmien kamiery | Imhnienna |
| **Ad naciskańnia Analizavać da hatovaha płana, mikrafony ŭ WAV** | **6 s** |
| **Ad naciskańnia Analizavać da hatovaha płana, huk unutry fajłaŭ kamier** | **ad 63 da 81 s** |
| Inšy temp abo styl pierabivak | Imhnienna; huk nanova nie vymiarajecca |
| **Zmantavać**: 966 razrezaŭ na dźviuch darožkach kamier, 484 klipy pieraklučany | **Mienš za 0,1 s** |
| DaVinci Resolve impartuje zmantavany tajmłajn (968 klipaŭ) | Kala 1 s |

Jak heta vymiarałasia: 25 śniežnia 2026 hoda, staronka Multitrack Switcher 1.0.0 u Chrome 159 i biaspłatny DaVinci Resolve 21.2.2 na MacBook Pro z M3 Max. Tajmłajn testavy, nie sapraŭdny vypusk: 2 h 25 chv, 24 kadry/s, dźvie kamiery i dva mikrafony, składzieny z paŭtoraŭ trochchvilinnaj testavaj razmovy. Čas staronki ličyŭsia ad naciskańnia knopki da vyniku; impart zamiaraŭsia ŭnutry Resolve.

Ničoha nie renderycca: panel čytaje aŭdyjasempły niepasredna z vašych fajłaŭ. Tamu mikrafony ŭ WAV vymiarajucca prykładna ŭ 2900 razoŭ chutčej za realny čas, a ścisnuty huk, jaki spačatku treba dekadavać, patrabuje bolš času. Kali vašy mikrafony zapisany ŭnutry fajłaŭ kamier i vam patrebny najchutčejšy analiz, ekspartujcie kožny mikrafon u WAV i vybierycie jaho knopkaj **Uziać WAV…**.

## Jak Multitrack Switcher vyrašaje, jakuju kamieru pakazać?

Multitrack Switcher vymiaraje hučnaść na kožnym mikrafonie i ŭžyvaje stałyja mantažnyja praviły. Nijakaj madeli ŠI tut niama, i ničoha vypadkovaha taksama: toj samy huk i tyja samyja nałady zaŭsiody dajuć adnolkavy mantaž. Ličby nižej — značeńni pa zmaŭčańni presieta «Uraŭnavažany», i kožnuju ź ich možna źmianić.

- **Krok 10 ms.** Hučnaść vymiarajecca kožnyja 10 milisiekund, a huł nižej za 110 Hc adfiltroŭvajecca.
- **Svoj paroh dla kožnaha mikrafona.** Paroh raźličvajecca z ułasnaha ŭzroŭniu šumu i maŭleńnia kožnaha mikrafona, tamu niavažna, što adzin zapisany hučniej za druhi.
- **6 dB suprać čužoha hołasu.** Hołas ličycca maŭleńniem čałavieka tolki tam, dzie na jaho ŭłasnym mikrafonie jon prynamsi na 6 dB hučniejšy, čym na astatnich. Hołas, jaki prosta trapiŭ u susiedni mikrafon, maŭleńniem tam nie ličycca.
- **Paŭzy i repliki da 1 siekundy.** Paŭzy, karaciejšyja za 1 siekundu, nie razryvajuć vykazvańnie, a repliki, karaciejšyja za 1 siekundu, nie vyklikajuć pieraklučeńnia.
- **Najkaraciejšy płan — 2 siekundy.** Nivodzin płan nie byvaje karaciejšy za 2 siekundy; płany, jakija vyjšli b karaciejšymi, abjadnoŭvajucca.
- **1,5 siekundy adnačasovaj havorki.** Kali havoryć adzin čałaviek, pakazvajecca jaho kamiera. Kali ludzi havorać adnačasova daŭžej za 1,5 siekundy, pakazvajecca ahulny płan. Padčas cišyni zastajecca biahučy płan.
- **Płany da 35 siekund.** Płan, daŭžejšy za 35 siekund, atrymlivaje pierabiŭku na 3,5 siekundy, jakaja pačynajecca ŭ kancy frazy.
- **Na 150 ms raniej i dakładna pa kadry.** Kožnaja sklejka stavicca za 150 ms da pieršaha słova i pryviazvajecca da kadra vašaha tajmłajna.

Heta toj samy ruchavik, što i ŭ Multitrack Switcher dla Premiere Pro, fajł u fajł.

## Častyja pytańni

### Ci jość biaspłatny instrumient dla aŭtamatyčnaha šmatkamiernaha mantažu ŭ DaVinci Resolve?

Tak. Multitrack Switcher biaspłatny, maje adkryty zychodny kod i aŭtamatyčna manciruje šmatkamiernyja padkasty dla DaVinci Resolve 21, u tym liku dla biaspłatnaj viersii.

### Ci pracuje Multitrack Switcher ź biaspłatnym DaVinci Resolve?

Tak. Dla biaspłatnaj viersii jość [veb-staronka](https://it-beard.github.io/multitrack-switcher-davinci/app/?lang=be-Latn): vy ekspartujecie tajmłajn jak fajł `.drt`, staronka jaho manciruje, i vy impartujecie vynik. DaVinci Resolve Studio nie patrebny.

### Čamu varyjant dla biaspłatnaha Resolve — heta veb-staronka, a nie płahin?

Bo biaspłatny DaVinci Resolve bolš nie zapuskaje ni płahinaŭ, ni źniešnich skryptoŭ. Paneli, jakija adkryvajuć skrypty, pierastali tam pracavać u viersii 19.1, a kiravańnie ź inšych prahram — u viersii 21.1; ciapier dla abodvuch patrebny Resolve Studio. Što biaspłatnaja viersija pa-raniejšamu ŭmieje, dyk heta ekspartavać i impartavać tajmłajny, tamu mantaž padarožničaje ŭ fajle tajmłajna. Veb-staronka nie patrabuje ŭstalavańnia i całkam pracuje ŭ vašym braŭziery.

### Ci jość biaspłatnaja alternatyva AutoPod dla DaVinci Resolve?

Tak, dla šmatkamiernaha mantažu. Multitrack Switcher — biaspłatny instrumient z adkrytym zychodnym kodam, jaki aŭtamatyčna manciruje šmatkamiernyja padkasty dla DaVinci Resolve 21 i, u adroźnieńnie ad AutoPod, pracuje ź ciapierašniaj biaspłatnaj viersijaj.

### Ci praŭda, što Multitrack Switcher biaspłatny? U čym padvoch?

Tak. Multitrack Switcher raspaŭsiudžvajecca pad licenzijaj Apache-2.0, u jaho niama płatnaj viersii, ulikovaha zapisu i licenzijnaha kluča. Padvoch — u jaho abmiežavańniach: jon robić tolki šmatkamierny mantaž, u biaspłatnym Resolve pracuje praz ekspart i impart, a płahin dla Studio jašče nie praviaraŭsia ŭ sapraŭdnym Resolve Studio.

### U čym roźnica pamiž Multitrack Switcher i AutoPod?

Multitrack Switcher biaspłatny, maje adkryty zychodny kod i robić adnu reč — aŭtamatyčny šmatkamierny mantaž, ź dzieviaćciu naładami i papiarednim prahladam mantažu. Jon pracuje ź biaspłatnym DaVinci Resolve 21. AutoPod — płatny płahin za $29 u miesiac, jaki pracuje ŭ Resolve Studio, a ŭ biaspłatnym Resolve — da viersii 19.0.3; na jaho staroncy cen nazvany taksama Social Clip Creator i Jump Cut Editor. Padrabiaznaści — u [tablicy paraŭnańnia](#čym-multitrack-switcher-adroźnivajecca-ad-autopod).

### Kolki kaštuje AutoPod u paraŭnańni z Multitrack Switcher?

AutoPod kaštuje $29 u miesiac, heta $348 za hod štomiesiačnych płaciažoŭ — pavodle jaho [staronki cen](https://www.autopod.fm/pricing) na 25 śniežnia 2026 hoda. Multitrack Switcher nie kaštuje ničoha.

### Jak aŭtamatyčna pieraklučać kamiery ŭ DaVinci Resolve?

Ekspartujcie sinchranizavany tajmłajn jak fajł `.drt`, pieraciahnicie jaho na [staronku Multitrack Switcher](https://it-beard.github.io/multitrack-switcher-davinci/app/?lang=be-Latn) razam ź miedyjafajłami, adznačcie darožki mikrafonaŭ, naciśnicie **Analizavać**, a potym **Zmantavać**, i impartujcie atrymany fajł. U Resolve Studio płahin robić toje samaje biez fajłaŭ. Padrabiaznaści — u [chutkim starcie](#chutki-start-jak-zmantavać-vypusk).

### Kolki času zajmaje aŭtamatyčny mantaž dvuchhadzinnaha šmatkamiernaha padkasta?

Siekundy, kali mikrafony — WAV-fajły: tajmłajn na 2 hadziny 25 chvilin ź dźviuma kamierami i dvuma mikrafonami byŭ praanalizavany za 6 siekund i zmantavany mienš čym za dziasiatuju dolu siekundy na MacBook Pro z M3 Max. Kali huk treba było dekadavać z fajłaŭ kamier, analiz zaniaŭ kala 80 siekund. [Jak heta vymiarałasia](#nakolki-chutki-multitrack-switcher).

### Ź jakimi viersijami DaVinci Resolve pracuje Multitrack Switcher?

Multitrack Switcher napisany dla DaVinci Resolve 21 i pravierany ź biaspłatnym DaVinci Resolve 21.2.2. Starejšyja viersii zapisvajuć fajły tajmłajnaŭ inakš i nie praviaralisia.

### Ci pracuje Multitrack Switcher z Premiere Pro, Final Cut Pro abo CapCut?

Dla Adobe Premiere Pro jość [asobny płahin](https://github.com/it-beard/multitrack-switcher/blob/main/README.be-latn.md) z tym samym ruchavikom. Final Cut Pro i CapCut nie padtrymlivajucca.

### Ci pracuje Multitrack Switcher na Windows?

Staronka — heta veb-staronka, i jana pracuje ŭsiudy, dzie pracuje sučasny braŭzier; praviarałasia jana ŭ Chrome na macOS. Płahin dla Studio napisany dla macOS i Windows, ale na Windows nie praviaraŭsia. Kali niešta nie pracuje, kali łaska, stvarycie issue.

### Jakija aŭdyjafajły ŭmieje čytać Multitrack Switcher?

Fajły WAV, a taksama fajły MOV, MP4 i M4A ź niaścisnutym hukam abo hukam AAC. Dla ŭsiaho astatniaha, naprykład MP3, MXF abo raw-farmataŭ kamier, ekspartujcie hety mikrafon u WAV i vybierycie jaho knopkaj **Uziać WAV…**.

### Kolki kamier i ŭdzielnikaŭ padtrymlivaje Multitrack Switcher?

U Multitrack Switcher niama žorstkaha abmiežavańnia. Kožnaja darožka mikrafona moža być udzielnikam, a kožnaja videadarožka — kamieraj. Niekalki kamier mohuć zdymać adnaho ŭdzielnika, a ŭdzielniku nie abaviazkova mieć ułasnuju kamieru.

### Ci moža kamiera zdymać dvuch čałaviek?

U Multitrack Switcher kamiera — heta abo płan adnaho ŭdzielnika, abo ahulny płan usich. U płana, na jakim tolki častka ŭdzielnikaŭ, asobnaj roli pakul niama; paznačcie jaho jak ahulny płan abo jak kamieru adnaho z udzielnikaŭ.

### Ci patrebny asobny mikrafon kožnamu čałavieku?

Tak. Multitrack Switcher prymaje rašeńni, paraŭnoŭvajučy mikrafony, tamu ludziej, jakija havorać u adzin mikrafon, abo adnu źviedzienuju darožku jon adroźnić nie moža. Kali mikrafony čujuć hałasy adzin adnaho, heta nie pieraškoda: dla hetaha i jość nałada Adsiačeńnie čužoha hołasu.

### Ci pracuje Multitrack Switcher z dystancyjnymi zapisami?

Tak, kali kožny ŭdzielnik — heta asobnaja videa- i aŭdyjadarožka ŭ vašym tajmłajnie. Multitrack Switcher patrabuje pa adnoj darožcy mikrafona na čałavieka.

### Ci źmianiaje Multitrack Switcher moj zychodny tajmłajn?

Nie. Mantaž — heta zaŭsiody novy tajmłajn. U biaspłatnym Resolve navat markiery prychodziać na kopii; u Resolve Studio knopka **Tolki markiery** dadaje ich u toj tajmłajn, jaki analizavaŭsia.

### Ci zahružajecca moj huk kudyści?

Nie. Staronka čytaje vašy fajły ŭnutry braŭziera, i paśla zahruzki joj nie dazvoleny nivodzin sietkavy zapyt: heta zabaraniaje jaje palityka biaśpieki źmieściva (content security policy). Płahin dla Studio čytaje fajły z vašaha dyska; jaho adzinyja sietkavyja zapyty iduć na GitHub: pravierka novaj viersii i, kali vy jaje ŭstaloŭvajecie, spampoŭvańnie hetaj viersii.

### Što ŭnutry fajła tajmłajna, jaki ja ekspartuju?

U fajle `.drt` zapisany darožki i klipy vašaha tajmłajna, a taksama nazvy i papki miedyjafajłaŭ, jakija jany prajhrajuć, ale nie sami miedyjafajły. Staronka čytaje jaho ŭ vašym braŭziery i viartaje vam toj samy fajł sa zmantavanymi kamierami.

### Ci vykarystoŭvaje Multitrack Switcher ŠI abo vobłačny servis?

Nie. Multitrack Switcher vymiaraje hučnaść kožnaha mikrafona i ŭžyvaje mantažnyja praviły — usio na vašym kampjutary. Tamu jon chutki, pracuje bieź internetu i kožny raz daje adnolkavy mantaž.

### Ci patrebna Multitrack Switcher padklučeńnie da internetu?

Tolki kab adkryć staronku. Adkrytaja staronka pracuje bieź internetu. Płahin dla Studio taksama pracuje bieź internetu i prosta prapuskaje pravierku novaj viersii.

## Kali niešta nie pracuje

- **«Fajła … tut niama.»** Hety miedyjafajł patrebny staroncy, kab pačuć mikrafon. Dadajcie fajł abo papku, u jakoj jon lažyć, u raździele **Miedyjafajły**; abo naciśnicie **Uziać WAV…** dla hetaha mikrafona.
- **«Huk z fajła … tut pračytać niemahčyma.»** Huk u fajle zapisany ŭ farmacie, jakoha panel nie čytaje, abo vaš braŭzier nie moža jaho dekadavać. Ekspartujcie hety mikrafon u WAV i vybierycie jaho knopkaj **Uziać WAV…**; dla AAC pasprabujcie Chrome abo Edge.
- **«Fajł .xml nie moža viarnuć mantaž u Resolve.»** Ekspartujcie tajmłajn jašče raz i vybierycie typ fajła **DaVinci Resolve Timeline Files (\*.drt)**.
- **U impartavanym tajmłajnie miedyja pakazany jak niedastupnyja (offline).** Impartujcie jaho ŭ toj prajekt, ź jakoha ekspartavaŭsia tajmłajn, kab Resolve znajšoŭ klipy ŭ Media Pool.
- **«Maŭleńnia nie znojdziena na …»** Praviercie, ci adznačany patrebnyja aŭdyjadarožki, abo pavialičcie **Adčuvalnaść da maŭleńnia** ŭ raździele **Tonkija nałady**.
- **Mantaž pieraklučajecca nie na taho čałavieka.** Praviercie ŭ raździele **Kamiery**, ci kožnaj kamiery pryznačany patrebny mikrafon. Kali adzin mikrafon mocna łović čužy hołas, pavialičcie **Adsiačeńnie čužoha hołasu**.
- **Zanadta šmat sklejek abo zanadta mała.** Pasprabujcie inšy **Temp** abo źmianicie **Najkaraciejšy płan** i **Nie zvažać na repliki, karaciejšyja za**.
- **«U Resolve adkryty nie toj tajmłajn, jaki analizavaŭsia.»** Tajmłajn źmianiŭsia paśla taho, jak byŭ pračytany. Naciśnicie **Abnavić** i znoŭ **Analizavać**.
- **Płahina niama ŭ mieniu Workspace.** Praviercie, ci lažyć papka `com.itbeard.multitrackswitcher` niepasredna ŭ papcy **Workflow Integration Plugins**, i pierazapuścicie Resolve Studio. Workflow Integrations jość tolki ŭ Resolve Studio.
- **Usio astatniaje.** Naciśnicie **Kapiravać** u raździele žurnała paneli i ŭstaŭcie žurnał u [novy issue](https://github.com/it-beard/multitrack-switcher-davinci/issues).

## Jak abnavić abo vydalić Multitrack Switcher?

Staronka — heta zaŭsiody najnoŭšaja viersija. Płahin dla Studio abnaŭlajecca sa svajoj ža paneli, a kab jaho vydalić, dastatkova vydalić jaho papku.

Płahin šukaje novuju viersiju pry zapusku, nie čaściej čym raz na 12 hadzin, i kali vy naciskajecie **Abnaŭleńni**. Kali novaja viersija jość, źjaŭlajecca banier; **Ustalavać abnaŭleńnie** spampoŭvaje pakiet z GitHub i zamianiaje im ułasnyja fajły płahina. Paśla hetaha pierazapuścicie Resolve. Kali płahin nie moža zapisać u svaju papku, jon adkryvaje reliz, i vy sami zamianiajecie papku novaj.

Kab vydalić płahin, vydalicie papku `com.itbeard.multitrackswitcher` z **Workflow Integration Plugins**. Staronka nie pakidaje paśla siabie ničoha, aproč vašych naład u schoviščy braŭziera dla hetaha sajta.

## Raspracoŭščykam

Abodva varyjanty — heta adna kodavaja baza na TypeScript: ruchavik i panel lažać u [`src/`](src/), abałonka płahina dla Studio — u [`studio/`](studio/), sajt — u [`docs/`](docs/). Zborka, testy i vypusk relizaŭ apisany ŭ [docs/development.md](docs/development.md); toje, što viadoma pra fajły tajmłajnaŭ Resolve, — u [docs/resolve-timeline-files.md](docs/resolve-timeline-files.md) (abodva dakumienty na anhlijskaj movie). Paviedamleńni pra pamyłki i puł-rekviesty vitajucca.

## Dapamažycie inšym znajści prajekt

Kali Multitrack Switcher zekanomiŭ vam viečar ručnoha pieraklučeńnia kamier, [pastaŭcie repazitoryju zorku](https://github.com/it-beard/multitrack-switcher-davinci/stargazers): tak pra jaho daviedvajucca inšyja mantažory. Idei i prablemy čakajucca ŭ [issues](https://github.com/it-beard/multitrack-switcher-davinci/issues).

## Licenzija

[Apache-2.0](LICENSE).

DaVinci Resolve i Blackmagic Design — tavarnyja znaki Blackmagic Design Pty. Ltd. Adobe i Premiere Pro — tavarnyja znaki Adobe Inc. AutoPod — tavarny znak jaho ŭładalnika. Hety prajekt nie źviazany ni z adnym ź ich, nie finansujecca i nie ŭchvaleny imi.
