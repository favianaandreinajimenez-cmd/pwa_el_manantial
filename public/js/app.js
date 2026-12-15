// MÓDULO GENERAL DE LA INTERFAZ - PWA EL MANANTIAL

let deferredInstallPrompt = null;

function isStandalonePWA() {
  return (
    window.matchMedia('(display-mode: standalone)').matches ||
    window.navigator.standalone === true
  );
}

function isIOSDevice() {
  const ua = window.navigator.userAgent.toLowerCase();
  return /iphone|ipad|ipod/.test(ua);
}

function registerAppServiceWorker() {
  if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('/sw.js').catch(err => {
        console.warn('No se pudo registrar el Service Worker:', err);
      });
    });
  }
}

function renderOfflineBanner() {
  let banner = document.getElementById('pwa-offline-banner');
  if (navigator.onLine) {
    if (banner) banner.remove();
    return;
  }

  if (!banner && document.body) {
    banner = document.createElement('div');
    banner.id = 'pwa-offline-banner';
    banner.className =
      'fixed bottom-20 lg:bottom-4 left-4 z-50 flex items-center gap-2 rounded-lg bg-amber-600 px-3 py-1.5 text-xs font-medium text-white shadow-lg';
    banner.innerHTML =
      '<span class="h-2 w-2 rounded-full bg-white animate-pulse"></span><span>Modo Sin Conexión — Usando datos en caché</span>';
    document.body.appendChild(banner);
  }
}

function showIOSInstallModal() {
  if (document.getElementById('pwa-ios-guide-modal')) return;

  const modal = document.createElement('div');
  modal.id = 'pwa-ios-guide-modal';
  modal.className = 'fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4';
  modal.innerHTML = `
    <div class="w-full max-w-sm rounded-2xl bg-white p-6 shadow-xl text-left border border-outline-variant/60">
      <h3 class="text-lg font-bold text-primary">Instalar El Manantial en iOS</h3>
      <p class="mt-2 text-sm text-on-surface-variant leading-relaxed">
        1. Toca el botón <strong>Compartir</strong> en la barra de Safari.<br />
        2. Desliza hacia abajo y selecciona <strong>Añadir a pantalla de inicio</strong>.
      </p>
      <button type="button" id="pwa-ios-guide-close" class="mt-5 w-full rounded-xl bg-primary py-2.5 text-sm font-semibold text-on-primary hover:brightness-110 transition">
        Entendido
      </button>
    </div>
  `;
  modal.addEventListener('click', (e) => {
    if (e.target === modal || e.target.id === 'pwa-ios-guide-close') {
      modal.remove();
    }
  });
  document.body.appendChild(modal);
}

function updateInstallButtonUI() {
  const existingBtn = document.getElementById('pwa-install-btn');
  if (isStandalonePWA()) {
    if (existingBtn) existingBtn.remove();
    return;
  }

  const canPrompt = !!deferredInstallPrompt;
  const isIOS = isIOSDevice();
  if (!canPrompt && !isIOS) {
    if (existingBtn) existingBtn.remove();
    return;
  }

  if (!existingBtn && document.body) {
    const btn = document.createElement('button');
    btn.id = 'pwa-install-btn';
    btn.type = 'button';
    btn.className =
      'fixed bottom-20 lg:bottom-5 right-4 z-50 flex items-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-xs font-bold text-on-primary shadow-lg hover:brightness-110 active:scale-95 transition-all cursor-pointer';
    btn.innerHTML = `
      <span class="material-symbols-outlined text-[18px]">download</span>
      <span>${canPrompt ? 'Instalar App' : 'Instalar en iOS'}</span>
    `;
    btn.addEventListener('click', async () => {
      if (deferredInstallPrompt) {
        await deferredInstallPrompt.prompt();
        const choice = await deferredInstallPrompt.userChoice;
        if (choice && choice.outcome === 'accepted') {
          deferredInstallPrompt = null;
          updateInstallButtonUI();
        }
      } else if (isIOSDevice()) {
        showIOSInstallModal();
      }
    });
    document.body.appendChild(btn);
  }
}

registerAppServiceWorker();

window.addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault();
  deferredInstallPrompt = e;
  updateInstallButtonUI();
});

window.addEventListener('appinstalled', () => {
  deferredInstallPrompt = null;
  updateInstallButtonUI();
});

document.addEventListener('DOMContentLoaded', () => {
  console.log(`pwa_el_manantial running`);

  actualizarEstadoRed();
  renderOfflineBanner();
  updateInstallButtonUI();

  window.addEventListener('online', () => {
    actualizarEstadoRed();
    renderOfflineBanner();
  });
  window.addEventListener('offline', () => {
    actualizarEstadoRed();
    renderOfflineBanner();
  });
});

function actualizarEstadoRed() {
  const indicador = document.getElementById('status-conexion');
  if (indicador) {
    if (navigator.onLine) {
      indicador.textContent = "Online 🟢";
      indicador.style.color = "green";
    } else {
      indicador.textContent = "Modo Offline 🟠";
      indicador.style.color = "orange";
    }
  }
}

// Función auxiliar para redirecciones seguras
function irA(vista) {
  if (typeof vista !== 'string' || vista.trim() === '') {
    console.error('Vista inválida');
    return;
  }
  window.location.href = vista;
}
