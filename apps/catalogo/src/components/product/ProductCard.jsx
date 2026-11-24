import React from 'react';
import { getOptimizedImageUrl } from '../../utils/image';
import { getHexColor } from '../../utils/colors';
import { toTitleCase } from '../../utils/formatters';
import { ProductImagePlaceholder } from '../common/Indicators';

export default function ProductCard({
  p,
  pIndex,
  isDark,
  carrito,
  tourStep,
  isAutoDemo,
  autoDemoStep,
  demoProd1,
  demoProd2,
  selectedColorByProduct,
  setSelectedColorByProduct,
  openColorDropdownId,
  setOpenColorDropdownId,
  setProductoParaVer,
  abrirModalAñadir,
  añadirAlCarrito,
  actualizarCantidad,
  eliminarDelCarrito,
  animateFlyToCart,
  isFavorito,
  onToggleFavorito
}) {
  const tieneVariantes = p.variantes && p.variantes.length > 0;
  const cartItem = !tieneVariantes ? carrito.find(item => item.productoId === p.id) : null;
  const totalEnCarritoVariants = tieneVariantes ? carrito.filter(item => item.productoId === p.id).reduce((sum, i) => sum + i.cantidad, 0) : 0;
  const tieneStock = tieneVariantes 
    ? p.variantes.some(v => Number(v.stock) > 0)
    : Number(p.stock) > 0;

  const numVariantesVisibles = tieneVariantes 
    ? p.variantes.filter(v => v.visible !== false).length 
    : 0;
  const stockTotal = tieneVariantes
    ? p.variantes.reduce((sum, v) => sum + (Number(v.stock) || 0), 0)
    : (Number(p.stock) || 0);
  const esStockCritico = tieneStock && stockTotal > 0 && stockTotal <= 3;

  const isStep3Highlight = tourStep === 3 && pIndex === 0;
  const isGrayscaleTour = tourStep === 3 && pIndex !== 0;
  const isDemoHighlightedProduct = isAutoDemo && (
    ((autoDemoStep === 3 || autoDemoStep === 4) && p.id === demoProd1?.id) ||
    (autoDemoStep === 6 && (p.id === demoProd1?.id || p.id === demoProd2?.id))
  );

  const generalFoto = (p.fotos && p.fotos.length > 0 && p.fotos[0]) || p.fotoUrl || '';
  const activeVarName = selectedColorByProduct[p.id];
  
  // Si no se ha elegido un color específico (o se seleccionó explícitamente 'TODAS') y hay foto general, se muestra "Todas"
  const isTodas = tieneVariantes && !!generalFoto && (!activeVarName || activeVarName === 'TODAS');
  
  const activeVar = tieneVariantes
    ? (isTodas ? null : (p.variantes.find(v => v.nombre === activeVarName) || p.variantes[0]))
    : null;

  const cardFoto = isTodas
    ? generalFoto
    : ((activeVar?.fotos && activeVar.fotos[0]) || activeVar?.fotoUrl || generalFoto);

  const activeVarCover = isTodas
    ? generalFoto
    : ((activeVar?.fotos && activeVar.fotos[0]) || activeVar?.fotoUrl);

  const activeVarHex = activeVar ? getHexColor(activeVar.nombre) : null;

  return (
    <div 
      className={`rounded-[26px] overflow-hidden border flex flex-col group transition-all duration-300 hover:-translate-y-1.5 hover:shadow-xl ${
        isDark 
          ? 'bg-[#181818] border-white/10 shadow-black/40 hover:border-[#e2bd6c]/40 hover:shadow-[#e2bd6c]/5' 
          : 'bg-white border-outline-variant/35 shadow-black/[0.04] hover:shadow-black/10 hover:border-primary/40'
      } ${!tieneStock ? 'grayscale opacity-75' : ''} ${
        isGrayscaleTour ? 'grayscale opacity-30 hover:grayscale-0 hover:opacity-90 duration-500 shadow-none border-dashed' : ''
      } ${isDemoHighlightedProduct ? 'demo-highlight' : ''}`}
    >
      {/* Imagen con Aspect Ratio Uniforme (Square 1:1) y Badges Flotantes Luxe */}
      <div 
        className={`w-full aspect-square shrink-0 relative overflow-hidden flex items-center justify-center cursor-pointer ${
          isDark ? 'bg-white/5' : 'bg-[#fcfbf9]'
        }`}
        onClick={() => setProductoParaVer(p)}
      >
        {/* Badges Flotantes en la Imagen */}
        <div className="absolute top-3 left-3 z-10 flex flex-col gap-1.5 pointer-events-none">
          {!tieneStock ? (
            <span className="px-2.5 py-1 rounded-full text-[9px] md:text-[10px] font-black uppercase tracking-widest bg-black/85 text-white backdrop-blur-md shadow-md border border-white/15 flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-red-400 animate-pulse" />
              Agotado
            </span>
          ) : esStockCritico ? (
            <span className="px-2.5 py-1 rounded-full text-[9px] md:text-[10px] font-black uppercase tracking-wider bg-amber-500 text-black backdrop-blur-md shadow-md flex items-center gap-1 animate-pulse">
              <span className="material-symbols-outlined text-[12px]">bolt</span>
              ¡Últimas {stockTotal}!
            </span>
          ) : numVariantesVisibles > 1 ? (
            <span className="px-2.5 py-1 rounded-full text-[9px] md:text-[10px] font-bold tracking-wide bg-black/50 text-white backdrop-blur-md border border-white/20 shadow-sm flex items-center gap-1">
              <span className="material-symbols-outlined text-[12px] text-[#e2bd6c]">palette</span>
              {numVariantesVisibles} Tonos
            </span>
          ) : null}
        </div>

        {/* Botón flotante de Favorito ❤️ */}
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            if (onToggleFavorito) onToggleFavorito();
          }}
          className={`absolute top-3 right-3 z-10 w-8 h-8 rounded-full flex items-center justify-center transition-all duration-300 shadow-md active:scale-90 cursor-pointer ${
            isFavorito
              ? 'bg-white text-rose-500 opacity-100 scale-105 shadow-rose-500/20'
              : 'bg-white/80 dark:bg-black/60 text-gray-500 dark:text-gray-300 hover:text-rose-500 opacity-70 hover:opacity-100 hover:scale-110 backdrop-blur-xs'
          }`}
          title={isFavorito ? 'Quitar de favoritos' : 'Añadir a favoritos'}
        >
          <span
            className="material-symbols-outlined text-[17px] transition-transform active:scale-125"
            style={isFavorito ? { fontVariationSettings: "'FILL' 1" } : {}}
          >
            favorite
          </span>
        </button>

        {/* Imagen del producto */}
        {cardFoto ? (
          <img 
            key={cardFoto}
            src={getOptimizedImageUrl(cardFoto, 600)} 
            onError={(e) => { if (e.target.src !== cardFoto) e.target.src = cardFoto; }}
            alt={p.nombre} 
            loading="lazy" 
            decoding="async" 
            className="w-full h-full object-cover group-hover:scale-105 transition-all duration-500" 
          />
        ) : (
          <ProductImagePlaceholder isDark={isDark} iconSize="text-3xl" text="LEIS" />
        )}

        {/* Viñeta degradada sutil al hacer hover */}
        <div className="absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-black/20 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none" />
      </div>

      {/* DESPLEGABLE REDONDEADO DE COLOR (ESTILO BOUTIQUE SATINADO) */}
      {tieneVariantes && (
        <div className="relative px-3 pt-2.5 pb-0 z-20">
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setOpenColorDropdownId(openColorDropdownId === p.id ? null : p.id);
            }}
            className={`w-full flex items-center justify-between gap-1.5 px-3 py-1.5 rounded-full border text-[11px] font-bold tracking-wide transition-all shadow-sm cursor-pointer select-none active:scale-95 ${
              isDark 
                ? 'bg-[#202020] border-white/15 hover:border-[#e2bd6c]/50 text-white/90 shadow-black/30' 
                : 'bg-white border-outline-variant/40 hover:border-primary/50 text-on-surface shadow-sm'
            }`}
          >
            <div className="flex items-center gap-1.5 truncate">
              {isTodas ? (
                generalFoto ? (
                  <img src={getOptimizedImageUrl(generalFoto, 100)} alt="Todas" className="w-4 h-4 rounded-full object-cover border border-white/20 shrink-0 shadow-xs" />
                ) : (
                  <span className="material-symbols-outlined text-[13px] text-[#e2bd6c]">palette</span>
                )
              ) : activeVarCover ? (
                <img src={getOptimizedImageUrl(activeVarCover, 100)} alt={activeVar?.nombre} className="w-4 h-4 rounded-full object-cover border border-white/20 shrink-0 shadow-xs" />
              ) : activeVarHex ? (
                <span className="w-3.5 h-3.5 rounded-full border border-black/20 shrink-0 shadow-xs" style={{ backgroundColor: activeVarHex }} />
              ) : (
                <span className="material-symbols-outlined text-[13px] text-[#e2bd6c]">palette</span>
              )}
              <span className="truncate">
                Tono: <span className={isDark ? 'text-[#e2bd6c] font-black' : 'text-primary font-black'}>{isTodas ? 'Todos' : (activeVar?.nombre || 'Elegir')}</span>
              </span>
            </div>
            <div className="flex items-center gap-0.5 shrink-0 text-outline">
              <span className={`material-symbols-outlined text-base transition-transform duration-200 ${openColorDropdownId === p.id ? 'rotate-180' : ''}`}>
                expand_more
              </span>
            </div>
          </button>

          {/* MENÚ FLOTANTE CON CADA COLOR */}
          {openColorDropdownId === p.id && (
            <>
              <div 
                className="fixed inset-0 z-30" 
                onClick={(e) => { e.stopPropagation(); setOpenColorDropdownId(null); }} 
              />
              <div 
                className={`absolute left-3 right-3 top-full mt-1.5 z-40 rounded-2xl p-1.5 shadow-2xl border backdrop-blur-xl animate-in fade-in zoom-in-95 duration-200 max-h-56 overflow-y-auto custom-scrollbar ${
                  isDark ? 'bg-[#181818]/95 border-white/15 shadow-black/80' : 'bg-white/95 border-outline-variant/30 shadow-black/15'
                }`}
                onClick={(e) => e.stopPropagation()}
              >
                <div className="px-2 py-1 text-[9px] font-black uppercase tracking-wider text-outline/80 border-b border-outline-variant/10 mb-1">
                  Tonos Disponibles
                </div>

                {/* Opción Todas / Vista Previa General */}
                {generalFoto && (
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedColorByProduct(prev => ({ ...prev, [p.id]: 'TODAS' }));
                      setOpenColorDropdownId(null);
                    }}
                    className={`w-full flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-xl text-xs font-bold transition-all text-left cursor-pointer mb-1 ${
                      isTodas 
                        ? (isDark ? 'bg-[#e2bd6c]/20 text-[#e2bd6c]' : 'bg-primary/10 text-primary font-black') 
                        : (isDark ? 'hover:bg-white/5 text-white/80' : 'hover:bg-black/5 text-on-surface')
                    }`}
                  >
                    <div className="flex items-center gap-2 truncate">
                      <img src={getOptimizedImageUrl(generalFoto, 100)} alt="Todas" className="w-5 h-5 rounded-full object-cover border border-white/20 shrink-0" />
                      <span className="truncate">Todos (Vista previa)</span>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <span className={`text-[10px] px-1.5 py-0.5 rounded-md ${
                        isDark ? 'bg-white/10 text-white/70' : 'bg-gray-100 text-gray-600'
                      }`}>
                        Portada
                      </span>
                      {isTodas && (
                        <span className="material-symbols-outlined text-sm font-black">check</span>
                      )}
                    </div>
                  </button>
                )}

                {p.variantes.filter(v => v.visible !== false).map((v, vIdx) => {
                  const isSelected = !isTodas && activeVar?.nombre === v.nombre;
                  const vCover = (v.fotos && v.fotos[0]) || v.fotoUrl;
                  const vHex = getHexColor(v.nombre);
                  const hasStock = Number(v.stock) > 0;

                  return (
                    <button
                      key={vIdx}
                      type="button"
                      onClick={() => {
                        setSelectedColorByProduct(prev => ({ ...prev, [p.id]: v.nombre }));
                        setOpenColorDropdownId(null);
                      }}
                      className={`w-full flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-xl text-xs font-bold transition-all text-left cursor-pointer ${
                        isSelected 
                          ? (isDark ? 'bg-[#e2bd6c]/20 text-[#e2bd6c]' : 'bg-primary/10 text-primary font-black') 
                          : (isDark ? 'hover:bg-white/5 text-white/80' : 'hover:bg-black/5 text-on-surface')
                      }`}
                    >
                      <div className="flex items-center gap-2 truncate">
                        {vCover ? (
                          <img src={getOptimizedImageUrl(vCover, 100)} alt={v.nombre} className="w-5 h-5 rounded-full object-cover border border-white/20 shrink-0" />
                        ) : vHex ? (
                          <span className="w-3.5 h-3.5 rounded-full border border-black/20 shrink-0 shadow-sm" style={{ backgroundColor: vHex }} />
                        ) : null}
                        <span className="truncate">{v.nombre}</span>
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        <span className={`text-[10px] px-1.5 py-0.5 rounded-md font-bold ${
                          hasStock 
                            ? (isDark ? 'bg-emerald-500/10 text-emerald-400' : 'bg-emerald-50 text-emerald-700') 
                            : (isDark ? 'bg-red-500/10 text-red-400' : 'bg-red-50 text-red-600')
                        }`}>
                          {hasStock ? 'Disponible' : 'Agotado'}
                        </span>
                        {isSelected && (
                          <span className="material-symbols-outlined text-sm font-black">check</span>
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>
            </>
          )}
        </div>
      )}
      
      {/* Información del Producto */}
      <div className="p-4 md:p-4.5 flex flex-col flex-1">
        {/* Marca Editorial */}
        <div className="h-4 flex items-center mb-1">
          <p className={`text-[9.5px] md:text-[10px] font-extrabold uppercase tracking-[0.2em] truncate ${
            isDark ? 'text-[#e2bd6c]' : 'text-primary'
          }`}>
            {p.marca || 'LEIS COLLECTION'}
          </p>
        </div>

        {/* Título en Fuente Headline Serif */}
        <h3 
          className={`font-headline font-bold text-xs sm:text-sm md:text-[15px] leading-snug line-clamp-2 h-[2.5rem] md:h-[2.75rem] flex items-start mb-1 cursor-pointer transition-colors ${
            isDark ? 'text-white group-hover:text-[#e2bd6c]' : 'text-on-surface group-hover:text-primary'
          }`}
          onClick={() => setProductoParaVer(p)}
          title={toTitleCase(p.nombre)}
        >
          {toTitleCase(p.nombre)}
        </h3>

        {/* Categoría o Colección */}
        <p className={`text-[10px] md:text-[11px] font-semibold uppercase tracking-wider mb-2 truncate ${
          isDark ? 'text-gray-400' : 'text-outline/80'
        }`}>
          {(p.coleccion || 'CUIDADO FACIAL').toUpperCase()}
        </p>
        
        {/* Contenedor Inferior: Precio y Botón alineados en la base */}
        <div className="mt-auto pt-2 flex flex-col justify-end">
          <div className="flex items-baseline justify-between mb-2.5">
            <div>
              {tieneVariantes && (
                <span className="text-[9px] font-bold uppercase tracking-wider text-outline dark:text-gray-400 block -mb-0.5">
                  Desde
                </span>
              )}
              <p className={`font-headline font-black text-lg md:text-2xl tracking-tight ${isDark ? 'text-[#e2bd6c]' : 'text-secondary'}`}>
                ${(p.precio || 0).toLocaleString('es-CL')}
              </p>
            </div>
            {cartItem && (
              <span className="flex items-center gap-1 text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20 animate-in fade-in">
                <span className="material-symbols-outlined text-xs">check_circle</span>
                En carro ({cartItem.cantidad})
              </span>
            )}
          </div>
          
          {/* BOTÓN O CONTROLES DE ANCHO COMPLETO */}
          {!tieneStock ? (
            <button 
              disabled
              className={`w-full py-2.5 px-3 rounded-2xl flex items-center justify-center gap-1.5 text-[10px] md:text-xs font-bold uppercase tracking-widest opacity-60 cursor-not-allowed ${
                isDark ? 'bg-white/5 border border-white/10 text-gray-400' : 'bg-surface-variant text-on-surface-variant'
              }`}
            >
              <span className="material-symbols-outlined text-sm">block</span>
              Agotado
            </button>
          ) : tieneVariantes ? (
            <button 
              onClick={() => abrirModalAñadir(p)}
              className={`w-full py-2.5 px-3 rounded-2xl flex items-center justify-center gap-1.5 shadow-sm hover:scale-[1.02] active:scale-95 transition-all text-[10px] md:text-xs font-black uppercase tracking-wider cursor-pointer ${
                totalEnCarritoVariants > 0
                  ? (isDark 
                      ? 'bg-emerald-500/20 border border-emerald-500/40 text-emerald-300 hover:bg-emerald-500/30' 
                      : 'bg-emerald-50 border border-emerald-300 text-emerald-700 hover:bg-emerald-100')
                  : (isDark 
                      ? 'border border-[#e2bd6c]/70 text-[#e2bd6c] bg-transparent hover:bg-[#e2bd6c]/10 hover:border-[#e2bd6c]' 
                      : 'border border-primary/60 text-primary bg-transparent hover:bg-primary/10 hover:border-primary')
              } ${isStep3Highlight ? (isDark ? 'ring-4 ring-[#e2bd6c] animate-pulse shadow-[0_0_20px_rgba(226,189,108,0.8)] scale-105' : 'ring-4 ring-primary animate-pulse shadow-[0_0_20px_rgba(142,109,60,0.8)] scale-105') : ''}`}
            >
              <span className="material-symbols-outlined text-sm md:text-base">tune</span>
              <span>Elegir Opción</span>
              {totalEnCarritoVariants > 0 && (
                <span className="ml-auto px-2 py-0.5 rounded-full text-[10px] font-black bg-emerald-500 text-white shadow-sm flex items-center gap-0.5">
                  <span className="material-symbols-outlined text-[10px]">check</span> {totalEnCarritoVariants}
                </span>
              )}
            </button>
          ) : cartItem ? (
            <div className={`w-full flex items-center justify-between p-1 rounded-2xl h-11 border transition-all animate-in zoom-in-95 shadow-sm ${
              isDark ? 'bg-white/5 border-[#e2bd6c]/40 text-white' : 'bg-primary/5 border-primary/30 text-primary'
            }`}>
              <button 
                onClick={() => {
                  if (cartItem.cantidad === 1) eliminarDelCarrito(cartItem.idCart);
                  else actualizarCantidad(cartItem.idCart, -1);
                }} 
                className={`w-9 h-9 flex items-center justify-center rounded-xl transition-colors cursor-pointer active:scale-95 ${
                  cartItem.cantidad === 1 
                    ? 'hover:bg-red-500/20 text-red-500' 
                    : (isDark ? 'hover:bg-white/10 text-white' : 'hover:bg-primary/10 text-primary')
                }`}
                title={cartItem.cantidad === 1 ? "Quitar del carrito" : "Restar uno"}
              >
                <span className="material-symbols-outlined text-[17px]">
                  {cartItem.cantidad === 1 ? 'delete' : 'remove'}
                </span>
              </button>

              <div className="flex items-center gap-1.5 px-2">
                <span className="material-symbols-outlined text-sm text-emerald-500 font-bold">check_circle</span>
                <span className={`font-black text-xs md:text-sm ${isDark ? 'text-white' : 'text-on-surface'}`}>
                  {cartItem.cantidad} <span className="text-[10px] font-bold opacity-75">en carro</span>
                </span>
              </div>

              <button 
                onClick={() => actualizarCantidad(cartItem.idCart, 1)} 
                className={`w-9 h-9 flex items-center justify-center rounded-xl transition-colors cursor-pointer active:scale-95 ${
                  isDark ? 'hover:bg-white/10 text-white' : 'hover:bg-primary/10 text-primary'
                }`}
                title="Agregar otro"
              >
                <span className="material-symbols-outlined text-[17px]">add</span>
              </button>
            </div>
          ) : (
            <button 
              onClick={(e) => {
                animateFlyToCart(e, p.fotoUrl);
                añadirAlCarrito(p, null);
              }}
              className={`w-full py-2.5 px-3 rounded-2xl flex items-center justify-center gap-2 shadow-md hover:scale-[1.02] active:scale-95 transition-all text-[10px] md:text-xs font-black uppercase tracking-wider cursor-pointer ${
                isDark 
                  ? 'bg-[#e2bd6c] text-black hover:bg-[#e2bd6c]/90 shadow-[#e2bd6c]/20' 
                  : 'bg-primary text-on-primary hover:bg-primary/90 shadow-primary/25'
              } ${isStep3Highlight ? (isDark ? 'ring-4 ring-[#e2bd6c] animate-pulse shadow-[0_0_20px_rgba(226,189,108,0.8)] scale-105' : 'ring-4 ring-primary animate-pulse shadow-[0_0_20px_rgba(142,109,60,0.8)] scale-105') : ''}`}
            >
              <span className="material-symbols-outlined text-sm md:text-base">add_shopping_cart</span>
              <span>Agregar al Carro</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
