// ===== CÓDIGO DE BARRAS: leer EAN/UPC con la cámara y buscar el alimento =====
// Safari en iPhone no incluye lector de códigos, así que lleva uno propio (sin librerías): lee líneas de la imagen de la cámara.
// Búsqueda: tus alimentos → catálogo compartido → Open Food Facts (base abierta, licencia ODbL). Si no está, foto del envase.
const EAN_L = ['0001101', '0011001', '0010011', '0111101', '0100011', '0110001', '0101111', '0111011', '0110111', '0001011'];
const EAN_G = ['0100111', '0110011', '0011011', '0100001', '0011101', '0111001', '0000101', '0010001', '0001001', '0010111'];
const EAN_R = ['1110010', '1100110', '1101100', '1000010', '1011100', '1001110', '1010000', '1000100', '1001000', '1110100'];
const EAN_PAR = ['LLLLLL', 'LLGLGG', 'LLGGLG', 'LLGGGL', 'LGLLGG', 'LGGLLG', 'LGGGLL', 'LGLGLG', 'LGLGGL', 'LGGLGL'];
const runsOf = s => { const r = []; let c = s[0], n = 0; for (const ch of s) { if (ch === c) n++; else { r.push(n); c = ch; n = 1; } } r.push(n); return r; };
const EAN_TABLE = { L: EAN_L.map(runsOf), G: EAN_G.map(runsOf), R: EAN_R.map(runsOf) }; // cada dígito = 4 tramos (siempre empieza por blanco en L/G y por negro en R)

function eanCheckOk(code) { // dígito de control EAN-13 / UPC-A
    if (!/^\d{13}$/.test(code)) return false;
    let s = 0; for (let i = 0; i < 12; i++) s += +code[i] * (i % 2 ? 3 : 1);
    return (10 - s % 10) % 10 === +code[12];
}
function bestDigit(runs, kinds) { // runs: 4 anchos medidos; devuelve el dígito y el tipo que mejor encaja
    const tot = runs[0] + runs[1] + runs[2] + runs[3]; if (!(tot > 0)) return null;
    let best = null;
    for (const k of kinds) EAN_TABLE[k].forEach((pat, d) => {
        let e = 0; for (let j = 0; j < 4; j++) { const x = runs[j] / tot * 7 - pat[j]; e += x * x; }
        if (!best || e < best.e) best = { d, k, e };
    });
    return best && best.e < 0.9 ? best : null; // tolerancia al desenfoque
}
function decodeRuns(runs) { // runs alternando negro/blanco empezando por negro; busca un EAN-13 completo
    for (let i = 0; i + 59 <= runs.length; i += 2) { // cada barra de inicio es un tramo negro (posición par)
        const u = (runs[i] + runs[i + 1] + runs[i + 2]) / 3;
        if (!(u >= 1) || [runs[i], runs[i + 1], runs[i + 2]].some(r => r < u * 0.55 || r > u * 1.6)) continue;
        let p = i + 3, code = '', parity = '', bad = false;
        for (let k = 0; k < 6 && !bad; k++) { const b = bestDigit(runs.slice(p, p + 4), ['L', 'G']); if (!b) bad = true; else { code += b.d; parity += b.k; p += 4; } }
        if (bad) continue;
        const first = EAN_PAR.indexOf(parity); if (first < 0) continue;
        const mid = runs.slice(p, p + 5); if (mid.some(r => r < u * 0.5 || r > u * 1.7)) continue; p += 5;
        for (let k = 0; k < 6 && !bad; k++) { const b = bestDigit(runs.slice(p, p + 4), ['R']); if (!b) bad = true; else { code += b.d; p += 4; } }
        if (bad) continue;
        const full = first + code; if (eanCheckOk(full)) return full;
    }
    return null;
}
function rowToRuns(gray, w) { // binariza una fila con umbral adaptativo (punto medio entre el claro y el oscuro de alrededor) y la convierte en tramos negro/blanco
    const win = Math.max(24, w >> 3), bin = new Uint8Array(w);
    for (let x = 0; x < w; x++) {
        let lo = 255, hi = 0; const a = Math.max(0, x - win), b = Math.min(w, x + win);
        for (let k = a; k < b; k++) { const g = gray[k]; if (g < lo) lo = g; if (g > hi) hi = g; }
        bin[x] = hi - lo > 40 && gray[x] < (lo + hi) / 2 ? 1 : 0; // sin contraste suficiente = fondo
    }
    const runs = []; let c = bin[0], n = 0, startsBlack = bin[0] === 1;
    for (let x = 0; x < w; x++) { if (bin[x] === c) n++; else { runs.push(n); c = bin[x]; n = 1; } } runs.push(n);
    return startsBlack ? runs : [0, ...runs]; // siempre empezando por negro
}
// imagen (ImageData) → código o null. Prueba varias filas, derecha-izquierda también (código boca abajo)
function decodeBarcodeImage(img, rows = 11) {
    const { width: w, height: h, data } = img, gray = new Float64Array(w);
    for (let t = 0; t < rows; t++) {
        const y = Math.round(h * (0.2 + 0.6 * (t / (rows - 1)))); if (y >= h) continue;
        for (let x = 0; x < w; x++) { const o = (y * w + x) * 4; gray[x] = 0.299 * data[o] + 0.587 * data[o + 1] + 0.114 * data[o + 2]; }
        const r = rowToRuns(gray, w), rev = [...r].reverse(); if ((r.length - 1) % 2) rev.unshift(0); // boca abajo: se lee al revés
        const c = decodeRuns(r) || decodeRuns(rev);
        if (c) return c;
    }
    return null;
}
// dibuja un EAN-13 (para pruebas)
function drawEan13(ctx, code, x0, y0, mod, hgt) {
    const par = EAN_PAR[+code[0]]; let bits = '101';
    for (let i = 0; i < 6; i++) bits += (par[i] === 'L' ? EAN_L : EAN_G)[+code[1 + i]];
    bits += '01010'; for (let i = 0; i < 6; i++) bits += EAN_R[+code[7 + i]]; bits += '101';
    ctx.fillStyle = '#fff'; ctx.fillRect(x0 - mod * 10, y0 - 10, mod * 115, hgt + 20); ctx.fillStyle = '#000';
    [...bits].forEach((b, i) => { if (b === '1') ctx.fillRect(x0 + i * mod, y0, mod, hgt); });
}

// ---- Open Food Facts ----
const OFF_URL = code => `https://world.openfoodfacts.org/api/v2/product/${code}.json?fields=product_name,product_name_es,brands,nutriments,serving_quantity,serving_size,ingredients_text_es,ingredients_text`;
function offToFood(code, p) {
    const n = p.nutriments || {}, num = v => { const x = parseFloat(v); return isFinite(x) ? x : null; };
    let k = num(n['energy-kcal_100g']); if (k === null && num(n['energy_100g']) !== null) k = Math.round(num(n['energy_100g']) / 4.184);
    const name = String(p.product_name_es || p.product_name || '').trim();
    if (!name || k === null) return null;
    const serv = num(p.serving_quantity);
    return { name: name.slice(0, 80), brand: String(p.brands || '').split(',')[0].trim().slice(0, 60), barcode: code, k, p: num(n.proteins_100g) ?? 0, c: num(n.carbohydrates_100g) ?? 0, f: num(n.fat_100g) ?? 0,
        sugar: num(n.sugars_100g), fiber: num(n.fiber_100g), salt: num(n.salt_100g), un: serv ? 'ración' : '', ug: serv || 0, ing: String(p.ingredients_text_es || p.ingredients_text || '').slice(0, 1500), off: true };
}
async function lookupBarcode(code) { // → { food, from } | null
    code = String(code || '').replace(/\D/g, ''); if (code.length < 8) return null;
    const mine = getMyFoods().find(f => f.barcode === code); if (mine) return { food: mine, from: 'mine' };
    if (foodOnline()) {
        try { const { data } = await SupabaseBackend.client.from('foods').select('*').eq('barcode', code).limit(1); if (data && data[0]) return { food: rowToFood(data[0]), from: 'shared' }; } catch (e) { /* sin conexión */ }
    }
    try {
        const ac = new AbortController(), to = setTimeout(() => ac.abort(), 8000); let r; try { r = await fetch(OFF_URL(code), { signal: ac.signal }); } finally { clearTimeout(to); } if (!r.ok) return null;
        const j = await r.json(), f = j && j.status === 1 && j.product ? offToFood(code, j.product) : null;
        return f ? { food: f, from: 'off' } : null;
    } catch (e) { return null; }
}
function scrollFoodPanel() { const el = document.getElementById('food-panel'); if (el && el.scrollIntoView) el.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); }
async function useBarcode(code) {
    code = String(code || '').replace(/\D/g, '');
    if (code.length < 8 || code.length > 14) { foodUI.msg = 'El código de barras tiene entre 8 y 14 números.'; renderFoodPanel(); return; }
    foodUI.busy = true; foodUI.busyTxt = 'Buscando el código ' + code + '…'; foodUI.msg = ''; renderFoodPanel(); scrollFoodPanel();
    let r = null; try { r = await lookupBarcode(code); } catch (e) { r = null; }
    foodUI.busy = false; foodUI.busyTxt = '';
    if (!r) { foodUI.msg = `No tengo el código ${code}.` + (foodScanOn() ? ' Haz una foto del envase y lo añadimos.' : ' Puedes añadirlo a mano.'); renderFoodPanel(); scrollFoodPanel(); return; }
    if (r.from === 'off') { // viene de Open Food Facts: se revisa y se guarda en el catálogo compartido
        foodUI.edit = { fromPhoto: true, from: 'off', err: '', f: { name: r.food.name, brand: r.food.brand, barcode: code, k: r.food.k, p: r.food.p, c: r.food.c, f: r.food.f, sugar: r.food.sugar, fiber: r.food.fiber, salt: r.food.salt, un: r.food.un, ug: r.food.ug || '', ing: r.food.ing } };
        renderFoodPanel(); scrollFoodPanel(); return;
    }
    cacheFood(r.food); foodUI.sel = r.food; foodUI.qty = ''; foodUI.msg = ''; renderFoodPanel(); scrollFoodPanel();
    const q = document.getElementById('food-qty'); if (q) q.focus();
}

// ---- escáner con cámara ----
let scanState = null;
async function openBarcodeScanner() {
    if (scanState) return;
    const ov = document.createElement('div'); ov.id = 'scan-overlay'; ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-modal', 'true'); ov.setAttribute('aria-label', 'Escanear código de barras');
    ov.className = 'fixed inset-0 z-[96] bg-black flex flex-col';
    ov.innerHTML = `<div class="flex items-center justify-between px-4 pt-[max(1rem,env(safe-area-inset-top))] pb-2 text-white"><p class="text-sm font-bold">Escanea el código de barras</p><button type="button" onclick="closeBarcodeScanner()" aria-label="Cerrar" class="w-10 h-10 rounded-xl bg-white/15 cursor-pointer"><i class="fa-solid fa-xmark" aria-hidden="true"></i></button></div>
        <div class="relative flex-1 min-h-0"><video id="scan-video" playsinline muted autoplay class="absolute inset-0 w-full h-full object-cover"></video><div class="absolute inset-x-6 top-1/3 h-1/4 border-2 border-emerald-400 rounded-xl pointer-events-none"></div></div>
        <div class="p-4 pb-[max(1rem,env(safe-area-inset-bottom))] bg-slate-900 space-y-2"><p id="scan-msg" role="status" class="text-xs text-slate-300">Centra el código dentro del recuadro, con buena luz.</p>
        <div class="flex gap-2"><input id="scan-manual" inputmode="numeric" maxlength="14" placeholder="O escribe los números del código" class="flex-1 min-w-0 px-3 py-2.5 rounded-xl text-sm bg-white"><button type="button" onclick="scanManual()" class="px-4 rounded-xl bg-emerald-600 text-white font-bold text-sm cursor-pointer">Buscar</button></div></div>`;
    document.body.appendChild(ov); scanState = { ov, stream: null, timer: 0, last: '', hits: 0 };
    try {
        const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: 'environment' }, width: { ideal: 1280 }, height: { ideal: 720 } }, audio: false });
        if (!scanState) { stream.getTracks().forEach(t => t.stop()); return; }
        scanState.stream = stream; const v = document.getElementById('scan-video'); v.srcObject = stream; await v.play().catch(() => {});
        const cv = document.createElement('canvas'), cx = cv.getContext('2d', { willReadFrequently: true });
        let det = null; try { if ('BarcodeDetector' in window) det = new BarcodeDetector({ formats: ['ean_13', 'ean_8', 'upc_a', 'upc_e'] }); } catch (e) { det = null; }
        scanState.timer = setInterval(async () => {
            if (!scanState || v.readyState < 2 || !v.videoWidth) return;
            let code = null;
            try {
                if (det) { const r = await det.detect(v); code = r[0] ? r[0].rawValue : null; }
                if (!code) { const s = Math.min(1, 720 / v.videoWidth); cv.width = Math.round(v.videoWidth * s); cv.height = Math.round(v.videoHeight * s); cx.drawImage(v, 0, 0, cv.width, cv.height); code = decodeBarcodeImage(cx.getImageData(0, 0, cv.width, cv.height)); }
            } catch (e) { /* fotograma no válido */ }
            if (!code || !scanState) return;
            if (code === scanState.last) scanState.hits++; else { scanState.last = code; scanState.hits = 1; }
            if (scanState.hits >= 2) { const c = code; closeBarcodeScanner(); if (navigator.vibrate) navigator.vibrate(60); useBarcode(c); } // misma lectura dos veces seguidas: fiable
        }, 140);
    } catch (e) {
        const m = document.getElementById('scan-msg'); if (m) m.innerText = 'No he podido usar la cámara (' + (e && e.name === 'NotAllowedError' ? 'permiso denegado' : 'no disponible') + '). Escribe los números del código aquí abajo.';
    }
}
function scanManual() { const v = (document.getElementById('scan-manual') || {}).value || ''; closeBarcodeScanner(); useBarcode(v); }
function closeBarcodeScanner() {
    if (!scanState) return; clearInterval(scanState.timer);
    try { if (scanState.stream) scanState.stream.getTracks().forEach(t => t.stop()); } catch (e) { /* ya parada */ }
    scanState.ov.remove(); scanState = null;
}
