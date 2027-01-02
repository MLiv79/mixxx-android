# Demucs.cpp su Android

In Impostazioni → Stems scaricare Demucs.cpp (circa 80 MiB). Il download
installa solo i pesi. Il modello HTDemucs ONNX ha pesi e benchmark separati.

- Libreria → pressione prolungata sul brano → Demucs.cpp → Separazione.
  Questo percorso opera solo sulla traccia scelta. Se esistono già stem,
  confermare esplicitamente la sostituzione per ricalcolarli.
- Stage → caricare il brano → STEMS → DEMUCS.CPP. Il tasto appare con il
  modello installato e un brano privo di stem. Il caricamento da solo
  non mette nulla in coda.
- La separazione di una lista resta accessibile dal comando STEMS generale.
  La coda salvata dopo un'interruzione si riapre in pausa.

## Verifica su Galaxy Tab S4

A deck fermi provare prima Misura. Controllare che la coda resti vuota.
Separare una traccia breve dalla libreria, verificare la pausa e la ripresa,
poi ripetere dallo Stage con una seconda traccia. Verificare che siano
disponibili batteria, basso, altri strumenti e voce in stereo e che nessun
altro brano sia stato aggiunto. Se la memoria è insufficiente, controllare
che compaia l'errore e che il player resti utilizzabile.

La soglia iniziale è 1500 MiB disponibili per Demucs.cpp e 2800 MiB per
HTDemucs ONNX. Sono soglie prudenziali, senza garanzia contro la chiusura
del processo da parte di Android. Il motore gira sul thread di lavoro
dell'applicazione. I pesi FP16 vengono elaborati in virgola mobile su CPU.

## Dipendenze

- [demucs.cpp](https://github.com/sevagh/demucs.cpp/tree/4edae497a114de1ccb17ac9b4a2b8fc0144714d7)
  (MIT). Il file di licenza è incluso negli asset Android.
- [Eigen](https://gitlab.com/libeigen/eigen/-/tree/dd8c71e62852b2fe429edb6682ac91fd1c578a26)
  alla revisione usata da demucs.cpp. Nessun requisito OpenMP o BLAS.
- [Pesi HTDemucs 4s](https://huggingface.co/datasets/Retrobear/demucs.cpp/tree/8f58ac0491bbea657275bcd3e38af1ab3a27bfc9)
  controllati con SHA-256 al download e prima del caricamento.

CMake scarica i sorgenti con hash fissati e usa Python 3 sulla macchina
di compilazione per preparare una copia nel percorso di build. Il codice
di Mixxx gestisce normalizzazione, finestre stereo di 7,8 secondi,
sovrapposizione del 25% e scrittura progressiva del file stem.
