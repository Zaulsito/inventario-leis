import { useState, useEffect } from 'react';

export default function LegalModal({
  isOpen,
  onClose,
  initialTab = 'terminos', // 'terminos' | 'privacidad' | 'contacto'
  isDark
}) {
  const [tab, setTab] = useState(initialTab);

  useEffect(() => {
    if (isOpen) {
      setTab(initialTab);
    }
  }, [isOpen, initialTab]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[120] flex items-center justify-center p-4">
      {/* Backdrop */}
      <div 
        className="absolute inset-0 bg-black/70 backdrop-blur-md animate-in fade-in duration-300" 
        onClick={onClose} 
      />

      {/* Modal Dialog */}
      <div className={`w-full max-w-2xl rounded-[2.5rem] shadow-2xl relative z-10 overflow-hidden flex flex-col max-h-[88vh] animate-in zoom-in-95 duration-300 border ${
        isDark ? 'bg-[#181818] border-white/10 text-white' : 'bg-white border-outline-variant/30 text-on-surface'
      }`}>
        {/* Encabezado */}
        <div className="p-6 md:p-8 pb-4 border-b border-outline-variant/10 dark:border-white/5 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className={`w-12 h-12 rounded-2xl flex items-center justify-center ${
              isDark ? 'bg-[#e2bd6c]/15 text-[#e2bd6c]' : 'bg-primary/10 text-primary'
            }`}>
              <span className="material-symbols-outlined text-2xl">
                {tab === 'terminos' ? 'gavel' : tab === 'privacidad' ? 'verified_user' : 'support_agent'}
              </span>
            </div>
            <div>
              <span className={`text-[10px] font-black uppercase tracking-widest ${isDark ? 'text-[#e2bd6c]' : 'text-primary'}`}>
                Información Oficial Leis
              </span>
              <h2 className="font-headline font-black text-xl md:text-2xl tracking-tight">
                {tab === 'terminos' && 'Términos y Condiciones'}
                {tab === 'privacidad' && 'Políticas de Privacidad'}
                {tab === 'contacto' && 'Centro de Contacto & Asistencia'}
              </h2>
            </div>
          </div>

          <button
            onClick={onClose}
            className="w-10 h-10 rounded-full flex items-center justify-center text-gray-400 hover:text-white hover:bg-white/10 transition-all cursor-pointer"
            aria-label="Cerrar ventana"
          >
            <span className="material-symbols-outlined text-xl">close</span>
          </button>
        </div>

        {/* Selector de Pestañas */}
        <div className="flex px-6 md:px-8 border-b border-outline-variant/10 dark:border-white/5 gap-2 pt-2 bg-surface-container/50 dark:bg-black/20">
          {[
            { id: 'terminos', label: 'Términos y Condiciones', icon: 'gavel' },
            { id: 'privacidad', label: 'Privacidad de Datos', icon: 'shield' },
            { id: 'contacto', label: 'Contáctanos', icon: 'chat' }
          ].map(t => (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className={`pb-3 px-3 md:px-4 text-xs font-bold transition-all flex items-center gap-1.5 border-b-2 cursor-pointer ${
                tab === t.id
                  ? (isDark ? 'border-[#e2bd6c] text-[#e2bd6c]' : 'border-primary text-primary')
                  : 'border-transparent text-gray-400 hover:text-gray-200'
              }`}
            >
              <span className="material-symbols-outlined text-[16px]">{t.icon}</span>
              <span>{t.label}</span>
            </button>
          ))}
        </div>

        {/* Contenido con Scroll */}
        <div className="p-6 md:p-8 overflow-y-auto space-y-6 text-xs sm:text-sm leading-relaxed custom-scrollbar">
          {/* ── TÉRMINOS Y CONDICIONES ── */}
          {tab === 'terminos' && (
            <div className="space-y-5 animate-in fade-in duration-200">
              <section className="space-y-2">
                <h3 className="font-headline font-bold text-base flex items-center gap-2">
                  <span className={`w-6 h-6 rounded-lg flex items-center justify-center text-xs font-black ${
                    isDark ? 'bg-[#e2bd6c]/20 text-[#e2bd6c]' : 'bg-primary/10 text-primary'
                  }`}>1</span>
                  Coordinación de Pedidos por WhatsApp
                </h3>
                <p className="text-gray-400">
                  Leis Joyería & Cosmética opera mediante un catálogo digital interactivo donde seleccionas tus joyas y productos favoritos. Al presionar <strong>Confirmar Pedido</strong>, se generará un mensaje automático enviado a nuestro WhatsApp oficial para que un asesor personal verifique la disponibilidad de stock, reserve tus artículos y coordine la entrega.
                </p>
              </section>

              <section className="space-y-2">
                <h3 className="font-headline font-bold text-base flex items-center gap-2">
                  <span className={`w-6 h-6 rounded-lg flex items-center justify-center text-xs font-black ${
                    isDark ? 'bg-[#e2bd6c]/20 text-[#e2bd6c]' : 'bg-primary/10 text-primary'
                  }`}>2</span>
                  Precios y Medios de Pago
                </h3>
                <p className="text-gray-400">
                  Todos los precios publicados en este catálogo están expresados en pesos chilenos ($ CLP). Los métodos de pago aceptados comprenden <strong>transferencia bancaria electrónica</strong> y <strong>efectivo al momento de coordinar el retiro</strong>. El pedido solo se considera formalmente reservado una vez acordado con el asesor vía WhatsApp.
                </p>
              </section>

              <section className="space-y-2">
                <h3 className="font-headline font-bold text-base flex items-center gap-2">
                  <span className={`w-6 h-6 rounded-lg flex items-center justify-center text-xs font-black ${
                    isDark ? 'bg-[#e2bd6c]/20 text-[#e2bd6c]' : 'bg-primary/10 text-primary'
                  }`}>3</span>
                  Entregas y Envíos a Domicilio
                </h3>
                <div className={`p-4 rounded-2xl border ${
                  isDark ? 'bg-[#e2bd6c]/10 border-[#e2bd6c]/20 text-[#ebd59f]' : 'bg-amber-500/10 border-amber-500/20 text-amber-900'
                }`}>
                  <p className="font-bold flex items-center gap-1.5 mb-1">
                    <span className="material-symbols-outlined text-[16px]">info</span>
                    Estado actual de Envíos:
                  </p>
                  <p className="text-xs leading-relaxed opacity-90">
                    <strong>Los envíos automatizados a domicilio se encuentran temporalmente en preparación para más adelante.</strong> Actualmente, todas las entregas se realizan mediante retiros o puntos de encuentro coordinados directamente y de forma personalizada a través de nuestro WhatsApp oficial.
                  </p>
                </div>
              </section>

              <section className="space-y-2">
                <h3 className="font-headline font-bold text-base flex items-center gap-2">
                  <span className={`w-6 h-6 rounded-lg flex items-center justify-center text-xs font-black ${
                    isDark ? 'bg-[#e2bd6c]/20 text-[#e2bd6c]' : 'bg-primary/10 text-primary'
                  }`}>4</span>
                  Garantías y Políticas de Cambio
                </h3>
                <p className="text-gray-400">
                  Nuestras joyas finas cuentan con garantía por defectos de confección o fallas de fábrica dentro de los primeros 30 días posteriores a la entrega. Por normativas sanitarias y de higiene, los cosméticos y artículos de cuidado personal no admiten cambios ni devoluciones si el sello de seguridad ha sido alterado o abierto.
                </p>
              </section>
            </div>
          )}

          {/* ── POLÍTICAS DE PRIVACIDAD ── */}
          {tab === 'privacidad' && (
            <div className="space-y-5 animate-in fade-in duration-200">
              <section className="space-y-2">
                <h3 className="font-headline font-bold text-base flex items-center gap-2">
                  <span className="material-symbols-outlined text-emerald-500 text-lg">shield_person</span>
                  Compromiso de Privacidad y Confidencialidad
                </h3>
                <p className="text-gray-400">
                  En Leis protegemos con la más estricta reserva los datos que decides compartir con nosotros al registrarte o realizar un pedido. Tu información personal nunca será vendida, comercializada ni cedida a terceros bajo ninguna circunstancia.
                </p>
              </section>

              <section className="space-y-2">
                <h3 className="font-headline font-bold text-base flex items-center gap-2">
                  <span className="material-symbols-outlined text-blue-400 text-lg">database</span>
                  Datos que Recopilamos y su Uso
                </h3>
                <ul className="space-y-1.5 text-gray-400 list-disc pl-5">
                  <li><strong>Nombre y Apellido:</strong> Para personalizar tu atención y rotular tus paquetes.</li>
                  <li><strong>Número de WhatsApp:</strong> Para comunicarnos contigo sobre el estado de tu pedido.</li>
                  <li><strong>RUT Chileno:</strong> Para emisión de comprobantes y validación de cliente único.</li>
                  <li><strong>Direcciones de Entrega:</strong> Almacenadas de forma segura para cuando habilitemos los envíos a domicilio futuros.</li>
                  <li><strong>Joyas Favoritas:</strong> Para que puedas consultar tu lista de deseos desde cualquier dispositivo.</li>
                </ul>
              </section>

              <section className="space-y-2">
                <h3 className="font-headline font-bold text-base flex items-center gap-2">
                  <span className="material-symbols-outlined text-purple-400 text-lg">lock</span>
                  Almacenamiento Seguro
                </h3>
                <p className="text-gray-400">
                  Toda la información se encuentra resguardada en infraestructura de nube segura administrada con Google Firebase, con protocolos de autenticación y cifrado de extremo a extremo.
                </p>
              </section>

              <section className="space-y-2">
                <h3 className="font-headline font-bold text-base flex items-center gap-2">
                  <span className="material-symbols-outlined text-rose-400 text-lg">manage_accounts</span>
                  Tus Derechos
                </h3>
                <p className="text-gray-400">
                  Puedes actualizar, editar o solicitar la baja de tu cuenta en cualquier momento accediendo al portal <strong>Mi Cuenta</strong> en la esquina superior del catálogo, o enviándonos una solicitud directa por WhatsApp.
                </p>
              </section>
            </div>
          )}

          {/* ── CONTÁCTANOS Y ASISTENCIA ── */}
          {tab === 'contacto' && (
            <div className="space-y-4 animate-in fade-in duration-200">
              {/* Canal 1: Ventas y Pedidos */}
              <div className={`p-5 rounded-3xl border flex flex-col md:flex-row items-center justify-between gap-4 ${
                isDark ? 'bg-emerald-500/10 border-emerald-500/20' : 'bg-emerald-50 border-emerald-200'
              }`}>
                <div className="flex items-center gap-4 text-center md:text-left">
                  <div className="w-13 h-13 rounded-2xl bg-[#25D366]/20 text-[#25D366] flex items-center justify-center shrink-0">
                    <span className="material-symbols-outlined text-3xl">shopping_bag</span>
                  </div>
                  <div>
                    <div className="flex items-center gap-2 justify-center md:justify-start">
                      <h4 className="font-headline font-black text-base text-on-surface dark:text-white">
                        Ventas & Pedidos
                      </h4>
                      <span className="text-[9px] font-black uppercase px-2 py-0.5 rounded-full bg-[#25D366]/20 text-[#25D366]">
                        Oficial
                      </span>
                    </div>
                    <p className="text-xs text-gray-400 mt-0.5">
                      Consultas sobre joyas, cosméticos, disponibilidad de stock y reservas.
                    </p>
                    <span className="font-mono font-bold text-emerald-500 text-sm mt-0.5 block">
                      +56 9 7300 0390
                    </span>
                    <p className="text-[11px] text-gray-400 font-semibold mt-0.5">
                      ⏰ Horario: Lunes a Sábado: 10:00 a 19:00 hrs
                    </p>
                  </div>
                </div>

                <a
                  href="https://wa.me/56973000390?text=Hola%20Leis,%20tengo%20una%20consulta%20sobre%20un%20pedido"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-5 py-2.5 rounded-2xl bg-[#25D366] hover:bg-[#20ba59] text-white font-bold text-xs uppercase tracking-wider transition-all flex items-center gap-2 shadow-lg shadow-[#25D366]/20 hover:scale-105 active:scale-95 shrink-0"
                >
                  <span>Chat Pedidos</span>
                  <span className="material-symbols-outlined text-sm">open_in_new</span>
                </a>
              </div>

              {/* Canal 2: Soporte Técnico & Web */}
              <div className={`p-5 rounded-3xl border flex flex-col md:flex-row items-center justify-between gap-4 ${
                isDark ? 'bg-[#e2bd6c]/10 border-[#e2bd6c]/20' : 'bg-amber-50 border-amber-200'
              }`}>
                <div className="flex items-center gap-4 text-center md:text-left">
                  <div className={`w-13 h-13 rounded-2xl flex items-center justify-center shrink-0 ${
                    isDark ? 'bg-[#e2bd6c]/20 text-[#e2bd6c]' : 'bg-primary/20 text-primary'
                  }`}>
                    <span className="material-symbols-outlined text-3xl">terminal</span>
                  </div>
                  <div>
                    <div className="flex items-center gap-2 justify-center md:justify-start">
                      <h4 className="font-headline font-black text-base text-on-surface dark:text-white">
                        Soporte Técnico & Web
                      </h4>
                      <span className={`text-[9px] font-black uppercase px-2 py-0.5 rounded-full ${
                        isDark ? 'bg-[#e2bd6c]/20 text-[#e2bd6c]' : 'bg-primary/20 text-primary'
                      }`}>
                        Sistemas
                      </span>
                    </div>
                    <p className="text-xs text-gray-400 mt-0.5">
                      Asistencia técnica en la plataforma, problemas de cuenta, acceso o funcionamiento web.
                    </p>
                    <span className={`font-mono font-bold text-sm mt-0.5 block ${
                      isDark ? 'text-[#e2bd6c]' : 'text-primary'
                    }`}>
                      +56 9 2164 8127
                    </span>
                    <p className="text-[11px] text-gray-400 font-semibold mt-0.5">
                      ⏰ Horario: 09:00 a 12:00 hrs y 17:00 a 20:00 hrs
                    </p>
                  </div>
                </div>

                <a
                  href="https://wa.me/56921648127?text=Hola%20Yamir,%20necesito%20soporte%20tecnico%20con%20el%20catalogo"
                  target="_blank"
                  rel="noopener noreferrer"
                  className={`px-5 py-2.5 rounded-2xl font-bold text-xs uppercase tracking-wider transition-all flex items-center gap-2 shadow-lg hover:scale-105 active:scale-95 shrink-0 ${
                    isDark ? 'bg-[#e2bd6c] text-black hover:bg-[#ebd59f]' : 'bg-primary text-white hover:opacity-90'
                  }`}
                >
                  <span>Chat Soporte</span>
                  <span className="material-symbols-outlined text-sm">open_in_new</span>
                </a>
              </div>

              {/* Tarjetas secundarias de ubicación y entregas */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs pt-1">
                <div className={`p-4 rounded-2xl border ${
                  isDark ? 'bg-white/5 border-white/5' : 'bg-surface-container border-outline-variant/20'
                }`}>
                  <div className="flex items-center gap-2 text-primary dark:text-[#e2bd6c] font-bold mb-1">
                    <span className="material-symbols-outlined text-base">pin_drop</span>
                    <span>Ubicación y Retiros</span>
                  </div>
                  <p className="text-gray-400">
                    Puntos de entrega coordinados en Villa Alemana, Quilpué y Viña del Mar previa confirmación con el asesor.
                  </p>
                </div>

                <div className={`p-4 rounded-2xl border ${
                  isDark ? 'bg-white/5 border-white/5' : 'bg-surface-container border-outline-variant/20'
                }`}>
                  <div className="flex items-center gap-2 text-amber-500 font-bold mb-1">
                    <span className="material-symbols-outlined text-base">local_shipping</span>
                    <span>Envíos a Domicilio</span>
                  </div>
                  <p className="text-gray-400">
                    Envíos automáticos a domicilio temporalmente desactivados (en preparación para más adelante).
                  </p>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Pie del Modal */}
        <div className="p-4 md:p-6 border-t border-outline-variant/10 dark:border-white/5 flex items-center justify-between bg-surface-container/30 dark:bg-black/20">
          <span className="text-[10px] text-gray-500 font-bold uppercase tracking-widest">
            Leis Joyería & Cosmética © 2026
          </span>
          <button
            type="button"
            onClick={onClose}
            className={`px-6 py-2.5 rounded-2xl font-bold text-xs uppercase tracking-wider transition-all cursor-pointer ${
              isDark ? 'bg-[#e2bd6c] text-black hover:bg-[#ebd59f]' : 'bg-primary text-white hover:opacity-90'
            }`}
          >
            Entendido
          </button>
        </div>
      </div>
    </div>
  );
}
