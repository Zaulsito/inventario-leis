export default function Footer({ isDark, onOpenLegal }) {
  return (
    <footer className="mt-20 pt-16 pb-12 border-t border-outline-variant/15 dark:border-white/10 transition-colors">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Contenedor de 4 Columnas */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-10 pb-12 border-b border-outline-variant/10 dark:border-white/5">
          {/* Columna 1: Marca y Esencia */}
          <div className="space-y-4">
            <div className="flex items-center gap-2.5">
              <span className={`font-headline font-black text-2xl tracking-wider ${
                isDark ? 'text-[#e2bd6c]' : 'text-primary'
              }`}>
                LEIS
              </span>
              <span className="text-[10px] font-black uppercase tracking-widest px-2 py-0.5 rounded-full bg-primary/10 text-primary dark:bg-[#e2bd6c]/20 dark:text-[#e2bd6c]">
                Boutique
              </span>
            </div>
            <p className="text-xs text-on-surface-variant dark:text-gray-400 leading-relaxed max-w-xs">
              Joyería fina en plata, cosmética seleccionada y cuidado de la piel. Cada producto elegido con dedicación para resaltar tu belleza y estilo personal.
            </p>
            <div className="flex items-center gap-2 pt-1">
              <a
                href="https://wa.me/56973000390?text=Hola%20Leis,%20tengo%20una%20consulta"
                target="_blank"
                rel="noopener noreferrer"
                className="w-9 h-9 rounded-full bg-[#25D366]/15 hover:bg-[#25D366] text-[#25D366] hover:text-white flex items-center justify-center transition-all duration-300 shadow-sm"
                title="Escríbenos a WhatsApp"
              >
                <span className="material-symbols-outlined text-lg">chat</span>
              </a>
              <button
                type="button"
                onClick={() => onOpenLegal && onOpenLegal('contacto')}
                className={`px-3 py-1.5 rounded-full text-[11px] font-bold border transition-all cursor-pointer ${
                  isDark ? 'bg-white/5 border-white/10 text-gray-300 hover:bg-white/10' : 'bg-surface-container border-outline-variant/30 text-on-surface hover:bg-surface-container-high'
                }`}
              >
                Atención Personalizada
              </button>
            </div>
          </div>

          {/* Columna 2: Legal y Seguridad */}
          <div className="space-y-3.5">
            <h4 className="font-headline font-bold text-xs uppercase tracking-widest text-on-surface dark:text-white flex items-center gap-1.5">
              <span className="material-symbols-outlined text-base text-primary dark:text-[#e2bd6c]">policy</span>
              Legal & Confianza
            </h4>
            <ul className="space-y-2 text-xs">
              <li>
                <button
                  type="button"
                  onClick={() => onOpenLegal && onOpenLegal('terminos')}
                  className="text-on-surface-variant dark:text-gray-400 hover:text-primary dark:hover:text-[#e2bd6c] transition-colors flex items-center gap-1.5 cursor-pointer text-left"
                >
                  <span className="material-symbols-outlined text-sm opacity-60">gavel</span>
                  <span>Términos y Condiciones</span>
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onOpenLegal && onOpenLegal('privacidad')}
                  className="text-on-surface-variant dark:text-gray-400 hover:text-primary dark:hover:text-[#e2bd6c] transition-colors flex items-center gap-1.5 cursor-pointer text-left"
                >
                  <span className="material-symbols-outlined text-sm opacity-60">shield</span>
                  <span>Políticas de Privacidad</span>
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onOpenLegal && onOpenLegal('terminos')}
                  className="text-on-surface-variant dark:text-gray-400 hover:text-primary dark:hover:text-[#e2bd6c] transition-colors flex items-center gap-1.5 cursor-pointer text-left"
                >
                  <span className="material-symbols-outlined text-sm opacity-60">verified</span>
                  <span>Garantía de Joyas</span>
                </button>
              </li>
            </ul>
          </div>

          {/* Columna 3: Contáctanos */}
          <div className="space-y-3.5">
            <h4 className="font-headline font-bold text-xs uppercase tracking-widest text-on-surface dark:text-white flex items-center gap-1.5">
              <span className="material-symbols-outlined text-base text-[#25D366]">support_agent</span>
              Contáctanos
            </h4>
            <div className="space-y-3 text-xs text-on-surface-variant dark:text-gray-400">
              {/* Ventas y Pedidos */}
              <div>
                <span className="text-[10px] uppercase font-bold text-gray-500 block">Ventas & Pedidos:</span>
                <a
                  href="https://wa.me/56973000390?text=Hola%20Leis,%20tengo%20una%20consulta%20sobre%20un%20pedido"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-mono font-bold text-[#25D366] hover:underline flex items-center gap-1 mt-0.5"
                >
                  <span className="material-symbols-outlined text-sm">chat</span>
                  <span>+56 9 7300 0390</span>
                </a>
                <p className="text-[10px] text-gray-400 mt-0.5">Lun a Sáb: 10:00 - 19:00 hrs</p>
              </div>

              {/* Soporte Técnico */}
              <div className="pt-2 border-t border-outline-variant/10 dark:border-white/5">
                <span className="text-[10px] uppercase font-bold text-primary dark:text-[#e2bd6c] block">Soporte Técnico Web:</span>
                <a
                  href="https://wa.me/56921648127?text=Hola%20Yamir,%20necesito%20soporte%20tecnico%20con%20el%20catalogo"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-mono font-bold text-emerald-500 hover:underline flex items-center gap-1 mt-0.5"
                >
                  <span className="material-symbols-outlined text-sm">terminal</span>
                  <span>+56 9 2164 8127</span>
                </a>
                <p className="text-[10px] text-gray-400 mt-0.5">09:00 - 12:00 y 17:00 - 20:00 hrs</p>
              </div>

              <div>
                <button
                  type="button"
                  onClick={() => onOpenLegal && onOpenLegal('contacto')}
                  className={`mt-1 px-3 py-1 rounded-xl text-[10px] font-bold uppercase tracking-wider transition-all cursor-pointer ${
                    isDark ? 'bg-[#e2bd6c]/10 text-[#e2bd6c] hover:bg-[#e2bd6c]/20' : 'bg-primary/10 text-primary hover:bg-primary/15'
                  }`}
                >
                  Ver Ficha de Asistencia
                </button>
              </div>
            </div>
          </div>

          {/* Columna 4: Entregas y Envíos (Aclaración de Envíos en Preparación) */}
          <div className="space-y-3.5">
            <h4 className="font-headline font-bold text-xs uppercase tracking-widest text-on-surface dark:text-white flex items-center gap-1.5">
              <span className="material-symbols-outlined text-base text-amber-500">local_shipping</span>
              Entregas & Retiros
            </h4>
            <div className={`p-4 rounded-2xl border text-xs leading-relaxed space-y-2 ${
              isDark ? 'bg-white/5 border-white/5 text-gray-300' : 'bg-surface-container border-outline-variant/20 text-on-surface'
            }`}>
              <div className="flex items-center gap-1.5 font-bold text-amber-500">
                <span className="material-symbols-outlined text-base">hourglass_top</span>
                <span>Envíos a Domicilio</span>
              </div>
              <p className="text-[11px] text-gray-400">
                Por el momento, los envíos a domicilio automáticos están desactivados (en preparación para más adelante).
              </p>
              <div className="pt-1 border-t border-outline-variant/10 dark:border-white/5 text-[11px] font-semibold text-emerald-500 flex items-center gap-1">
                <span className="material-symbols-outlined text-sm">check_circle</span>
                <span>Retiros y entregas se coordinan por WhatsApp.</span>
              </div>
            </div>
          </div>
        </div>

        {/* Franja Inferior de Copyright */}
        <div className="pt-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-center sm:text-left">
          <p className="text-[11px] text-gray-500 font-medium">
            © 2026 <strong className="font-bold text-gray-400">LEIS Joyería & Cosmética</strong>. Todos los derechos reservados.
          </p>
          <div className="flex items-center gap-3 text-[10px] uppercase font-bold tracking-widest text-gray-500">
            <span>Diseño Boutique</span>
            <span>•</span>
            <span>Catálogo V1.6</span>
          </div>
        </div>
      </div>
    </footer>
  );
}
