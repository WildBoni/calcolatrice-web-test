const { test, describe } = require("node:test");
const assert = require("node:assert/strict");
const { creaCalcolatrice, leggiScript, leggiFile } = require("./helper.js");

// Traduce una sequenza leggibile (es. "5+−3=") nei tasti dell'helper (operatori ASCII).
const ASCII = { "−": "-", "×": "*", "÷": "/" };
const sequenza = (testo) => testo.split("").map((t) => ASCII[t] ?? t);
const digitaTasti = (c, testo) => c.premi(...sequenza(testo));

// Esegue i tasti su una calcolatrice nuova e restituisce l'API.
const conTasti = (testo) => {
    const c = creaCalcolatrice();
    digitaTasti(c, testo);
    return c;
};

// Le voci mostrate sono dalla più recente: il contrario dell'ordine "dalla più vecchia" della spec.
const vociDallaPiuVecchia = (c) => [...c.storico()].reverse();

describe("struttura di index.html per lo storico", () => {
    test("gli script sono caricati nell'ordine esempio.js, storico.js, app.js", () => {
        assert.deepEqual(
            leggiScript().filter((s) => ["esempio.js", "storico.js", "app.js"].includes(s)),
            ["esempio.js", "storico.js", "app.js"]
        );
    });

    test("il pannello aside.storico esiste", () => {
        assert.match(leggiFile("index.html"), /<aside\b[^>]*class="storico"[^>]*>/);
    });

    test("il pannello aside.storico è fuori da .tasti", () => {
        const html = leggiFile("index.html");
        const tasti = /<div\s+class="tasti"[^>]*>[\s\S]*?<\/div>/.exec(html);
        assert.ok(tasti, "blocco .tasti non trovato");
        assert.doesNotMatch(tasti[0], /storico/);
        assert.ok(html.indexOf("<aside") > tasti.index + tasti[0].length);
    });

    test("il pannello contiene lista, messaggio vuoto e pulsante Svuota storico", () => {
        const html = leggiFile("index.html");
        assert.match(html, /<ol\b[^>]*id="storico-lista"/);
        assert.match(html, /<p\b[^>]*id="storico-vuoto"[^>]*>\s*Nessuna operazione\s*<\/p>/);
        assert.match(html, /<button\b[^>]*id="svuota-storico"[^>]*>\s*Svuota storico\s*<\/button>/);
    });
});

describe("stato iniziale dello storico", () => {
    test("l'array storico è vuoto", () => {
        assert.deepEqual(Array.from(creaCalcolatrice().costante("storico")), []);
    });

    test("la lista non ha figli", () => {
        const c = creaCalcolatrice();
        assert.equal(c.lista.children.length, 0);
        assert.deepEqual(c.storico(), []);
    });

    test("il messaggio Nessuna operazione è visibile", () => {
        assert.equal(creaCalcolatrice().vuoto.hidden, false);
    });

    test("MAX_VOCI_STORICO vale 50", () => {
        assert.equal(creaCalcolatrice().costante("MAX_VOCI_STORICO"), 50);
    });

    test("il pulsante Svuota storico ha un listener click", () => {
        assert.ok(creaCalcolatrice().haListenerSvuota());
    });
});

describe("voci dei calcoli", () => {
    [
        ["12+3=", "12 + 3 = 15"],
        ["7−10=", "7 − 10 = -3"],
        ["6×7=", "6 × 7 = 42"],
        ["1÷4=", "1 ÷ 4 = 0.25"],
        ["0.1+0.2=", "0.1 + 0.2 = 0.3"],
        ["1÷3=", "1 ÷ 3 = 0.333333333333"],
        ["0−2=", "0 − 2 = -2"],
        ["5.+3=", "5 + 3 = 8"],
    ].forEach(([tasti, voce]) => {
        test(`${tasti} aggiunge la voce "${voce}"`, () => {
            assert.deepEqual(conTasti(tasti).storico(), [voce]);
        });
    });

    test("il simbolo della sottrazione è U+2212", () => {
        const [voce] = conTasti("7−10=").storico();
        assert.ok(voce.includes("−"));
        assert.ok(!voce.includes(" - "));
    });

    test("l'array storico contiene le stesse voci della lista", () => {
        const c = conTasti("1+1=2+2=");
        assert.deepEqual(Array.from(c.costante("storico")), c.storico());
    });
});

describe("catene di calcoli", () => {
    [
        ["1+2+3=", ["1 + 2 = 3", "3 + 3 = 6"]],
        ["1+2+", ["1 + 2 = 3"]],
        ["5+=", ["5 + 5 = 10"]],
        ["5+−3=", ["5 − 3 = 2"]],
        ["1+1=+3=", ["1 + 1 = 2", "2 + 3 = 5"]],
    ].forEach(([tasti, voci]) => {
        test(`${tasti} aggiunge ${JSON.stringify(voci)}`, () => {
            assert.deepEqual(vociDallaPiuVecchia(conTasti(tasti)), voci);
        });
    });
});

describe("radice quadrata", () => {
    test("9√ aggiunge √9 = 3", () => {
        assert.deepEqual(conTasti("9√").storico(), ["√9 = 3"]);
    });

    test("2√ aggiunge √2 = 1.414213562373", () => {
        assert.deepEqual(conTasti("2√").storico(), ["√2 = 1.414213562373"]);
    });

    test("2+9√= aggiunge √9 = 3 e poi 2 + 3 = 5", () => {
        assert.deepEqual(vociDallaPiuVecchia(conTasti("2+9√=")), ["√9 = 3", "2 + 3 = 5"]);
    });
});

describe("azioni che non aggiungono voci", () => {
    test("7= non aggiunge voci", () => {
        assert.deepEqual(conTasti("7=").storico(), []);
    });

    test("cifre e punto non aggiungono voci", () => {
        assert.deepEqual(conTasti("12.5").storico(), []);
    });

    test("cifre, punto e operatore senza secondo calcolo non aggiungono voci", () => {
        assert.deepEqual(conTasti("3.5+").storico(), []);
    });

    test("il secondo = di 1+1== lascia una sola voce", () => {
        assert.deepEqual(conTasti("1+1==").storico(), ["1 + 1 = 2"]);
    });

    test("5÷0= non aggiunge voci", () => {
        assert.deepEqual(conTasti("5÷0=").storico(), []);
    });

    test("5÷0+ non aggiunge voci", () => {
        assert.deepEqual(conTasti("5÷0+").storico(), []);
    });

    test("la radice di un negativo (0−4=√) lascia solo 0 − 4 = -4", () => {
        assert.deepEqual(conTasti("0−4=√").storico(), ["0 − 4 = -4"]);
    });

    test("un errore non altera le voci già presenti", () => {
        assert.deepEqual(conTasti("1+1=5÷0=").storico(), ["1 + 1 = 2"]);
    });
});

describe("ordine delle voci", () => {
    test("dopo 1+1=2+2= la prima voce è 2 + 2 = 4 e la seconda 1 + 1 = 2", () => {
        const c = conTasti("1+1=2+2=");
        assert.equal(c.lista.children.length, 2);
        assert.equal(c.lista.children[0].textContent, "2 + 2 = 4");
        assert.equal(c.lista.children[1].textContent, "1 + 1 = 2");
    });

    test("ogni voce è un elemento li", () => {
        const c = conTasti("1+1=2+2=");
        c.lista.children.forEach((figlio) => assert.equal(figlio.tagName.toLowerCase(), "li"));
    });

    test("l'array storico ha la voce più recente all'indice 0", () => {
        const c = conTasti("1+1=2+2=");
        assert.equal(c.costante("storico")[0], "2 + 2 = 4");
    });
});

describe("limite di 50 voci", () => {
    const calcoli51 = () => {
        const c = creaCalcolatrice();
        Array.from({ length: 51 }, (_, i) => i + 1).forEach((n) => {
            c.premi("1", "+");
            c.digita(String(n));
            c.premi("=");
        });
        return c;
    };

    test("dopo 51 calcoli lo storico ha 50 voci", () => {
        const c = calcoli51();
        assert.equal(c.storico().length, 50);
        assert.equal(c.lista.children.length, 50);
        assert.equal(c.costante("storico").length, 50);
    });

    test("la più vecchia è stata rimossa", () => {
        const voci = calcoli51().storico();
        assert.ok(!voci.includes("1 + 1 = 2"));
        assert.equal(voci[voci.length - 1], "1 + 2 = 3");
    });

    test("la più recente è in testa", () => {
        assert.equal(calcoli51().storico()[0], "1 + 51 = 52");
    });

    test("con esattamente 50 calcoli nessuna voce è rimossa", () => {
        const c = creaCalcolatrice();
        Array.from({ length: 50 }, (_, i) => i + 1).forEach((n) => {
            c.premi("1", "+");
            c.digita(String(n));
            c.premi("=");
        });
        const voci = c.storico();
        assert.equal(voci.length, 50);
        assert.equal(voci[voci.length - 1], "1 + 1 = 2");
    });
});

describe("tasto C", () => {
    test("1+1=C lascia la voce 1 + 1 = 2", () => {
        assert.deepEqual(conTasti("1+1=C").storico(), ["1 + 1 = 2"]);
    });

    test("C con un calcolo in sospeso non aggiunge né rimuove voci", () => {
        assert.deepEqual(conTasti("1+1=5+C").storico(), ["1 + 1 = 2"]);
    });

    test("il messaggio vuoto resta nascosto dopo C", () => {
        assert.equal(conTasti("1+1=C").vuoto.hidden, true);
    });
});

describe("svuota storico", () => {
    test("dopo alcuni calcoli lascia lista vuota e messaggio visibile", () => {
        const c = conTasti("1+1=2+2=9√");
        assert.equal(c.storico().length, 3);
        c.svuota();
        assert.equal(c.lista.children.length, 0);
        assert.deepEqual(c.storico(), []);
        assert.deepEqual(Array.from(c.costante("storico")), []);
        assert.equal(c.vuoto.hidden, false);
    });

    test("non modifica display e stato della calcolatrice", () => {
        const c = conTasti("1+1=5+3");
        const statoPrima = JSON.stringify(c.stato());
        const displayPrima = c.testo();
        c.svuota();
        assert.equal(c.testo(), displayPrima);
        assert.equal(JSON.stringify(c.stato()), statoPrima);
    });

    test("la calcolatrice continua a funzionare dopo lo svuotamento", () => {
        const c = conTasti("1+1=5+3");
        c.svuota();
        c.premi("=");
        assert.equal(c.testo(), "8");
    });

    test("dopo lo svuotamento un nuovo calcolo viene registrato", () => {
        const c = conTasti("1+1=");
        c.svuota();
        digitaTasti(c, "2×3=");
        assert.deepEqual(c.storico(), ["2 × 3 = 6"]);
        assert.equal(c.vuoto.hidden, true);
    });

    test("con lo storico già vuoto non genera errori", () => {
        const c = creaCalcolatrice();
        assert.doesNotThrow(() => c.svuota());
        assert.deepEqual(c.storico(), []);
        assert.equal(c.vuoto.hidden, false);
    });

    test("svuotare due volte di fila non genera errori", () => {
        const c = conTasti("1+1=");
        c.svuota();
        assert.doesNotThrow(() => c.svuota());
        assert.deepEqual(c.storico(), []);
    });
});

describe("messaggio di storico vuoto", () => {
    test("diventa hidden dopo la prima voce", () => {
        const c = creaCalcolatrice();
        assert.equal(c.vuoto.hidden, false);
        digitaTasti(c, "1+1=");
        assert.equal(c.vuoto.hidden, true);
    });

    test("resta nascosto con più voci", () => {
        assert.equal(conTasti("1+1=2+2=").vuoto.hidden, true);
    });

    test("compare di nuovo dopo lo svuotamento", () => {
        const c = conTasti("1+1=");
        c.svuota();
        assert.equal(c.vuoto.hidden, false);
    });

    test("non si nasconde se il calcolo fallisce", () => {
        assert.equal(conTasti("5÷0=").vuoto.hidden, false);
    });
});
