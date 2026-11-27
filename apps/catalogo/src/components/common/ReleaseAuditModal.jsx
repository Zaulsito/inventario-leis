import { useState } from 'react';

export default function ReleaseAuditModal({ isOpen, onClose, isDark, currentUser }) {
  const [currentMode, setCurrentMode] = useState('despues'); // 'antes' | 'despues'
  const [currentTab, setCurrentTab] = useState('carrito_fix');

  // Seguridad estricta: Solo visible para el desarrollador
  const isDev = currentUser?.email?.toLowerCase() === 'yamir.sandoval.zaul@gmail.com';
  if (!isOpen || !isDev) return null;

  return (
    <div className="fixed inset-0 z-[150] flex items-center justify-center p-2 sm:p-4 bg-black/85 backdrop-blur-md animate-in fade-in duration-200">
      <div 
        className={`w-full max-w-4xl rounded-[2.5rem] border shadow-2xl p-5 sm:p-7 overflow-y-auto max-h-[94vh] custom-scrollbar flex flex-col justify-between gap-5 ${
          isDark 
            ? 'bg-[#141414] border-[#e2bd6c]/30 text-white shadow-[0_0_50px_rgba(0,0,0,0.9)]' 
            : 'bg-white border-outline-variant/30 text-on-surface shadow-2xl'
        }`}
      >
        {/* ── CABECERA CON SWITCH ANTES / DESPUÉS ── */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-gray-200 dark:border-white/10">
          <div>
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse" />
              <h2 className="font-headline font-black text-xl tracking-tight flex items-center gap-2">
                <span>Simulador Visual: Antes vs. Después</span>
                <span className="px-2 py-0.5 rounded-full text-[9px] font-black uppercase tracking-wider bg-emerald-500/15 text-emerald-500 dark:text-emerald-400 border border-emerald-500/30">
                  Dev Exclusivo
                </span>
              </h2>
            </div>
            <p className="text-xs text-gray-400 mt-0.5">
              Visualiza en vivo cómo lucía la interfaz en el <strong>Último Push (98ea2e7)</strong> versus cómo luce en el <strong>Próximo Push</strong>.
            </p>
          </div>

          <div className="flex items-center gap-3 self-end sm:self-auto">
            {/* Switch Interactivo */}
            <div className="flex items-center p-1 rounded-2xl bg-gray-100 dark:bg-black/50 border border-gray-200 dark:border-white/10 shadow-inner">
              <button 
                type="button"
                onClick={() => setCurrentMode('antes')}
                className={`px-4 py-2 rounded-xl text-xs font-black transition-all cursor-pointer flex items-center gap-1.5 ${
                  currentMode === 'antes' 
                    ? 'bg-amber-500 text-black shadow-lg scale-105' 
                    : 'text-gray-400 hover:text-white'
                }`}
              >
                <span>☁️</span>
                <span>ANTES (Push 98ea2e7)</span>
              </button>
              <button 
                type="button"
                onClick={() => setCurrentMode('despues')}
                className={`px-4 py-2 rounded-xl text-xs font-black transition-all cursor-pointer flex items-center gap-1.5 ${
                  currentMode === 'despues' 
                    ? isDark 
                      ? 'bg-[#e2bd6c] text-black shadow-lg shadow-[#e2bd6c]/20 scale-105' 
                      : 'bg-primary text-white shadow-lg scale-105' 
                    : 'text-gray-400 hover:text-white'
                }`}
              >
                <span>🔥</span>
                <span>DESPUÉS (Próximo Push)</span>
              </button>
            </div>

            {/* Cerrar */}
            <button
              onClick={onClose}
              className="w-9 h-9 rounded-full flex items-center justify-center text-gray-400 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
              title="Cerrar visor"
            >
              ✕
            </button>
          </div>
        </div>

        {/* ── SELECTOR DE PESTAÑAS VISUALES ── */}
        <div className="flex flex-wrap gap-2 text-xs font-bold border-b border-gray-200 dark:border-white/10 pb-3">
          {[
            { id: 'carrito_fix', label: '🛒 Carrito & Botón Glow', icon: 'shopping_bag' },
            { id: 'admin_usuarios', label: '⚙️ Admin: Usuarios & Sync', icon: 'manage_accounts' },
            { id: 'footer_legal', label: '📜 Footer Boutique & Legal', icon: 'policy' },
            { id: 'header_cuenta', label: '👤 Header & Menú Dev', icon: 'account_circle' },
          ].map(tab => (
            <button
              key={tab.id}
              onClick={() => setCurrentTab(tab.id)}
              className={`px-3.5 py-2 rounded-xl transition-all cursor-pointer flex items-center gap-1.5 ${
                currentTab === tab.id
                  ? isDark
                    ? 'bg-[#e2bd6c]/20 text-[#e2bd6c] border border-[#e2bd6c]/40 font-black shadow-sm'
                    : 'bg-primary/10 text-primary border border-primary/20 font-black shadow-sm'
                  : 'text-gray-400 hover:text-white hover:bg-white/5'
              }`}
            >
              <span className="material-symbols-outlined text-[16px]">{tab.icon}</span>
              <span>{tab.label}</span>
            </button>
          ))}
        </div>

        {/* ── ÁREA DE PREVISUALIZACIÓN VISUAL REAL ── */}
        <div className="space-y-3">
          <div className="flex items-center justify-between text-xs">
            <span className="font-bold text-gray-400 uppercase tracking-wider flex items-center gap-1.5">
              <span className="material-symbols-outlined text-[15px]">visibility</span>
              Previsualización de Pantalla:
            </span>
            <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider border ${
              currentMode === 'antes' 
                ? 'bg-amber-500/15 text-amber-500 border-amber-500/30' 
                : 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30'
            }`}>
              {currentMode === 'antes' ? 'Visualizando Estado Anterior' : 'Visualizando Nuevo Diseño Boutique'}
            </span>
          </div>

          {/* 1. MOCKUP DE CARRITO & BOTÓN GLOW */}
          {currentTab === 'carrito_fix' && (
            <div className={`p-5 rounded-3xl border ${isDark ? 'bg-black/50 border-white/10' : 'bg-gray-50 border-gray-200'} space-y-4`}>
              {currentMode === 'antes' ? (
                /* ESTADO ANTERIOR: Carrito con texto cortado y flecha blanca invasiva */
                <div className="space-y-4">
                  <div className="p-3 rounded-2xl bg-amber-500/10 border border-amber-500/30 text-amber-400 text-xs font-bold flex items-center gap-2">
                    <span className="material-symbols-outlined text-base">warning</span>
                    <span>Anteriormente: Texto de variante cortado, flecha blanca invasiva y stock con números exactos.</span>
                  </div>

                  {/* Simulación del Item en Carrito */}
                  <div className="p-3.5 rounded-2xl bg-[#1b1b1b] border border-red-500/40 relative">
                    <span className="absolute -top-2.5 right-3 px-2 py-0.5 rounded bg-red-500 text-white text-[9px] font-black uppercase">
                      Texto Truncado
                    </span>
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <div className="w-12 h-12 rounded-xl bg-white/5 border border-white/10 flex items-center justify-center text-xs">
                          🧴
                        </div>
                        <div>
                          {/* Texto Cortado con truncate forzado */}
                          <p className="font-bold text-xs text-white max-w-[200px] truncate line-through decoration-red-500">
                            Brillo Corporal Glow Shimmer (...
                          </p>
                          <p className="text-[10px] text-gray-400">SAS COSMETICS</p>
                          <p className="text-[11px] font-bold text-[#e2bd6c] mt-0.5">$7.000</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-mono font-bold text-gray-300">1 unid.</span>
                        <span className="text-xs font-black text-white">$7.000</span>
                      </div>
                    </div>
                  </div>

                  {/* Simulación del Botón con la Flecha Blanca Flotante */}
                  <div className="p-4 rounded-2xl bg-[#151515] border border-white/10 relative overflow-hidden flex flex-col items-center gap-2">
                    <span className="text-[11px] font-black text-gray-400 uppercase tracking-widest">
                      Total del Pedido: $7.000
                    </span>

                    {/* Botón con el SVG del Cursor y la Onda Pulsante que molestaba */}
                    <div className="relative w-full max-w-sm">
                      <button 
                        type="button"
                        className="w-full py-3.5 rounded-2xl font-headline text-xs font-black uppercase bg-[#e2bd6c] text-black shadow-md relative"
                      >
                        Confirmar Pedido
                      </button>

                      {/* Flecha blanca invasiva y círculo parpadeante que retiramos */}
                      <div className="absolute -bottom-2 right-6 pointer-events-none flex flex-col items-center">
                        <div className="relative">
                          {/* Onda pulsante */}
                          <div className="w-8 h-8 rounded-full bg-white/40 animate-ping absolute -top-1 -left-1" />
                          <div className="w-6 h-6 rounded-full bg-white/80 shadow-lg flex items-center justify-center">
                            {/* Cursor blanco */}
                            <svg className="w-4 h-4 text-black fill-current transform -rotate-45" viewBox="0 0 24 24">
                              <path d="M7 2l12 11.2-5.8.5 3.3 7.3-2.2 1-3.2-7.4L7 18.5V2z" />
                            </svg>
                          </div>
                        </div>
                        <span className="text-[9px] font-black text-red-400 mt-1 bg-black/80 px-1.5 py-0.5 rounded border border-red-500/40">
                          Cursor invasivo anterior
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              ) : (
                /* ESTADO NUEVO: Carrito con pastilla dorada de tono y botón con resplandor sutil */
                <div className="space-y-4">
                  <div className="p-3 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-xs font-bold flex items-center gap-2">
                    <span className="material-symbols-outlined text-base">check_circle</span>
                    <span>Nuevo: Tono en pastilla dorada sin cortarse, botón con resplandor suave y sin cursores.</span>
                  </div>

                  {/* Simulación del Item en Carrito Nuevo */}
                  <div className="p-3.5 rounded-2xl bg-[#1b1b1b] border border-[#e2bd6c]/30 shadow-[0_2px_15px_rgba(226,189,108,0.05)]">
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <div className="w-12 h-12 rounded-xl bg-white/5 border border-[#e2bd6c]/20 flex items-center justify-center text-xs">
                          🧴
                        </div>
                        <div>
                          {/* Título completo sin cortes */}
                          <p className="font-bold text-xs text-white break-words">
                            Brillo Corporal Glow Shimmer
                          </p>
                          {/* Pastilla dorada elegante para la variante/tono */}
                          <div className="flex items-center gap-1.5 mt-1">
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-black uppercase tracking-wider bg-[#e2bd6c]/15 text-[#e2bd6c] border border-[#e2bd6c]/30">
                              <span className="material-symbols-outlined text-[11px]">palette</span>
                              <span>Tono 01 Rosa Dorado</span>
                            </span>
                          </div>
                          <p className="text-[10px] text-gray-400 mt-0.5">SAS COSMETICS</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-3">
                        <div className="flex items-center gap-1.5 rounded-full px-2 py-1 bg-white/5 border border-white/10 text-xs">
                          <button className="text-gray-400 hover:text-white">-</button>
                          <span className="font-black text-white px-1">1</span>
                          <button className="text-gray-400 hover:text-white">+</button>
                        </div>
                        <span className="text-xs font-black text-[#e2bd6c]">$7.000</span>
                      </div>
                    </div>
                  </div>

                  {/* Simulación del Botón con Resplandor Sutil */}
                  <div className="p-4 rounded-2xl bg-[#151515] border border-white/10 flex flex-col items-center gap-2">
                    <div className="w-full flex justify-between items-center text-xs px-2">
                      <span className="font-bold text-gray-400 uppercase tracking-widest">Total del Pedido:</span>
                      <span className="font-headline font-black text-lg text-[#e2bd6c]">$7.000</span>
                    </div>

                    <div className="w-full max-w-sm">
                      {/* Botón limpio con la animación .animate-subtle-glow */}
                      <button 
                        type="button"
                        className="w-full py-3.5 rounded-2xl font-headline text-xs font-black uppercase bg-[#e2bd6c] text-black shadow-lg animate-subtle-glow transition-all hover:scale-[1.01]"
                      >
                        Confirmar Pedido
                      </button>
                    </div>
                    <span className="text-[10px] text-emerald-400 font-bold flex items-center gap-1 mt-1">
                      <span className="material-symbols-outlined text-[12px]">auto_awesome</span>
                      Resplandor dorado suave cada 2.8s, acabado limpio y boutique.
                    </span>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* 2. MOCKUP DE ADMIN: GESTIÓN DE USUARIOS & SYNC */}
          {currentTab === 'admin_usuarios' && (
            <div className={`p-5 rounded-3xl border ${isDark ? 'bg-black/50 border-white/10' : 'bg-gray-50 border-gray-200'} space-y-4`}>
              {currentMode === 'antes' ? (
                /* ESTADO ANTERIOR: Sin módulo de usuarios */
                <div className="space-y-4">
                  <div className="p-3 rounded-2xl bg-amber-500/10 border border-amber-500/30 text-amber-400 text-xs font-bold flex items-center gap-2">
                    <span className="material-symbols-outlined text-base">block</span>
                    <span>Anteriormente: No existía la ruta /usuarios ni herramientas para vaciar bolsas o borrar cuentas.</span>
                  </div>

                  <div className="p-8 rounded-3xl bg-[#181818] border border-white/10 text-center space-y-3">
                    <span className="material-symbols-outlined text-4xl text-gray-600">person_off</span>
                    <h4 className="font-bold text-sm text-gray-300">Módulo de Clientes No Disponible</h4>
                    <p className="text-xs text-gray-500 max-w-md mx-auto">
                      En el commit 98ea2e7 el programador no tenía acceso a la lista de usuarios, ni opción de auditar o vaciar carritos en vivo.
                    </p>
                  </div>
                </div>
              ) : (
                /* ESTADO NUEVO: Tarjeta de cliente con vaciado rápido y papelera */
                <div className="space-y-4">
                  <div className="p-3 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-xs font-bold flex items-center gap-2">
                    <span className="material-symbols-outlined text-base">check_circle</span>
                    <span>Nuevo: Tarjeta con WhatsApp directo, RUT Módulo 11, vaciado en vivo (✕) y papelera de eliminación.</span>
                  </div>

                  {/* Tarjeta real simulada de Yamir Pincheira */}
                  <div className="p-5 rounded-3xl bg-[#1a1a1a] border border-[#e2bd6c]/30 shadow-lg space-y-3 max-w-md mx-auto">
                    <div className="flex items-start justify-between">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-2xl bg-[#e2bd6c]/20 text-[#e2bd6c] font-black flex items-center justify-center border border-[#e2bd6c]/30">
                          Y
                        </div>
                        <div>
                          <h4 className="font-bold text-xs text-white">Yamir Pincheira Pincheira</h4>
                          <span className="text-[10px] text-[#e2bd6c] font-bold">&quot;Yamirsito&quot;</span>
                          <p className="text-[10px] text-gray-400">yamir.sandoval.zaul@gmail.com</p>
                        </div>
                      </div>

                      <div className="flex items-center gap-1">
                        <span className="material-symbols-outlined text-emerald-500 text-base" title="Verificado">verified</span>
                        {/* Botón de papelera roja añadido */}
                        <button className="w-7 h-7 rounded-lg text-red-400 bg-red-500/10 flex items-center justify-center hover:bg-red-500/20" title="Eliminar cuenta">
                          <span className="material-symbols-outlined text-sm">delete</span>
                        </button>
                      </div>
                    </div>

                    <div className="space-y-1 text-xs py-2 border-y border-white/5">
                      <div className="flex justify-between">
                        <span className="text-gray-400">WhatsApp:</span>
                        <span className="text-emerald-400 font-bold font-mono">+56921648127 ↗</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-gray-400">RUT:</span>
                        <span className="text-gray-300 font-bold font-mono">19.124.803-1 <span className="text-emerald-500">✓</span></span>
                      </div>
                    </div>

                    {/* Badges con botón de vaciado rápido ✕ */}
                    <div className="flex items-center gap-2 text-[10px] font-bold">
                      <div className="flex items-center bg-rose-500/10 rounded-lg overflow-hidden border border-rose-500/20">
                        <span className="px-2 py-1 text-rose-400">0 favs</span>
                      </div>
                      <div className="flex items-center bg-[#e2bd6c]/10 rounded-lg overflow-hidden border border-[#e2bd6c]/30">
                        <span className="px-2 py-1 text-[#e2bd6c]">2 en bolsa</span>
                        {/* Botón X interactivo para vaciar bolsa */}
                        <button className="px-1.5 py-1 text-[#e2bd6c] hover:bg-[#e2bd6c]/20 border-l border-[#e2bd6c]/30 cursor-pointer" title="Vaciar bolsa ahora">
                          ✕
                        </button>
                      </div>
                      <span className="px-2 py-1 rounded-lg bg-white/5 text-gray-400">0 dirs</span>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* 3. MOCKUP DE FOOTER BOUTIQUE & LEGAL */}
          {currentTab === 'footer_legal' && (
            <div className={`p-5 rounded-3xl border ${isDark ? 'bg-black/50 border-white/10' : 'bg-gray-50 border-gray-200'} space-y-4`}>
              {currentMode === 'antes' ? (
                /* ESTADO ANTERIOR: Sin Footer */
                <div className="space-y-4">
                  <div className="p-3 rounded-2xl bg-amber-500/10 border border-amber-500/30 text-amber-400 text-xs font-bold flex items-center gap-2">
                    <span className="material-symbols-outlined text-base">space_dashboard</span>
                    <span>Anteriormente: El catálogo terminaba abruptamente sin pie de página, sin enlaces legales ni soporte.</span>
                  </div>

                  <div className="p-6 rounded-2xl bg-[#111] border border-dashed border-gray-700 text-center">
                    <p className="text-xs text-gray-500 italic">
                      [Fin de página abrupto: sin políticas de privacidad, sin términos ni número de soporte técnico]
                    </p>
                  </div>
                </div>
              ) : (
                /* ESTADO NUEVO: Footer boutique de 4 columnas */
                <div className="space-y-4">
                  <div className="p-3 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-xs font-bold flex items-center gap-2">
                    <span className="material-symbols-outlined text-base">check_circle</span>
                    <span>Nuevo: Footer boutique de 4 columnas, modal legal y canal de Soporte Técnico Web (+56 9 2164 8127).</span>
                  </div>

                  {/* Simulación del Footer nuevo */}
                  <div className="p-5 rounded-3xl bg-[#121212] border border-[#e2bd6c]/20 grid grid-cols-2 md:grid-cols-4 gap-4 text-xs">
                    <div>
                      <p className="font-headline font-bold text-xs text-[#e2bd6c] uppercase tracking-widest mb-1.5">LEIS</p>
                      <p className="text-[10px] text-gray-400 leading-tight">Joyería fina en plata, cosmética seleccionada y cuidado de la piel.</p>
                    </div>
                    <div>
                      <p className="font-bold text-[11px] text-white uppercase tracking-wider mb-1.5">Información Legal</p>
                      <p className="text-[10px] text-[#e2bd6c] underline">Términos de Compra</p>
                      <p className="text-[10px] text-[#e2bd6c] underline">Políticas de Privacidad</p>
                    </div>
                    <div>
                      <p className="font-bold text-[11px] text-white uppercase tracking-wider mb-1.5">Canales Oficiales</p>
                      <p className="text-[10px] text-emerald-400">Ventas: +56 9 7300 0390</p>
                      <p className="text-[10px] text-amber-400">Soporte: +56 9 2164 8127</p>
                    </div>
                    <div>
                      <p className="font-bold text-[11px] text-white uppercase tracking-wider mb-1.5">Envíos</p>
                      <span className="px-2 py-0.5 rounded text-[9px] font-black uppercase bg-amber-500/20 text-amber-400 border border-amber-500/30">
                        En Preparación
                      </span>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* 4. MOCKUP DE HEADER & MENÚ DEV */}
          {currentTab === 'header_cuenta' && (
            <div className={`p-5 rounded-3xl border ${isDark ? 'bg-black/50 border-white/10' : 'bg-gray-50 border-gray-200'} space-y-4`}>
              {currentMode === 'antes' ? (
                /* ESTADO ANTERIOR: Botón simple */
                <div className="space-y-4">
                  <div className="p-3 rounded-2xl bg-amber-500/10 border border-amber-500/30 text-amber-400 text-xs font-bold flex items-center gap-2">
                    <span className="material-symbols-outlined text-base">account_circle</span>
                    <span>Anteriormente: Botón de ingreso básico sin portal de cliente ni herramientas para el desarrollador.</span>
                  </div>

                  <div className="p-5 rounded-2xl bg-[#181818] border border-white/10 flex items-center justify-between">
                    <span className="text-xs text-gray-400">Header Anterior:</span>
                    <button className="w-9 h-9 rounded-full bg-white/10 text-gray-300 flex items-center justify-center">
                      <span className="material-symbols-outlined text-sm">person</span>
                    </button>
                  </div>
                </div>
              ) : (
                /* ESTADO NUEVO: Header con badge DEV y menú con herramientas */
                <div className="space-y-4">
                  <div className="p-3 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-xs font-bold flex items-center gap-2">
                    <span className="material-symbols-outlined text-base">check_circle</span>
                    <span>Nuevo: Pastilla DEV en Header, saludo personalizado y menú con acceso al Admin y Auditoría.</span>
                  </div>

                  <div className="p-4 rounded-2xl bg-[#181818] border border-[#e2bd6c]/30 flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-2">
                      <button className="px-2.5 py-1 rounded-full text-[10px] font-black uppercase tracking-wider bg-[#e2bd6c]/10 text-[#e2bd6c] border border-[#e2bd6c]/30 flex items-center gap-1">
                        <span className="material-symbols-outlined text-[12px]">history_toggle_off</span>
                        <span>Antes vs Después</span>
                      </button>
                    </div>

                    <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-white/5 border border-white/10">
                      <div className="w-7 h-7 rounded-full bg-[#e2bd6c] text-black font-black flex items-center justify-center text-xs">
                        Y
                      </div>
                      <div className="text-left text-xs">
                        <div className="flex items-center gap-1">
                          <span className="font-bold text-white">¡Hola, Yamirsito!</span>
                          <span className="px-1.5 py-0.2 rounded text-[8px] font-black bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">
                            DEV
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

        </div>

        {/* ── PIE DEL MODAL CON ESTADÍSTICAS DEL PUSH ── */}
        <div className="pt-3 border-t border-gray-200 dark:border-white/10 flex flex-col sm:flex-row sm:items-center justify-between text-xs text-gray-400 gap-3">
          <div className="flex items-center gap-2">
            <span className="px-2.5 py-1 rounded-lg bg-blue-500/10 text-blue-400 font-bold font-mono">
              Push 98ea2e7 ➔ Próximo Push
            </span>
            <span>Auditoría visual 100% interactiva</span>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2 rounded-xl text-xs font-black uppercase tracking-wider bg-[#e2bd6c] text-black hover:bg-[#ebd59f] transition-all cursor-pointer self-end sm:self-auto"
          >
            Cerrar Visor
          </button>
        </div>

      </div>
    </div>
  );
}
