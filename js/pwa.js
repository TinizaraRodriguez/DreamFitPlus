// ===== APP INSTALABLE (PWA): service worker, avisos de actualización y guía de instalación (iPhone) =====
let deferredInstall = null;
const isStandalone = () => navigator.standalone === true || (window.matchMedia && matchMedia('(display-mode: standalone)').matches);
const isIOS = () => /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const INSTALL_DISMISS_KEY = 'dfinstall_dismissed'; // solo de este dispositivo (no se sincroniza)

function registerSW() {
    if (!('serviceWorker' in navigator) || !(location.protocol === 'https:' || location.hostname === 'localhost')) return Promise.resolve(null);
    const had = !!navigator.serviceWorker.controller;
    navigator.serviceWorker.addEventListener('controllerchange', () => { if (had && !window.__swReloading) showUpdateBar(); });
    return navigator.serviceWorker.register('sw.js').then(reg => {
        document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') reg.update().catch(() => {}); }); // al volver a abrir la app, busca versión nueva
        return reg;
    }).catch(() => null);
}
function showUpdateBar() {
    if (document.getElementById('update-bar')) return;
    const b = document.createElement('div');
    b.id = 'update-bar'; b.setAttribute('role', 'status');
    b.className = 'fixed left-1/2 -translate-x-1/2 bottom-24 w-[calc(100%-2rem)] max-w-sm z-[95] bg-slate-900 text-white rounded-2xl shadow-xl px-4 py-3 flex items-center gap-3 text-xs';
    b.innerHTML = '<span class="flex-1">Hay una versión nueva de la app.</span><button type="button" class="bg-emerald-500 text-white font-bold px-3 py-1.5 rounded-lg cursor-pointer" onclick="window.__swReloading=true;location.reload()">Actualizar</button><button type="button" aria-label="Cerrar" class="text-slate-300 px-1 cursor-pointer" onclick="this.parentElement.remove()"><i class="fa-solid fa-xmark" aria-hidden="true"></i></button>';
    document.body.appendChild(b);
}
window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); deferredInstall = e; renderInstallBanner(); renderInstallCard(); });
window.addEventListener('appinstalled', () => { deferredInstall = null; renderInstallBanner(); renderInstallCard(); });
async function installApp() { if (!deferredInstall) return; deferredInstall.prompt(); try { await deferredInstall.userChoice; } catch (e) { /* cancelado */ } deferredInstall = null; renderInstallBanner(); renderInstallCard(); }
function dismissInstall() { try { localStorage.setItem(INSTALL_DISMISS_KEY, String(Date.now())); } catch (e) { /* sin almacenamiento */ } renderInstallBanner(); }

const IOS_STEPS = `<ol class="text-xs text-slate-700 space-y-1.5 list-decimal pl-4">
    <li>Abre esta página en <b>Safari</b>.</li>
    <li>Pulsa el botón <b>Compartir</b> <i class="fa-solid fa-arrow-up-from-bracket text-sky-600" aria-hidden="true"></i> (abajo, o arriba a la derecha en iPad).</li>
    <li>Desliza y elige <b>«Añadir a pantalla de inicio»</b>.</li>
    <li>Pulsa <b>Añadir</b>. Ya tienes el icono «Mi Plan» como una app más.</li></ol>
    <p class="text-[11px] text-slate-500">Consejo: antes de instalar, inicia sesión aquí. La app instalada guarda sus datos aparte de Safari; con tu cuenta se cargan solos al entrar.</p>`;
function installBody() {
    if (isStandalone()) return '<p class="text-xs text-emerald-700 font-semibold"><i class="fa-solid fa-circle-check mr-1" aria-hidden="true"></i>Ya estás usando la app instalada. Se abre al instante y sigue funcionando sin conexión.</p>';
    if (isIOS()) return IOS_STEPS;
    if (deferredInstall) return '<button onclick="installApp()" class="w-full bg-emerald-600 text-white font-bold py-2.5 rounded-xl text-xs cursor-pointer hover:bg-emerald-700"><i class="fa-solid fa-download mr-1" aria-hidden="true"></i>Instalar la app</button>';
    return '<p class="text-xs text-slate-500">En tu navegador, abre el menú y elige «Instalar app» o «Añadir a pantalla de inicio».</p>';
}
function renderInstallCard() {
    const el = document.getElementById('install-card'); if (!el) return;
    el.innerHTML = `<h3 class="font-bold text-sm text-slate-900 flex items-center gap-2"><i class="fa-solid fa-mobile-screen-button text-emerald-600" aria-hidden="true"></i> Instalar la app</h3>
        ${isStandalone() ? '' : '<p class="text-xs text-slate-500">Ábrela desde el icono de tu pantalla de inicio, a pantalla completa y funcionando también sin conexión.</p>'}${installBody()}`;
}
function renderInstallBanner() {
    const el = document.getElementById('install-banner'); if (!el) return;
    let dismissed = 0; try { dismissed = +localStorage.getItem(INSTALL_DISMISS_KEY) || 0; } catch (e) { /* */ }
    const mobile = isIOS() || deferredInstall || /android/i.test(navigator.userAgent);
    if (isStandalone() || !mobile || (dismissed && Date.now() - dismissed < 14 * 864e5)) { el.innerHTML = ''; return; }
    el.innerHTML = `<div class="bg-emerald-50 border border-emerald-200 rounded-2xl p-4 space-y-2"><div class="flex justify-between items-start gap-2"><p class="text-sm font-bold text-emerald-900">📲 Instala la app en tu móvil</p><button onclick="dismissInstall()" aria-label="Ocultar" class="text-emerald-700 cursor-pointer"><i class="fa-solid fa-xmark" aria-hidden="true"></i></button></div>${installBody()}</div>`;
}
if (!navigator.webdriver) registerSW(); // los tests automáticos la activan a mano
