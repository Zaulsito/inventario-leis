import { useState, useEffect } from 'react';

export default function PWAInstallPrompt({ isDark }) {
  const [deferredPrompt, setDeferredPrompt] = useState(null);
  const [showPrompt, setShowPrompt] = useState(false);
  const [isIOS, setIsIOS] = useState(false);
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  useEffect(() => {
    // 1. Verificar si ya está instalada o ejecutándose como aplicación (standalone)
    const isStandalone = 
      window.matchMedia('(display-mode: standalone)').matches || 
      window.navigator.standalone === true;

    if (isStandalone) {
      return; // Ya está instalada, no mostrar alerta
    }

    // 2. Verificar si el usuario la descartó recientemente (en los últimos 5 días)
    const dismissedTime = localStorage.getItem('pwa_install_dismissed');
    if (dismissedTime) {
      const cincoDiasMs = 5 * 24 * 60 * 60 * 1000;
      if (Date.now() - Number(dismissedTime) < cincoDiasMs) {
        return; // Aún dentro del período de descarte
      }
    }

    // 3. Detección de dispositivo iOS (iPhone / iPad)
    const userAgent = window.navigator.userAgent.toLowerCase();
    const isAppleDevice = /iphone|ipad|ipod/.test(userAgent) && !window.MSStream;
    setIsIOS(isAppleDevice);

    // 4. Capturar evento nativo beforeinstallprompt (Android, Chrome, Edge, PC)
    const handleBeforeInstallPrompt = (e) => {
      e.preventDefault();
      setDeferredPrompt(e);
      // Retrasar 2 segundos para no invadir al entrar de golpe
      setTimeout(() => setShowPrompt(true), 2000);
    };

    // 5. Escuchar cuando la app ya fue instalada
    const handleAppInstalled = () => {
      setShowPrompt(false);
      setDeferredPrompt(null);
      localStorage.setItem('pwa_installed', 'true');
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    window.addEventListener('appinstalled', handleAppInstalled);

    // Si es iOS Safari y no es standalone, mostrar tras 3 segundos
    if (isAppleDevice && !isStandalone) {
      const timer = setTimeout(() => setShowPrompt(true), 3000);
      return () => {
        clearTimeout(timer);
        window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
        window.removeEventListener('appinstalled', handleAppInstalled);
      };
    }

    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
      window.removeEventListener('appinstalled', handleAppInstalled);
    };
  }, []);

  const handleInstallClick = async () => {
    if (deferredPrompt) {
      deferredPrompt.prompt();
      const { outcome } = await deferredPrompt.userChoice;
      if (outcome === 'accepted') {
        setShowPrompt(false);
      }
      setDeferredPrompt(null);
    } else if (isIOS) {
      setShowIOSGuide(prev => !prev);
    }
  };

  const handleDismiss = () => {
    setShowPrompt(false);
    setShowIOSGuide(false);
    localStorage.setItem('pwa_install_dismissed', Date.now().toString());
  };

  if (!showPrompt) return null;

  return (
    <div className="fixed bottom-4 left-4 right-4 sm:left-auto sm:right-6 sm:max-w-sm z-[110] animate-in slide-in-from-bottom-5 duration-300">
      <div 
        className={`p-4 rounded-3xl border shadow-2xl backdrop-blur-xl flex flex-col gap-3 transition-all ${
          isDark 
            ? 'bg-[#181818]/95 border-[#e2bd6c]/30 text-white shadow-black/80' 
            : 'bg-white/95 border-outline-variant/30 text-on-surface shadow-black/15'
        }`}
      >
        {/* Cabecera de la Mini Alerta */}
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            {/* Ícono de la App Leis */}
            <div className="w-11 h-11 rounded-2xl overflow-hidden shrink-0 border border-[#e2bd6c]/40 bg-black/40 flex items-center justify-center p-1 shadow-md">
              <img 
                src="/icons/icon-192.png" 
                alt="Leis App" 
                className="w-full h-full object-cover rounded-xl"
                onError={(e) => {
                  e.target.style.display = 'none';
                  e.target.parentElement.innerHTML = '<span class="material-symbols-outlined text-[#e2bd6c] text-xl">install_mobile</span>';
                }}
              />
            </div>

            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <h4 className="font-headline font-bold text-xs tracking-tight">
                  Instala la App de Leis
                </h4>
              </div>
              <p className="text-[11px] text-gray-400 mt-0.5 leading-snug">
                Acceso rápido, más fluido y directo desde tu pantalla de inicio.
              </p>
            </div>
          </div>

          {/* Botón Cerrar (Descarte no invasivo) */}
          <button 
            type="button"
            onClick={handleDismiss}
            className="w-7 h-7 rounded-full flex items-center justify-center text-gray-400 hover:text-white hover:bg-white/10 transition-colors cursor-pointer shrink-0"
            title="Cerrar sugerencia"
          >
            ✕
          </button>
        </div>

        {/* Guía visual interactiva para iPhone / iOS Safari */}
        {showIOSGuide && (
          <div className="p-3 rounded-2xl bg-amber-500/10 border border-amber-500/30 text-[11px] space-y-2 text-amber-200 animate-in fade-in duration-200">
            <p className="font-bold flex items-center gap-1.5 text-amber-400">
              <span className="material-symbols-outlined text-sm">info</span>
              <span>Cómo instalar en tu iPhone / iPad:</span>
            </p>
            <ol className="space-y-1.5 pl-4 list-decimal text-[10px] text-gray-300">
              <li>
                Toca el botón <strong>Compartir</strong> (ícono <span className="text-white font-bold font-mono">⎋</span> en la barra inferior de Safari).
              </li>
              <li>
                Desliza hacia arriba y selecciona <strong>&quot;Agregar a pantalla de inicio&quot;</strong> (ícono <strong>＋</strong>).
              </li>
            </ol>
          </div>
        )}

        {/* Botones de Acción */}
        <div className="flex items-center gap-2 pt-1 border-t border-white/5">
          <button
            type="button"
            onClick={handleDismiss}
            className="flex-1 py-2 rounded-xl text-xs font-bold text-gray-400 hover:text-white hover:bg-white/5 transition-colors cursor-pointer text-center"
          >
            Quizás más tarde
          </button>

          <button
            type="button"
            onClick={handleInstallClick}
            className={`flex-1 py-2 px-3 rounded-xl text-xs font-black uppercase tracking-wider flex items-center justify-center gap-1.5 transition-all shadow-md active:scale-95 cursor-pointer ${
              isDark 
                ? 'bg-[#e2bd6c] text-black hover:bg-[#ebd59f]' 
                : 'bg-primary text-white hover:opacity-90'
            }`}
          >
            <span className="material-symbols-outlined text-sm">
              {isIOS ? 'help_outline' : 'download'}
            </span>
            <span>{isIOS ? (showIOSGuide ? 'Cerrar Guía' : 'Ver Cómo') : 'Instalar App'}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
