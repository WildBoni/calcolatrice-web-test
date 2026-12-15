---
titolo: Storico delle operazioni
stato: pr-aperta
branch: feature/storico-operazioni
pr: https://github.com/WildBoni/calcolatrice-web-test/pull/3
aggiornato: 2026-12-15
---
# Storico delle operazioni

## Obiettivo
Mostrare accanto alla calcolatrice un pannello con lo storico dei calcoli svolti nella sessione, dal più recente, così chi la usa può rivederli senza annotarli. Lo storico vive solo in memoria, ha un numero massimo di voci e si può svuotare con un pulsante.

## Requisiti
1. Ogni calcolo eseguito con successo aggiunge una voce allo storico, anche quando è un parziale di una catena:
   - `1+2+3=` aggiunge `1 + 2 = 3` e poi `3 + 3 = 6`;
   - `1+2+` aggiunge `1 + 2 = 3`;
   - `5+=` aggiunge `5 + 5 = 10`;
   - `5+−3=` aggiunge solo `5 − 3 = 2`, perché cambiare operatore non calcola nulla.
2. Ogni radice quadrata eseguita con successo aggiunge una voce: `9√` aggiunge `√9 = 3`. Dentro una catena la radice e il calcolo successivo sono due voci: `2+9√=` aggiunge `√9 = 3` e poi `2 + 3 = 5`.
3. Formato delle voci:
   - calcolo: `<primo operando> <simbolo> <secondo operando> = <risultato>`;
   - radice: `√<operando> = <risultato>`.

   Operandi e risultato passano da `formatta`, quindi `5.` diventa `5` e `0.1+0.2=` diventa `0.1 + 0.2 = 0.3`. I simboli sono quelli delle etichette dei tasti, non le chiavi ASCII: `+`, `−` (U+2212), `×`, `÷`. I numeri negativi usano il trattino ASCII, come il display: `0−2=` dà `0 − 2 = -2`.
4. I calcoli che falliscono non aggiungono voci: divisione per zero e radice di un numero negativo.
5. Premere `=` senza un'operazione in sospeso non aggiunge voci, quindi `7=` e il secondo `=` di `1+1==` non fanno nulla. Digitare cifre o il punto non aggiunge voci.
6. Le voci sono mostrate dalla più recente, in alto, alla più vecchia.
7. Lo storico tiene al massimo 50 voci (`MAX_VOCI_STORICO`). Alla 51ª voce si elimina la più vecchia.
8. Il tasto C della calcolatrice non tocca lo storico.
9. Il pulsante "Svuota storico" rimuove tutte le voci e non chiede conferma. Non modifica lo stato della calcolatrice né il display.
10. Con lo storico vuoto, la lista è vuota e compare il messaggio "Nessuna operazione". Il messaggio si nasconde appena c'è almeno una voce.
11. Lo storico vive solo in memoria e si svuota ricaricando la pagina. Non si usano `localStorage`, cookie o altro storage.
12. Layout:
    - su schermi larghi il pannello sta a destra della calcolatrice;
    - sotto i 700px di larghezza del viewport sta sotto la calcolatrice;
    - se le voci non ci stanno, la lista scorre in verticale senza allungare la pagina oltre misura.

## Fuori scope
- Persistenza tra un caricamento e l'altro.
- Cliccare una voce per riusarne il risultato.
- Eliminare una singola voce, esportare o copiare lo storico.
- Registrare i calcoli falliti.
- Modifiche al comportamento della calcolatrice: precedenze, nuovi tasti, formattazione del display.

## Interfaccia

### `index.html`
Dopo `<main class="calcolatrice">`, che resta invariato, si aggiunge un pannello fratello. Non va dentro `.tasti`.

```html
<aside class="storico" aria-labelledby="titolo-storico">
    <h2 id="titolo-storico">Storico</h2>
    <p id="storico-vuoto" class="storico-vuoto">Nessuna operazione</p>
    <ol id="storico-lista" class="storico-lista"></ol>
    <button type="button" id="svuota-storico" class="svuota-storico">Svuota storico</button>
</aside>
```

Gli script si caricano in quest'ordine: `esempio.js`, `storico.js`, `app.js`.

### `storico.js` (nuovo, script classico nello scope globale)
- `const MAX_VOCI_STORICO = 50;`
- `let storico = [];`: array di stringhe, con la voce più recente all'indice 0.
- `registraStorico(voce)`: mette `voce` in testa, taglia l'array a `MAX_VOCI_STORICO` e chiama `mostraStorico()`.
- `svuotaStorico()`: svuota `storico` e chiama `mostraStorico()`.
- `mostraStorico()`: ricostruisce la lista con
  - `document.createElement("li")` e `li.textContent = voce` per ogni voce;
  - `lista.replaceChildren(...elementi)`;
  - `vuoto.hidden = storico.length > 0`.
- Al caricamento:
  - legge `#storico-lista`, `#storico-vuoto` e `#svuota-storico` con `document.getElementById`;
  - registra un listener `click` su `#svuota-storico` che chiama `svuotaStorico()`;
  - chiama `mostraStorico()` una volta.

### `app.js`
- Una mappa `SIMBOLI` da chiave di `operazioni` a simbolo: `{ "+": "+", "-": "−", "*": "×", "/": "÷" }`.
- Quando un calcolo va a buon fine, `calcola()` chiama `registraStorico` con la voce del requisito 3.
- Quando una radice va a buon fine, `applicaRadice()` chiama `registraStorico` con la voce del requisito 3.
- Nessun'altra modifica al flusso esistente. In caso di errore non si registra nulla.

### `style.css`
- Nuove regole per `.storico`, `.storico-lista`, `.storico-vuoto` e `.svuota-storico`, e un layout del `body` con i due pannelli affiancati e una media query `(max-width: 700px)` che li mette in colonna.
- Colori, font e spaziature nuovi vanno definiti come variabili in `:root`, con i nomi `--color-*`, `--font-*` e `--spacing-*` (vedi `.claude/rules/stile-css.md`).
- Le regole esistenti di `.operatore` e `.azione` non cambiano.

## File coinvolti
- `storico.js`: nuovo
- `app.js`: chiamate a `registraStorico` e mappa `SIMBOLI`
- `index.html`: pannello `aside` e tag `<script src="storico.js">`
- `style.css`: layout e stile del pannello
- `CLAUDE.md`: nella sezione Architecture, il nuovo script e l'ordine di caricamento
- `test/helper.js`: finto DOM esteso (vedi Casi di test)
- `test/storico.test.js`: nuovo
- `test/calcolatrice.test.js` e `test/colori-operatori.test.js`: solo se servono gli adattamenti descritti sotto

## Casi di test
Tutti con `node --test`, nel finto DOM di `test/helper.js`.

### Adattamenti dell'infrastruttura di test
- Oggi `leggiBottoni` legge **tutti** i `<button>` di `index.html`. Deve leggere solo quelli dentro `<div class="tasti">`. Altrimenti "Svuota storico", che non ha attributi `data-*`, rompe i test esistenti "ogni bottone dichiara esattamente un attributo data-*" e "esattamente sei tasti hanno la classe operatore".
- Il finto `document` deve offrire:
  - `getElementById` per `display`, `storico-lista`, `storico-vuoto` e `svuota-storico`;
  - un finto `<ol>` con `replaceChildren` che conserva i figli;
  - un finto `<p>` con la proprietà `hidden`;
  - un finto pulsante con `addEventListener`;
  - `createElement` che restituisce oggetti con `textContent`.
- L'helper espone `storico()`, cioè l'array `storico`, oppure le voci mostrate nella lista, e `svuota()`, che simula il clic su "Svuota storico".

### Unit test e integrazione (`test/storico.test.js`)
- **Struttura:** `index.html` carica `esempio.js`, `storico.js` e `app.js` in quest'ordine. Il pannello `aside.storico` esiste ed è fuori da `.tasti`.
- **Stato iniziale:** storico vuoto, lista senza figli, messaggio "Nessuna operazione" visibile (`hidden === false`).
- **Voci dei calcoli:**

  | Tasti | Voci, dalla più vecchia alla più recente |
  |---|---|
  | `12+3=` | `12 + 3 = 15` |
  | `7−10=` | `7 − 10 = -3` |
  | `6×7=` | `6 × 7 = 42` |
  | `1÷4=` | `1 ÷ 4 = 0.25` |
  | `0.1+0.2=` | `0.1 + 0.2 = 0.3` |
  | `1÷3=` | `1 ÷ 3 = 0.333333333333` |
- **Catene:**

  | Tasti | Voci |
  |---|---|
  | `1+2+3=` | `1 + 2 = 3`, `3 + 3 = 6` |
  | `1+2+` | `1 + 2 = 3` |
  | `5+=` | `5 + 5 = 10` |
  | `5+−3=` | `5 − 3 = 2` |
  | `1+1=+3=` | `1 + 1 = 2`, `2 + 3 = 5` |
- **Radice:** `9√` dà `√9 = 3`; `2√` dà `√2 = 1.414213562373`; `2+9√=` dà `√9 = 3`, `2 + 3 = 5`.
- **Nessuna voce:**
  - `7=`, cifre e punto;
  - il secondo `=` di `1+1==`, che lascia una sola voce;
  - `5÷0=`, `5÷0+` e la radice di un negativo (`0−4=√`), che lasciano solo `0 − 4 = -4`.
- **Ordine:** dopo `1+1=2+2=`, la lista mostra `2 + 2 = 4` come primo `<li>` e `1 + 1 = 2` come secondo.
- **Limite:** dopo 51 calcoli lo storico ha 50 voci. La più vecchia è stata rimossa e la più recente è in testa.
- **Tasto C:** `1+1=C` lascia la voce `1 + 1 = 2`.
- **Svuota:**
  - dopo alcuni calcoli, "Svuota storico" lascia lista vuota e messaggio visibile, con display e stato della calcolatrice invariati;
  - dopo lo svuotamento un nuovo calcolo viene registrato;
  - "Svuota" con lo storico già vuoto non genera errori.
- **Messaggio vuoto:** diventa `hidden === true` dopo la prima voce.

### Verifica manuale
L'orchestratore controlla il layout nel browser, affiancato su desktop e in colonna sotto i 700px.

## Comandi
- Test: `node --test` (test runner nativo di Node, nessuna dipendenza; i test sono in `test/`)
- Lint/format: nessuno configurato
- Generazione di codice o migrazioni: nessuna

## Vincoli
- HTML, CSS e JavaScript puro: niente build, framework o moduli ES. Gli script sono classici e condividono lo scope globale. Nessun nome `const` o `let` di primo livello può ripetersi tra i file.
- Identificatori, testi dell'interfaccia, commenti e messaggi di commit in italiano.
- JavaScript secondo `.claude/skills/preferenze-js/SKILL.md`:
  - `const` di default, `let` solo se serve;
  - niente `var`;
  - arrow function per le funzioni anonime;
  - template literal;
  - `map`, `filter` e `reduce` invece dei cicli.
- CSS secondo `.claude/rules/stile-css.md`: variabili `--color-*`, `--font-*` e `--spacing-*`, senza valori hardcoded nelle nuove regole.
- Nessun dato salvato nel browser.
- I test esistenti devono continuare a passare. Si possono cambiare solo per gli adattamenti descritti sopra, non per nascondere regressioni.

## Log
- 2026-12-15 — Step 1 — main allineato a origin/main; i file locali non versionati (calendario, e2e, Playwright, skill) sono nello stash "File locali prima di storico-operazioni".
- 2026-12-15 — Step 2 — creato il branch feature/storico-operazioni da main (5c37f1c) e questo file.
- 2026-12-15 — Step 3 — grilling concluso: ogni calcolo e radice riusciti, solo in memoria, limite di 50 voci, pulsante Svuota, pannello accanto e sotto su mobile.
- 2026-12-15 — Step 3 — spec approvata dall'utente.
- 2026-12-15 — Step 4.1 — QA: creato test/storico.test.js (55 test), adattati test/helper.js e test/colori-operatori.test.js; i test esistenti passano invariati, i nuovi falliscono come atteso.
- 2026-12-15 — Step 4.2 — Dev: creato storico.js, modificati app.js, index.html, style.css, CLAUDE.md.
- 2026-12-15 — Step 5 — verifica: node --test 141/141 passati (nessun lint configurato); controllo in Chrome: voci corrette, pannello a destra su desktop e sotto a 375px, lista scorrevole, Svuota funziona, nessun errore in console.
- 2026-12-15 — Step 5 — su richiesta dell'utente rinominate le variabili CSS senza prefisso (--spacing-raggio-storico, --spacing-altezza-max-lista-storico, --spacing-larghezza-storico) e rimossa --larghezza-max-mobile; node --test 141/141 passati.
- 2026-12-15 — Step 6 — commit b7eb536, push e PR aperta: https://github.com/WildBoni/calcolatrice-web-test/pull/3
