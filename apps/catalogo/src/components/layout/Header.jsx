import { useState } from 'react'

export default function Header({
  isDark,
  setIsDark,
  isSidebarOpen,
  setIsSidebarOpen,
  isSidebarCollapsed,
  setIsSidebarCollapsed,
  showTutorial,
  setShowTutorial,
  currentUser,
  userData,
  handleLogout,
  onOpenAccount,
  onOpenEditProfile,
  onOpenResetPassword,
  setShowAuthModal,
  totalItems,
  setIsCartOpen,
  tourStep,
  isAutoDemo,
  autoDemoStep,
  onScrollToTop,
  onOpenReleaseAudit
}) {
  const [showProfileMenu, setShowProfileMenu] = useState(false)
  const isDev = currentUser?.email?.toLowerCase() === 'yamir.sandoval.zaul@gmail.com'

  const handleScrollToTop = () => {
    if (onScrollToTop) {
      onScrollToTop();
    } else {
      const mainEl = document.querySelector('main');
      if (mainEl) {
        mainEl.scrollTo({ top: 0, behavior: 'smooth' });
      }
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  return (
    <header className={`sticky top-0 z-30 backdrop-blur-xl px-3.5 py-3 md:px-8 md:py-3.5 border-b flex items-center justify-between shrink-0 transition-colors duration-500 ${
      isDark ? 'bg-[#101010]/85 border-white/10 shadow-black/40' : 'bg-white/85 border-outline-variant/25 shadow-black/[0.03]'
    }`}>
      {/* ── LADO IZQUIERDO: TOGGLE FILTROS ── */}
      <div className="flex items-center gap-3 shrink-0">
        <button 
          onClick={() => {
            if (window.innerWidth < 768) {
              setIsSidebarOpen(!isSidebarOpen);
            } else {
              setIsSidebarCollapsed(!isSidebarCollapsed);
            }
          }}
          className={`px-3.5 py-2 rounded-full transition-all flex items-center gap-2 cursor-pointer font-black text-xs uppercase tracking-wider active:scale-95 border ${
            !isSidebarCollapsed
              ? (isDark ? 'bg-[#e2bd6c]/20 text-[#e2bd6c] border-[#e2bd6c]/40 shadow-sm' : 'bg-primary/10 text-primary border-primary/30 shadow-sm')
              : (isDark ? 'bg-[#181818] text-gray-300 hover:text-white hover:bg-white/10 border-white/10' : 'bg-white text-on-surface hover:text-primary hover:border-primary/40 border-outline-variant/35 shadow-xs')
          }`}
          title={isSidebarCollapsed ? "Mostrar Filtros Lateral" : "Ocultar Filtros (Pantalla Completa)"}
        >
          <span className="material-symbols-outlined text-[19px]">
            {isSidebarCollapsed ? 'menu' : 'menu_open'}
          </span>
          <span className="hidden sm:inline">
            {isSidebarCollapsed ? 'Filtros' : 'Ocultar'}
          </span>
        </button>
      </div>

      {/* ── CENTRO: IDENTIDAD DE MARCA / LOGO LEIS ── */}
      <div 
        onClick={handleScrollToTop}
        className="flex items-center gap-2.5 cursor-pointer select-none group px-2 py-1 rounded-2xl hover:opacity-90 transition-all active:scale-95"
        title="Volver al inicio"
      >
        <img 
          src="/logo.jpeg" 
          alt="Leis Logo" 
          className="w-9 h-9 md:w-10 md:h-10 rounded-full object-cover border border-[#e2bd6c]/40 shadow-sm group-hover:scale-105 transition-transform duration-300 shrink-0" 
        />
        <div className="flex flex-col text-left">
          <span className="font-headline font-black text-lg md:text-xl leading-none tracking-[0.12em] text-[#5d3a28] dark:text-[#e2bd6c]">
            LEIS
          </span>
          <span className="text-[7px] md:text-[8px] font-black tracking-[0.25em] text-[#8e6d3c] dark:text-[#e2bd6c]/80 uppercase mt-0.5 leading-none">
            JOYERÍA & COSMÉTICA
          </span>
        </div>
      </div>

      {/* ── LADO DERECHO: ACCIONES Y BOLSA DE COMPRAS ── */}
      <div className="flex items-center gap-1.5 md:gap-2 shrink-0">
        {/* Botón de Apariencia (Modo Oscuro/Claro) */}
        <button 
          onClick={() => setIsDark(!isDark)}
          className={`w-9 h-9 md:w-10 md:h-10 rounded-full flex items-center justify-center transition-all cursor-pointer active:scale-90 border ${
            isDark 
              ? 'bg-[#181818] border-white/10 text-[#e2bd6c] hover:bg-white/10' 
              : 'bg-white border-outline-variant/35 text-on-surface hover:text-primary hover:border-primary/40 shadow-xs'
          } ${isAutoDemo && autoDemoStep === 1 ? 'demo-highlight' : ''}`}
          title={isDark ? "Cambiar a Modo Claro" : "Cambiar a Modo Oscuro"}
        >
          <span className="material-symbols-outlined text-[19px] transition-transform duration-300 hover:rotate-45">
            {isDark ? 'light_mode' : 'dark_mode'}
          </span>
        </button>

        {/* Botón de Guía de Compra / Ayuda (deshabilitado temporalmente hasta nuevo aviso) */}
        {/*
        <button 
          onClick={() => {
            setShowTutorial(prev => {
              const newVal = !prev;
              if (!newVal) {
                localStorage.setItem('hide_catalogo_tutorial', 'true');
              } else {
                localStorage.removeItem('hide_catalogo_tutorial');
              }
              return newVal;
            });
          }}
          className={`w-9 h-9 md:w-10 md:h-10 rounded-full flex items-center justify-center transition-all cursor-pointer active:scale-90 border ${
            showTutorial 
              ? (isDark ? 'bg-[#e2bd6c]/20 text-[#e2bd6c] border-[#e2bd6c]/40' : 'bg-primary/20 text-primary border-primary/30') 
              : (isDark ? 'bg-[#181818] border-white/10 text-gray-400 hover:text-white hover:bg-white/10' : 'bg-white border-outline-variant/35 text-on-surface hover:text-primary hover:border-primary/40 shadow-xs')
          }`}
          title="Guía de Compra / Ayuda"
        >
          <span className="material-symbols-outlined text-[19px]">help</span>
        </button>
        */}

        {/* Acceso Rápido Dev: Antes vs Después */}
        {isDev && (
          <button
            type="button"
            onClick={onOpenReleaseAudit}
            className={`hidden md:flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[10px] font-black uppercase tracking-wider border cursor-pointer transition-all shadow-xs ${
              isDark 
                ? 'bg-[#e2bd6c]/10 text-[#e2bd6c] border-[#e2bd6c]/30 hover:bg-[#e2bd6c]/20' 
                : 'bg-primary/10 text-primary border-primary/25 hover:bg-primary/15'
            }`}
            title="Auditoría de Release: Ver Antes vs Después"
          >
            <span className="material-symbols-outlined text-[15px]">history_toggle_off</span>
            <span>Antes vs Después</span>
          </button>
        )}

        {/* Perfil de Usuario / Login */}
        {currentUser ? (
          <div className="relative">
            <button 
              onClick={() => setShowProfileMenu(!showProfileMenu)}
              className={`flex items-center gap-2 md:gap-2.5 p-1 sm:px-3 sm:py-1.5 rounded-full border transition-all cursor-pointer active:scale-95 ${
                isDark 
                  ? 'bg-[#181818] border-white/10 hover:border-[#e2bd6c]/40 text-white' 
                  : 'bg-white border-outline-variant/35 hover:border-primary/40 text-on-surface shadow-xs'
              }`}
              title="Mi Cuenta"
            >
              {/* Avatar con inicial */}
              <div className={`w-8 h-8 rounded-full flex items-center justify-center font-black text-xs shrink-0 shadow-xs ${
                isDark ? 'bg-[#e2bd6c] text-black font-black' : 'bg-primary text-on-primary'
              }`}>
                {(userData?.apodo || currentUser.displayName || 'U').charAt(0).toUpperCase()}
              </div>

              {/* Saludo y Mi Cuenta (visible desde pantallas sm en adelante) */}
              <div className="text-left hidden sm:flex flex-col justify-center pr-1 leading-tight select-none">
                <div className="flex items-center gap-1.5">
                  <span className={`text-[11px] font-black truncate max-w-[110px] ${isDark ? 'text-white' : 'text-on-surface'}`}>
                    ¡Hola, {userData?.apodo || currentUser.displayName?.split(' ')[0] || 'Cliente'}!
                  </span>
                  {isDev && (
                    <span className="px-1.5 py-0.2 rounded text-[8px] font-black uppercase tracking-wider bg-emerald-500/15 text-emerald-500 dark:text-emerald-400 border border-emerald-500/30">
                      DEV
                    </span>
                  )}
                </div>
                <span className={`text-[10px] font-bold flex items-center gap-0.5 ${isDark ? 'text-[#e2bd6c]' : 'text-primary'}`}>
                  <span>Mi cuenta</span>
                  <span className={`material-symbols-outlined text-[14px] transition-transform duration-200 ${showProfileMenu ? 'rotate-180' : ''}`}>
                    expand_more
                  </span>
                </span>
              </div>
            </button>

            {/* Dropdown Menú Mi Cuenta (Diseño idéntico a Falabella / Cencosud con toque Leis) */}
            {showProfileMenu && (
              <>
                <div className="fixed inset-0 z-[110]" onClick={() => setShowProfileMenu(false)} />
                <div className={`absolute right-0 top-full mt-2 w-64 border rounded-3xl shadow-2xl z-[120] overflow-hidden backdrop-blur-xl animate-in fade-in slide-in-from-top-2 duration-200 ${
                  isDark ? 'bg-[#1a1a1a]/95 border-white/10 text-white shadow-black/80' : 'bg-white/95 border-outline-variant/25 text-on-surface shadow-black/15'
                }`}>
                  {/* Cabecera del Menú */}
                  <div className={`p-4 border-b flex items-center gap-3 ${isDark ? 'border-white/10 bg-white/5' : 'border-outline-variant/10 bg-surface-container/40'}`}>
                    <div className={`w-10 h-10 rounded-full flex items-center justify-center font-black text-sm shrink-0 ${
                      isDark ? 'bg-[#e2bd6c] text-black' : 'bg-primary text-on-primary'
                    }`}>
                      {(userData?.apodo || currentUser.displayName || 'U').charAt(0).toUpperCase()}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5">
                        <p className={`text-xs font-black truncate ${isDark ? 'text-white' : 'text-on-surface'}`}>
                          ¡Hola, {userData?.apodo || currentUser.displayName || 'Cliente'}!
                        </p>
                        {isDev && (
                          <span className="px-1.5 py-0.5 rounded text-[8px] font-black uppercase tracking-wider bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 shrink-0">
                            SUPERADMIN
                          </span>
                        )}
                      </div>
                      <p className={`text-[10px] truncate ${isDark ? 'text-gray-400' : 'text-outline'}`}>
                        {currentUser.email}
                      </p>
                    </div>
                  </div>

                  {/* Opciones del Menú */}
                  <div className="divide-y divide-outline-variant/10 dark:divide-white/5">
                    {/* Mis compras */}
                    <button 
                      onClick={() => {
                        setShowProfileMenu(false);
                        if (onOpenAccount) onOpenAccount('compras');
                      }}
                      className={`w-full px-4 py-3 flex items-center justify-between text-xs font-bold transition-colors cursor-pointer group ${
                        isDark ? 'hover:bg-white/5 text-gray-200' : 'hover:bg-surface-variant/40 text-on-surface'
                      }`}
                    >
                      <span className="flex items-center gap-3">
                        <span className={`material-symbols-outlined text-[19px] ${isDark ? 'text-[#e2bd6c]' : 'text-primary'}`}>
                          shopping_bag
                        </span>
                        <span>Mis compras</span>
                      </span>
                      <span className="material-symbols-outlined text-[16px] text-gray-400 group-hover:translate-x-0.5 transition-transform">
                        chevron_right
                      </span>
                    </button>

                    {/* Mis direcciones */}
                    <button 
                      onClick={() => {
                        setShowProfileMenu(false);
                        if (onOpenAccount) onOpenAccount('direcciones');
                      }}
                      className={`w-full px-4 py-3 flex items-center justify-between text-xs font-bold transition-colors cursor-pointer group ${
                        isDark ? 'hover:bg-white/5 text-gray-200' : 'hover:bg-surface-variant/40 text-on-surface'
                      }`}
                    >
                      <span className="flex items-center gap-3">
                        <span className={`material-symbols-outlined text-[19px] ${isDark ? 'text-[#e2bd6c]' : 'text-primary'}`}>
                          location_on
                        </span>
                        <span>Mis direcciones</span>
                      </span>
                      <span className="material-symbols-outlined text-[16px] text-gray-400 group-hover:translate-x-0.5 transition-transform">
                        chevron_right
                      </span>
                    </button>

                    {/* Datos personales */}
                    <button 
                      onClick={() => {
                        setShowProfileMenu(false);
                        if (onOpenAccount) onOpenAccount('perfil');
                        else if (onOpenEditProfile) onOpenEditProfile();
                      }}
                      className={`w-full px-4 py-3 flex items-center justify-between text-xs font-bold transition-colors cursor-pointer group ${
                        isDark ? 'hover:bg-white/5 text-gray-200' : 'hover:bg-surface-variant/40 text-on-surface'
                      }`}
                    >
                      <span className="flex items-center gap-3">
                        <span className={`material-symbols-outlined text-[19px] ${isDark ? 'text-[#e2bd6c]' : 'text-primary'}`}>
                          person
                        </span>
                        <span>Datos personales</span>
                      </span>
                      <span className="material-symbols-outlined text-[16px] text-gray-400 group-hover:translate-x-0.5 transition-transform">
                        chevron_right
                      </span>
                    </button>

                    {/* Favoritos */}
                    <button 
                      onClick={() => {
                        setShowProfileMenu(false);
                        if (onOpenAccount) onOpenAccount('favoritos');
                      }}
                      className={`w-full px-4 py-3 flex items-center justify-between text-xs font-bold transition-colors cursor-pointer group ${
                        isDark ? 'hover:bg-white/5 text-gray-200' : 'hover:bg-surface-variant/40 text-on-surface'
                      }`}
                    >
                      <span className="flex items-center gap-3">
                        <span className="material-symbols-outlined text-[19px] text-rose-500">
                          favorite
                        </span>
                        <span>Favoritos</span>
                      </span>
                      <span className="material-symbols-outlined text-[16px] text-gray-400 group-hover:translate-x-0.5 transition-transform">
                        chevron_right
                      </span>
                    </button>

                    {/* ¿Necesitas ayuda? (Soporte WhatsApp) */}
                    <a 
                      href="https://wa.me/56973000390?text=Hola%20Leis,%20necesito%20ayuda%20con%20mi%20cuenta"
                      target="_blank" 
                      rel="noopener noreferrer"
                      onClick={() => setShowProfileMenu(false)}
                      className={`w-full px-4 py-3 flex items-center justify-between text-xs font-bold transition-colors cursor-pointer group ${
                        isDark ? 'hover:bg-white/5 text-gray-200' : 'hover:bg-surface-variant/40 text-on-surface'
                      }`}
                    >
                      <span className="flex items-center gap-3">
                        <span className="material-symbols-outlined text-[19px] text-emerald-500">
                          chat
                        </span>
                        <span>¿Necesitas ayuda?</span>
                      </span>
                      <span className="material-symbols-outlined text-[16px] text-gray-400 group-hover:translate-x-0.5 transition-transform">
                        chevron_right
                      </span>
                    </a>

                    {/* Herramientas para Dev / SuperAdmin */}
                    {isDev && (
                      <div className={`p-2 border-t border-b ${isDark ? 'border-emerald-500/20 bg-emerald-950/20' : 'border-emerald-500/20 bg-emerald-50/50'} space-y-1`}>
                        <div className="px-2 py-0.5 text-[9px] font-black uppercase tracking-wider text-emerald-500 flex items-center gap-1">
                          <span className="material-symbols-outlined text-[12px]">code</span>
                          <span>Herramientas Dev</span>
                        </div>
                        <a
                          href="http://localhost:5173"
                          target="_blank"
                          rel="noopener noreferrer"
                          onClick={() => setShowProfileMenu(false)}
                          className={`w-full px-3 py-2 rounded-xl flex items-center justify-between text-xs font-bold transition-colors cursor-pointer ${
                            isDark ? 'hover:bg-white/10 text-emerald-400' : 'hover:bg-emerald-100/50 text-emerald-800'
                          }`}
                        >
                          <span className="flex items-center gap-2.5">
                            <span className="material-symbols-outlined text-[18px]">admin_panel_settings</span>
                            <span>Panel Admin (:5173)</span>
                          </span>
                          <span className="material-symbols-outlined text-[14px]">open_in_new</span>
                        </a>
                        <button
                          type="button"
                          onClick={() => {
                            setShowProfileMenu(false);
                            if (onOpenReleaseAudit) onOpenReleaseAudit();
                          }}
                          className={`w-full px-3 py-2 rounded-xl flex items-center justify-between text-xs font-bold transition-colors cursor-pointer ${
                            isDark ? 'hover:bg-white/10 text-[#e2bd6c]' : 'hover:bg-amber-50 text-amber-800'
                          }`}
                        >
                          <span className="flex items-center gap-2.5">
                            <span className="material-symbols-outlined text-[18px]">history_toggle_off</span>
                            <span>Ver Antes y Después</span>
                          </span>
                          <span className="material-symbols-outlined text-[14px]">visibility</span>
                        </button>
                      </div>
                    )}

                    {/* Salir de mi cuenta */}
                    <button 
                      onClick={() => {
                        setShowProfileMenu(false);
                        handleLogout();
                      }}
                      className={`w-full px-4 py-3.5 flex items-center justify-between text-xs font-bold transition-colors cursor-pointer text-red-500 hover:bg-red-500/10 group`}
                    >
                      <span className="flex items-center gap-3">
                        <span className="material-symbols-outlined text-[19px]">
                          logout
                        </span>
                        <span>Salir de mi cuenta</span>
                      </span>
                      <span className="material-symbols-outlined text-[16px] text-red-400 group-hover:translate-x-0.5 transition-transform">
                        chevron_right
                      </span>
                    </button>
                  </div>
                </div>
              </>
            )}
          </div>
        ) : (
          <button 
            onClick={() => setShowAuthModal(true)}
            className={`w-9 h-9 md:w-10 md:h-10 rounded-full flex items-center justify-center transition-all cursor-pointer active:scale-90 border ${
              isDark ? 'bg-[#181818] border-white/10 text-white hover:bg-white/10' : 'bg-white border-outline-variant/35 text-on-surface hover:text-primary hover:border-primary/40 shadow-xs'
            } ${tourStep === 2 ? (isDark ? 'ring-4 ring-[#e2bd6c] animate-pulse shadow-[0_0_20px_rgba(226,189,108,0.8)] scale-110' : 'ring-4 ring-primary animate-pulse shadow-[0_0_20px_rgba(67,56,202,0.8)] scale-110') : ''}`}
            title="Iniciar Sesión / Crear Cuenta"
          >
            <span className="material-symbols-outlined text-[19px]">person</span>
          </button>
        )}

        {/* ── BOTÓN BOLSA DE COMPRAS / CARRITO ── */}
        <button 
          id="header-cart-btn"
          onClick={() => setIsCartOpen(true)}
          className={`relative px-3 py-2 md:px-4 md:py-2 rounded-full transition-all flex items-center gap-2 cursor-pointer active:scale-95 border shadow-sm ${
            isDark 
              ? 'bg-[#181818] hover:bg-[#202020] text-[#e2bd6c] border-[#e2bd6c]/30 hover:border-[#e2bd6c]' 
              : 'bg-white hover:bg-surface-container-low text-primary border-primary/30 hover:border-primary'
          } ${tourStep === 4 ? (isDark ? 'ring-4 ring-[#e2bd6c] animate-pulse shadow-[0_0_25px_rgba(226,189,108,0.9)] scale-105' : 'ring-4 ring-primary animate-pulse shadow-[0_0_25px_rgba(67,56,202,0.9)] scale-105') : ''} ${isAutoDemo && autoDemoStep === 7 ? 'demo-highlight' : ''}`}
        >
          <span className="material-symbols-outlined text-[19px]">shopping_bag</span>
          <span className="hidden sm:inline text-xs font-black uppercase tracking-wider">Mi Bolsa</span>
          {totalItems > 0 && (
            <span className={`px-2 py-0.5 rounded-full text-[10px] font-black shadow-xs flex items-center justify-center ${
              isDark ? 'bg-[#e2bd6c] text-black' : 'bg-primary text-white'
            }`}>
              {totalItems}
            </span>
          )}
        </button>
      </div>
    </header>
  )
}
