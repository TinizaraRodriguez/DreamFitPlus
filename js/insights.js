// ===== RESUMEN SEMANAL INTELIGENTE: lo mejor de la semana, qué mejorar y tu próximo paso =====
// Todo sale de lo que ya registras (entrenos, récords, comidas, agua, peso, logros): no usa IA ni red.
function weekRecords(start, end) { // récords personales de la semana: pesos que superan todo lo anterior
    const out = [];
    Object.entries(getStrength()).forEach(([name, list]) => {
        if (!Array.isArray(list)) return;
        list.filter(e => e.date >= start && e.date <= end).forEach(e => {
            const before = list.filter(x => x.date < e.date); if (!before.length) return;
            if (e.weight > Math.max(...before.map(x => x.weight)) && !out.some(o => o.name === name && o.weight >= e.weight)) out.push({ name, weight: e.weight, date: e.date });
        });
    });
    return out;
}
function progressionReady() { // ejercicios listos para subir / que necesitan descarga (según tu último entreno)
    const up = [], deload = [];
    Object.keys(getStrength()).forEach(name => { const r = suggestWeight({ name, defaultWeight: 0 }); if (r.kind === 'up') up.push(name); else if (r.kind === 'deload') deload.push(name); });
    return { up, deload };
}
function weekInsights(start) {
    const s = weekStats(start), end = addDays(start, 6), n = myNutrition(), p = getProfile(), isNow = start === weekStart(0);
    const wins = [], improve = [], next = [], fmt = x => String(trim1(x)).replace('.', ',');
    // --- lo mejor ---
    if (s.due && s.donePlanned >= s.due) wins.push(`Cumpliste todo lo planificado (${s.donePlanned} de ${s.due} entrenos).`);
    else if (s.donePlanned >= 2) wins.push(`${s.donePlanned} entrenos hechos.`);
    const recs = weekRecords(start, end);
    if (recs.length) wins.push(`🏆 ${recs.length === 1 ? 'Récord' : recs.length + ' récords'} en ${recs.slice(0, 3).map(r => `${r.name} (${fmt(r.weight)} kg)`).join(', ')}.`);
    if (s.km >= 1) wins.push(`${fmt(s.km)} km corridos.`);
    const st = calcStreak(); if (isNow && st >= 3) wins.push(`🔥 Racha de ${st} días.`);
    if (p && s.wDelta !== null && Math.abs(s.wDelta) >= 0.1 && ((p.goal === 'fat' && s.wDelta < 0) || (p.goal === 'muscle' && s.wDelta > 0))) wins.push(`Tu peso se mueve hacia tu objetivo (${fmtDelta(s.wDelta)} kg).`);
    if (n && s.nutDays >= 3 && s.kcal / n.kcal >= 0.9 && s.kcal / n.kcal <= 1.1) wins.push('Calorías en la zona de tu objetivo.');
    if (n && s.protein && s.protein >= n.protein * 0.9) wins.push(`Proteína bien cubierta (${Math.round(s.protein)} g de media).`);
    if (s.waterDays >= 4 && s.water >= waterGoal()) wins.push('Cumpliste tu meta de agua.');
    const got = getBadges() || {}, newB = BADGES.filter(b => got[b.id] && got[b.id] >= start && got[b.id] <= end);
    if (newB.length) wins.push(`Logro${newB.length > 1 ? 's' : ''} nuevo${newB.length > 1 ? 's' : ''}: ${newB.slice(0, 2).map(b => b.e + ' ' + b.n).join(', ')}.`);
    // --- a mejorar ---
    const missed = s.cells.filter(c => c.plan && c.past && !c.today && !c.done).length;
    if (missed) improve.push(`${missed} entreno${missed > 1 ? 's' : ''} planificado${missed > 1 ? 's' : ''} sin hacer. Si cuesta, prueba a moverlos a otro día en lugar de saltarlos.`);
    if (n && s.nutDays >= 3) {
        if (s.kcal / n.kcal > 1.1) improve.push(`Calorías un ${Math.round((s.kcal / n.kcal - 1) * 100)} % por encima de tu objetivo.`);
        else if (s.kcal / n.kcal < 0.85) improve.push(`Calorías un ${Math.round((1 - s.kcal / n.kcal) * 100)} % por debajo: no te quedes corta/o.`);
        if (s.protein && s.protein < n.protein * 0.8) improve.push(`Proteína baja (${Math.round(s.protein)} de ${n.protein} g): añade una ración en alguna comida.`);
    } else if (n && trackingOn() && isNow === false) improve.push('Apunta tus comidas al menos 3 días para ver tu media.');
    if (s.waterDays && s.water < waterGoal() * 0.7) improve.push(`Agua: ${fmt(s.water)} de ${waterGoal()} vasos al día de media.`);
    const pr = progressionReady();
    if (pr.deload.length) improve.push(`Estancada/o en ${pr.deload.slice(0, 2).join(' y ')}: toca una semana de descarga (−10 % de peso).`);
    // --- próximo paso (uno solo, el más importante) ---
    if (isNow) {
        if (pr.up.length) next.push(`Estás lista/o para subir peso en ${pr.up.length} ejercicio${pr.up.length > 1 ? 's' : ''} (${pr.up.slice(0, 2).join(', ')}${pr.up.length > 2 ? '…' : ''}). Te lo sugiere el modo entreno.`);
        else if (!s.wLast && p && p.goal !== 'tone' && p.goal !== 'health') next.push('Pésate esta semana: con tu peso reviso y ajusto tus calorías.');
        else if (missed) next.push('Haz hoy el entreno que te queda pendiente, aunque sea más corto.');
        else if (s.due && s.donePlanned >= s.due) next.push('Semana cumplida. Descansa bien y mantén la racha: el siguiente entreno es el que cuenta.');
        else next.push('Elige tu próximo entreno y hazlo hoy: lo difícil es empezar.');
    } else if (improve.length) next.push('Para esta semana: ' + improve[0].replace(/\.$/, '') + '.');
    else next.push('Mantén el ritmo de esta semana.');
    return { wins: wins.slice(0, 4), improve: improve.slice(0, 3), next: next.slice(0, 1), stats: s, recs };
}
function insightsHtml(start) {
    const w = weekInsights(start);
    const list = (title, color, icon, items) => items.length ? `<div class="rounded-xl p-3 ${color}"><p class="text-[11px] font-bold mb-1">${icon} ${title}</p><ul class="space-y-1 text-[11px]">${items.map(t => `<li>${t}</li>`).join('')}</ul></div>` : '';
    return `${list('Lo mejor de la semana', 'bg-emerald-50 text-emerald-900', '✅', w.wins)}${list('Para mejorar', 'bg-amber-50 text-amber-900', '🎯', w.improve)}${list('Tu próximo paso', 'bg-sky-50 text-sky-900', '👉', w.next)}`;
}
