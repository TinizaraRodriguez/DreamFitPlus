// ===== COMPARTIR: tarjetas de imagen con tu semana, tu racha o tus récords =====
// La imagen se dibuja en tu móvil (no se sube a ningún sitio). Solo lleva datos de entreno: nunca peso, medidas ni calorías.
const SHARE_FONT = '"Plus Jakarta Sans", -apple-system, system-ui, sans-serif';
function shareLines(kind, arg) { // → { title, sub, big, bigLabel, tiles: [[valor, etiqueta], ...], foot }
    if (kind === 'week') {
        const start = arg || weekStart(0), w = weekInsights(start), s = w.stats, d0 = dateFromKey(start), d1 = dateFromKey(addDays(start, 6));
        const range = `${d0.getDate()} ${monthNames[d0.getMonth()].slice(0, 3).toLowerCase()} – ${d1.getDate()} ${monthNames[d1.getMonth()].slice(0, 3).toLowerCase()}`;
        const pct = s.due ? Math.min(100, Math.round(s.donePlanned / s.due * 100)) : 0;
        return { title: 'Mi semana', sub: range, big: `${s.donePlanned}/${s.planned}`, bigLabel: 'entrenos del plan', tiles: [[pct + ' %', 'plan cumplido'], [String(w.recs.length), w.recs.length === 1 ? 'récord' : 'récords'], [String(trim1(s.km)).replace('.', ','), 'km corridos'], [String(calcStreak()), 'días de racha']], foot: w.recs[0] ? `🏆 Récord en ${w.recs[0].name}: ${String(w.recs[0].weight).replace('.', ',')} kg` : (pct >= 100 ? 'Semana completada ✅' : 'Un paso más cada semana') };
    }
    if (kind === 'record') {
        const r = weekRecords(shiftDays(-30), getTodayKey()).sort((a, b) => b.date.localeCompare(a.date)), t = r[0];
        return { title: 'Nuevo récord', sub: t ? t.name : '', big: t ? String(t.weight).replace('.', ',') + ' kg' : '—', bigLabel: t ? 'mi mejor peso' : 'aún sin récords este mes', tiles: [[String(r.length), 'récords en 30 días'], [String(calcStreak()), 'días de racha']], foot: 'Cada semana un poco más fuerte 💪' };
    }
    const st = badgeStats(), got = getBadges() || {}, n = BADGES.filter(b => got[b.id]).length, last = BADGES.filter(b => got[b.id]).sort((a, b) => got[b.id].localeCompare(got[a.id]))[0];
    return { title: 'Mi racha', sub: 'Constancia', big: String(calcStreak()), bigLabel: 'días seguidos', tiles: [[String(st.best), 'mejor racha'], [String(st.sessions), 'entrenos totales'], [`${n}/${BADGES.length}`, 'logros'], [String(st.weeks), 'semanas cumplidas']], foot: last ? `${last.e} Último logro: ${last.n}` : 'Empezando a construir el hábito' };
}
function drawShareCard(kind, arg) {
    const L = shareLines(kind, arg), W = 1080, Hh = 1350, c = document.createElement('canvas'); c.width = W; c.height = Hh; const x = c.getContext('2d');
    const g = x.createLinearGradient(0, 0, W, Hh); g.addColorStop(0, '#10b981'); g.addColorStop(1, '#064e3b'); x.fillStyle = g; x.fillRect(0, 0, W, Hh);
    x.fillStyle = 'rgba(255,255,255,.07)'; [[900, 120, 360], [120, 1250, 300], [1000, 900, 180]].forEach(([cx, cy, r]) => { x.beginPath(); x.arc(cx, cy, r, 0, Math.PI * 2); x.fill(); });
    // logo (mancuerna) + nombre
    x.fillStyle = '#fff'; const rr = (a, b, w, h, r) => { x.beginPath(); x.roundRect ? x.roundRect(a, b, w, h, r) : x.rect(a, b, w, h); x.fill(); };
    rr(96, 108, 76, 14, 7); rr(84, 90, 18, 50, 6); rr(166, 90, 18, 50, 6); rr(70, 100, 14, 30, 5); rr(184, 100, 14, 30, 5);
    x.textAlign = 'left'; x.textBaseline = 'alphabetic'; x.font = `700 40px ${SHARE_FONT}`; x.fillText('Mi Plan Fitness', 224, 128);
    x.font = `700 86px ${SHARE_FONT}`; x.fillText(L.title, 80, 300);
    x.font = `500 44px ${SHARE_FONT}`; x.fillStyle = 'rgba(255,255,255,.8)'; x.fillText(L.sub, 80, 364, 920);
    x.textAlign = 'center'; x.fillStyle = '#fff'; x.font = `800 250px ${SHARE_FONT}`; x.fillText(L.big, W / 2, 680, 920);
    x.font = `600 48px ${SHARE_FONT}`; x.fillStyle = 'rgba(255,255,255,.85)'; x.fillText(L.bigLabel, W / 2, 750, 920);
    const cols = L.tiles.length > 2 ? 2 : L.tiles.length, rows = Math.ceil(L.tiles.length / cols), tw = cols === 2 ? 440 : 920, th = 170, gap = 40, startY = 820;
    L.tiles.forEach(([v, l], i) => {
        const col = i % cols, row = Math.floor(i / cols), tx = (W - (cols * tw + (cols - 1) * gap)) / 2 + col * (tw + gap), ty = startY + row * (th + 24);
        x.fillStyle = 'rgba(255,255,255,.16)'; rr(tx, ty, tw, th, 28);
        x.fillStyle = '#fff'; x.textAlign = 'center'; x.font = `800 72px ${SHARE_FONT}`; x.fillText(v, tx + tw / 2, ty + 90, tw - 30);
        x.font = `500 30px ${SHARE_FONT}`; x.fillStyle = 'rgba(255,255,255,.85)'; x.fillText(l, tx + tw / 2, ty + 138, tw - 30);
    });
    x.fillStyle = '#fff'; x.textAlign = 'center'; x.font = `600 38px ${SHARE_FONT}`;
    const words = String(L.foot || '').split(' '); let line = '', y = 1220; const lines = [];
    words.forEach(wd => { const t = line ? line + ' ' + wd : wd; if (x.measureText(t).width > 900 && line) { lines.push(line); line = wd; } else line = t; }); if (line) lines.push(line);
    lines.slice(0, 2).forEach((t, i) => x.fillText(t, W / 2, y + i * 50));
    return c;
}
const shareButton = (kind, arg) => `<button type="button" onclick="shareCard('${kind}'${arg ? `, '${arg}'` : ''})" class="w-full flex items-center justify-center gap-2 bg-slate-800 text-white font-bold py-2.5 rounded-xl text-xs cursor-pointer hover:bg-slate-700"><i class="fa-solid fa-share-nodes" aria-hidden="true"></i> Compartir ${kind === 'week' ? 'mi semana' : kind === 'record' ? 'mi récord' : 'mi racha'}</button>`;
async function shareCard(kind, arg) {
    let blob;
    try { const c = drawShareCard(kind, arg); blob = await new Promise((res, rej) => c.toBlob(b => b ? res(b) : rej(new Error('png')), 'image/png')); }
    catch (e) { showToast('No he podido crear la imagen.'); return false; }
    const file = new File([blob], `mi-plan-${kind}.png`, { type: 'image/png' }), text = 'Mi progreso en Mi Plan Fitness 💪';
    try {
        if (navigator.canShare && navigator.canShare({ files: [file] })) { await navigator.share({ files: [file], text }); return true; }
    } catch (e) { if (e && e.name === 'AbortError') return false; /* cancelado: no pasa nada; otro error: se descarga */ }
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = file.name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000);
    showToast('Imagen guardada: ya puedes compartirla'); return true;
}
