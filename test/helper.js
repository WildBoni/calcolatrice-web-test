// Helper: carica gli script di index.html in un contesto vm con un DOM finto minimale.
const vm = require("node:vm");
const fs = require("node:fs");
const path = require("node:path");

const radice = path.join(__dirname, "..");
const leggi = (nome) => fs.readFileSync(path.join(radice, nome), "utf8");

// Estrae i bottoni reali dal blocco <div class="tasti"> di index.html con i relativi attributi data-*.
// Gli altri pulsanti della pagina (es. "Svuota storico") sono ignorati.
const leggiBottoni = () => {
    const blocco = /<div\s+class="tasti"[^>]*>([\s\S]*?)<\/div>/.exec(leggi("index.html"));
    if (!blocco) {
        throw new Error('Blocco <div class="tasti"> non trovato in index.html');
    }
    const bottoni = [...blocco[1].matchAll(/<button\b([^>]*)>([\s\S]*?)<\/button>/g)];
    return bottoni.map(([, attributi, testo]) => {
        const dataset = Object.fromEntries(
            [...attributi.matchAll(/data-([\w-]+)="([^"]*)"/g)].map(([, nome, valore]) => [nome, valore])
        );
        return { dataset, testo: testo.trim() };
    });
};

// Ordine di caricamento degli script secondo index.html.
const leggiScript = () =>
    [...leggi("index.html").matchAll(/<script\s+src="([^"]+)"/g)].map(([, src]) => src);

// Crea una calcolatrice nuova (stato pulito) e restituisce un'API di test.
const creaCalcolatrice = () => {
    const bottoni = leggiBottoni();
    const display = { textContent: "0" };
    const listener = { click: null };
    const tasti = {
        addEventListener: (tipo, fn) => {
            listener[tipo] = fn;
        },
    };

    // Finto pannello dello storico.
    const lista = {
        children: [],
        replaceChildren: (...figli) => {
            lista.children = figli;
        },
    };
    const vuoto = { hidden: false };
    const listenerSvuota = { click: null };
    const pulsanteSvuota = {
        addEventListener: (tipo, fn) => {
            listenerSvuota[tipo] = fn;
        },
    };
    const elementi = {
        display,
        "storico-lista": lista,
        "storico-vuoto": vuoto,
        "svuota-storico": pulsanteSvuota,
    };

    const contesto = vm.createContext({
        document: {
            getElementById: (id) => elementi[id] ?? null,
            querySelector: (selettore) => (selettore === ".tasti" ? tasti : null),
            createElement: (tag) => ({ tagName: String(tag).toUpperCase(), textContent: "" }),
        },
    });
    leggiScript().forEach((src) => vm.runInContext(leggi(src), contesto, { filename: src }));

    const clicca = (bottone) => {
        const tasto = { dataset: bottone.dataset, closest: (s) => (s === "button" ? tasto : null) };
        listener.click({ target: tasto });
    };
    const trova = (attributo, valore) => {
        const bottone = bottoni.find((b) => b.dataset[attributo] === valore);
        if (!bottone) {
            throw new Error(`Bottone data-${attributo}="${valore}" non trovato in index.html`);
        }
        return bottone;
    };
    const premi = (...tasti) =>
        tasti.forEach((t) => {
            if (/^\d$/.test(t)) return clicca(trova("cifra", t));
            if (t === ".") return clicca(trova("azione", "punto"));
            if (t === "=") return clicca(trova("azione", "uguale"));
            if (t === "C") return clicca(trova("azione", "cancella"));
            if (t === "√") return clicca(trova("azione", "radice"));
            return clicca(trova("operatore", t));
        });
    // Digita un numero cifra per cifra (es. "12.5").
    const digita = (testo) => premi(...testo.split(""));

    // Simula il clic su "Svuota storico".
    const svuota = () => {
        if (typeof listenerSvuota.click !== "function") {
            throw new Error('Nessun listener click registrato su #svuota-storico (storico.js non implementato?)');
        }
        listenerSvuota.click({ target: pulsanteSvuota });
    };

    return {
        contesto,
        bottoni,
        display,
        lista,
        vuoto,
        clicca,
        premi,
        digita,
        svuota,
        // Voci mostrate nella lista (textContent dei figli), dalla piu' recente.
        storico: () => lista.children.map((figlio) => figlio.textContent),
        haListenerSvuota: () => typeof listenerSvuota.click === "function",
        // Legge variabili const/let top-level (non proprietà del contesto).
        stato: () => vm.runInContext("({ corrente, precedente, operatore, nuovoNumero })", contesto),
        costante: (nome) => vm.runInContext(nome, contesto),
        testo: () => display.textContent,
        haListener: () => typeof listener.click === "function",
        clicSuNonBottone: () => listener.click({ target: { closest: () => null } }),
    };
};

module.exports = { creaCalcolatrice, leggiBottoni, leggiScript, leggiFile: leggi };
