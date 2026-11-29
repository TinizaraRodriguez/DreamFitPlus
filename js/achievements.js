// ===== RACHAS Y LOGROS =====
// Todo se calcula con lo que ya guardas (entrenos, pesos, comidas, agua…); lo único nuevo que se guarda es la fecha
// en la que desbloqueaste cada logro (dreamfit_badges) para avisarte una sola vez.
function longestStreak() { // mejor racha histórica con la misma regla que la actual (los descansos no la rompen)
    const log = getLog(), keys = Object.keys(log).sort(); if (!keys.length) return 0;
    const agenda = getAgenda(), ov = getOverrides(), today = getTodayKey();
    const start = dateFromKey(keys[0]), end = dateFromKey(today);
    let cur = 0, best = 0;
    for (let d = new Date(start); d <= end; d.setDate(d.getDate() + 1)) {
        const k = formatDateKey(d);
        if (log[k]) { cur++; best = Math.max(best, cur); }
        else if (k === today || isRest(getPlanFor(k, agenda, ov))) continue;
        else cur = 0;
    }
    return best;
}
function weeksStreak() { // semanas seguidas cumpliendo tu plan (la semana en curso suma si ya la has cumplido; si no, no rompe)
    const log = getLog(), agenda = getAgenda(), ov = getOverrides(), idx = (new Date().getDay() + 6) % 7;
    let n = 0;
    for (let w = 0; w < 52; w++) {
        let done = 0, planned = 0;
        for (let i = 0; i < 7; i++) { const k = shiftDays(-idx + i - 7 * w); if (k > getTodayKey()) continue; if (log[k]) done++; if (!isRest(getPlanFor(k, agenda, ov))) planned++; }
        planned = Math.max(planned, done);
        const met = planned > 0 && done >= planned;
        if (met) n++; else if (w > 0) break; // la semana en curso, si aún no está cumplida, no rompe la racha
    }
    return n;
}
function nutritionStreak() { // días seguidos apuntando al menos 3 comidas (hoy no rompe la racha si aún no está)
    const d = getDays(); let n = 0;
    for (let i = 0; i < 365; i++) { const v = d[shiftDays(-i)]; if (v && (v.nutMeals || 0) >= 3) n++; else if (i === 0) continue; else break; }
    return n;
}
function badgeStats() {
    const log = getLog(), days = getDays(), str = getStrength(), ws = getWeights().slice().reverse(), p = getProfile();
    const goalKg = ws.length >= 2 && p ? (p.goal === 'fat' ? ws[0].kg - ws[ws.length - 1].kg : p.goal === 'muscle' ? ws[ws.length - 1].kg - ws[0].kg : 0) : 0;
    const wg = typeof waterGoal === 'function' ? waterGoal() : 4;
    return {
        sessions: Object.keys(log).length, best: Math.max(longestStreak(), calcStreak()), weeks: weeksStreak(),
        lifts: Object.values(str).reduce((t, l) => t + (Array.isArray(l) ? l.length : 0), 0),
        km: getSessions().filter(s => s.kind === 'run').reduce((t, s) => t + (s.km || 0), 0),
        weights: ws.length, goalKg: Math.max(0, goalKg),
        nutDays: Object.values(days).filter(v => (v.nutMeals || 0) >= 3).length, nutStreak: nutritionStreak(),
        waterDays: Object.values(days).filter(v => (v.water || 0) >= wg && wg > 0).length,
        recipes: typeof getSavedRecipes === 'function' ? getSavedRecipes().length : 0,
        foods: typeof getMyFoods === 'function' ? getMyFoods().length : 0
    };
}
const BADGES = [
    { id: 'first', e: '🌱', n: 'Primer paso', d: 'Completa tu primer entreno', k: 'sessions', t: 1 },
    { id: 's10', e: '💪', n: 'Constancia', d: '10 entrenos completados', k: 'sessions', t: 10 },
    { id: 's50', e: '🏋️', n: 'Imparable', d: '50 entrenos completados', k: 'sessions', t: 50 },
    { id: 's100', e: '👑', n: 'Centenario', d: '100 entrenos completados', k: 'sessions', t: 100 },
    { id: 'st3', e: '🔥', n: 'En marcha', d: 'Racha de 3 días', k: 'best', t: 3 },
    { id: 'st7', e: '⚡', n: 'Semana de fuego', d: 'Racha de 7 días', k: 'best', t: 7 },
    { id: 'st30', e: '☄️', n: 'Hábito de hierro', d: 'Racha de 30 días', k: 'best', t: 30 },
    { id: 'w2', e: '📅', n: 'Dos semanas', d: '2 semanas seguidas cumpliendo tu plan', k: 'weeks', t: 2 },
    { id: 'w4', e: '🗓️', n: 'Mes redondo', d: '4 semanas seguidas cumpliendo tu plan', k: 'weeks', t: 4 },
    { id: 'w12', e: '🏆', n: 'Trimestre perfecto', d: '12 semanas seguidas cumpliendo tu plan', k: 'weeks', t: 12 },
    { id: 'l25', e: '📈', n: 'Fuerza en marcha', d: '25 ejercicios de fuerza registrados', k: 'lifts', t: 25 },
    { id: 'l150', e: '🦾', n: 'Máquina', d: '150 ejercicios de fuerza registrados', k: 'lifts', t: 150 },
    { id: 'km10', e: '🏃', n: 'Primeros 10 km', d: 'Suma 10 km corriendo', k: 'km', t: 10, u: 'km' },
    { id: 'km50', e: '🏅', n: '50 km', d: 'Suma 50 km corriendo', k: 'km', t: 50, u: 'km' },
    { id: 'wt1', e: '⚖️', n: 'Primer registro', d: 'Apunta tu peso 2 veces para ver tu evolución', k: 'weights', t: 2 },
    { id: 'wt10', e: '🧭', n: 'Seguimiento', d: 'Apunta tu peso 10 veces', k: 'weights', t: 10 },
    { id: 'g1', e: '🎯', n: '1 kg hacia tu meta', d: 'Avanza 1 kg hacia tu objetivo', k: 'goalKg', t: 1, u: 'kg' },
    { id: 'g3', e: '🚀', n: '3 kg hacia tu meta', d: 'Avanza 3 kg hacia tu objetivo', k: 'goalKg', t: 3, u: 'kg' },
    { id: 'n3', e: '🥗', n: 'Comes con cabeza', d: 'Apunta 3 comidas o más durante 3 días seguidos', k: 'nutStreak', t: 3 },
    { id: 'n14', e: '🍎', n: 'Diario de comidas', d: '14 días apuntando tus comidas', k: 'nutDays', t: 14 },
    { id: 'wa7', e: '💧', n: 'Bien hidratada/o', d: '7 días con tu meta de agua', k: 'waterDays', t: 7 },
    { id: 'r5', e: '🍳', n: 'Cocinillas', d: 'Guarda 5 recetas', k: 'recipes', t: 5 },
    { id: 'f1', e: '📷', n: 'Cazador de etiquetas', d: 'Añade un alimento del envase', k: 'foods', t: 1 }
];
const BADGE_GROUPS = [['🔥 Constancia', ['sessions', 'best', 'weeks']], ['💪 Fuerza y carrera', ['lifts', 'km']], ['⚖️ Peso y objetivo', ['weights', 'goalKg']], ['🥗 Alimentación', ['nutStreak', 'nutDays', 'waterDays', 'recipes', 'foods']]];
const getBadges = () => { const b = safeParse('dreamfit_badges', null); return b && typeof b === 'object' && !Array.isArray(b) ? b : null; };
const badgeVal = (b, st) => Math.min(b.t, Math.round((st[b.k] || 0) * 10) / 10);
function checkBadges() { // desbloquea los nuevos y avisa una sola vez (la primera vez que se calcula, se anotan en silencio los ya conseguidos)
    const st = badgeStats(), saved = getBadges(), first = !saved, store = { ...(saved || {}) }, fresh = [];
    BADGES.forEach(b => { if (!store[b.id] && (st[b.k] || 0) >= b.t) { store[b.id] = getTodayKey(); fresh.push(b); } });
    if (first || fresh.length) DB.setItem('dreamfit_badges', JSON.stringify(store));
    if (!first && fresh.length) showToast(`🏅 ${fresh.length > 1 ? fresh.length + ' logros nuevos' : 'Logro: ' + fresh[0].n}${fresh.length > 1 ? ': ' + fresh.slice(0, 2).map(b => b.n).join(', ') : ''}`);
    return fresh;
}
function renderBadges() {
    const el = document.getElementById('badges-card'); if (!el) return;
    checkBadges();
    const st = badgeStats(), got = getBadges() || {}, unlocked = BADGES.filter(b => got[b.id]), locked = BADGES.filter(b => !got[b.id]).sort((a, b) => badgeVal(b, st) / b.t - badgeVal(a, st) / a.t);
    const tile = (v, l) => `<div class="rounded-xl p-2.5 text-center bg-slate-50"><p class="text-base font-bold text-slate-900 leading-tight">${v}</p><p class="text-[10px] text-slate-500">${l}</p></div>`;
    const card = (b, on) => {
        const v = badgeVal(b, st), pct = Math.round(v / b.t * 100);
        return `<div class="rounded-xl p-2.5 border ${on ? 'bg-amber-50 border-amber-200' : 'bg-white border-slate-200'}" ${on ? '' : 'aria-label="Bloqueado: ' + escapeHtml(b.n) + '"'}><p class="text-2xl leading-none ${on ? '' : 'grayscale opacity-40'}" aria-hidden="true">${b.e}</p><p class="text-[11px] font-bold text-slate-800 mt-1 leading-tight">${escapeHtml(b.n)}</p><p class="text-[10px] text-slate-500 leading-tight">${escapeHtml(b.d)}</p>
            ${on ? `<p class="text-[10px] font-semibold text-amber-700 mt-1">✓ Conseguido</p>` : `<div role="progressbar" aria-label="${escapeHtml(b.n)}" aria-valuemin="0" aria-valuemax="${b.t}" aria-valuenow="${v}" class="h-1.5 bg-slate-100 rounded-full overflow-hidden mt-1.5"><div class="h-1.5 bg-emerald-500 rounded-full" style="width:${pct}%"></div></div><p class="text-[10px] text-slate-500 mt-0.5">${String(v).replace('.', ',')} / ${b.t}${b.u ? ' ' + b.u : ''}</p>`}</div>`;
    };
    window._allBadgesHtml = () => `${BADGE_GROUPS.map(([title, ks]) => { const list = BADGES.filter(b => ks.includes(b.k)); return `<div><p class="text-[11px] font-semibold text-slate-500 mb-1.5">${title} · ${list.filter(b => got[b.id]).length}/${list.length}</p><div class="grid grid-cols-3 gap-2">${list.map(b => card(b, !!got[b.id])).join('')}</div></div>`; }).join('')}`;
    const next = locked.slice(0, 3);
    el.innerHTML = `<div class="flex justify-between items-center gap-2"><h2 class="font-bold text-base text-slate-900 flex items-center gap-2"><i class="fa-solid fa-medal text-amber-500" aria-hidden="true"></i> Rachas y logros</h2><span class="text-[11px] font-semibold text-amber-700 bg-amber-50 px-2 py-1 rounded-full whitespace-nowrap">${unlocked.length}/${BADGES.length}</span></div>
        ${typeof shareButton === 'function' ? shareButton('streak') : ''}
        <div class="grid grid-cols-3 gap-2">${tile('🔥 ' + calcStreak(), 'racha actual')}${tile(st.best, 'mejor racha')}${tile(st.weeks, 'semanas cumplidas')}</div>
        ${next.length ? `<div><p class="text-xs font-bold text-slate-700 mb-1.5">Tus próximos logros</p><div class="grid grid-cols-3 gap-2">${next.map(b => card(b, false)).join('')}</div></div>` : '<p class="text-xs text-emerald-700 font-semibold">¡Los tienes todos! 🎉</p>'}
        <button type="button" onclick="openAllBadges()" class="w-full flex items-center justify-between gap-2 bg-amber-50 text-amber-800 font-bold py-2.5 px-3 rounded-xl text-xs cursor-pointer hover:bg-amber-100"><span><i class="fa-solid fa-list-check mr-1.5" aria-hidden="true"></i>Ver todos los logros (${unlocked.length}/${BADGES.length})</span><i class="fa-solid fa-chevron-right" aria-hidden="true"></i></button>
        <p class="text-[10px] text-slate-400">La racha no se rompe en tus días de descanso. Los logros se calculan con lo que ya registras en la app.</p>`;
}

function openAllBadges() {
    closeAllBadges();
    const ov = document.createElement('div'); ov.id = 'badges-modal'; ov.className = 'fixed inset-0 z-[90] bg-slate-900/60 flex items-end sm:items-center justify-center p-0 sm:p-4';
    ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-modal', 'true'); ov.setAttribute('aria-label', 'Todos los logros');
    ov.innerHTML = `<div class="bg-white w-full sm:max-w-md rounded-t-3xl sm:rounded-3xl max-h-[88vh] flex flex-col"><div class="flex justify-between items-center p-4 border-b border-slate-100"><h3 class="font-bold text-slate-900">Todos los logros</h3><button type="button" onclick="closeAllBadges()" aria-label="Cerrar" class="w-9 h-9 rounded-full bg-slate-100 text-slate-600 cursor-pointer"><i class="fa-solid fa-xmark" aria-hidden="true"></i></button></div><div class="overflow-y-auto p-4 space-y-3">${window._allBadgesHtml ? window._allBadgesHtml() : ''}</div></div>`;
    ov.addEventListener('click', e => { if (e.target === ov) closeAllBadges(); });
    document.body.appendChild(ov); document.addEventListener('keydown', badgesEsc);
}
function badgesEsc(e) { if (e.key === 'Escape') closeAllBadges(); }
function closeAllBadges() { const o = document.getElementById('badges-modal'); if (o) o.remove(); document.removeEventListener('keydown', badgesEsc); }
