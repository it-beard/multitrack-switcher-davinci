<h1 align="center">Multitrack Switcher dla DaVinci Resolve<br><sub>Darmowy automatyczny montaż wielokamerowy z otwartym kodem, także w darmowym Resolve</sub></h1>

<p align="center">
  <a href="https://github.com/it-beard/multitrack-switcher/blob/main/README.pl.md"><img src="docs/images/premiere.svg" alt="Multitrack Switcher · Premiere Pro ↗"></a>
  <img src="docs/images/resolve.svg" alt="Wybrany program — DaVinci Resolve">
</p>

<p align="center"><a href="README.md">English</a> · <a href="README.be.md">Беларуская</a> · <a href="README.be-latn.md">Łacinka</a> · <b>Polski</b></p>

<p align="center">
  <b>Automatyczny montaż wielokamerowy podcastów i wywiadów w DaVinci Resolve.</b><br>
  Narzędzie słucha każdego mikrofonu i przełącza kamerę na tego, kto mówi. Bez subskrypcji, bez klucza licencji, a każdą decyzję możesz dostroić.
</p>

<p align="center">
  <a href="https://it-beard.github.io/multitrack-switcher-davinci/app/?lang=pl"><img src="https://img.shields.io/badge/open-the%20page-2ea44f" alt="Otwórz stronę dla darmowego DaVinci Resolve"></a>
  <a href="https://github.com/it-beard/multitrack-switcher-davinci/releases/latest"><img src="https://img.shields.io/github/v/release/it-beard/multitrack-switcher-davinci?label=Studio%20plugin&color=2ea44f" alt="Najnowsze wydanie wtyczki do Resolve Studio"></a>
  <a href="LICENSE"><img src="https://img.shields.io/github/license/it-beard/multitrack-switcher-davinci" alt="Licencja Apache-2.0"></a>
  <img src="https://img.shields.io/badge/DaVinci%20Resolve-21-ff5a5a" alt="DaVinci Resolve 21">
  <img src="https://img.shields.io/badge/price-free-brightgreen" alt="Za darmo">
  <a href="https://github.com/it-beard/multitrack-switcher-davinci/stargazers"><img src="https://img.shields.io/github/stars/it-beard/multitrack-switcher-davinci?style=flat&color=e3b341" alt="Gwiazdki na GitHubie"></a>
</p>

<p align="center">
  <img src="docs/images/hero.pl.png" width="880" alt="Multitrack Switcher dla DaVinci Resolve: darmowe narzędzie open source, które słucha każdego mikrofonu i przełącza wielokamerowy podcast na tego, kto mówi">
</p>

Multitrack Switcher dla DaVinci Resolve to darmowe narzędzie open source, które automatycznie montuje wielokamerowe podcasty i wywiady. Mierzy dźwięk z mikrofonu każdego rozmówcy, ustala, kto i kiedy mówi, i odpowiednio przełącza kamery: kamera rozmówcy, dopóki mówi, plan ogólny, gdy rozmówcy mówią jednocześnie, i krótka przebitka, gdy jedna osoba mówi dłużej niż 35 sekund.

Występuje w dwóch edycjach ze wspólnym silnikiem. Dla **darmowego DaVinci Resolve** jest to [strona internetowa](https://it-beard.github.io/multitrack-switcher-davinci/app/?lang=pl): eksportujesz oś czasu z Resolve, przeciągasz ją na stronę i importujesz zmontowaną oś czasu z powrotem. Dla **DaVinci Resolve Studio** jest to wtyczka, która robi to samo wewnątrz Resolve dwoma przyciskami. Obie działają na twoim własnym komputerze, nic nie kosztują, ich kod źródłowy jest opublikowany na licencji Apache-2.0 i nie wymagają konta ani klucza licencji.

To przeznaczony dla DaVinci Resolve odpowiednik [Multitrack Switcher dla Adobe Premiere Pro](https://github.com/it-beard/multitrack-switcher/blob/main/README.pl.md) i robi taki sam montaż.

**[Otwórz stronę dla darmowego Resolve](https://it-beard.github.io/multitrack-switcher-davinci/app/?lang=pl)** · **[Pobierz wtyczkę do Studio](https://github.com/it-beard/multitrack-switcher-davinci/releases/latest)** · [Witryna](https://it-beard.github.io/multitrack-switcher-davinci/pl/) · [Która edycja?](#której-edycji-potrzebuję) · [Szybki start](#szybki-start-jak-zmontować-odcinek) · [Ustawienia](#co-można-ustawić-w-multitrack-switcher) · [Porównanie z AutoPod](#czym-multitrack-switcher-różni-się-od-autopod) · [Szybkość](#jak-szybki-jest-multitrack-switcher) · [Pytania](#najczęstsze-pytania)

| W skrócie | |
| --- | --- |
| Cena | Za darmo ($0) |
| Licencja | [Apache-2.0](LICENSE), otwarty kod źródłowy |
| Aktualna wersja | 1.1.0 |
| Działa z | DaVinci Resolve 21 i DaVinci Resolve Studio 21 |
| Darmowy Resolve | [Strona internetowa](https://it-beard.github.io/multitrack-switcher-davinci/app/?lang=pl): nie trzeba nic instalować, twoje pliki zostają w twojej przeglądarce |
| Resolve Studio | Wtyczka Workflow Integration, w menu **Workspace > Workflow Integrations** |
| Przetestowano | Strona: w Chrome na macOS z darmowym DaVinci Resolve 21.2.2. Wtyczka do Studio: tylko testami automatycznymi, [jeszcze nie w prawdziwym Resolve Studio](#has-the-studio-plugin-been-tested) |
| Szybkość | 6 s na analizę odcinka trwającego 2 godz. 25 min, z mikrofonami w plikach WAV, poniżej 0,1 s na montaż ([jak to zmierzono](#jak-szybki-jest-multitrack-switcher)) |
| Ustawienia | 3 ustawienia tempa i 9 parametrów, z podglądem montażu |
| Języki panelu | Angielski, białoruski (cyrylicą lub łacinką) i polski, przełączane w samym panelu |
| Internet | Po otwarciu strona o nic już nie pyta internetu. Wtyczka tylko sprawdza i pobiera własne aktualizacje. Twój dźwięk zostaje na twoim komputerze |

Nazwy przycisków i ustawień podano tu tak, jak wyglądają w polskim panelu. Panel otwiera się po angielsku: aby przełączyć język, wybierz **Polski** w polu **Language · Мова · Język** na dole panelu. Menu samego DaVinci Resolve pozostają angielskie.

## Dlaczego warto używać Multitrack Switcher?

<img src="docs/images/panel-demo.pl.gif" align="right" width="350" alt="Panel Multitrack Switcher w działaniu: odczytanie pliku osi czasu, pomiar mikrofonów i przymierzanie stylów „Zrównoważone”, „Żywe” i „Spokojne” do planu montażu">

Multitrack Switcher przejmuje najwolniejszą część montażu wielokamerowego, czyli ręczne przełączanie kamer, a decyzje zostawia tobie.

- **Za darmo, także w darmowym Resolve.** Bez subskrypcji, bez okresu próbnego, który się kończy, bez klucza licencji, bez konta. Nie potrzebujesz Resolve Studio.
- **Otwarty kod.** Apache-2.0. Możesz przeczytać, jak podejmuje decyzje, zmienić go i zbudować własną wersję.
- **Szybki.** Analiza odcinka z dwóch kamer trwającego 2 godz. 25 min zajmuje 6 sekund, gdy mikrofony są plikami WAV, a montaż ułamek sekundy. [Jak to zmierzono](#jak-szybki-jest-multitrack-switcher).
- **Regulowany.** Ustawienie tempa na szybki początek i dziewięć parametrów za nim: najkrótsze ujęcie, przebitki, mówienie jednocześnie, czułość na mowę, cudzy głos w mikrofonie i inne.
- **Widzisz montaż, zanim powstanie.** Panel rysuje plan montażu jako oś czasu z liczbami. Zmień styl, a plan zaktualizuje się od razu, bez ponownego mierzenia dźwięku.
- **Twój montaż jest bezpieczny.** Cięcia zawsze trafiają do nowej osi czasu, a dotychczasowa zostaje taka, jaka była.
- **Nic nie jest renderowane.** Mikrofony są mierzone bezpośrednio w twoich plikach multimedialnych, więc nie trzeba czekać, aż Resolve wyrenderuje dźwięk.
- **Przewidywalny.** Ten sam dźwięk i te same ustawienia zawsze dają ten sam montaż. Nic nie jest losowe.
- **Prywatny.** Wszystko działa na twoim komputerze. Strona nie ma prawa niczego nigdzie wysyłać, a wtyczka łączy się tylko z GitHubem, żeby znaleźć i pobrać własne aktualizacje.

<sub>Animacja pokazuje prawdziwą stronę z wymyśloną rozmową.</sub>

<br clear="right">

## Której edycji potrzebuję?

Jeśli masz darmowy DaVinci Resolve, użyj strony internetowej, a jeśli DaVinci Resolve Studio — wtyczki. Strona działa także z Resolve Studio.

| | Darmowy DaVinci Resolve | DaVinci Resolve Studio |
| --- | --- | --- |
| Co to jest | [Strona internetowa](https://it-beard.github.io/multitrack-switcher-davinci/app/?lang=pl) | Wtyczka Workflow Integration |
| Instalacja | Brak | Skopiuj jeden folder ([jak](#jak-zainstalować-multitrack-switcher)) |
| Jak oś czasu trafia do narzędzia | Eksportujesz ją: **File > Export > Timeline…**, jako plik `.drt` | Wtyczka odczytuje otwartą oś czasu |
| Jak odczytywany jest dźwięk | Dodajesz na stronie pliki multimedialne albo ich folder | Wtyczka odczytuje pliki z twojego dysku |
| Jak montaż wraca do Resolve | Importujesz plik, który daje ci strona: **File > Import > Timeline…** | Nowa oś czasu pojawia się w twoim projekcie |
| Znaczniki zamiast montażu | Kopia osi czasu ze znacznikiem na każdym zaplanowanym cięciu | Znaczniki na samej osi czasu |
| Aktualizacje | Zawsze najnowsza: to strona internetowa | Wtyczka instaluje je sama |

Dlaczego darmowa edycja działa przez pliki: w darmowym DaVinci Resolve nie może działać żadna wtyczka. Od wersji 19.1 skrypt nie może otworzyć w nim panelu, a od wersji 21.1 inne programy nie mogą nim sterować; do jednego i drugiego potrzeba teraz Resolve Studio. Plik osi czasu to jedyne drzwi, które zostały otwarte, a własny format osi czasu Resolve (`.drt`) przenosi przez nie montaż, nie gubiąc niczego innego z osi czasu.

## Jak działa Multitrack Switcher?

Dajesz mu zsynchronizowaną oś czasu, wskazujesz, który mikrofon należy do której kamery, i naciskasz dwa przyciski. Resztę Multitrack Switcher robi w pięciu krokach.

1. **Przekaż oś czasu.** W darmowym Resolve wyeksportuj ją jako plik `.drt` i przeciągnij go na stronę razem z plikami multimedialnymi. W Resolve Studio otwórz wtyczkę: odczytuje ona otwartą oś czasu.
2. **Wskaż, kto jest gdzie.** Zaznacz ścieżki audio, które są mikrofonami, i wskaż panelowi, którego rozmówcę pokazuje każda kamera albo że jest to plan ogólny. Panel sam proponuje pary `V1`/`A1`, `V2`/`A2` i tak dalej, więc często nie trzeba nic zmieniać.
3. **Naciśnij „Analizuj”.** Panel mierzy każdy mikrofon w jego pliku multimedialnym i rysuje plan: po jednym pasku na kamerę i na rozmówcę, z liczbą cięć i średnią długością ujęcia.
4. **Wybierz styl.** „Spokojne”, „Zrównoważone” albo „Żywe”, z przebitkami lub bez. Plan przerysowuje się od razu, więc możesz porównać warianty, zanim cokolwiek zostanie pocięte.
5. **Naciśnij „Zmontuj”.** Dostajesz nową oś czasu, zmontowaną ujęcie po ujęciu: w Resolve Studio od razu w projekcie, w darmowym Resolve jako plik do zaimportowania.

Nie masz jeszcze pewności? **Tylko znaczniki** zamiast tego stawia znacznik na każdym zaplanowanym cięciu, żeby można było sprawdzić plan na prawdziwej osi czasu.

<p align="center">
  <img src="docs/images/resolve-timeline.png" width="880" alt="Oś czasu DaVinci Resolve z odcinkiem trwającym 2 godz. 25 min po montażu w Multitrack Switcher: dwie ścieżki kamer pocięte przy każdej zmianie rozmówcy, kamera poza kadrem wyłączona">
</p>
<p align="center"><sub>Testowa oś czasu trwająca 2 godz. 25 min w darmowym DaVinci Resolve 21 tuż po zaimportowaniu montażu: obie ścieżki kamer są pocięte przy każdej zmianie ujęcia, a kamera, której nie ma w kadrze, jest wyłączona.</sub></p>

## Do czego służy Multitrack Switcher?

Multitrack Switcher jest przeznaczony do nagrań, w których każdy rozmówca ma własną ścieżkę mikrofonu:

- **Podcasty wideo** z kamerą na każdego prowadzącego i gościa, z planem ogólnym lub bez.
- **Wywiady** i rozmowy nagrane dwiema lub trzema kamerami.
- **Okrągłe stoły i dyskusje panelowe** z kilkoma rozmówcami, każdy z własnym mikrofonem.
- **Nagrania zdalne**, w których każdy uczestnik jest osobną ścieżką wideo i audio.
- **Długie odcinki.** Dwie i pół godziny są analizowane w kilka sekund.

Ty wybierasz tempo, sprawdzasz plan, zanim cokolwiek zostanie pocięte, a potem i tak możesz zmienić każde pojedyncze cięcie, jak na każdej innej osi czasu.

## Jak zainstalować Multitrack Switcher?

W darmowym DaVinci Resolve nie trzeba nic instalować: otwórz [stronę](https://it-beard.github.io/multitrack-switcher-davinci/app/?lang=pl). W DaVinci Resolve Studio skopiuj folder wtyczki do folderu wtyczek Resolve i uruchom Resolve ponownie.

### Darmowy DaVinci Resolve

Otwórz **<https://it-beard.github.io/multitrack-switcher-davinci/app/?lang=pl>** w przeglądarce. To wszystko.

Pliki WAV odczyta każda aktualna przeglądarka. Żeby odczytać dźwięk z plików kamer (AAC w MOV lub MP4), strona potrzebuje przeglądarki, która potrafi zdekodować dla niej dźwięk, takiej jak Chrome lub Edge. Stronę przetestowano w Chrome.

### DaVinci Resolve Studio

1. Pobierz `multitrack-switcher-resolve-studio-<wersja>.zip` z [najnowszego wydania](https://github.com/it-beard/multitrack-switcher-davinci/releases/latest) i rozpakuj go.
2. Przenieś folder `com.itbeard.multitrackswitcher` do folderu Resolve na wtyczki Workflow Integration. Jeśli tego folderu jeszcze nie ma, utwórz go.
   - macOS: `/Library/Application Support/Blackmagic Design/DaVinci Resolve/Workflow Integration Plugins/`
   - Windows: `%PROGRAMDATA%\Blackmagic Design\DaVinci Resolve\Support\Workflow Integration Plugins\`
3. Uruchom DaVinci Resolve Studio ponownie i wybierz **Workspace > Workflow Integrations > Multitrack Switcher**.

Wtyczka komunikuje się z Resolve przez własny moduł Blackmagic, `WorkflowIntegration.node`, który bierze z twojej instalacji Resolve. Tego pliku nie ma w pobieranym pakiecie.

<a id="has-the-studio-plugin-been-tested"></a>**Czy wtyczka do Studio była testowana?** Jeszcze nie w prawdziwym DaVinci Resolve Studio: autor ma tylko darmową edycję. Wszystko po stronie wtyczki jest objęte testami automatycznymi, które uruchamiają ją z atrapą Resolve, a pliki osi czasu, które zapisuje, są takie same jak te zapisywane przez stronę, sprawdzone w prawdziwym Resolve. Jeśli coś nie działa w twoim Resolve Studio, [zgłoś to](https://github.com/it-beard/multitrack-switcher-davinci/issues), proszę; tymczasem strona działa także z Resolve Studio.

## Szybki start: jak zmontować odcinek?

Zsynchronizuj kamery i mikrofony na osi czasu, przekaż ją Multitrack Switcher, wskaż, kto jest gdzie, naciśnij **Analizuj**, a potem **Zmontuj**.

### 1. Przygotuj oś czasu

Zsynchronizuj kamery i mikrofony tak, jak do montażu ręcznego. Każdy rozmówca potrzebuje mikrofonu na własnej ścieżce audio, bo właśnie po tym panel rozpoznaje, kto mówi.

Panel potrafi ciąć dwa rodzaje osi czasu. Wybierz między nimi w polu **Co ciąć** u góry panelu.

| Twoja oś czasu | Wybierz w polu **Co ciąć** | Co dostajesz |
| --- | --- | --- |
| Kamery leżą jedna nad drugą na ścieżkach wideo osi czasu (`V1`, `V2`, ...) | Ścieżki kamer tej osi czasu | Nową oś czasu o nazwie `<twoja oś czasu> - cut`, pociętą przy każdej zmianie ujęcia, z kamerami poza kadrem wyłączonymi lub usuniętymi |
| Na osi czasu jest klip wielokamerowy | Klip wielokamerowy | Nową oś czasu o nazwie `<twoja oś czasu> - multicam cut`, w której klip wielokamerowy zmienia kamerę przy każdym cięciu |

W przypadku klipu wielokamerowego mikrofonami jest dźwięk jego kamer: jeden rozmówca na kamerę albo jeden na ścieżkę audio wewnątrz klipu wielokamerowego. Klip może zaczynać się w dowolnym miejscu osi czasu i może być przycięty.

### 2. Zmontuj, w darmowym DaVinci Resolve

1. W Resolve zaznacz oś czasu i wybierz **File > Export > Timeline…**. Wybierz typ pliku **DaVinci Resolve Timeline Files (\*.drt)** i zapisz plik.
2. Otwórz [stronę](https://it-beard.github.io/multitrack-switcher-davinci/app/?lang=pl) i przeciągnij na nią plik `.drt`.
3. W sekcji **Pliki multimedialne** dodaj pliki, które wymienia strona, albo po prostu folder, w którym leżą. Są tylko odczytywane, w twojej przeglądarce; nic nie jest nigdzie wysyłane.
4. W sekcji **Mikrofony** zaznacz ścieżki audio, na których nagrany jest mikrofon jednej osoby. W sekcji **Kamery** wskaż, kogo widać w każdym obrazie: rozmówcę, plan ogólny albo że to w ogóle nie kamera.
5. Naciśnij **Analizuj**, a potem poprawiaj **Styl**, aż plan będzie wyglądał dobrze.
6. Naciśnij **Zmontuj**. Strona daje ci plik `<twoja oś czasu> - cut.drt`.
7. Wróć do Resolve i w tym samym otwartym projekcie wybierz **File > Import > Timeline…**, a potem wskaż ten plik. Montaż pojawia się jako nowa oś czasu, połączona z multimediami, które już są w twoim projekcie.

### 2. Zmontuj, w DaVinci Resolve Studio

1. Otwórz oś czasu i wybierz **Workspace > Workflow Integrations > Multitrack Switcher**. Jeśli przejdziesz na inną oś czasu, naciśnij **Odśwież**.
2. W sekcjach **Mikrofony** i **Kamery** wskaż, kto jest gdzie.
3. Naciśnij **Analizuj**, a potem poprawiaj **Styl**, aż plan będzie wyglądał dobrze.
4. Naciśnij **Zmontuj** albo **Tylko znaczniki**. Nowa oś czasu otwiera się w twoim projekcie.

Warto wiedzieć:

- **Użyj WAV…** obok mikrofonu mierzy wskazany przez ciebie plik zamiast multimediów samej ścieżki. Plik musi zaczynać się tam, gdzie zaczyna się oś czasu z kamerami. Skorzystaj z tego, gdy multimediów ścieżki nie da się odczytać: format audio, którego panel nie zna, albo klip, który nie jest plikiem multimedialnym.
- Panel odczytuje dźwięk z plików WAV oraz z plików MOV, MP4 i M4A z dźwiękiem nieskompresowanym lub AAC. Klip odtwarza te kanały, które odtwarza jego ścieżka: lewy kanał pliku stereo może być jednym rozmówcą, a prawy drugim.
- Wyłączone klipy na ścieżce mikrofonu liczą się jako cisza.
- Importuj montaż do tego projektu, z którego wyeksportowano oś czasu. Resolve łączy nową oś czasu z klipami, które już są w Media Pool, więc nic nie jest importowane dwa razy.
- Wszystko inne na twojej osi czasu, na przykład korekcja kolorów, efekty, tytuły i ścieżki audio, wraca takie, jakie było: panel zmienia tylko klipy kamer.
- Panel mówi po angielsku, po białorusku (cyrylicą lub łacinką) i po polsku. Otwiera się po angielsku; aby go przełączyć, wybierz język w polu **Language · Мова · Język** na dole panelu. Wybór jest zapamiętywany.
- Klipy ze zmienioną prędkością nie są jeszcze obsługiwane: panel traktuje je tak, jakby były odtwarzane z normalną prędkością.
- Jak dotąd montaż sprawdzano w Resolve na osiach czasu 24 kl./s, których multimedia mają taką samą liczbę klatek na sekundę jak oś czasu. Jeśli twoje pliki z kamer mają inną liczbę klatek na sekundę niż oś czasu, obejrzyj po imporcie kilka cięć.

## Co można ustawić w Multitrack Switcher?

Multitrack Switcher ma trzy ustawienia tempa — „Spokojne”, „Zrównoważone” i „Żywe” — dziewięć parametrów za nimi i dwie opcje tego, w jakiej postaci dostajesz wynik. Zmiana ustawienia stylu od razu przerysowuje plan, bez ponownego mierzenia dźwięku.

<p align="center">
  <img src="docs/images/panel-settings.pl.png" width="430" alt="Dostrajanie w Multitrack Switcher: najkrótsze ujęcie, pomijane wtrącenia, wyprzedzenie cięcia, plan ogólny przy mówieniu jednocześnie, moment i długość przebitki, czułość na mowę i tłumienie cudzego głosu">
</p>

Ustawienia są zapamiętywane między sesjami. **Przywróć domyślne** przywraca wartości z tabeli poniżej.

| Ustawienie | Domyślnie | Co robi |
| --- | --- | --- |
| Tempo | Zrównoważone | „Spokojne”, „Zrównoważone” albo „Żywe”. Ustawia za jednym razem cztery wartości czasu z tabeli pod spodem. |
| Przebitki | Inny rozmówca i plan ogólny | Co pokazać, gdy jedna osoba mówi długo: innego rozmówcę (tego, który słucha), plan ogólny, oba na zmianę albo nic. |
| Najkrótsze ujęcie | 2 s | Żadne ujęcie nie jest krótsze. |
| Pomijaj wtrącenia krótsze niż | 1 s | „Aha” albo śmiech nie powodują cięcia. |
| Cięcie przed pierwszym słowem o | 150 ms | Cięcia wypadają tuż przed tym, jak rozmówca zaczyna mówić, tak jak postawiłby je montażysta. |
| Plan ogólny, gdy mówią jednocześnie dłużej niż | 1,5 s | Mówienie jednocześnie dłuższe niż ta wartość przechodzi na plan ogólny. `0` to wyłącza. |
| Przebitka, gdy ujęcie trwa dłużej niż | 35 s | Jak długo może trwać jedno ujęcie, zanim pojawi się przebitka. |
| Długość przebitki | 3,5 s | Jak długo trwa przebitka przed powrotem do rozmówcy. |
| Czułość na mowę | 0 dB (automatycznie) | Zwiększ, jeśli cicha mowa jest pomijana; zmniejsz, jeśli szum jest brany za mowę. |
| Tłumienie cudzego głosu | 6 dB | O ile głośniejszy musi być głos na własnym mikrofonie niż na pozostałych, żeby liczył się jako mowa tej osoby. |
| Kamery poza kadrem (ścieżki kamer) | Wyłączaj | Albo usuwaj klipy, których nie ma w kadrze. |
| Wynik (Resolve Studio) | Nowa oś czasu w tym projekcie | Albo plik osi czasu (`.drt`) do samodzielnego zaimportowania. |

Co ustawia każde tempo:

| Tempo | Najkrótsze ujęcie | Pomijaj wtrącenia krótsze niż | Przebitka po | Długość przebitki |
| --- | --- | --- | --- | --- |
| Spokojne | 3,5 s | 1,8 s | 50 s | 4,5 s |
| Zrównoważone | 2 s | 1 s | 35 s | 3,5 s |
| Żywe | 1,2 s | 0,6 s | 20 s | 2,5 s |

## Czym Multitrack Switcher różni się od AutoPod?

Multitrack Switcher jest darmowy, ma otwarty kod i działa z aktualnym darmowym DaVinci Resolve; [AutoPod](https://www.autopod.fm/), znana płatna wtyczka do automatycznego montażu wielokamerowych podcastów, kosztuje $29 miesięcznie, a w darmowym Resolve wymaga wersji 19.0.3 lub starszej. Oba automatycznie montują wielokamerowe podcasty. AutoPod działa też w Adobe Premiere Pro i ma narzędzia do klipów do mediów społecznościowych i jump cutów; Multitrack Switcher robi tylko montaż wielokamerowy.

| | Multitrack Switcher | AutoPod |
| --- | --- | --- |
| Cena | Za darmo | $29 miesięcznie za licencję; 30-dniowy okres próbny w planie miesięcznym; jeden miesiąc w roku za darmo przy płatności rocznej |
| Koszt przez rok | $0 | $348 w planie miesięcznym |
| Kod źródłowy | Otwarty, Apache-2.0 | Zamknięty |
| Licencja | Brak: bez klucza, bez konta, dowolna liczba komputerów | Klucz licencji, jeden komputer na licencję |
| Darmowy DaVinci Resolve | Tak, wersja 21, przez stronę internetową i pliki osi czasu | "For the Free version you must be on Resolve 19.0.3 or earlier" |
| DaVinci Resolve Studio | Wtyczka, [jeszcze nie testowana w prawdziwym Resolve Studio](#has-the-studio-plugin-been-tested); strona internetowa też działa | "It works on all versions of Resolve Studio" |
| Sterowanie montażem | Tempo, źródło przebitek, najkrótsze ujęcie, pomijane wtrącenia, wyprzedzenie cięcia, plan ogólny przy mówieniu jednocześnie, moment i długość przebitki, czułość na mowę, tłumienie cudzego głosu | Jego strona wymienia metodę montażu, częstotliwość planów ogólnych i zapisane ustawienia |
| Jak nakładany jest montaż | Nowa oś czasu: pocięte ścieżki kamer, z kamerami poza kadrem wyłączonymi lub usuniętymi; albo klip wielokamerowy przełączający kamery; albo tylko znaczniki | Nie opisano na jego stronie o Resolve |
| Szybkość | Odcinek 2 godz. 25 min: 6 s na analizę z mikrofonami w plikach WAV, poniżej 0,1 s na montaż ([zmierzono](#jak-szybki-jest-multitrack-switcher)) | Brak opublikowanych danych |
| Układy kamer | Dowolna liczba kamer i mikrofonów; każda kamera to ujęcie jednego rozmówcy albo plan ogólny | Do 10 kamer i 10 mikrofonów |
| Inne programy montażowe | Adobe Premiere Pro, jako [osobna wtyczka](https://github.com/it-beard/multitrack-switcher/blob/main/README.pl.md) | Adobe Premiere Pro |
| Inne narzędzia | Brak: robi montaż wielokamerowy i nic więcej | Jego strona z cennikiem wymienia też Social Clip Creator i Jump Cut Editor |

Wybierz Multitrack Switcher, jeśli montujesz w darmowym DaVinci Resolve, chcesz montażu wielokamerowego bez subskrypcji, chcesz widzieć i regulować to, jak zapadają decyzje o cięciach, albo chcesz móc zmienić samo narzędzie. AutoPod pasuje lepiej, jeśli potrzebujesz jego narzędzi do klipów społecznościowych i jump cutów albo chcesz wtyczki do Resolve Studio sprawdzonej w produkcji.

<sub>Źródła: kolumna AutoPod pochodzi ze <a href="https://www.autopod.fm/pricing">strony z cennikiem</a>, <a href="https://www.autopod.fm/">strony głównej</a> i <a href="https://www.autopod.fm/davinci-resolve">strony o DaVinci Resolve</a> AutoPod w stanie z 25 grudnia 2026; dwa zdania w cudzysłowie są cytatami ze strony o DaVinci Resolve, a $348 to dwanaście miesięcznych płatności po $29. Jeśli coś się tam zmieniło, zgłoś to, proszę. Multitrack Switcher jest niezależnym projektem i nie jest powiązany z AutoPod.</sub>

## Jak szybki jest Multitrack Switcher?

Multitrack Switcher przeanalizował oś czasu z dwóch kamer trwającą 2 godziny 25 minut w 6 sekund, gdy mikrofony były plikami WAV, i w około 80 sekund, gdy dźwięk trzeba było zdekodować z plików kamer. Wykonanie montażu zajęło mniej niż jedną dziesiątą sekundy, a Resolve zaimportował zmontowaną oś czasu w około 1 sekundę.

| Krok | Czas |
| --- | --- |
| Pomiar dwóch mikrofonów w plikach WAV (48 kHz, 24 bity, po 1,25 GB) | po 3 s |
| Zamiast tego pomiar dźwięku AAC z dwóch plików kamer | od 30 do 40 s każdy |
| Zaplanowanie 483 zmian kamery | Natychmiast |
| **Od naciśnięcia „Analizuj” do gotowego planu, mikrofony w plikach WAV** | **6 s** |
| **Od naciśnięcia „Analizuj” do gotowego planu, dźwięk w plikach kamer** | **od 63 do 81 s** |
| Wypróbowanie innego tempa lub stylu przebitek | Natychmiast; dźwięk nie jest mierzony ponownie |
| **Zmontuj**: 966 cięć na dwóch ścieżkach kamer, 484 przełączone klipy | **Poniżej 0,1 s** |
| DaVinci Resolve importuje zmontowaną oś czasu (968 klipów) | Około 1 s |

Jak to zmierzono: 25 grudnia 2026, na stronie Multitrack Switcher 1.0.0 w Chrome 159 i w darmowym DaVinci Resolve 21.2.2, na MacBooku Pro z M3 Max. Oś czasu jest testowa, to nie prawdziwy odcinek: 2 godz. 25 min, 24 kl./s, dwie kamery i dwa mikrofony, złożona przez powtarzanie trzyminutowej rozmowy testowej. Czasy strony liczono od naciśnięcia przycisku do wyniku; import zmierzono wewnątrz Resolve.

Nic nie jest renderowane: panel odczytuje próbki dźwięku bezpośrednio z twoich plików. Dlatego mikrofony w plikach WAV są mierzone około 2900 razy szybciej niż w czasie rzeczywistym, a skompresowany dźwięk, który trzeba najpierw zdekodować, zajmuje więcej czasu. Jeśli twoje mikrofony są w plikach kamer, a chcesz najszybszej analizy, wyeksportuj każdy mikrofon jako plik WAV i wskaż go przyciskiem **Użyj WAV…**.

## Jak Multitrack Switcher decyduje, którą kamerę pokazać?

Multitrack Switcher decyduje, mierząc głośność na każdym mikrofonie i stosując stałe reguły montażu. Nie ma tu modelu AI i nic nie jest losowe: ten sam dźwięk i te same ustawienia zawsze dają ten sam montaż. Poniższe liczby to wartości domyślne ustawienia „Zrównoważone”, a każdą z nich można zmienić.

- **Kroki co 10 ms.** Głośność jest mierzona co 10 milisekund, a dudnienie poniżej 110 Hz jest odfiltrowywane.
- **Próg dla każdego mikrofonu.** Każdy mikrofon dostaje własny próg, wyliczony z jego własnego poziomu szumu i poziomu mowy, więc nie ma znaczenia, że jeden mikrofon jest ustawiony głośniej niż drugi.
- **6 dB tłumienia cudzego głosu.** Głos liczy się jako czyjaś mowa tylko tam, gdzie na własnym mikrofonie tej osoby jest co najmniej o 6 dB głośniejszy niż na pozostałych. Głos, który tylko trafia do mikrofonu sąsiada, nie jest tam liczony jako mowa.
- **Pauzy i wtrącenia do 1 sekundy.** Pauzy krótsze niż 1 sekunda są łączone w jedną kwestię, a wtrącenia krótsze niż 1 sekunda nie powodują cięcia.
- **Najkrótsze ujęcie: 2 sekundy.** Żadne ujęcie nie jest krótsze niż 2 sekundy; ujęcia, które byłyby krótsze, są łączone.
- **1,5 sekundy mówienia jednocześnie.** Jeden rozmówca dostaje swoją kamerę. Gdy rozmówcy mówią jednocześnie dłużej niż 1,5 sekundy, pokazywany jest plan ogólny. Cisza zostawia bieżące ujęcie.
- **Ujęcia do 35 sekund.** Ujęcie dłuższe niż 35 sekund dostaje przebitkę trwającą 3,5 sekundy, która zaczyna się na końcu frazy.
- **150 ms wcześniej, równo na klatce.** Każde cięcie wypada 150 ms przed pierwszym słowem i jest przyciągane do klatki twojej osi czasu.

To ten sam silnik co w Multitrack Switcher dla Premiere Pro, plik w plik.

## Najczęstsze pytania

### Czy istnieje darmowe narzędzie do automatycznego montażu wielokamerowego dla DaVinci Resolve?

Tak. Multitrack Switcher jest darmowy, ma otwarty kod i automatycznie montuje wielokamerowe podcasty dla DaVinci Resolve 21, także dla darmowej edycji.

### Czy Multitrack Switcher działa z darmowym DaVinci Resolve?

Tak. Darmową edycję obsługuje [strona internetowa](https://it-beard.github.io/multitrack-switcher-davinci/app/?lang=pl): eksportujesz oś czasu jako plik `.drt`, strona ją montuje, a ty importujesz wynik. Nie potrzebujesz DaVinci Resolve Studio.

### Dlaczego darmowa edycja to strona internetowa, a nie wtyczka?

Bo darmowy DaVinci Resolve nie uruchamia już wtyczek ani zewnętrznych skryptów. Panele otwierane przez skrypty przestały w nim działać w wersji 19.1, a sterowanie z innych programów w wersji 21.1; do jednego i drugiego potrzeba teraz Resolve Studio. Darmowy Resolve nadal potrafi eksportować i importować osie czasu, więc montaż podróżuje w pliku osi czasu. Strona internetowa nie wymaga instalacji i działa w całości w twojej przeglądarce.

### Czy istnieje darmowa alternatywa dla AutoPod dla DaVinci Resolve?

Tak, do montażu wielokamerowego. Multitrack Switcher to darmowe narzędzie open source, które automatycznie montuje wielokamerowe podcasty dla DaVinci Resolve 21 i w odróżnieniu od AutoPod działa z aktualną darmową edycją.

### Czy Multitrack Switcher naprawdę jest darmowy? Gdzie jest haczyk?

Tak. Multitrack Switcher jest udostępniany na licencji Apache-2.0 i nie ma płatnej wersji, konta ani klucza licencji. Haczykiem jest jego zakres: robi tylko montaż wielokamerowy, w darmowym Resolve działa przez eksport i import, a wtyczka do Studio nie była jeszcze testowana w prawdziwym Resolve Studio.

### Jaka jest różnica między Multitrack Switcher a AutoPod?

Multitrack Switcher jest darmowy, ma otwarty kod i robi jedną rzecz, automatyczny montaż wielokamerowy, z dziewięcioma regulowanymi parametrami i podglądem montażu. Działa z darmowym DaVinci Resolve 21. AutoPod to płatna wtyczka za $29 miesięcznie, która działa w Resolve Studio, a w darmowym Resolve do wersji 19.0.3; jego strona z cennikiem wymienia też Social Clip Creator i Jump Cut Editor. Szczegóły są w [tabeli porównawczej](#czym-multitrack-switcher-różni-się-od-autopod).

### Ile kosztuje AutoPod w porównaniu z Multitrack Switcher?

AutoPod kosztuje $29 miesięcznie, czyli $348 przez rok płatności miesięcznych, według jego [strony z cennikiem](https://www.autopod.fm/pricing) z 25 grudnia 2026. Multitrack Switcher nic nie kosztuje.

### Jak automatycznie przełączać kamery w DaVinci Resolve?

Wyeksportuj zsynchronizowaną oś czasu jako plik `.drt`, przeciągnij go na [stronę Multitrack Switcher](https://it-beard.github.io/multitrack-switcher-davinci/app/?lang=pl) razem z plikami multimedialnymi, zaznacz ścieżki mikrofonów, naciśnij **Analizuj**, a potem **Zmontuj**, i zaimportuj plik, który dostaniesz. W Resolve Studio wtyczka robi to samo bez plików. Szczegóły są w [szybkim starcie](#szybki-start-jak-zmontować-odcinek).

### Ile trwa automatyczny montaż dwugodzinnego wielokamerowego podcastu?

Kilka sekund, gdy mikrofony są plikami WAV: analiza osi czasu trwającej 2 godziny 25 minut, z dwiema kamerami i dwoma mikrofonami, zajęła 6 sekund, a montaż mniej niż jedną dziesiątą sekundy, na MacBooku Pro z M3 Max. Gdy dźwięk trzeba zdekodować z plików kamer, analiza zajęła około 80 sekund. [Jak to zmierzono](#jak-szybki-jest-multitrack-switcher).

### Z którymi wersjami DaVinci Resolve działa Multitrack Switcher?

Multitrack Switcher jest napisany dla DaVinci Resolve 21 i przetestowany z darmowym DaVinci Resolve 21.2.2. Starsze wersje zapisują pliki osi czasu inaczej i nie były testowane.

### Czy Multitrack Switcher działa z Premiere Pro, Final Cut Pro lub CapCut?

Dla Adobe Premiere Pro jest [osobna wtyczka](https://github.com/it-beard/multitrack-switcher/blob/main/README.pl.md) z tym samym silnikiem. Final Cut Pro i CapCut nie są obsługiwane.

### Czy Multitrack Switcher działa na Windows?

Strona to zwykła strona internetowa i działa wszędzie tam, gdzie działa aktualna przeglądarka; przetestowano ją w Chrome na macOS. Wtyczka do Studio jest napisana dla macOS i Windows, ale nie była testowana na Windows. Jeśli coś nie działa, zgłoś to, proszę.

### Jakie pliki audio odczytuje Multitrack Switcher?

Pliki WAV oraz pliki MOV, MP4 i M4A z dźwiękiem nieskompresowanym lub AAC. W każdym innym przypadku, na przykład MP3, MXF albo formatów RAW z kamer, wyeksportuj ten mikrofon jako plik WAV i wskaż go przyciskiem **Użyj WAV…**.

### Ile kamer i rozmówców obsługuje Multitrack Switcher?

Multitrack Switcher nie ma stałego limitu. Każda ścieżka mikrofonu może być rozmówcą, a każda ścieżka wideo kamerą. Kilka kamer może pokazywać tego samego rozmówcę, a rozmówca nie musi mieć własnej kamery.

### Czy kamera może pokazywać dwie osoby?

W Multitrack Switcher kamera to albo ujęcie jednego rozmówcy, albo plan ogólny wszystkich. Ujęcie dwóch spośród rozmówców nie ma jeszcze własnej roli; oznacz je jako plan ogólny albo jako kamerę jednego rozmówcy.

### Czy potrzebuję jednego mikrofonu na osobę?

Tak. Multitrack Switcher decyduje, porównując mikrofony, więc osób, które dzielą jeden mikrofon, albo jednej zmiksowanej ścieżki nie da się rozróżnić. Mikrofony, które łapią nawzajem swoje głosy, nie są problemem; właśnie do tego służy tłumienie cudzego głosu.

### Czy Multitrack Switcher działa z nagraniami zdalnymi?

Tak, o ile każdy uczestnik jest na twojej osi czasu osobną ścieżką wideo i audio. Multitrack Switcher potrzebuje jednej ścieżki mikrofonu na osobę.

### Czy Multitrack Switcher zmienia moją oryginalną oś czasu?

Nie. Montaż to zawsze nowa oś czasu. W darmowym Resolve nawet znaczniki trafiają na kopię; w Resolve Studio przycisk **Tylko znaczniki** dodaje je do osi czasu, która była analizowana.

### Czy mój dźwięk jest gdzieś wysyłany?

Nie. Strona odczytuje twoje pliki w twojej przeglądarce i po załadowaniu nie ma prawa wykonać żadnego zapytania sieciowego: zabrania tego jej polityka bezpieczeństwa treści (content security policy). Wtyczka do Studio odczytuje pliki z twojego dysku; jej jedyne zapytania sieciowe trafiają do GitHuba: sprawdzenie nowej wersji i, gdy ją instalujesz, pobranie tej wersji.

### Co jest w pliku osi czasu, który eksportuję?

Plik `.drt` zawiera ścieżki i klipy twojej osi czasu oraz nazwy i foldery multimediów, które odtwarzają, a nie same multimedia. Strona odczytuje go w twojej przeglądarce i oddaje ci ten sam plik z pociętymi kamerami.

### Czy Multitrack Switcher używa AI lub usługi w chmurze?

Nie. Multitrack Switcher mierzy, jak głośny jest każdy mikrofon, i stosuje reguły montażu, wszystko na twoim własnym komputerze. Dlatego jest szybki, działa bez internetu i za każdym razem daje ten sam montaż.

### Czy Multitrack Switcher musi być online?

Tylko żeby otworzyć stronę. Gdy jest już otwarta, działa bez internetu. Wtyczka do Studio też działa bez internetu i pomija wtedy tylko sprawdzenie nowej wersji.

## Rozwiązywanie problemów

- **„Pliku ... tu nie ma.”** Strona potrzebuje tego pliku multimedialnego, żeby usłyszeć mikrofon. Dodaj plik albo folder, w którym leży, w sekcji **Pliki multimedialne**; albo naciśnij **Użyj WAV…** dla tego mikrofonu.
- **„Dźwięku z pliku ... nie da się tu odczytać.”** Dźwięk w pliku jest w formacie, którego panel nie odczytuje, albo twoja przeglądarka nie potrafi go zdekodować. Wyeksportuj ten mikrofon jako plik WAV i wskaż go przyciskiem **Użyj WAV…**; w przypadku AAC wypróbuj Chrome lub Edge.
- **„Plik .xml nie przeniesie montażu z powrotem do Resolve.”** Wyeksportuj oś czasu jeszcze raz i wybierz typ pliku **DaVinci Resolve Timeline Files (\*.drt)**.
- **Zaimportowana oś czasu pokazuje multimedia offline.** Zaimportuj ją do tego projektu, z którego wyeksportowano oś czasu, żeby Resolve znalazł klipy w Media Pool.
- **„Nie znaleziono mowy na ...”** Sprawdź, czy zaznaczone są właściwe ścieżki audio, albo zwiększ **Czułość na mowę** w sekcji **Dostrajanie**.
- **Przełącza na niewłaściwą osobę.** Sprawdź w sekcji **Kamery**, czy każda kamera jest przypisana do właściwego mikrofonu. Jeśli jeden mikrofon łapie dużo drugiego głosu, zwiększ **Tłumienie cudzego głosu**.
- **Za dużo cięć albo za mało.** Wypróbuj inne **Tempo** albo zmień **Najkrótsze ujęcie** i **Pomijaj wtrącenia krótsze niż**.
- **„W Resolve otwarta jest inna oś czasu niż ta, która była analizowana.”** Oś czasu zmieniła się po tym, jak została odczytana. Naciśnij **Odśwież** i jeszcze raz **Analizuj**.
- **Wtyczki nie ma w menu Workspace.** Sprawdź, czy folder `com.itbeard.multitrackswitcher` leży bezpośrednio w folderze **Workflow Integration Plugins**, i uruchom Resolve Studio ponownie. Workflow Integrations istnieją tylko w Resolve Studio.
- **Cokolwiek innego.** Naciśnij **Kopiuj** w sekcji dziennika panelu i wklej dziennik do [nowego zgłoszenia](https://github.com/it-beard/multitrack-switcher-davinci/issues).

## Jak zaktualizować lub usunąć Multitrack Switcher?

Strona to zawsze najnowsza wersja. Wtyczka do Studio aktualizuje się z własnego panelu, a usuwa się ją, kasując jej folder.

Wtyczka szuka nowej wersji przy uruchomieniu, najwyżej raz na 12 godzin, oraz gdy naciśniesz **Aktualizacje**. Jeśli jest nowa wersja, pojawia się baner; **Zainstaluj aktualizację** pobiera pakiet z GitHuba i zastępuje nim własne pliki wtyczki. Potem uruchom Resolve ponownie. Jeśli wtyczka nie może zapisać w swoim folderze, otwiera wydanie, a folder zastępujesz nowym ręcznie.

Aby usunąć wtyczkę, usuń folder `com.itbeard.multitrackswitcher` z folderu **Workflow Integration Plugins**. Strona nie zostawia po sobie nic oprócz twoich ustawień w pamięci przeglądarki dla tej witryny.

## Dla programistów

Obie edycje to jedna baza kodu w TypeScripcie: silnik i panel w [`src/`](src/), powłoka wtyczki do Studio w [`studio/`](studio/), witryna w [`docs/`](docs/). Budowanie, testowanie i wydawanie opisano w [docs/development.md](docs/development.md), a to, co wiadomo o plikach osi czasu Resolve, jest w [docs/resolve-timeline-files.md](docs/resolve-timeline-files.md) (oba po angielsku). Zgłoszenia błędów i pull requesty są mile widziane.

## Pomóż innym go znaleźć

Jeśli Multitrack Switcher zaoszczędził ci wieczór ręcznego przełączania kamer, [daj repozytorium gwiazdkę](https://github.com/it-beard/multitrack-switcher-davinci/stargazers): właśnie tak trafiają na nie inni montażyści. Pomysły i problemy są mile widziane w [zgłoszeniach](https://github.com/it-beard/multitrack-switcher-davinci/issues).

## Licencja

[Apache-2.0](LICENSE).

DaVinci Resolve i Blackmagic Design są znakami towarowymi Blackmagic Design Pty. Ltd. Adobe i Premiere Pro są znakami towarowymi Adobe Inc. AutoPod jest znakiem towarowym swojego właściciela. Ten projekt nie jest z nimi powiązany, nie jest przez nie sponsorowany ani zatwierdzony.
