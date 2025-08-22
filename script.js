// Configuración inicial
const valores = ['2', '3', '4', '5', '6', '7', '8', '9', 'T', 'J', 'Q', 'K', 'A'];
const palos = ['♠', '♥', '♦', '♣'];
const valorNumMap = {'2':2, '3':3, '4':4, '5':5, '6':6, '7':7, '8':8, '9':9, 'T':10, 'J':11, 'Q':12, 'K':13, 'A':14};

// Inicializar la interfaz
function inicializarSelectores() {
    const flopContainer = document.getElementById('flop-cards');
    const handContainer = document.getElementById('hand-cards');
    
    for (let i = 0; i < 3; i++) {
        const selector = crearSelectorCarta(`flop-${i}`);
        flopContainer.appendChild(selector);
    }
    
    for (let i = 0; i < 2; i++) {
        const selector = crearSelectorCarta(`hand-${i}`);
        handContainer.appendChild(selector);
    }
}

function crearSelectorCarta(id) {
    const div = document.createElement('div');
    div.className = 'card-selector';
    
    const label = document.createElement('label');
    label.textContent = `Carta ${id.split('-')[1]}:`;
    
    const valorSelect = document.createElement('select');
    valorSelect.id = `${id}-valor`;
    valores.forEach(v => {
        const option = document.createElement('option');
        option.value = v;
        option.textContent = v;
        valorSelect.appendChild(option);
    });
    
    const paloSelect = document.createElement('select');
    paloSelect.id = `${id}-palo`;
    palos.forEach(p => {
        const option = document.createElement('option');
        option.value = p;
        option.textContent = p;
        paloSelect.appendChild(option);
    });
    
    div.appendChild(label);
    div.appendChild(valorSelect);
    div.appendChild(paloSelect);
    
    return div;
}

// Obtener datos del formulario
function obtenerFlop() {
    const flop = [];
    for (let i = 0; i < 3; i++) {
        const valor = document.getElementById(`flop-${i}-valor`).value;
        const palo = document.getElementById(`flop-${i}-palo`).value;
        flop.push({ valor, palo, valorNum: valorNumMap[valor] });
    }
    return flop;
}

function obtenerMano() {
    const mano = [];
    for (let i = 0; i < 2; i++) {
        const valor = document.getElementById(`hand-${i}-valor`).value;
        const palo = document.getElementById(`hand-${i}-palo`).value;
        mano.push({ valor, palo, valorNum: valorNumMap[valor] });
    }
    return mano;
}

// Reglas de estrategia
function debeCheckear(flop) {
    const valores = flop.map(c => c.valorNum);
    const maxValor = Math.max(...valores);
    
    if (maxValor <= 10) {
        const sorted = [...valores].sort((a, b) => b - a);
        const diff1 = sorted[0] - sorted[1];
        const diff2 = sorted[1] - sorted[2];
        if (diff1 <= 2 && diff2 <= 2) {
            return true;
        }
    }
    
    if (valores.includes(14)) {
        const otrasCartas = valores.filter(v => v !== 14);
        if (otrasCartas.every(v => v <= 5)) {
            return true;
        }
    }
    
    const palos = flop.map(c => c.palo);
    if (new Set(palos).size === 1) {
        return true;
    }
    
    return false;
}

function debeApostar52(flop) {
    const valores = flop.map(c => c.valorNum);
    const palos = flop.map(c => c.palo);
    
    if (Math.min(...valores) >= 10) {
        const conteoPalos = {};
        palos.forEach(p => conteoPalos[p] = (conteoPalos[p] || 0) + 1);
        if (Object.values(conteoPalos).includes(2)) {
            return true;
        }
    }
    
    if (new Set(valores).size === 1) {
        return true;
    }
    
    if (new Set(palos).size === 3) {
        if (Math.max(...valores) <= 9) {
            return true;
        }
    }
    
    return false;
}

function debeApostar127(flop) {
    const valores = flop.map(c => c.valorNum);
    const palos = flop.map(c => c.palo);
    
    const valoresAltos = valores.filter(v => v >= 10);
    const valoresBajos = valores.filter(v => v < 10);
    
    if (valoresAltos.length !== 2 || valoresBajos.length !== 1) {
        return false;
    }
    
    const conteoPalos = {};
    palos.forEach(p => conteoPalos[p] = (conteoPalos[p] || 0) + 1);
    if (!Object.values(conteoPalos).includes(2)) {
        return false;
    }
    
    return true;
}

function manoCumpleRangoPolarizado(mano, flop) {
    const valoresFlop = flop.map(c => c.valorNum);
    const valoresMano = mano.map(c => c.valorNum);
    
    if (valoresFlop.includes(14)) {
        const manoTieneA = valoresMano.includes(14);
        const manoTieneK = valoresMano.includes(13);
        const manoTieneQ = valoresMano.includes(12);
        const manoTieneJ = valoresMano.includes(11);
        
        return (manoTieneA && manoTieneK) || (manoTieneA && manoTieneQ) || (manoTieneA && manoTieneJ);
    }
    
    const cartaAltaFlop = Math.max(...valoresFlop);
    
    if (valoresMano.includes(cartaAltaFlop)) {
        const kicker = Math.max(...valoresMano.filter(v => v !== cartaAltaFlop));
        return kicker >= 13;
    }
    
    return false;
}

// Calcular acción
function calcularAccion() {
    const flop = obtenerFlop();
    const mano = obtenerMano();
    
    let accion = "BET 26%";
    let razon = "No se cumplen otras reglas (apuesta por defecto)";
    
    if (debeCheckear(flop)) {
        accion = "CHECK";
        razon = "Flop cumple reglas de check (coordinado bajo, Axx bajo o monocolor)";
    } else if (debeApostar52(flop)) {
        accion = "BET 52%";
        razon = "Flop cumple reglas de bet 52% (dos cartas mismo palo + altas, trío o rainbow seco bajo)";
    } else if (debeApostar127(flop)) {
        if (manoCumpleRangoPolarizado(mano, flop)) {
            accion = "BET 127%";
            razon = "Flop y mano cumplen reglas de bet 127%";
        } else {
            accion = "CHECK";
            razon = "Flop cumple para 127% pero la mano no está en el rango polarizado";
        }
    }
    
    document.getElementById('action-result').textContent = `Acción: ${accion}`;
    document.getElementById('reason-result').textContent = `Razón: ${razon}`;
}

// Inicializar
document.addEventListener('DOMContentLoaded', () => {
    inicializarSelectores();
    document.getElementById('calculate-btn').addEventListener('click', calcularAccion);
});