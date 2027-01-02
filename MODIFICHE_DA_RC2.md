# Mixxx DB Android — Modifiche rispetto alla RC2

Il registro confronta `manu-development` con il tag **`v1.13.0-rc2-android`**
(`365202e649`). Il tag mantiene stabile il confronto anche quando cambia `main`.
Sono incluse le personalizzazioni sviluppate prima del merge della RC2 e ancora
presenti nel ramo. Gli identificativi tra parentesi rimandano ai commit Git.

## Modifiche integrate

### Pacchetto Android

- La licenza di Demucs.cpp viene inclusa da `res/licenses` per preservare le
  risorse di avvio. GitHub Actions verifica la presenza del QML principale,
  dello schema e delle altre risorse essenziali prima di pubblicare l'APK.

### Separazione degli stem

- **Demucs.cpp** — Separazione nativa in quattro stem con pesi FP16 scaricabili
  da Impostazioni → Stems. Avvio manuale con pressione prolungata sul brano
  in libreria o dal pannello STEMS dello Stage. Il caricamento sul deck
  lascia invariata la coda.
- **Memoria** — Demucs.cpp elabora le convoluzioni trasposte a blocchi.
  Demucs.cpp e HTDemucs ONNX controllano la RAM disponibile prima di caricare
  il modello, anche durante la misurazione delle prestazioni. Se la lettura
  diretta fallisce, Mixxx interroga Android. Gli avvisi distinguono la RAM
  insufficiente da una misura non disponibile e dagli errori di elaborazione.
- **Coda** — Stage e libreria mostrano lo stato del singolo brano e consentono
  di riprendere la coda in pausa. Annullando l'ultimo lavoro si azzera la pausa.

### Skin Android

- **Tema e jog** — Libreria, streaming, caricamento rapido, FX, Groove e
  sampler seguono la palette della skin. I jog LABARUM caricano solo la
  grafica selezionata.

- **Multitouch LABARUM e ONYX** — Fader, crossfader e manopole di EQ, gain e filtro si possono regolare contemporaneamente con più dita.
- **Hot Cue** — In tutte le skin Android, incluse ONYX e ONYX √, a deck
  fermo si tiene premuto il pad per il preascolto. Al rilascio si torna al
  cue, salvo se si è premuto PLAY per continuare. Per cancellare un cue
  occorre attivare DEL e toccare il pad. XDJ ha un nuovo pannello HOT CUE.
- **ONYX e ONYX √** — Due varianti basate su LABARUM con fondo nero,
  forme d’onda più alte e barre TrackSense compatte. ONYX usa jog circolari
  metallici e colori titanio e champagne. ONYX √ usa display touch rettangolari
  e colori acciaio e rubino. Il selettore delle forme d’onda permette di
  alternare i colori dei deck e le palette di Mixxx. Ogni deck mostra insieme
  tempo trascorso e rimanente su una riga. La panoramica del brano è più alta
  e mostra le sezioni TrackSense in basso. Il jog digitale riusa la posizione dell’orologio.
- **Pulsanti dei pad** — In ONYX e ONYX √, DEL si adatta al testo con 3 px
  per lato. I sei pulsanti alla sua sinistra si dividono lo spazio recuperato.
- **Aggiornamenti dei deck** — LABARUM e le due ONYX condividono i dati
  della traccia tra le viste per evitare di ricreare i modelli di beat e cue
  a ogni variazione dei BPM.
- **BEAT FX** — LABARUM e le due ONYX ricordano la scelta di aprire o chiudere
  il pannello laterale anche dopo rotazione, cambio di skin e riavvio.
- **LIB DOCK** — LABARUM, ONYX e ONYX √ ricordano se hai aperto o chiuso
  la libreria con LIB DOCK o HIDE, anche dopo un riavvio o una rotazione
  dello schermo.

### Assistente musicale e TrackSense

- **Mix Points** — Corretto l’errore di compilazione in QML e nel rendering
  della forma d’onda usando `CuePointer{}` quando manca l’Hot Cue primario.

- **Energia E1–E6** — TrackSense riutilizza le analisi esistenti senza
  rileggere l’audio. La libreria salva i livelli automatici e le correzioni
  manuali. I deck Onyx mostrano il livello del brano.
  Corretto il percorso QML del badge energia nella libreria Android, che
  poteva impedire il caricamento delle skin all’avvio.
  Il badge compare una sola volta accanto al titolo e passa al selettore
  il percorso del brano per salvare il livello manuale o ripristinare Auto.
- **Suggerimenti** — L’assistente ordina i brani per energia desiderata, BPM
  e tonalità Camelot e aggiorna la lista al cambio del master o del livello.

### Controller Hercules DJControl Inpulse 500

- **ENERGY e ASSISTANT** — L’anello indica l’energia del master. Premi e
  ruota ENERGY per scegliere il livello, premi ASSISTANT per aprire i
  suggerimenti e usa LOAD per caricare il brano su un deck fermo.
  Corretto il tasto ASSISTANT: apre/chiude Music Assistant e il LED segue
  il pannello. SHIFT + ASSISTANT attiva/disattiva AutoDJ al posto della libreria.

- **Mappatura Android** — Mixxx usa la mappatura integrata Manu DeckFX anche
  per la porta abbreviata #2. Il Master regola il Main di Mixxx. Aggiunti
  volume cuffie, Cue/Master, Master PFL e comandi SHIFT per EQ, loop e pad.
- **Deck ed effetti** — FX1–FX4 selezionano i deck 1/3 a sinistra e 2/4
  a destra. Ogni deck ha una propria unità FX. SHIFT + SLICER (Mode 7)
  apre PADFX in Onyx e LABARUM. BEAT FX segue il deck e lo slot selezionati
  senza modificare SEND o BYPASS. Un indicatore sovrapposto mostra il lato
  della Hercules, gli effetti e la percentuale di mix anche fuori da PADFX.
- **FILTER/FX** — La manopola a schermo segue la corsa fisica di ±135°.
  Dopo un cambio deck o una modifica touch, il controllo si aggancia sul
  lato corretto. La manopola regola il parametro FX oppure il CFX quando
  nessuno slot è attivo.
- **Sampler** (`ff9647d93b`) — I due banchi di pad controllano 16 campionatori.
  Aggiornati caricamento, riproduzione, arresto, espulsione e colori dei LED.
- **Slicer** (`ff9647d93b`) — Salti e temporizzazione dei pad seguono la griglia
  dei beat. Al rilascio vengono ripristinati gli stati di loop e Slip.
- **Test** — Aggiunti test JavaScript per associazioni MIDI, effetti, pad, LED e sincronizzazione
  e test C++ per gli effetti indipendenti dei due deck. Verificata la parità
  tra SHIFT + FX e il comando QML del PADFX, inclusi routing e stato CFX iniziale.

### Forme d’onda e prestazioni

- **Rendering** (`9bf8372ac2`, `671e14ea38`, `31fd162499`) — Dettaglio del
  segnale al 100%, 75%, 50% o 25% per le modalità RGB e filtrata compatibili.
  Il raggruppamento delle colonne conserva i picchi e lascia gli elementi
  sovrapposti alla risoluzione nativa. Mantenuto il rendering GPU indicizzato
  della RC2.
- **Gestione FPS** (`31fd162499`, `37b7467f9d`) — La modalità predefinita
  Ottimizzata segue il refresh dello schermo da 60 FPS in su e raggruppa
  gli aggiornamenti dei controlli dei deck per fotogramma. Solo RC2 può
  dimezzare automaticamente la frequenza. Resta disponibile la modalità Fissa.
  Sul deck 2 il contatore esteso mostra gli FPS delle waveform e dell’interfaccia,
  la modalità attiva, la frequenza e il ritardo degli aggiornamenti dei controlli,
  i tempi delle fasi di rendering e il contributo di D1 e D2 alla sincronizzazione
  del fotogramma più lento.
  Il cambio di profilo FPS riapplica lo zoom e ricrea il renderer e le risorse
  grafiche per la traccia caricata. Cambiare solo l’indicatore conserva il
  renderer. La diagnostica estesa si inizializza quando la configurazione è pronta.
  Evitati risvegli ripetuti per lo stesso fotogramma.
- **Marcatori dei cue** — Le texture di inizio e fine vengono riutilizzate dopo
  l’aggiornamento. Al cambio di brano il renderer scollega le notifiche dei cue
  della traccia precedente.
- **Zoom** (`31fd162499`) — Corretto il salvataggio dello zoom predefinito.
  Il cursore accetta valori interi da 1 a 10.

### Libreria e Deezer

- **Colonne delle tracce su Android** — Il menu sopra Play permette di scegliere
  le colonne visibili. I separatori regolano le larghezze e le preferenze vengono
  salvate. Copertina, album e anno sono nascosti per impostazione predefinita
  per lasciare più spazio a titolo e artista.

<!-- AI-GENERATED DISCLAIMER START: Autonomously generated by an AI agent -->
- **Classifiche esterne** — Il menu Deezer offre Spotify Top 50, Apple Music
  Top 100 e Deezer Top 100 per la classifica mondiale e 17 Paesi. Memorizza
  l'ultima scelta e cerca su Deezer i brani visibili, mantenendo l'ordine
  originale della classifica.
<!-- AI-GENERATED DISCLAIMER END: Autonomously generated by an AI agent -->

<!-- AI-GENERATED DISCLAIMER START: Autonomously generated by an AI agent -->
- **Tonalità Camelot** — La libreria Android e la skin Booth mostrano di
  default le tonalità in formato Camelot. In Ricerca e organizzazione si può
  ripristinare la notazione originale senza rianalizzare i brani. Il confronto
  armonico con i deck funziona in entrambe le modalità.
- **Key Shift Camelot** — In tutte le skin Android, toccando la tonalità sul
  deck si apre un pannello con tonalità originale e attuale, trasposizione
  di ±6 semitoni, Reset, Key Lock, Key Sync e compatibilità armonica con
  gli altri deck.
- **Beatgrid sulla waveform Android** — Il primo beat di ogni battuta è
  bianco, con riferimenti azzurri ogni 8 battute e oro ogni 16. Ogni 32 battute
  il segno è più marcato e mostra il numero della battuta se c’è spazio.
  In Waveforms → Beat-grid style si possono scegliere le linee intere
  (predefinite) oppure tacche o punti sui bordi superiore e inferiore.
  Risolto il conflitto tra le variabili dell’opacità che bloccava la compilazione Android.
- **Griglia ritmica Android** — Per i brani a tempo costante, gli attacchi
  ricorrenti della cassa guidano la stima del primo beat e dei BPM. Se manca
  una pulsazione regolare nell’intro, l’analisi rapida estende una volta il campione.
- **TrackSense v6** — Doppio tocco su CUE per il banco B, anche su Inpulse 500.
  Fino a 12 cue strutturali e quattro punti IN/OUT da 32/16 o 16/8 battute.
  Indicatori, zone e conto alla rovescia configurabili. Dalla v6 si possono
  aggiornare i soli punti di mix senza rileggere l’audio.
- **TrackSense v7** — Gli Hot Cue possono anticipare o seguire il cambio
  di sezione per includere l’attacco della frase senza spostare la beatgrid.
  Migliorato il riconoscimento dei drop ripetuti e dei cambi di ritmo.
- **Impostazioni Android → TrackSense** — Le schede Mix Points, Hot Cues
  e BPM e tonalità riuniscono la scelta 32/16 o 16/8, gli automatismi e
  la rianalisi della raccolta con la possibilità di conservare le beatgrid.
- **TrackSense Smart** — Corretto un riallineamento che poteva spostare gli
  Hot Cue automatici di un beat. Migliorato il riconoscimento del primo beat
  della battuta nei brani con attacco sfalsato. TrackSense conserva
  l’Intro a zero se la musica parte subito e scarta gli attacchi molto deboli.
  Nei brani dance con più drop prolungati usa le variazioni di bassi e timbro
  per distinguere i Break dai passaggi brevi, aggiunge le etichette Groove
  e Vocal e cerca l’Outro 8, 16 o 32 battute prima della fine del ritmo.
  La versione 4 affina il Build e il rientro Vocal dopo una pausa, esclude
  le code brevi dal calcolo della frase finale e sincronizza i marcatori
  automatici di AutoDJ anche durante la scansione della libreria.
  La versione 5 confronta le progressioni armoniche battuta per battuta
  per riconoscere strofe e ritornelli ricorrenti. Mantiene tutte le sezioni
  sulla forma d’onda e assegna fino a otto Hot Cue, dando meno priorità
  ai Build brevi e ai ritornelli consecutivi.
  Sulla forma d’onda Android le bandierine blu di Intro e Outro compaiono
  solo quando AutoDJ è attivo.
  In Impostazioni → Libreria
  si possono analizzare tutti i brani, solo quelli senza analisi o anche
  quelli con una versione precedente dell’algoritmo. La scansione mostra
  i progressi e si può interrompere senza perdere i risultati completati.
  Di norma conserva gli Hot Cue manuali, modificati o di origine incerta.
  Un’opzione permette di sostituire tutti gli Hot Cue dei pad 1–8 senza
  toccare i loop salvati.
<!-- AI-GENERATED DISCLAIMER END: Autonomously generated by an AI agent -->

- **Deezer Top 100** (`b5f71ce57c`) — Il menu accanto alla ricerca mostra la
  classifica mondiale e 17 classifiche nazionali. Le righe riportano la
  posizione, il pulsante di preascolto a sinistra della durata e un floppy
  verde per le tracce scaricate. La copertina resta tappabile.
- **Preascolto Android** (`b5f71ce57c`) — La scelta fra CUE e uscita principale
  considera le uscite effettivamente aperte. Le porte MIDI virtuali non
  bloccano l’audio del tablet. La barra viola segue la posizione del lettore.
- **Anteprime Deezer** (`0ccda64ace`) — Un tocco sulla copertina avvia o ferma
  il preascolto di circa 30 secondi. La cache privata conserva solo l’ultima
  anteprima, fino a 2 MiB, separata dai download completi.
- **Audio delle anteprime su Android** (`0ccda64ace`) — Con un controller o
  un dispositivo USB con uscite audio, il preascolto richiede il CUE.
  Senza questi dispositivi può usare l’altoparlante, le cuffie cablate
  o il Bluetooth.
- **Brani nascosti** (`b4ae5e1f0f`) — Rimozione dalla libreria con conferma,
  lasciando il file sul dispositivo. Dalle impostazioni si possono ripristinare
  uno o tutti i brani. Per reinserirli nelle playlist occorre aggiungerli
  manualmente. Se l’operazione fallisce, la vista conserva le righe.
- **Eliminazione definitiva** — Il menu della traccia permette di cancellare
  il file locale dopo conferma del percorso. I brani caricati sono protetti.
- **Durata** (`b195fdb92a`) — Nuova colonna nella libreria Android e Booth.
  La visibilità delle colonne si adatta alla larghezza dello schermo.
- **Download Deezer** (`b4ae5e1f0f`) — Salvataggio condiviso in
  `Music/Mixxx/Deezer`, copia dei brani riconosciuti dalla cache privata
  e riconoscimento dei vecchi nomi. I nuovi nomi includono ID e formato.
  Il pulsante tra D1 e D2 scarica senza caricare il brano su un deck e mostra
  il dischetto a download completato. La lista mantiene la posizione anche
  quando si usa D1 o D2. I nuovi download nella cartella condivisa vengono
  aggiunti automaticamente alla libreria.

### App e cartelle Android

- **Scansione musicale** — La scansione automatica importa brani di almeno
  30 secondi. Rimuovere una cartella nasconde le tracce senza cancellare i file.
  Riaggiungerla ripristina i brani che rispettano la soglia e lascia nascoste
  le tracce escluse manualmente.
- **Versione** (`671e14ea38`) — Integrazione della RC2 nel ramo e versione
  Android `1.13.0-rc2-manu.1` con codice `31`. Controllata la creazione
  di `.nomedia` nella cartella QML esterna.
- **Identità** (`b4ae5e1f0f`) — Nome Mixxx DB e pacchetto `org.mixxx.db`.
  Aggiornati notifiche, servizi, permessi USB e script di installazione.
  Il controllo aggiornamenti consulta le release di `MLiv79/mixxx-android`.
- **Icona e avvio** — La forma d’onda sostituisce il vinile nell’icona
  Android e nella schermata di avvio, che mostra anche la versione installata.
- **Archiviazione** (`b4ae5e1f0f`) — Accesso rapido a `MixxxDB` dalla libreria.
  La cartella ospita mapping, backup, log, QML esterno, file ARL di Deezer e
  banchi GrooveStation e FxStation. Registrazioni e copie Rekordbox usano
  `Music/MixxxDB/Recordings` e `Music/MixxxDB/Rekordbox`.

### Compilazione e gestione del ramo

- **APK** (`e6a0905ed5`, `9b751522c6`) — Workflow manuale GitHub Actions per
  Android 10+ ARM64, firma persistente, backup cifrato della chiave e passaggio
  della password al workflow riutilizzabile. Verifica e pubblicazione dell’APK
  come artefatto della build. Il workflow inserisce nella versione dell’APK
  il numero di esecuzione e di tentativo e verifica il valore nel pacchetto.
- **Ambiente Android** (`832367e58a`, `8a3db25d21`, `09719bdc9b`) — Riuso
  dell’NDK del runner, verifica degli strumenti SDK e installazione dei pacchetti
  mancanti. Avvisi non bloccanti solo nel job APK dedicato. Aggiunto l’include
  di `QCoreApplication` per l’accesso al contesto Android nel controller HID.
- **Cache** (`c30723675e`) — Riuso degli oggetti compatibili fra commit e
  salvataggio di ccache anche dopo errori di compilazione, salvo annullamento
  o corrispondenza esatta della cache.
- **Flusso Git** (`b4ae5e1f0f`) — Documentate in [AGENTS.md](AGENTS.md) le
  regole per push, verifica remota, build manuali e operazioni su upstream.
  Il registro si aggiorna nello stesso commit delle modifiche approvate.

## Come aggiornare il registro

Raggruppare le modifiche per funzione, spostare le voci completate da
“In lavorazione” alla sezione pertinente e rimuovere quelle abbandonate.
Per verificare rispettivamente i commit, le differenze integrate e il lavoro
locale, usare questi comandi dalla radice del progetto.

```sh
git log --oneline v1.13.0-rc2-android..HEAD
git diff --stat v1.13.0-rc2-android HEAD
git status --short
```
