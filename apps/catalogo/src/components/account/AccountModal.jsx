import React, { useState, useEffect } from 'react';
import { db } from '../../config/firebase';
import { doc, setDoc, collection, query, where, getDocs, limit } from 'firebase/firestore';
import { updateProfile } from 'firebase/auth';

const CODIGOS_PAIS = [
  { codigo: '+56', pais: 'Chile', flag: '🇨🇱' },
  { codigo: '+54', pais: 'Argentina', flag: '🇦🇷' },
  { codigo: '+51', pais: 'Perú', flag: '🇵🇪' },
  { codigo: '+57', pais: 'Colombia', flag: '🇨🇴' },
  { codigo: '+52', pais: 'México', flag: '🇲🇽' },
  { codigo: '+1', pais: 'EE.UU. / Canadá', flag: '🇺🇸' },
  { codigo: '+34', pais: 'España', flag: '🇪🇸' },
];

// Validación oficial del RUT chileno mediante algoritmo Módulo 11
export const validarRutChileno = (rut) => {
  if (!rut || typeof rut !== 'string') return false;
  const clean = rut.replace(/[^0-9kK]/g, '').toUpperCase();
  if (clean.length < 8 || clean.length > 9) return false;

  const cuerpo = clean.slice(0, -1);
  const dv = clean.slice(-1);

  if (!/^\d+$/.test(cuerpo)) return false;

  let suma = 0;
  let multiplo = 2;

  for (let i = cuerpo.length - 1; i >= 0; i--) {
    suma += parseInt(cuerpo.charAt(i), 10) * multiplo;
    multiplo = multiplo < 7 ? multiplo + 1 : 2;
  }

  const resto = suma % 11;
  const dvEsperadoNum = 11 - resto;
  let dvEsperado = '';

  if (dvEsperadoNum === 11) {
    dvEsperado = '0';
  } else if (dvEsperadoNum === 10) {
    dvEsperado = 'K';
  } else {
    dvEsperado = String(dvEsperadoNum);
  }

  return dv === dvEsperado;
};

// Formateador con puntos y guion: 19.124.803-1
export const formatearRutChileno = (rut) => {
  if (!rut) return '';
  const clean = rut.replace(/[^0-9kK]/g, '').toUpperCase();
  if (clean.length <= 1) return clean;
  const cuerpo = clean.slice(0, -1);
  const dv = clean.slice(-1);
  const cuerpoPuntos = cuerpo.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  return `${cuerpoPuntos}-${dv}`;
};

export default function AccountModal({
  isOpen,
  onClose,
  isDark,
  currentUser,
  userData,
  setUserData,
  activeTab = 'perfil',
  setActiveTab,
  productos = [],
  onAddToCart,
  onViewProduct,
  onToggleFavorito
}) {
  const [tab, setTab] = useState(activeTab || 'perfil');
  const [isEditing, setIsEditing] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  // Estados de Datos Personales
  const [nombre, setNombre] = useState('');
  const [apellido, setApellido] = useState('');
  const [apodo, setApodo] = useState('');
  const [rut, setRut] = useState('');
  const [emailRecuperacion, setEmailRecuperacion] = useState('');
  const [codigoPais, setCodigoPais] = useState('+56');
  const [telefono, setTelefono] = useState('');
  const [fechaNacimiento, setFechaNacimiento] = useState('');

  // Estados de Direcciones
  const [direcciones, setDirecciones] = useState([]);
  const [showAddAddress, setShowAddAddress] = useState(false);
  const [nuevaDir, setNuevaDir] = useState({
    alias: '',
    destinatario: '',
    calle: '',
    numero: '',
    depto: '',
    comuna: '',
    region: 'Valparaíso',
    esFavorita: false
  });

  // Sincronizar tab activo al abrir
  useEffect(() => {
    if (activeTab) setTab(activeTab);
  }, [activeTab, isOpen]);

  // Cargar datos actuales del usuario
  useEffect(() => {
    if (currentUser || userData) {
      const fullDisplayName = currentUser?.displayName || userData?.nombre || '';
      const parts = fullDisplayName.split(' ');
      setNombre(parts[0] || '');
      setApellido(parts.slice(1).join(' ') || userData?.apellido || '');
      setApodo(userData?.apodo || '');
      setRut(userData?.rut || '');
      setEmailRecuperacion(userData?.emailRecuperacion || '');
      setFechaNacimiento(userData?.fechaNacimiento || '');
      
      const rawWhatsapp = userData?.whatsapp || '';
      const cleanDigits = rawWhatsapp.replace(/\D/g, '');
      if (cleanDigits.startsWith('56') && cleanDigits.length >= 10) {
        setCodigoPais('+56');
        setTelefono(cleanDigits.slice(2));
      } else if (cleanDigits.length >= 8) {
        setCodigoPais('+56');
        setTelefono(cleanDigits);
      } else {
        setTelefono(cleanDigits || rawWhatsapp);
      }

      setDirecciones(userData?.direcciones || []);
    }
  }, [currentUser, userData, isOpen]);

  if (!isOpen || !currentUser) return null;

  const hasRutRegistrado = Boolean(userData?.rut);
  const hasCumpleRegistrado = Boolean(userData?.fechaNacimiento);

  // Formateador visual de RUT
  const formatearRut = (val) => {
    const clean = val.replace(/[^0-9kK]/g, '').toUpperCase();
    if (clean.length <= 1) return clean;
    const cuerpo = clean.slice(0, -1);
    const dv = clean.slice(-1);
    return `${cuerpo}-${dv}`;
  };

  // Guardar Datos Personales
  const handleGuardarDatos = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    setSuccessMsg('');
    setLoading(true);

    try {
      const nombreCompleto = `${nombre.trim()} ${apellido.trim()}`.trim();

      // Si el RUT es nuevo y el usuario lo está ingresando por primera vez
      let rutFinal = userData?.rut || '';
      if (!hasRutRegistrado && rut.trim()) {
        const cleanRut = rut.replace(/[^0-9kK]/g, '').toUpperCase();
        if (!validarRutChileno(cleanRut)) {
          setErrorMsg('El RUT ingresado no es válido (el dígito verificador no coincide).');
          setLoading(false);
          return;
        }

        // Validar unicidad del RUT en Firestore
        const qRut = query(
          collection(db, 'usuarios'),
          where('rut', '==', cleanRut),
          limit(1)
        );
        const snapRut = await getDocs(qRut);
        if (!snapRut.empty && snapRut.docs[0].id !== currentUser.uid) {
          setErrorMsg('Este RUT ya se encuentra asociado a otra cuenta.');
          setLoading(false);
          return;
        }
        rutFinal = cleanRut;
      }

      // Si el cumpleaños es nuevo y el usuario lo ingresa por primera vez
      let cumpleFinal = userData?.fechaNacimiento || '';
      if (!hasCumpleRegistrado && fechaNacimiento) {
        cumpleFinal = fechaNacimiento;
      }

      // Procesar teléfono / WhatsApp
      let whatsappFinal = userData?.whatsapp || '';
      const cleanTel = telefono.replace(/\D/g, '');
      if (cleanTel) {
        const fullWhatsapp = `${codigoPais}${cleanTel}`;
        // Validar unicidad si el teléfono cambió
        if (fullWhatsapp !== userData?.whatsapp) {
          const qTel = query(
            collection(db, 'usuarios'),
            where('whatsapp', '==', fullWhatsapp),
            limit(1)
          );
          const snapTel = await getDocs(qTel);
          if (!snapTel.empty && snapTel.docs[0].id !== currentUser.uid) {
            setErrorMsg('Este número de teléfono ya está registrado en otra cuenta.');
            setLoading(false);
            return;
          }
        }
        whatsappFinal = fullWhatsapp;
      }

      // Actualizar display name en Firebase Auth si cambió
      if (nombreCompleto && nombreCompleto !== currentUser.displayName) {
        await updateProfile(currentUser, { displayName: nombreCompleto });
      }

      // Guardar en Firestore
      const updatePayload = {
        nombre: nombreCompleto,
        apellido: apellido.trim(),
        apodo: apodo.trim(),
        emailRecuperacion: emailRecuperacion.trim().toLowerCase(),
        ...(whatsappFinal ? { whatsapp: whatsappFinal } : {}),
        ...(rutFinal ? { rut: rutFinal } : {}),
        ...(cumpleFinal ? { fechaNacimiento: cumpleFinal } : {})
      };

      await setDoc(doc(db, 'usuarios', currentUser.uid), updatePayload, { merge: true });

      setUserData(prev => ({
        ...prev,
        ...updatePayload
      }));

      setSuccessMsg('¡Tus datos personales se han actualizado con éxito!');
      setIsEditing(false);
      setTimeout(() => setSuccessMsg(''), 3000);
    } catch (err) {
      console.error('Error al guardar datos:', err);
      setErrorMsg('Ocurrió un problema al guardar tus datos. Inténtalo de nuevo.');
    } finally {
      setLoading(false);
    }
  };

  // Manejar Direcciones
  const handleGuardarNuevaDireccion = async (e) => {
    e.preventDefault();
    if (!nuevaDir.calle.trim() || !nuevaDir.numero.trim() || !nuevaDir.comuna.trim()) {
      setErrorMsg('Por favor completa los campos obligatorios de la dirección.');
      return;
    }

    setLoading(true);
    try {
      const dirObj = {
        id: Date.now().toString(),
        alias: nuevaDir.alias.trim() || 'Mi Dirección',
        destinatario: nuevaDir.destinatario.trim() || nombre,
        calle: nuevaDir.calle.trim(),
        numero: nuevaDir.numero.trim(),
        depto: nuevaDir.depto.trim(),
        comuna: nuevaDir.comuna.trim(),
        region: nuevaDir.region.trim(),
        esFavorita: direcciones.length === 0 ? true : Boolean(nuevaDir.esFavorita)
      };

      let nuevas = [...direcciones];
      if (dirObj.esFavorita) {
        nuevas = nuevas.map(d => ({ ...d, esFavorita: false }));
      }
      nuevas.push(dirObj);

      await setDoc(doc(db, 'usuarios', currentUser.uid), { direcciones: nuevas }, { merge: true });
      setDirecciones(nuevas);
      setUserData(prev => ({ ...prev, direcciones: nuevas }));

      setShowAddAddress(false);
      setNuevaDir({
        alias: '',
        destinatario: '',
        calle: '',
        numero: '',
        depto: '',
        comuna: '',
        region: 'Valparaíso',
        esFavorita: false
      });
      setSuccessMsg('¡Dirección agregada correctamente!');
      setTimeout(() => setSuccessMsg(''), 3000);
    } catch (err) {
      console.error('Error al agregar dirección:', err);
      setErrorMsg('No se pudo guardar la dirección.');
    } finally {
      setLoading(false);
    }
  };

  const handleToggleFavorita = async (dirId) => {
    try {
      const nuevas = direcciones.map(d => ({
        ...d,
        esFavorita: d.id === dirId
      }));
      await setDoc(doc(db, 'usuarios', currentUser.uid), { direcciones: nuevas }, { merge: true });
      setDirecciones(nuevas);
      setUserData(prev => ({ ...prev, direcciones: nuevas }));
    } catch (err) {
      console.error('Error al cambiar dirección favorita:', err);
    }
  };

  const handleEliminarDireccion = async (dirId) => {
    try {
      const nuevas = direcciones.filter(d => d.id !== dirId);
      if (nuevas.length > 0 && !nuevas.some(d => d.esFavorita)) {
        nuevas[0].esFavorita = true;
      }
      await setDoc(doc(db, 'usuarios', currentUser.uid), { direcciones: nuevas }, { merge: true });
      setDirecciones(nuevas);
      setUserData(prev => ({ ...prev, direcciones: nuevas }));
    } catch (err) {
      console.error('Error al eliminar dirección:', err);
    }
  };

  // Nombres y apodos para la cabecera
  const nombreSaludo = userData?.apodo || nombre || currentUser.displayName?.split(' ')[0] || 'Cliente';

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-md z-[150] flex items-center justify-center p-3 sm:p-6 overflow-y-auto">
      <div className={`w-full max-w-4xl rounded-[2.5rem] shadow-2xl overflow-hidden relative border transition-all my-auto ${
        isDark ? 'bg-[#141414] border-white/10 text-white' : 'bg-white border-outline-variant/30 text-on-surface'
      }`}>
        
        {/* Cabecera / Breadcrumb */}
        <div className={`px-6 py-4 border-b flex items-center justify-between ${
          isDark ? 'border-white/5 bg-white/5' : 'border-outline-variant/10 bg-surface-container/30'
        }`}>
          <div className="flex items-center gap-2 text-xs font-bold">
            <span className={isDark ? 'text-gray-400' : 'text-outline'}>Mi cuenta</span>
            <span className="material-symbols-outlined text-[14px] text-gray-400">chevron_right</span>
            <span className={isDark ? 'text-[#e2bd6c]' : 'text-primary'}>
              {tab === 'perfil' && 'Datos personales'}
              {tab === 'direcciones' && 'Direcciones'}
              {tab === 'compras' && 'Mis compras'}
              {tab === 'favoritos' && 'Mis favoritos'}
            </span>
          </div>
          <button 
            type="button"
            onClick={onClose}
            className={`w-9 h-9 flex items-center justify-center rounded-full transition-colors ${
              isDark ? 'bg-white/5 text-white hover:bg-white/10' : 'bg-surface-variant/50 text-on-surface hover:bg-surface-variant'
            }`}
          >
            <span className="material-symbols-outlined text-[20px]">close</span>
          </button>
        </div>

        {/* Mensajes de Alerta / Éxito Globales */}
        {errorMsg && (
          <div className="bg-error/10 text-error px-6 py-3 text-xs font-bold text-center border-b border-error/20 flex items-center justify-center gap-2 animate-in fade-in">
            <span className="material-symbols-outlined text-[16px]">error</span>
            {errorMsg}
          </div>
        )}
        {successMsg && (
          <div className="bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 px-6 py-3 text-xs font-bold text-center border-b border-emerald-500/20 flex items-center justify-center gap-2 animate-in fade-in">
            <span className="material-symbols-outlined text-[16px]">check_circle</span>
            {successMsg}
          </div>
        )}

        {/* Contenido Principal: Grid de 2 Columnas */}
        <div className="grid grid-cols-1 md:grid-cols-12 min-h-[520px]">
          
          {/* ── COLUMNA IZQUIERDA: SIDEBAR DE MI CUENTA (md:col-span-4) ── */}
          <div className={`md:col-span-4 p-6 border-r flex flex-col justify-between ${
            isDark ? 'border-white/5 bg-[#181818]' : 'border-outline-variant/10 bg-[#faf8f5]'
          }`}>
            <div className="space-y-6">
              {/* Tarjeta de Saludo y Avatar */}
              <div className="flex items-center gap-3.5">
                <div className={`w-14 h-14 rounded-2xl flex items-center justify-center font-black text-xl shrink-0 shadow-md ${
                  isDark ? 'bg-[#e2bd6c] text-black' : 'bg-primary text-on-primary'
                }`}>
                  {nombreSaludo.charAt(0).toUpperCase()}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-black truncate">Hola, {nombreSaludo}</p>
                  <span className={`inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full mt-1 ${
                    isDark ? 'bg-[#e2bd6c]/15 text-[#e2bd6c]' : 'bg-primary/10 text-primary'
                  }`}>
                    <span className="material-symbols-outlined text-[12px]">verified</span>
                    Cliente Leis
                  </span>
                </div>
              </div>

              {/* Menú de Navegación Vertical */}
              <nav className="space-y-1.5 pt-2">
                <button
                  type="button"
                  onClick={() => { setTab('perfil'); setIsEditing(false); }}
                  className={`w-full px-4 py-3 rounded-2xl text-xs font-bold flex items-center justify-between transition-all cursor-pointer ${
                    tab === 'perfil'
                      ? (isDark ? 'bg-white/10 text-[#e2bd6c] shadow-sm' : 'bg-primary/10 text-primary shadow-xs')
                      : (isDark ? 'text-gray-400 hover:text-white hover:bg-white/5' : 'text-on-surface-variant hover:text-on-surface hover:bg-surface-variant/30')
                  }`}
                >
                  <span className="flex items-center gap-3">
                    <span className="material-symbols-outlined text-[19px]">person</span>
                    <span>Datos personales</span>
                  </span>
                  <span className="material-symbols-outlined text-[16px]">chevron_right</span>
                </button>

                <button
                  type="button"
                  onClick={() => setTab('direcciones')}
                  className={`w-full px-4 py-3 rounded-2xl text-xs font-bold flex items-center justify-between transition-all cursor-pointer ${
                    tab === 'direcciones'
                      ? (isDark ? 'bg-white/10 text-[#e2bd6c] shadow-sm' : 'bg-primary/10 text-primary shadow-xs')
                      : (isDark ? 'text-gray-400 hover:text-white hover:bg-white/5' : 'text-on-surface-variant hover:text-on-surface hover:bg-surface-variant/30')
                  }`}
                >
                  <span className="flex items-center gap-3">
                    <span className="material-symbols-outlined text-[19px]">location_on</span>
                    <span>Direcciones</span>
                  </span>
                  <span className="material-symbols-outlined text-[16px]">chevron_right</span>
                </button>

                <button
                  type="button"
                  onClick={() => setTab('compras')}
                  className={`w-full px-4 py-3 rounded-2xl text-xs font-bold flex items-center justify-between transition-all cursor-pointer ${
                    tab === 'compras'
                      ? (isDark ? 'bg-white/10 text-[#e2bd6c] shadow-sm' : 'bg-primary/10 text-primary shadow-xs')
                      : (isDark ? 'text-gray-400 hover:text-white hover:bg-white/5' : 'text-on-surface-variant hover:text-on-surface hover:bg-surface-variant/30')
                  }`}
                >
                  <span className="flex items-center gap-3">
                    <span className="material-symbols-outlined text-[19px]">shopping_bag</span>
                    <span>Mis compras</span>
                  </span>
                  <span className="material-symbols-outlined text-[16px]">chevron_right</span>
                </button>

                <button
                  type="button"
                  onClick={() => setTab('favoritos')}
                  className={`w-full px-4 py-3 rounded-2xl text-xs font-bold flex items-center justify-between transition-all cursor-pointer ${
                    tab === 'favoritos'
                      ? (isDark ? 'bg-white/10 text-[#e2bd6c] shadow-sm' : 'bg-primary/10 text-primary shadow-xs')
                      : (isDark ? 'text-gray-400 hover:text-white hover:bg-white/5' : 'text-on-surface-variant hover:text-on-surface hover:bg-surface-variant/30')
                  }`}
                >
                  <span className="flex items-center gap-3">
                    <span className="material-symbols-outlined text-[19px] text-rose-500">favorite</span>
                    <span>Favoritos</span>
                  </span>
                  <span className="material-symbols-outlined text-[16px]">chevron_right</span>
                </button>
              </nav>
            </div>

            {/* Ayuda y Soporte */}
            <div className={`p-4 rounded-2xl border text-xs space-y-2 mt-6 ${
              isDark ? 'bg-white/5 border-white/5 text-gray-400' : 'bg-white border-outline-variant/20 text-on-surface-variant'
            }`}>
              <div className="flex items-center gap-2 font-bold text-on-surface dark:text-white">
                <span className="material-symbols-outlined text-emerald-500 text-[18px]">support_agent</span>
                <span>Atención Leis</span>
              </div>
              <p className="text-[11px] leading-relaxed">
                ¿Necesitas cambiar datos protegidos o consultar por un pedido?
              </p>
              <a
                href="https://wa.me/56973000390?text=Hola%20Leis,%20tengo%20una%20consulta%20con%20mi%20cuenta"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 text-emerald-600 dark:text-emerald-400 font-bold hover:underline pt-1"
              >
                <span>Chatear por WhatsApp</span>
                <span className="material-symbols-outlined text-[14px]">arrow_outward</span>
              </a>
            </div>
          </div>

          {/* ── COLUMNA DERECHA: CONTENIDO DE CADA PESTAÑA (md:col-span-8) ── */}
          <div className="md:col-span-8 p-6 md:p-8 max-h-[600px] overflow-y-auto">
            
            {/* 1. PESTAÑA: DATOS PERSONALES */}
            {tab === 'perfil' && (
              <div className="space-y-6">
                <div className="flex items-center justify-between border-b pb-4 dark:border-white/5">
                  <h3 className="font-headline text-xl font-bold">Datos personales</h3>
                  {!isEditing ? (
                    <button
                      type="button"
                      onClick={() => setIsEditing(true)}
                      className={`flex items-center gap-1.5 text-xs font-bold transition-all hover:scale-105 ${
                        isDark ? 'text-[#e2bd6c]' : 'text-primary'
                      }`}
                    >
                      <span className="material-symbols-outlined text-[16px]">edit</span>
                      <span>Editar información</span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setIsEditing(false)}
                      className="text-xs font-bold text-gray-400 hover:text-on-surface dark:hover:text-white"
                    >
                      Cancelar
                    </button>
                  )}
                </div>

                {/* Banner de Seguridad Informativo */}
                <div className={`p-4 rounded-2xl border flex items-start gap-3 ${
                  isDark ? 'bg-sky-950/30 border-sky-500/20 text-sky-200' : 'bg-sky-50 border-sky-200 text-sky-900'
                }`}>
                  <span className="material-symbols-outlined text-sky-500 text-[20px] shrink-0 mt-0.5">info</span>
                  <div className="text-xs leading-relaxed">
                    <p className="font-bold">Por razones de seguridad, tu RUT y correo principal no pueden ser modificados tras registrarse.</p>
                    <p className="text-[11px] opacity-90 mt-0.5">
                      Si necesitas actualizarlos,{' '}
                      <a
                        href="https://wa.me/56973000390?text=Hola%20Leis,%20necesito%20ayuda%20para%20actualizar%20mis%20datos%20protegidos"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="underline font-bold hover:opacity-80"
                      >
                        Contáctanos por WhatsApp al +56 9 7300 0390
                      </a>{' '}
                      y una asesora te ayudará.
                    </p>
                  </div>
                </div>

                <form onSubmit={handleGuardarDatos} className="space-y-4">
                  {/* Fila Nombre y Apellido */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-[10px] font-bold uppercase tracking-wider mb-1 text-gray-400">
                        Nombre
                      </label>
                      <input
                        type="text"
                        value={nombre}
                        disabled={!isEditing}
                        onChange={e => setNombre(e.target.value)}
                        required
                        className={`w-full border rounded-xl px-4 py-2.5 text-sm font-medium ${
                          isDark ? 'bg-white/5 border-white/10 text-white' : 'bg-surface-container border-outline-variant/30 text-on-surface'
                        } ${!isEditing ? 'opacity-80 cursor-not-allowed' : 'focus:border-primary'}`}
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-bold uppercase tracking-wider mb-1 text-gray-400">
                        Apellido
                      </label>
                      <input
                        type="text"
                        value={apellido}
                        disabled={!isEditing}
                        onChange={e => setApellido(e.target.value)}
                        className={`w-full border rounded-xl px-4 py-2.5 text-sm font-medium ${
                          isDark ? 'bg-white/5 border-white/10 text-white' : 'bg-surface-container border-outline-variant/30 text-on-surface'
                        } ${!isEditing ? 'opacity-80 cursor-not-allowed' : 'focus:border-primary'}`}
                      />
                    </div>
                  </div>

                  {/* Campo: ¿Cómo quieres que te digamos? (Apodo) */}
                  <div>
                    <label className="block text-[10px] font-bold uppercase tracking-wider mb-1 text-gray-400">
                      ¿Cómo quieres que te digamos? (Apodo)
                    </label>
                    <input
                      type="text"
                      value={apodo}
                      disabled={!isEditing}
                      onChange={e => setApodo(e.target.value)}
                      placeholder="Ej. Vale, Yami, etc."
                      className={`w-full border rounded-xl px-4 py-2.5 text-sm font-medium ${
                        isDark ? 'bg-white/5 border-white/10 text-white' : 'bg-surface-container border-outline-variant/30 text-on-surface'
                      } ${!isEditing ? 'opacity-80 cursor-not-allowed' : 'focus:border-primary'}`}
                    />
                    <p className="text-[10px] text-gray-400 mt-1">
                      El catálogo usará este nombre cariñoso para saludarte.
                    </p>
                  </div>

                  {/* Fila RUT */}
                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <label className="text-[10px] font-bold uppercase tracking-wider text-gray-400">
                        RUT Chileno
                      </label>
                      {hasRutRegistrado ? (
                        <span className="flex items-center gap-1 text-[10px] text-gray-400 font-bold">
                          <span className="material-symbols-outlined text-[13px]">lock</span>
                          Registrado y protegido
                        </span>
                      ) : (
                        <span className="text-[10px] text-amber-500 font-bold">
                          * Solo se registra una sola vez
                        </span>
                      )}
                    </div>
                    <input
                      type="text"
                      value={rut}
                      disabled={hasRutRegistrado || !isEditing}
                      onChange={e => setRut(formatearRutChileno(e.target.value))}
                      placeholder="Ej. 19.124.803-1"
                      className={`w-full border rounded-xl px-4 py-2.5 text-sm font-medium transition-colors ${
                        isDark ? 'bg-white/5 text-white' : 'bg-surface-container text-on-surface'
                      } ${
                        hasRutRegistrado || !isEditing 
                          ? 'opacity-70 cursor-not-allowed bg-black/5 border-white/10' 
                          : !hasRutRegistrado && rut.replace(/[^0-9kK]/g, '').length >= 8
                            ? validarRutChileno(rut)
                              ? 'border-emerald-500 focus:border-emerald-500'
                              : 'border-red-500 focus:border-red-500'
                            : 'border-outline-variant/30 focus:border-primary'
                      }`}
                    />

                    {/* Feedback en tiempo real para RUT */}
                    {!hasRutRegistrado && isEditing && rut.replace(/[^0-9kK]/g, '').length >= 8 && (
                      <div className="mt-1.5 ml-1 animate-in fade-in">
                        {validarRutChileno(rut) ? (
                          <div className="flex items-center gap-1 text-[11px] font-semibold text-emerald-600 dark:text-emerald-400">
                            <span className="material-symbols-outlined text-[14px]">check_circle</span>
                            <span>RUT y dígito verificador válidos</span>
                          </div>
                        ) : (
                          <div className="flex items-center gap-1 text-[11px] font-semibold text-red-500">
                            <span className="material-symbols-outlined text-[14px]">cancel</span>
                            <span>Dígito verificador incorrecto (Módulo 11)</span>
                          </div>
                        )}
                      </div>
                    )}
                  </div>

                  {/* Fila Fecha de Cumpleaños */}
                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <label className="text-[10px] font-bold uppercase tracking-wider text-gray-400">
                        Fecha de Cumpleaños
                      </label>
                      {hasCumpleRegistrado ? (
                        <span className="flex items-center gap-1 text-[10px] text-gray-400 font-bold">
                          <span className="material-symbols-outlined text-[13px]">lock</span>
                          Única e intransferible
                        </span>
                      ) : (
                        <span className="text-[10px] text-amber-500 font-bold">
                          * Solo se registra una vez para beneficios
                        </span>
                      )}
                    </div>
                    <input
                      type="date"
                      value={fechaNacimiento}
                      disabled={hasCumpleRegistrado || !isEditing}
                      onChange={e => setFechaNacimiento(e.target.value)}
                      className={`w-full border rounded-xl px-4 py-2.5 text-sm font-medium ${
                        isDark ? 'bg-white/5 border-white/10 text-white' : 'bg-surface-container border-outline-variant/30 text-on-surface'
                      } ${hasCumpleRegistrado || !isEditing ? 'opacity-70 cursor-not-allowed' : 'focus:border-primary'}`}
                    />
                  </div>

                  {/* Fila Correo Electrónico Principal */}
                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <label className="text-[10px] font-bold uppercase tracking-wider text-gray-400">
                        Correo Electrónico Principal
                      </label>
                      <span className="flex items-center gap-1 text-[10px] text-gray-400 font-bold">
                        <span className="material-symbols-outlined text-[13px]">lock</span>
                        No modificable
                      </span>
                    </div>
                    <input
                      type="email"
                      value={currentUser.email}
                      disabled
                      className={`w-full border rounded-xl px-4 py-2.5 text-sm font-medium opacity-70 cursor-not-allowed ${
                        isDark ? 'bg-white/5 border-white/10 text-white' : 'bg-black/5 border-outline-variant/20 text-on-surface'
                      }`}
                    />
                  </div>

                  {/* Fila Correo Alternativo de Recuperación */}
                  <div>
                    <label className="block text-[10px] font-bold uppercase tracking-wider mb-1 text-gray-400">
                      Correo Alternativo de Respaldo (Opcional)
                    </label>
                    <input
                      type="email"
                      value={emailRecuperacion}
                      disabled={!isEditing}
                      onChange={e => setEmailRecuperacion(e.target.value)}
                      placeholder="correo.alternativo@gmail.com"
                      className={`w-full border rounded-xl px-4 py-2.5 text-sm font-medium ${
                        isDark ? 'bg-white/5 border-white/10 text-white' : 'bg-surface-container border-outline-variant/30 text-on-surface'
                      } ${!isEditing ? 'opacity-80 cursor-not-allowed' : 'focus:border-primary'}`}
                    />
                    <p className="text-[10px] text-gray-400 mt-1">
                      Se usará para ayudarte a recuperar tu cuenta en caso de que pierdas acceso al principal.
                    </p>
                  </div>

                  {/* Fila Teléfono / WhatsApp con Código de País */}
                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <label className="text-[10px] font-bold uppercase tracking-wider text-gray-400">
                        Teléfono / WhatsApp
                      </label>
                      <span className="flex items-center gap-1 text-[10px] text-gray-400 font-bold">
                        {isEditing ? (
                          <span className="text-primary dark:text-[#e2bd6c]">Modificable</span>
                        ) : (
                          <>
                            <span className="material-symbols-outlined text-[13px]">lock</span>
                            Registrado
                          </>
                        )}
                      </span>
                    </div>
                    <div className="grid grid-cols-12 gap-2">
                      <div className="col-span-4 sm:col-span-3">
                        <select
                          value={codigoPais}
                          disabled={!isEditing}
                          onChange={e => setCodigoPais(e.target.value)}
                          className={`w-full border rounded-xl px-2 sm:px-3 py-2.5 text-xs font-bold transition-colors ${
                            isDark ? 'bg-white/5 border-white/10 text-white' : 'bg-surface-container border-outline-variant/30 text-on-surface'
                          } ${!isEditing ? 'opacity-80 cursor-not-allowed' : 'focus:border-primary'}`}
                        >
                          {CODIGOS_PAIS.map(c => (
                            <option key={c.codigo} value={c.codigo} className={isDark ? 'bg-[#1e1e1e]' : 'bg-white'}>
                              {c.flag} {c.codigo}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div className="col-span-8 sm:col-span-9">
                        <input
                          type="tel"
                          value={telefono}
                          disabled={!isEditing}
                          onChange={e => setTelefono(e.target.value.replace(/\D/g, ''))}
                          placeholder="9 1234 5678"
                          className={`w-full border rounded-xl px-4 py-2.5 text-sm font-medium transition-colors ${
                            isDark ? 'bg-white/5 border-white/10 text-white' : 'bg-surface-container border-outline-variant/30 text-on-surface'
                          } ${!isEditing ? 'opacity-80 cursor-not-allowed' : 'focus:border-primary'}`}
                        />
                      </div>
                    </div>
                  </div>

                  {/* Botón de Guardar Información */}
                  {isEditing && (
                    <div className="pt-4 flex justify-end">
                      <button
                        type="submit"
                        disabled={loading}
                        className={`px-8 py-3 rounded-2xl font-bold text-xs uppercase tracking-widest shadow-lg transition-all hover:scale-105 active:scale-95 cursor-pointer ${
                          isDark ? 'bg-[#e2bd6c] text-black hover:bg-[#e2bd6c]/90' : 'bg-primary text-on-primary hover:bg-primary/90'
                        }`}
                      >
                        {loading ? 'Guardando...' : 'Guardar Cambios'}
                      </button>
                    </div>
                  )}
                </form>
              </div>
            )}

            {/* 2. PESTAÑA: DIRECCIONES (PRÓXIMAMENTE) */}
            {tab === 'direcciones' && (
              <div className="space-y-6">
                <div className="flex items-center justify-between border-b pb-4 dark:border-white/5">
                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="font-headline text-xl font-bold">Direcciones de Entrega</h3>
                      <span className={`text-[10px] font-black uppercase tracking-wider px-2.5 py-0.5 rounded-full ${
                        isDark ? 'bg-[#e2bd6c]/20 text-[#e2bd6c] border border-[#e2bd6c]/30' : 'bg-primary/10 text-primary border border-primary/20'
                      }`}>
                        Próximamente
                      </span>
                    </div>
                    <p className="text-xs text-gray-400 mt-1">Configuración para futuras entregas y despachos a domicilio.</p>
                  </div>
                </div>

                <div className={`p-8 md:p-12 rounded-3xl border text-center flex flex-col items-center justify-center max-w-lg mx-auto my-6 space-y-4 ${
                  isDark ? 'bg-white/5 border-white/10' : 'bg-surface-container/50 border-outline-variant/30'
                }`}>
                  <div className={`w-16 h-16 rounded-3xl flex items-center justify-center shadow-lg ${
                    isDark ? 'bg-[#e2bd6c]/15 text-[#e2bd6c] border border-[#e2bd6c]/30' : 'bg-primary/10 text-primary border border-primary/20'
                  }`}>
                    <span className="material-symbols-outlined text-3xl">local_shipping</span>
                  </div>
                  <h4 className="font-headline text-lg font-bold">Envíos a Domicilio en Preparación</h4>
                  <p className="text-xs text-gray-400 leading-relaxed max-w-md">
                    Esta sección nos servirá para que más adelante puedas registrar tus direcciones y recibir compras a domicilio. Por ahora no está habilitado, ya que las entregas y retiros se coordinan directamente a través de WhatsApp.
                  </p>
                  <div className={`px-4 py-2.5 rounded-2xl text-[11px] font-bold border inline-flex items-center gap-2 ${
                    isDark ? 'bg-[#1e1e1e] border-white/10 text-gray-300' : 'bg-white border-outline-variant/30 text-on-surface-variant'
                  }`}>
                    <span className="material-symbols-outlined text-emerald-500 text-[16px]">chat</span>
                    <span>Los pedidos se coordinan y retiran directamente por WhatsApp.</span>
                  </div>
                </div>
              </div>
            )}

            {/* 3. PESTAÑA: MIS COMPRAS */}
            {tab === 'compras' && (
              <div className="space-y-6">
                <div className="border-b pb-4 dark:border-white/5">
                  <h3 className="font-headline text-xl font-bold">Mis compras</h3>
                  <p className="text-xs text-gray-400 mt-0.5">Seguimiento e historial de tus pedidos realizados.</p>
                </div>

                <div className="text-center py-16 opacity-60 flex flex-col items-center">
                  <span className="material-symbols-outlined text-4xl mb-2 text-gray-400">receipt_long</span>
                  <p className="text-sm font-bold">Tus compras confirmadas aparecerán aquí.</p>
                  <p className="text-xs text-gray-400 mt-1 max-w-sm">
                    Cuando envíes tu pedido por WhatsApp y nuestra asesora lo valide, podrás revisar los detalles y estados directamente en este panel.
                  </p>
                </div>
              </div>
            )}

            {/* 4. PESTAÑA: FAVORITOS */}
            {tab === 'favoritos' && (
              <div className="space-y-6">
                <div className="border-b pb-4 dark:border-white/5">
                  <h3 className="font-headline text-xl font-bold flex items-center gap-2">
                    <span className="material-symbols-outlined text-rose-500">favorite</span>
                    <span>Mis Favoritos</span>
                  </h3>
                  <p className="text-xs text-gray-400 mt-0.5">Joyas y productos que has guardado con el corazón.</p>
                </div>

                {(!userData?.favoritos || userData.favoritos.length === 0) ? (
                  <div className="text-center py-16 opacity-60 flex flex-col items-center">
                    <span className="material-symbols-outlined text-4xl mb-2 text-rose-500/50">heart_broken</span>
                    <p className="text-sm font-bold">Aún no tienes favoritos guardados.</p>
                    <p className="text-xs text-gray-400 mt-1 max-w-sm">
                      Explora el catálogo y presiona el corazón ❤️ en cualquier joya o cosmético para guardarlo en tu lista.
                    </p>
                  </div>
                ) : (
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                    {productos
                      .filter(p => userData.favoritos?.includes(p.id))
                      .map(p => (
                        <div
                          key={p.id}
                          className={`relative p-3 rounded-2xl border transition-all flex flex-col justify-between ${
                            isDark ? 'bg-white/5 border-white/10' : 'bg-white border-outline-variant/30 shadow-xs'
                          }`}
                        >
                          {/* Botón para remover de favoritos */}
                          {onToggleFavorito && (
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                onToggleFavorito(p.id);
                              }}
                              className="absolute top-4 right-4 z-10 w-7 h-7 rounded-full bg-white dark:bg-black/70 text-rose-500 shadow-md flex items-center justify-center hover:scale-110 active:scale-90 transition-transform cursor-pointer"
                              title="Eliminar de favoritos"
                            >
                              <span className="material-symbols-outlined text-[15px]" style={{ fontVariationSettings: "'FILL' 1" }}>
                                favorite
                              </span>
                            </button>
                          )}

                          <div
                            className="aspect-square rounded-xl overflow-hidden cursor-pointer"
                            onClick={() => onViewProduct && onViewProduct(p)}
                          >
                            <img src={p.fotoUrl} alt={p.nombre} className="w-full h-full object-cover" />
                          </div>
                          <div className="mt-2 min-w-0">
                            <p className="font-bold text-xs truncate">{p.nombre}</p>
                            <p className="text-xs font-black text-[#e2bd6c] mt-0.5">${p.precio?.toLocaleString('es-CL')}</p>
                          </div>
                          <button
                            type="button"
                            onClick={() => onAddToCart && onAddToCart(p)}
                            className={`w-full mt-2 py-1.5 rounded-xl text-[10px] font-bold uppercase tracking-wider transition-all cursor-pointer ${
                              isDark ? 'bg-[#e2bd6c] text-black' : 'bg-primary text-on-primary'
                            }`}
                          >
                            Añadir al Carrito
                          </button>
                        </div>
                      ))}
                  </div>
                )}
              </div>
            )}

          </div>

        </div>

      </div>
    </div>
  );
}
