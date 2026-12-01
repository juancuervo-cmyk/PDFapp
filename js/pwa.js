/* App instalable (PWA): registro del service worker y apertura de los PDF que el
   sistema le pasa a la app cuando está elegida como programa para abrir PDF. */

if ('serviceWorker' in navigator && location.protocol !== 'file:') {
    window.addEventListener('load', () => {
        navigator.serviceWorker.register('/sw.js').catch(e => console.warn('Service worker:', e));
    });
}

// En la app instalada, cuando la ventana arranca en frío (el primer PDF que se abre), Edge/Chrome
// pueden no pasar a la barra de la ventana los cambios de título hechos durante el arranque y
// queda sólo "Cuervo.PDF". Se reaplica el título un par de veces, ya con la ventana lista; se
// cambia y se restaura porque asignar el mismo texto no avisa al navegador.
const isInstalledWindow = window.matchMedia('(display-mode: standalone)').matches;

function refreshWindowTitleSoon() {
    if (!isInstalledWindow) return;
    for (const ms of [0, 600, 2000]) {
        setTimeout(() => {
            const title = document.title;
            // El título debe quedar distinto un instante, si no el navegador sólo ve el valor final.
            document.title = title + String.fromCharCode(0x200b); // espacio invisible
            setTimeout(() => { document.title = title; }, 150);
        }, ms);
    }
}

window.addEventListener('load', refreshWindowTitleSoon);

// Doble clic en un .pdf (o "Abrir con" > Cuervo.PDF): se abre igual que con el botón Abrir.
// Con un único archivo se conserva su handle, así "Guardar" sobrescribe el mismo archivo.
if ('launchQueue' in window) {
    window.launchQueue.setConsumer(async launchParams => {
        const handles = (launchParams.files || []).filter(h => h.kind === 'file');
        if (!handles.length) return;
        const files = await Promise.all(handles.map(h => h.getFile()));
        await runTask(() => openSelectedFiles(files, handles.length === 1 ? handles[0] : null));
        refreshWindowTitleSoon();
    });
}
