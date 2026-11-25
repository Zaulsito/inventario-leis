import { useState, useEffect, useMemo } from 'react';
import { collection, onSnapshot, doc, updateDoc, setDoc, deleteDoc } from 'firebase/firestore';
import { db } from '../config/firebase';
import { useAuth } from '../context/AuthContext';
import Footer from '../components/Footer';

// Algoritmo oficial de validación Módulo 11 para RUT chileno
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

export default function Usuarios() {
  const { currentUser } = useAuth();
  const [usuarios, setUsuarios] = useState([]);
  const [loading, setLoading] = useState(true);
  const [busqueda, setBusqueda] = useState('');
  const [filtro, setFiltro] = useState('TODOS'); // 'TODOS' | 'WHATSAPP' | 'RUT' | 'FAVORITOS' | 'CARRITO'
  
  // Modales
  const [usuarioEditar, setUsuarioEditar] = useState(null);
  const [usuarioVer, setUsuarioVer] = useState(null);
  const [guardando, setGuardando] = useState(false);
  const [alerta, setAlerta] = useState(null); // { tipo: 'success' | 'error', mensaje: '' }

  // Formulario de edición
  const [form, setForm] = useState({
    nombre: '',
    apellido: '',
    apodo: '',
    email: '',
    emailRecuperacion: '',
    whatsapp: '',
    rut: '',
    fechaNacimiento: '',
    emailVerified: false
  });

  // Escuchar en tiempo real la colección de usuarios
  useEffect(() => {
    setLoading(true);
    const unsub = onSnapshot(
      collection(db, 'usuarios'),
      (snapshot) => {
        const docs = snapshot.docs.map((docSnap) => ({
          id: docSnap.id,
          ...docSnap.data()
        }));
        setUsuarios(docs);
        setLoading(false);
      },
      (error) => {
        console.error('Error al cargar usuarios:', error);
        setLoading(false);
      }
    );

    return () => unsub();
  }, []);

  // Alerta temporal
  const mostrarAlerta = (mensaje, tipo = 'success') => {
    setAlerta({ mensaje, tipo });
    setTimeout(() => setAlerta(null), 4000);
  };

  // Abrir modal de edición
  const handleAbrirEditar = (user) => {
    setUsuarioEditar(user);
    setForm({
      nombre: user.nombre || '',
      apellido: user.apellido || '',
      apodo: user.apodo || '',
      email: user.email || '',
      emailRecuperacion: user.emailRecuperacion || '',
      whatsapp: user.whatsapp || '',
      rut: user.rut ? formatearRutChileno(user.rut) : '',
      fechaNacimiento: user.fechaNacimiento || '',
      emailVerified: Boolean(user.emailVerified)
    });
  };

  // Guardar cambios en Firestore
  const handleGuardarUsuario = async (e) => {
    e.preventDefault();
    if (!usuarioEditar) return;
    setGuardando(true);

    try {
      let rutLimpio = form.rut.trim().replace(/[^0-9kK]/g, '').toUpperCase();
      if (rutLimpio && !validarRutChileno(rutLimpio)) {
        if (!confirm('El RUT ingresado parece tener un dígito verificador no coincidente. ¿Deseas guardarlo de todos modos?')) {
          setGuardando(false);
          return;
        }
      }

      const payload = {
        nombre: form.nombre.trim(),
        apellido: form.apellido.trim(),
        apodo: form.apodo.trim(),
        emailRecuperacion: form.emailRecuperacion.trim().toLowerCase(),
        whatsapp: form.whatsapp.trim(),
        rut: rutLimpio || '',
        fechaNacimiento: form.fechaNacimiento,
        emailVerified: form.emailVerified,
        actualizadoPorAdmin: currentUser?.email || 'admin',
        fechaActualizacionAdmin: new Date().toISOString()
      };

      await setDoc(doc(db, 'usuarios', usuarioEditar.id), payload, { merge: true });
      mostrarAlerta(`Usuario ${form.nombre || usuarioEditar.id} actualizado correctamente`);
      setUsuarioEditar(null);
    } catch (err) {
      console.error('Error al actualizar usuario:', err);
      mostrarAlerta('Error al guardar los cambios: ' + err.message, 'error');
    } finally {
      setGuardando(false);
    }
  };

  // Vaciar Bolsa de Compras del usuario en Firestore
  const handleVaciarCarrito = async (user) => {
    if (!user) return;
    const itemsCount = user.carrito?.length || 0;
    if (itemsCount === 0) {
      mostrarAlerta(`La bolsa de ${user.nombre || user.email} ya está vacía`, 'info');
      return;
    }
    const nombre = user.nombre ? `${user.nombre} (${user.email})` : user.email;
    if (!window.confirm(`¿Estás seguro de VACIAR LA BOLSA (${itemsCount} productos) de "${nombre}"?\nEsta acción se reflejará de inmediato en su sesión.`)) {
      return;
    }

    try {
      await updateDoc(doc(db, 'usuarios', user.id), {
        carrito: [],
        fechaActualizacionAdmin: new Date().toISOString(),
        actualizadoPorAdmin: currentUser?.email || 'admin'
      });
      mostrarAlerta(`Bolsa de ${user.nombre || user.email} vaciada correctamente`);
      if (usuarioEditar && usuarioEditar.id === user.id) {
        setUsuarioEditar(prev => ({ ...prev, carrito: [] }));
      }
      if (usuarioVer && usuarioVer.id === user.id) {
        setUsuarioVer(prev => ({ ...prev, carrito: [] }));
      }
    } catch (err) {
      console.error('Error al vaciar bolsa:', err);
      mostrarAlerta('Error al vaciar la bolsa: ' + err.message, 'error');
    }
  };

  // Vaciar Favoritos del usuario en Firestore
  const handleVaciarFavoritos = async (user) => {
    if (!user) return;
    const favsCount = user.favoritos?.length || 0;
    if (favsCount === 0) {
      mostrarAlerta(`La lista de favoritos de ${user.nombre || user.email} ya está vacía`, 'info');
      return;
    }
    const nombre = user.nombre ? `${user.nombre} (${user.email})` : user.email;
    if (!window.confirm(`¿Estás seguro de VACIAR LOS FAVORITOS (${favsCount} favoritos) de "${nombre}"?\nEsta acción se reflejará de inmediato en su sesión.`)) {
      return;
    }

    try {
      await updateDoc(doc(db, 'usuarios', user.id), {
        favoritos: [],
        fechaActualizacionAdmin: new Date().toISOString(),
        actualizadoPorAdmin: currentUser?.email || 'admin'
      });
      mostrarAlerta(`Favoritos de ${user.nombre || user.email} vaciados correctamente`);
      if (usuarioEditar && usuarioEditar.id === user.id) {
        setUsuarioEditar(prev => ({ ...prev, favoritos: [] }));
      }
      if (usuarioVer && usuarioVer.id === user.id) {
        setUsuarioVer(prev => ({ ...prev, favoritos: [] }));
      }
    } catch (err) {
      console.error('Error al vaciar favoritos:', err);
      mostrarAlerta('Error al vaciar favoritos: ' + err.message, 'error');
    }
  };

  // Eliminar Cuenta de Usuario permanentemente de Firestore
  const handleEliminarUsuario = async (user) => {
    if (!user) return;
    const nombre = user.nombre ? `${user.nombre} (${user.email})` : user.email;
    const confirmacion = window.confirm(
      `⚠️ ¿ESTÁS COMPLETAMENTE SEGURO de eliminar la cuenta de "${nombre}"?\n\nEsta acción eliminará de forma irreversible el perfil de cliente, su historial, direcciones y datos en Firestore.`
    );
    if (!confirmacion) return;

    try {
      await deleteDoc(doc(db, 'usuarios', user.id));
      mostrarAlerta(`Cuenta de ${user.nombre || user.email} eliminada permanentemente.`);
      if (usuarioEditar && usuarioEditar.id === user.id) setUsuarioEditar(null);
      if (usuarioVer && usuarioVer.id === user.id) setUsuarioVer(null);
    } catch (err) {
      console.error('Error al eliminar usuario:', err);
      mostrarAlerta('Error al eliminar usuario: ' + err.message, 'error');
    }
  };

  // Filtrado y búsqueda
  const usuariosFiltrados = useMemo(() => {
    return usuarios.filter((user) => {
      // Filtro de categoría
      if (filtro === 'WHATSAPP' && !user.whatsapp) return false;
      if (filtro === 'RUT' && !user.rut) return false;
      if (filtro === 'FAVORITOS' && (!user.favoritos || user.favoritos.length === 0)) return false;
      if (filtro === 'CARRITO' && (!user.carrito || user.carrito.length === 0)) return false;

      // Filtro de texto de búsqueda
      if (!busqueda.trim()) return true;
      const q = busqueda.toLowerCase().trim();
      const matchNombre = (user.nombre || '').toLowerCase().includes(q);
      const matchApellido = (user.apellido || '').toLowerCase().includes(q);
      const matchApodo = (user.apodo || '').toLowerCase().includes(q);
      const matchEmail = (user.email || '').toLowerCase().includes(q);
      const matchEmailRec = (user.emailRecuperacion || '').toLowerCase().includes(q);
      const matchWhatsapp = (user.whatsapp || '').includes(q);
      const matchRut = (user.rut || '').toLowerCase().includes(q);
      const matchId = (user.id || '').toLowerCase().includes(q);

      return matchNombre || matchApellido || matchApodo || matchEmail || matchEmailRec || matchWhatsapp || matchRut || matchId;
    });
  }, [usuarios, busqueda, filtro]);

  // Métricas rápidas
  const totalUsuarios = usuarios.length;
  const conWhatsapp = usuarios.filter((u) => u.whatsapp).length;
  const conRut = usuarios.filter((u) => u.rut).length;
  const conFavoritos = usuarios.filter((u) => u.favoritos && u.favoritos.length > 0).length;

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      {/* ── Encabezado Principal ── */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-2 border-b border-outline-variant/15 dark:border-white/10">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="material-symbols-outlined text-2xl text-primary dark:text-[#e2bd6c]">
              manage_accounts
            </span>
            <h1 className="font-headline font-black text-2xl tracking-tight text-on-surface dark:text-white">
              Gestión de Usuarios Catálogo
            </h1>
            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-widest bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20">
              Dev / SuperAdmin
            </span>
          </div>
          <p className="text-xs text-on-surface-variant dark:text-gray-400">
            Control maestro de clientes registrados en el catálogo online. Modifica datos, resuelve problemas y brinda soporte directo.
          </p>
        </div>

        {/* Indicador de Programador Activo */}
        <div className="flex items-center gap-2 px-3 py-1.5 rounded-2xl bg-surface-container dark:bg-white/5 border border-outline-variant/20 dark:border-white/10 self-start md:self-auto">
          <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
          <span className="text-[11px] font-bold text-gray-500 dark:text-gray-300">
            {currentUser?.email}
          </span>
        </div>
      </div>

      {/* ── Alerta Flotante ── */}
      {alerta && (
        <div className={`p-4 rounded-2xl text-xs font-bold flex items-center justify-between animate-in slide-in-from-top-2 duration-200 ${
          alerta.tipo === 'success' 
            ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-300 border border-emerald-500/30'
            : alerta.tipo === 'info'
            ? 'bg-blue-500/15 text-blue-600 dark:text-blue-300 border border-blue-500/30'
            : 'bg-red-500/15 text-red-600 dark:text-red-300 border border-red-500/30'
        }`}>
          <div className="flex items-center gap-2">
            <span className="material-symbols-outlined text-lg">
              {alerta.tipo === 'success' ? 'check_circle' : alerta.tipo === 'info' ? 'info' : 'error'}
            </span>
            <span>{alerta.mensaje}</span>
          </div>
          <button onClick={() => setAlerta(null)} className="text-gray-400 hover:text-white">✕</button>
        </div>
      )}

      {/* ── Tarjetas de Métricas Rápidas (KPIs) ── */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3.5">
        <div className="p-4 rounded-3xl bg-surface-container dark:bg-[#181818] border border-outline-variant/20 dark:border-white/10 shadow-xs">
          <div className="flex items-center justify-between text-outline dark:text-gray-400 mb-1">
            <span className="text-[11px] font-bold uppercase tracking-wider">Total Clientes</span>
            <span className="material-symbols-outlined text-xl text-primary dark:text-[#e2bd6c]">groups</span>
          </div>
          <p className="font-headline font-black text-2xl text-on-surface dark:text-white">{totalUsuarios}</p>
          <span className="text-[10px] text-gray-400">Registrados en la plataforma</span>
        </div>

        <div className="p-4 rounded-3xl bg-surface-container dark:bg-[#181818] border border-outline-variant/20 dark:border-white/10 shadow-xs">
          <div className="flex items-center justify-between text-outline dark:text-gray-400 mb-1">
            <span className="text-[11px] font-bold uppercase tracking-wider">Con WhatsApp</span>
            <span className="material-symbols-outlined text-xl text-[#25D366]">chat</span>
          </div>
          <p className="font-headline font-black text-2xl text-on-surface dark:text-white">{conWhatsapp}</p>
          <span className="text-[10px] text-gray-400">Teléfono registrado para pedidos</span>
        </div>

        <div className="p-4 rounded-3xl bg-surface-container dark:bg-[#181818] border border-outline-variant/20 dark:border-white/10 shadow-xs">
          <div className="flex items-center justify-between text-outline dark:text-gray-400 mb-1">
            <span className="text-[11px] font-bold uppercase tracking-wider">Con RUT</span>
            <span className="material-symbols-outlined text-xl text-blue-500">badge</span>
          </div>
          <p className="font-headline font-black text-2xl text-on-surface dark:text-white">{conRut}</p>
          <span className="text-[10px] text-gray-400">Identificación chilena asignada</span>
        </div>

        <div className="p-4 rounded-3xl bg-surface-container dark:bg-[#181818] border border-outline-variant/20 dark:border-white/10 shadow-xs">
          <div className="flex items-center justify-between text-outline dark:text-gray-400 mb-1">
            <span className="text-[11px] font-bold uppercase tracking-wider">Con Favoritos</span>
            <span className="material-symbols-outlined text-xl text-rose-500">favorite</span>
          </div>
          <p className="font-headline font-black text-2xl text-on-surface dark:text-white">{conFavoritos}</p>
          <span className="text-[10px] text-gray-400">Joyas guardadas en wishlist</span>
        </div>
      </div>

      {/* ── Buscador y Filtros ── */}
      <div className="p-4 rounded-3xl bg-surface-container dark:bg-[#181818] border border-outline-variant/20 dark:border-white/10 space-y-3">
        <div className="flex flex-col md:flex-row gap-3">
          <div className="relative flex-1">
            <span className="material-symbols-outlined absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400 text-lg">
              search
            </span>
            <input
              type="text"
              value={busqueda}
              onChange={(e) => setBusqueda(e.target.value)}
              placeholder="Buscar por nombre, email, teléfono, RUT o UID..."
              className="w-full pl-10 pr-4 py-2.5 rounded-2xl bg-background dark:bg-black/40 border border-outline-variant/30 dark:border-white/10 text-xs font-bold outline-none focus:border-primary dark:focus:border-[#e2bd6c] transition-all"
            />
            {busqueda && (
              <button
                onClick={() => setBusqueda('')}
                className="absolute right-3.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-white text-xs"
              >
                ✕
              </button>
            )}
          </div>
        </div>

        {/* Píldoras de Filtro Rápido */}
        <div className="flex flex-wrap gap-2 pt-1 border-t border-outline-variant/10 dark:border-white/5">
          {[
            { id: 'TODOS', label: 'Todos los Usuarios', count: totalUsuarios },
            { id: 'WHATSAPP', label: 'Con WhatsApp', count: conWhatsapp },
            { id: 'RUT', label: 'Con RUT', count: conRut },
            { id: 'FAVORITOS', label: 'Con Favoritos', count: conFavoritos },
            { id: 'CARRITO', label: 'Con Carrito Activo', count: usuarios.filter(u => u.carrito?.length > 0).length }
          ].map((item) => (
            <button
              key={item.id}
              onClick={() => setFiltro(item.id)}
              className={`px-3 py-1.5 rounded-xl text-[11px] font-bold transition-all flex items-center gap-1.5 ${
                filtro === item.id
                  ? 'bg-primary text-white dark:bg-[#e2bd6c] dark:text-black shadow-sm font-black'
                  : 'bg-background/80 dark:bg-white/5 text-gray-500 dark:text-gray-400 hover:bg-white/10'
              }`}
            >
              <span>{item.label}</span>
              <span className={`px-1.5 py-0.2 rounded-full text-[9px] ${
                filtro === item.id 
                  ? 'bg-black/20 text-current' 
                  : 'bg-black/10 dark:bg-white/10 text-gray-400'
              }`}>
                {item.count}
              </span>
            </button>
          ))}
        </div>
      </div>

      {/* ── Listado de Usuarios ── */}
      {loading ? (
        <div className="text-center py-16 text-gray-400">
          <span className="material-symbols-outlined text-4xl animate-spin mb-2 text-primary dark:text-[#e2bd6c]">
            progress_activity
          </span>
          <p className="text-xs font-bold uppercase tracking-wider">Cargando base de datos de usuarios...</p>
        </div>
      ) : usuariosFiltrados.length === 0 ? (
        <div className="text-center py-16 rounded-3xl bg-surface-container dark:bg-[#181818] border border-outline-variant/20 dark:border-white/10 text-gray-400">
          <span className="material-symbols-outlined text-4xl mb-2 opacity-50">person_off</span>
          <p className="text-sm font-bold">No se encontraron usuarios</p>
          <p className="text-xs mt-1">Prueba cambiando el término de búsqueda o el filtro seleccionado.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {usuariosFiltrados.map((user) => {
            const nombreMostrar = [user.nombre, user.apellido].filter(Boolean).join(' ') || user.apodo || 'Sin Nombre';
            const inicial = (user.nombre || user.email || 'U').charAt(0).toUpperCase();
            const rutFormateado = user.rut ? formatearRutChileno(user.rut) : null;
            const esRutValido = user.rut ? validarRutChileno(user.rut) : false;

            return (
              <div
                key={user.id}
                className="p-5 rounded-3xl bg-surface-container dark:bg-[#181818] border border-outline-variant/20 dark:border-white/10 shadow-xs hover:border-primary/40 dark:hover:border-[#e2bd6c]/40 transition-all flex flex-col justify-between group"
              >
                <div>
                  {/* Encabezado Tarjeta */}
                  <div className="flex items-start justify-between gap-3 mb-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-11 h-11 rounded-2xl bg-primary/10 dark:bg-[#e2bd6c]/15 text-primary dark:text-[#e2bd6c] font-black text-lg flex items-center justify-center shrink-0 border border-primary/20 dark:border-[#e2bd6c]/20">
                        {inicial}
                      </div>
                      <div className="min-w-0">
                        <h3 className="font-headline font-bold text-sm text-on-surface dark:text-white truncate">
                          {nombreMostrar}
                        </h3>
                        {user.apodo && (
                          <span className="text-[10px] font-bold text-[#e2bd6c] block truncate">
                            &quot;{user.apodo}&quot;
                          </span>
                        )}
                        <p className="text-[11px] text-gray-400 truncate mt-0.5">
                          {user.email || 'Sin correo asociado'}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      {user.emailVerified ? (
                        <span className="material-symbols-outlined text-emerald-500 text-base" title="Email Verificado">
                          verified
                        </span>
                      ) : (
                        <span className="material-symbols-outlined text-amber-500/70 text-base" title="Email No Verificado">
                          pending
                        </span>
                      )}
                      <button
                        type="button"
                        onClick={() => handleEliminarUsuario(user)}
                        className="w-7 h-7 rounded-lg flex items-center justify-center text-gray-400 hover:text-red-500 hover:bg-red-500/10 transition-colors cursor-pointer"
                        title="Eliminar usuario permanentemente"
                      >
                        <span className="material-symbols-outlined text-base">delete</span>
                      </button>
                    </div>
                  </div>

                  {/* Datos Clave */}
                  <div className="space-y-1.5 py-3 border-y border-outline-variant/10 dark:border-white/5 text-xs">
                    {/* Teléfono / WhatsApp */}
                    <div className="flex items-center justify-between">
                      <span className="text-gray-400 flex items-center gap-1.5">
                        <span className="material-symbols-outlined text-[15px] text-[#25D366]">chat</span>
                        WhatsApp:
                      </span>
                      {user.whatsapp ? (
                        <a
                          href={`https://wa.me/${user.whatsapp.replace(/\D/g, '')}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="font-mono font-bold text-emerald-500 hover:underline flex items-center gap-1"
                          title="Abrir chat de WhatsApp"
                        >
                          <span>{user.whatsapp}</span>
                          <span className="material-symbols-outlined text-[13px]">open_in_new</span>
                        </a>
                      ) : (
                        <span className="text-gray-500 italic">No registrado</span>
                      )}
                    </div>

                    {/* RUT */}
                    <div className="flex items-center justify-between">
                      <span className="text-gray-400 flex items-center gap-1.5">
                        <span className="material-symbols-outlined text-[15px] text-blue-400">badge</span>
                        RUT:
                      </span>
                      {rutFormateado ? (
                        <span className="font-mono font-bold text-gray-300 flex items-center gap-1">
                          <span>{rutFormateado}</span>
                          {esRutValido ? (
                            <span className="text-emerald-500 text-[10px]" title="Dígito verificador válido">✓</span>
                          ) : (
                            <span className="text-amber-500 text-[10px]" title="Dígito verificador no válido">⚠️</span>
                          )}
                        </span>
                      ) : (
                        <span className="text-gray-500 italic">No registrado</span>
                      )}
                    </div>

                    {/* Cumpleaños */}
                    {user.fechaNacimiento && (
                      <div className="flex items-center justify-between">
                        <span className="text-gray-400 flex items-center gap-1.5">
                          <span className="material-symbols-outlined text-[15px] text-purple-400">cake</span>
                          Cumpleaños:
                        </span>
                        <span className="font-bold text-gray-300">
                          {user.fechaNacimiento}
                        </span>
                      </div>
                    )}

                    {/* Email Alternativo */}
                    {user.emailRecuperacion && (
                      <div className="flex items-center justify-between">
                        <span className="text-gray-400 flex items-center gap-1.5">
                          <span className="material-symbols-outlined text-[15px] text-amber-400">mark_email_read</span>
                          Respaldo:
                        </span>
                        <span className="font-bold text-gray-300 truncate max-w-[140px]" title={user.emailRecuperacion}>
                          {user.emailRecuperacion}
                        </span>
                      </div>
                    )}
                  </div>

                  {/* Resumen de Actividad con vaciado rápido */}
                  <div className="flex items-center gap-2 mt-3 text-[10px] font-bold">
                    <div className="flex items-center bg-rose-500/10 rounded-lg overflow-hidden border border-rose-500/20">
                      <span className="px-2 py-1 text-rose-400 flex items-center gap-1">
                        <span className="material-symbols-outlined text-[12px]">favorite</span>
                        {user.favoritos?.length || 0} favs
                      </span>
                      {user.favoritos && user.favoritos.length > 0 && (
                        <button
                          type="button"
                          onClick={() => handleVaciarFavoritos(user)}
                          className="px-1.5 py-1 text-rose-400 hover:bg-rose-500/25 hover:text-rose-200 transition-colors border-l border-rose-500/20 cursor-pointer"
                          title="Vaciar favoritos de este cliente"
                        >
                          <span className="material-symbols-outlined text-[11px]">close</span>
                        </button>
                      )}
                    </div>

                    <div className="flex items-center bg-primary/10 dark:bg-[#e2bd6c]/10 rounded-lg overflow-hidden border border-primary/20 dark:border-[#e2bd6c]/20">
                      <span className="px-2 py-1 text-primary dark:text-[#e2bd6c] flex items-center gap-1">
                        <span className="material-symbols-outlined text-[12px]">shopping_bag</span>
                        {user.carrito?.length || 0} en bolsa
                      </span>
                      {user.carrito && user.carrito.length > 0 && (
                        <button
                          type="button"
                          onClick={() => handleVaciarCarrito(user)}
                          className="px-1.5 py-1 text-primary dark:text-[#e2bd6c] hover:bg-primary/20 hover:text-white transition-colors border-l border-primary/20 dark:border-[#e2bd6c]/20 cursor-pointer"
                          title="Vaciar bolsa de compras de este cliente"
                        >
                          <span className="material-symbols-outlined text-[11px]">close</span>
                        </button>
                      )}
                    </div>

                    <span className="px-2 py-1 rounded-lg bg-white/5 text-gray-400 flex items-center gap-1 border border-white/5">
                      <span className="material-symbols-outlined text-[12px]">home_pin</span>
                      {user.direcciones?.length || 0} dirs
                    </span>
                  </div>
                </div>

                {/* Botones de Acción */}
                <div className="flex gap-2 mt-4 pt-3 border-t border-outline-variant/10 dark:border-white/5">
                  <button
                    type="button"
                    onClick={() => setUsuarioVer(user)}
                    className="flex-1 py-2 rounded-xl text-xs font-bold bg-background dark:bg-white/5 hover:bg-white/10 text-gray-300 flex items-center justify-center gap-1.5 transition-all cursor-pointer"
                  >
                    <span className="material-symbols-outlined text-sm">visibility</span>
                    <span>Ver</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleAbrirEditar(user)}
                    className="flex-1 py-2 rounded-xl text-xs font-bold bg-primary text-white dark:bg-[#e2bd6c] dark:text-black hover:opacity-90 flex items-center justify-center gap-1.5 transition-all cursor-pointer shadow-sm"
                  >
                    <span className="material-symbols-outlined text-sm">edit</span>
                    <span>Modificar</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* ── MODAL EDITAR USUARIO (PROGRAMADOR) ── */}
      {usuarioEditar && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="w-full max-w-lg rounded-3xl bg-surface-container dark:bg-[#1a1a1a] border border-outline-variant/20 dark:border-white/10 shadow-2xl p-6 overflow-y-auto max-h-[90vh] custom-scrollbar">
            <div className="flex items-center justify-between pb-3 border-b border-outline-variant/15 dark:border-white/10 mb-4">
              <div className="flex items-center gap-2">
                <span className="material-symbols-outlined text-primary dark:text-[#e2bd6c]">edit_note</span>
                <h3 className="font-headline font-bold text-lg text-on-surface dark:text-white">
                  Editar Usuario ({usuarioEditar.id.slice(0, 8)}...)
                </h3>
              </div>
              <button
                onClick={() => setUsuarioEditar(null)}
                className="w-8 h-8 rounded-full flex items-center justify-center text-gray-400 hover:text-white hover:bg-white/10 cursor-pointer"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleGuardarUsuario} className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-gray-400 mb-1">
                    Nombres
                  </label>
                  <input
                    type="text"
                    value={form.nombre}
                    onChange={(e) => setForm({ ...form, nombre: e.target.value })}
                    placeholder="Ej. Yamir"
                    className="w-full px-3 py-2 rounded-xl bg-background dark:bg-black/40 border border-outline-variant/30 dark:border-white/10 text-xs font-bold outline-none focus:border-primary dark:focus:border-[#e2bd6c]"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-gray-400 mb-1">
                    Apellidos
                  </label>
                  <input
                    type="text"
                    value={form.apellido}
                    onChange={(e) => setForm({ ...form, apellido: e.target.value })}
                    placeholder="Ej. Pincheira"
                    className="w-full px-3 py-2 rounded-xl bg-background dark:bg-black/40 border border-outline-variant/30 dark:border-white/10 text-xs font-bold outline-none focus:border-primary dark:focus:border-[#e2bd6c]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-gray-400 mb-1">
                    Apodo (&quot;¿Cómo le decimos?&quot;)
                  </label>
                  <input
                    type="text"
                    value={form.apodo}
                    onChange={(e) => setForm({ ...form, apodo: e.target.value })}
                    placeholder="Ej. Yami"
                    className="w-full px-3 py-2 rounded-xl bg-background dark:bg-black/40 border border-outline-variant/30 dark:border-white/10 text-xs font-bold outline-none focus:border-primary dark:focus:border-[#e2bd6c]"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-gray-400 mb-1">
                    WhatsApp (Internacional)
                  </label>
                  <input
                    type="text"
                    value={form.whatsapp}
                    onChange={(e) => setForm({ ...form, whatsapp: e.target.value })}
                    placeholder="Ej. +56921648127"
                    className="w-full px-3 py-2 rounded-xl bg-background dark:bg-black/40 border border-outline-variant/30 dark:border-white/10 text-xs font-bold outline-none focus:border-primary dark:focus:border-[#e2bd6c]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider text-gray-400 mb-1">
                  RUT Chileno
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={form.rut}
                    onChange={(e) => setForm({ ...form, rut: e.target.value })}
                    placeholder="Ej. 19.124.803-1"
                    className="flex-1 px-3 py-2 rounded-xl bg-background dark:bg-black/40 border border-outline-variant/30 dark:border-white/10 text-xs font-mono font-bold outline-none focus:border-primary dark:focus:border-[#e2bd6c]"
                  />
                  <button
                    type="button"
                    onClick={() => setForm({ ...form, rut: formatearRutChileno(form.rut) })}
                    className="px-3 py-2 rounded-xl text-[11px] font-bold bg-white/5 hover:bg-white/10 text-gray-300"
                    title="Formatear RUT"
                  >
                    Formatear
                  </button>
                  <button
                    type="button"
                    onClick={() => setForm({ ...form, rut: '' })}
                    className="px-3 py-2 rounded-xl text-[11px] font-bold bg-red-500/10 hover:bg-red-500/20 text-red-400"
                    title="Borrar o resetear candado"
                  >
                    Limpiar
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-gray-400 mb-1">
                    Fecha de Cumpleaños
                  </label>
                  <input
                    type="date"
                    value={form.fechaNacimiento}
                    onChange={(e) => setForm({ ...form, fechaNacimiento: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl bg-background dark:bg-black/40 border border-outline-variant/30 dark:border-white/10 text-xs font-bold outline-none focus:border-primary dark:focus:border-[#e2bd6c]"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-gray-400 mb-1">
                    Email de Respaldo
                  </label>
                  <input
                    type="email"
                    value={form.emailRecuperacion}
                    onChange={(e) => setForm({ ...form, emailRecuperacion: e.target.value })}
                    placeholder="correo@ejemplo.com"
                    className="w-full px-3 py-2 rounded-xl bg-background dark:bg-black/40 border border-outline-variant/30 dark:border-white/10 text-xs font-bold outline-none focus:border-primary dark:focus:border-[#e2bd6c]"
                  />
                </div>
              </div>

              {/* Checkbox de Verificación */}
              <label className="flex items-center gap-2 p-3 rounded-xl bg-background dark:bg-black/30 border border-outline-variant/20 dark:border-white/5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.emailVerified}
                  onChange={(e) => setForm({ ...form, emailVerified: e.target.checked })}
                  className="rounded text-primary focus:ring-primary w-4 h-4 cursor-pointer"
                />
                <span className="text-xs font-bold text-gray-300">
                  Marcar como Correo Verificado
                </span>
              </label>

              {/* Zona de Gestión Avanzada / Acciones Críticas */}
              <div className="p-4 rounded-2xl bg-red-500/5 dark:bg-red-950/20 border border-red-500/20 space-y-3">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold uppercase tracking-wider text-red-500 dark:text-red-400 flex items-center gap-1.5">
                    <span className="material-symbols-outlined text-base">warning</span>
                    Acciones de Gestión Inmediata
                  </span>
                  <span className="text-[10px] text-gray-400">Impacto en tiempo real</span>
                </div>

                <div className="grid grid-cols-2 gap-2 text-xs">
                  <button
                    type="button"
                    onClick={() => handleVaciarCarrito(usuarioEditar)}
                    disabled={!usuarioEditar.carrito || usuarioEditar.carrito.length === 0}
                    className={`py-2 px-3 rounded-xl font-bold flex items-center justify-center gap-1.5 transition-all border ${
                      usuarioEditar.carrito && usuarioEditar.carrito.length > 0
                        ? 'bg-amber-500/10 text-amber-500 border-amber-500/30 hover:bg-amber-500/20 cursor-pointer'
                        : 'bg-white/5 text-gray-500 border-white/5 cursor-not-allowed opacity-50'
                    }`}
                  >
                    <span className="material-symbols-outlined text-sm">remove_shopping_cart</span>
                    <span>Vaciar Bolsa ({usuarioEditar.carrito?.length || 0})</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleVaciarFavoritos(usuarioEditar)}
                    disabled={!usuarioEditar.favoritos || usuarioEditar.favoritos.length === 0}
                    className={`py-2 px-3 rounded-xl font-bold flex items-center justify-center gap-1.5 transition-all border ${
                      usuarioEditar.favoritos && usuarioEditar.favoritos.length > 0
                        ? 'bg-rose-500/10 text-rose-400 border-rose-500/30 hover:bg-rose-500/20 cursor-pointer'
                        : 'bg-white/5 text-gray-500 border-white/5 cursor-not-allowed opacity-50'
                    }`}
                  >
                    <span className="material-symbols-outlined text-sm">heart_broken</span>
                    <span>Vaciar Favoritos ({usuarioEditar.favoritos?.length || 0})</span>
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => handleEliminarUsuario(usuarioEditar)}
                  className="w-full py-2 px-3 rounded-xl font-bold text-xs bg-red-500/15 hover:bg-red-500/25 text-red-400 border border-red-500/30 flex items-center justify-center gap-2 transition-all cursor-pointer"
                >
                  <span className="material-symbols-outlined text-sm">delete_forever</span>
                  <span>Eliminar Cuenta Definitivamente</span>
                </button>
              </div>

              {/* Botones del Modal */}
              <div className="flex gap-3 pt-3 border-t border-outline-variant/10 dark:border-white/10">
                <button
                  type="button"
                  onClick={() => setUsuarioEditar(null)}
                  className="flex-1 py-2.5 rounded-xl text-xs font-bold bg-white/5 hover:bg-white/10 text-gray-300"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={guardando}
                  className="flex-1 py-2.5 rounded-xl text-xs font-bold bg-primary text-white dark:bg-[#e2bd6c] dark:text-black hover:opacity-90 shadow-md font-black flex items-center justify-center gap-2"
                >
                  {guardando ? (
                    <>
                      <span className="material-symbols-outlined text-sm animate-spin">progress_activity</span>
                      <span>Guardando...</span>
                    </>
                  ) : (
                    <>
                      <span className="material-symbols-outlined text-sm">save</span>
                      <span>Guardar Cambios</span>
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ── MODAL VER DETALLE USUARIO ── */}
      {usuarioVer && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="w-full max-w-lg rounded-3xl bg-surface-container dark:bg-[#1a1a1a] border border-outline-variant/20 dark:border-white/10 shadow-2xl p-6 overflow-y-auto max-h-[90vh] custom-scrollbar">
            <div className="flex items-center justify-between pb-3 border-b border-outline-variant/15 dark:border-white/10 mb-4">
              <div className="flex items-center gap-2">
                <span className="material-symbols-outlined text-primary dark:text-[#e2bd6c]">account_circle</span>
                <h3 className="font-headline font-bold text-lg text-on-surface dark:text-white">
                  Ficha de Cliente
                </h3>
              </div>
              <button
                onClick={() => setUsuarioVer(null)}
                className="w-8 h-8 rounded-full flex items-center justify-center text-gray-400 hover:text-white hover:bg-white/10 cursor-pointer"
              >
                ✕
              </button>
            </div>

            <div className="space-y-4 text-xs">
              {/* Info básica */}
              <div className="p-4 rounded-2xl bg-background dark:bg-black/30 border border-outline-variant/20 dark:border-white/5 space-y-2">
                <p><strong>UID:</strong> <span className="font-mono text-gray-400">{usuarioVer.id}</span></p>
                <p><strong>Nombre Oficial:</strong> {usuarioVer.nombre || '—'} {usuarioVer.apellido || ''}</p>
                <p><strong>Apodo:</strong> {usuarioVer.apodo || '—'}</p>
                <p><strong>Email Principal:</strong> {usuarioVer.email || '—'}</p>
                <p><strong>Email Respaldo:</strong> {usuarioVer.emailRecuperacion || '—'}</p>
                <p><strong>WhatsApp:</strong> {usuarioVer.whatsapp || '—'}</p>
                <p><strong>RUT:</strong> {usuarioVer.rut ? formatearRutChileno(usuarioVer.rut) : '—'}</p>
                <p><strong>Cumpleaños:</strong> {usuarioVer.fechaNacimiento || '—'}</p>
              </div>

              {/* Favoritos guardados */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <h4 className="font-bold text-sm flex items-center gap-1.5 text-rose-500">
                    <span className="material-symbols-outlined text-base">favorite</span>
                    Favoritos ({usuarioVer.favoritos?.length || 0})
                  </h4>
                  {usuarioVer.favoritos && usuarioVer.favoritos.length > 0 && (
                    <button
                      type="button"
                      onClick={() => handleVaciarFavoritos(usuarioVer)}
                      className="text-[11px] font-bold text-rose-400 hover:text-rose-300 bg-rose-500/10 hover:bg-rose-500/20 px-2.5 py-1 rounded-lg border border-rose-500/20 flex items-center gap-1 transition-all cursor-pointer"
                    >
                      <span className="material-symbols-outlined text-[13px]">heart_broken</span>
                      <span>Vaciar Favoritos</span>
                    </button>
                  )}
                </div>
                {usuarioVer.favoritos && usuarioVer.favoritos.length > 0 ? (
                  <div className="flex flex-wrap gap-1.5">
                    {usuarioVer.favoritos.map((favId) => (
                      <span key={favId} className="px-2 py-1 rounded-lg bg-rose-500/10 text-rose-400 font-mono text-[10px]">
                        {favId}
                      </span>
                    ))}
                  </div>
                ) : (
                  <p className="text-gray-500 italic">No tiene favoritos guardados.</p>
                )}
              </div>

              {/* Carrito actual */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <h4 className="font-bold text-sm flex items-center gap-1.5 text-primary dark:text-[#e2bd6c]">
                    <span className="material-symbols-outlined text-base">shopping_cart</span>
                    Bolsa de Compras ({usuarioVer.carrito?.length || 0})
                  </h4>
                  {usuarioVer.carrito && usuarioVer.carrito.length > 0 && (
                    <button
                      type="button"
                      onClick={() => handleVaciarCarrito(usuarioVer)}
                      className="text-[11px] font-bold text-amber-400 hover:text-amber-300 bg-amber-500/10 hover:bg-amber-500/20 px-2.5 py-1 rounded-lg border border-amber-500/20 flex items-center gap-1 transition-all cursor-pointer"
                    >
                      <span className="material-symbols-outlined text-[13px]">remove_shopping_cart</span>
                      <span>Vaciar Bolsa</span>
                    </button>
                  )}
                </div>
                {usuarioVer.carrito && usuarioVer.carrito.length > 0 ? (
                  <div className="space-y-1.5 max-h-36 overflow-y-auto">
                    {usuarioVer.carrito.map((item, idx) => (
                      <div key={idx} className="p-2 rounded-xl bg-background dark:bg-black/20 flex items-center justify-between">
                        <span className="font-bold truncate">{item.cantidad}x {item.nombre}</span>
                        <span className="font-mono text-[#e2bd6c] shrink-0">${(item.precio * item.cantidad).toLocaleString('es-CL')}</span>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-gray-500 italic">No tiene productos en la bolsa.</p>
                )}
              </div>

              {/* Direcciones registradas */}
              <div>
                <h4 className="font-bold text-sm mb-2 flex items-center gap-1.5 text-blue-400">
                  <span className="material-symbols-outlined text-base">location_on</span>
                  Direcciones Guardadas ({usuarioVer.direcciones?.length || 0})
                </h4>
                {usuarioVer.direcciones && usuarioVer.direcciones.length > 0 ? (
                  <div className="space-y-2">
                    {usuarioVer.direcciones.map((dir, idx) => (
                      <div key={idx} className="p-2.5 rounded-xl bg-background dark:bg-black/20">
                        <p className="font-bold">{dir.alias || 'Dirección'} {dir.esFavorita ? '⭐' : ''}</p>
                        <p className="text-gray-400">{dir.calle} {dir.numero}, {dir.comuna}</p>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-gray-500 italic">No tiene direcciones registradas.</p>
                )}
              </div>
            </div>

            <div className="mt-5 pt-3 border-t border-outline-variant/10 dark:border-white/10 flex items-center justify-between">
              <button
                type="button"
                onClick={() => handleEliminarUsuario(usuarioVer)}
                className="px-3.5 py-2 rounded-xl text-xs font-bold text-red-400 hover:bg-red-500/10 border border-red-500/20 flex items-center gap-1.5 transition-all cursor-pointer"
              >
                <span className="material-symbols-outlined text-sm">delete_forever</span>
                <span>Eliminar Cuenta</span>
              </button>
              <button
                type="button"
                onClick={() => setUsuarioVer(null)}
                className="px-5 py-2 rounded-xl text-xs font-bold bg-primary text-white dark:bg-[#e2bd6c] dark:text-black cursor-pointer"
              >
                Cerrar
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── Pie de Página ── */}
      <Footer />
    </div>
  );
}
