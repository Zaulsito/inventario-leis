import { useState, useEffect } from 'react';

export default function PWAInstallPrompt({ isDark }) {
  const [deferredPrompt, setDeferredPrompt] = useState(null);
  const [showPrompt, setShowPrompt] = useState(true);
  const [isIOS, setIsIOS] = useState(false);
  const [showIOSGuide, setShowIOSGuide] = useState(false);
  const [showDesktopGuide, setShowDesktopGuide] = useState(false);

  useEffect(() => {
    // 1. Verificar si ya está instalada o ejecutándose como aplicación (standalone)
    const isStandalone = 
      window.matchMedia('(display-mode: standalone)').matches || 
      window.navigator.standalone === true;

    if (isStandalone) {
      setShowPrompt(false);
      return;
    }

    // 2. Detección de dispositivo iOS (iPhone / iPad)
    const userAgent = window.navigator.userAgent.toLowerCase();
    const isAppleDevice = /iphone|ipad|ipod/.test(userAgent) && !window.MSStream;
    setIsIOS(isAppleDevice);

    // 3. Capturar evento nativo beforeinstallprompt (Android, Chrome, Edge, PC)
    const handleBeforeInstallPrompt = (e) => {
      e.preventDefault();
      setDeferredPrompt(e);
      setShowPrompt(true);
    };

    // 4. Escuchar cuando la app ya fue instalada
    const handleAppInstalled = () => {
      setShowPrompt(false);
      setDeferredPrompt(null);
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    window.addEventListener('appinstalled', handleAppInstalled);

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
    } else {
      setShowDesktopGuide(prev => !prev);
    }
  };

  const handleDismiss = () => {
    setShowPrompt(false);
    setShowIOSGuide(false);
    setShowDesktopGuide(false);
  };

  if (!showPrompt) return null;

  return (
    <div className="w-full mb-3 md:mb-5 animate-in fade-in slide-in-from-top-2 duration-300">
      <div 
        className={`p-3 sm:p-4 rounded-2xl md:rounded-3xl border shadow-md flex flex-col gap-2.5 transition-all ${
          isDark 
            ? 'bg-gradient-to-r from-[#181818] via-[#1f1d19] to-[#181818] border-[#e2bd6c]/30 text-white shadow-black/30' 
            : 'bg-white border-outline-variant/30 text-on-surface shadow-black/5'
        }`}
      >
        <div className="flex items-center justify-between gap-3">
          {/* Lado izquierdo: Ícono e información */}
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-2xl overflow-hidden shrink-0 border border-[#e2bd6c]/40 bg-black/40 flex items-center justify-center p-1 shadow-sm">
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
              <h4 className="font-headline font-bold text-xs sm:text-sm tracking-tight truncate">
                Instala la App de Leis
              </h4>
              <p className="text-[11px] sm:text-xs text-gray-400 leading-tight truncate sm:whitespace-normal">
                Acceso más rápido, fluido y directo desde tu pantalla de inicio.
              </p>
            </div>
          </div>

          {/* Lado derecho: Botón Instalar y Botón Cerrar */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleInstallClick}
              className={`py-1.5 px-3 sm:px-4 rounded-xl text-xs font-black uppercase tracking-wider flex items-center gap-1.5 transition-all shadow-sm active:scale-95 cursor-pointer ${
                isDark 
                  ? 'bg-[#e2bd6c] text-black hover:bg-[#ebd59f]' 
                  : 'bg-primary text-white hover:opacity-90'
              }`}
            >
              <span className="material-symbols-outlined text-sm">
                {isIOS ? 'help_outline' : 'download'}
              </span>
              <span>{isIOS ? (showIOSGuide ? 'Cerrar' : 'Ver Cómo') : 'Instalar'}</span>
            </button>

            <button 
              type="button"
              onClick={handleDismiss}
              className="w-8 h-8 rounded-full flex items-center justify-center text-gray-400 hover:text-white hover:bg-white/10 transition-colors cursor-pointer shrink-0"
              title="Cerrar sugerencia"
            >
              ✕
            </button>
          </div>
        </div>

        {/* Guía visual interactiva para iPhone / iOS Safari */}
        {showIOSGuide && (
          <div className="p-3 rounded-2xl bg-amber-500/10 border border-amber-500/30 text-[11px] space-y-2 text-amber-200 animate-in fade-in duration-200">
            <p className="font-bold flex items-center gap-1.5 text-amber-400">
              <span className="material-symbols-outlined text-sm">info</span>
              <span>Cómo instalar en tu iPhone / iPad:</span>
            </p>
            <ol className="space-y-1 pl-4 list-decimal text-[10px] sm:text-[11px] text-gray-300">
              <li>
                Toca el botón <strong>Compartir</strong> (ícono <span className="text-white font-bold font-mono">⎋</span> en la barra inferior de Safari).
              </li>
              <li>
                Desliza hacia arriba y selecciona <strong>&quot;Agregar a pantalla de inicio&quot;</strong> (ícono <strong>＋</strong>).
              </li>
            </ol>
          </div>
        )}

        {/* Guía visual para computadores / navegadores de escritorio */}
        {showDesktopGuide && (
          <div className="p-3 rounded-2xl bg-amber-500/10 border border-amber-500/30 text-[11px] space-y-1.5 text-amber-200 animate-in fade-in duration-200">
            <p className="font-bold flex items-center gap-1.5 text-amber-400">
              <span className="material-symbols-outlined text-sm">desktop_windows</span>
              <span>Instalar en tu navegador:</span>
            </p>
            <p className="text-[10px] sm:text-[11px] text-gray-300">
              Haz clic en el ícono de <strong>Instalar</strong> en la barra de direcciones de tu navegador (Chrome / Edge) o selecciona <em>Menú ⋮ &gt; Instalar aplicación Leis</em>.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
