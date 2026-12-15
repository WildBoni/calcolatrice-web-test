const MAX_VOCI_STORICO = 50;

// Voci dello storico come stringhe, con la più recente all'indice 0
let storico = [];

const listaStorico = document.getElementById("storico-lista");
const messaggioStoricoVuoto = document.getElementById("storico-vuoto");
const pulsanteSvuotaStorico = document.getElementById("svuota-storico");

function mostraStorico() {
    const elementi = storico.map((voce) => {
        const elemento = document.createElement("li");
        elemento.textContent = voce;
        return elemento;
    });
    listaStorico.replaceChildren(...elementi);
    messaggioStoricoVuoto.hidden = storico.length > 0;
}

function registraStorico(voce) {
    storico = [voce, ...storico].slice(0, MAX_VOCI_STORICO);
    mostraStorico();
}

function svuotaStorico() {
    storico = [];
    mostraStorico();
}

pulsanteSvuotaStorico.addEventListener("click", () => svuotaStorico());

mostraStorico();
