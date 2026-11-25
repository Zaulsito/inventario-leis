import React, { useState, useEffect } from 'react';
import { db, auth } from '../../config/firebase';
import { collection, query, where, getDocs, limit } from 'firebase/firestore';
import { fetchSignInMethodsForEmail } from 'firebase/auth';

const CODIGOS_PAIS = [
  { codigo: '+56', pais: 'Chile', flag: '🇨🇱' },
  { codigo: '+54', pais: 'Argentina', flag: '🇦🇷' },
  { codigo: '+51', pais: 'Perú', flag: '🇵🇪' },
  { codigo: '+57', pais: 'Colombia', flag: '🇨🇴' },
  { codigo: '+52', pais: 'México', flag: '🇲🇽' },
  { codigo: '+1', pais: 'EE.UU.', flag: '🇺🇸' },
  { codigo: '+34', pais: 'España', flag: '🇪🇸' },
];

export default function AuthModal({
  isOpen,
  onClose,
  isDark,
  authTab,
  setAuthTab,
  authForm,
  setAuthForm,
  handleAuthSubmit,
  isAuthLoading,
  authError,
  setAuthError,
  authSuccess,
  setAuthSuccess,
  forgotEmail,
  setForgotEmail,
  handleSendResetEmailForgot,
  isResetEmailLoading,
  resetEmailError,
  setResetEmailError,
  resetEmailSuccess,
  setResetEmailSuccess,
  isAutoDemo,
  autoDemoStep,
  onOpenLegal
}) {
  // Estados para validación en tiempo real (Pilar 1 - Debounce 3s)
  const [emailStatus, setEmailStatus] = useState(null); // { exists: boolean, message: string } | null
  const [isCheckingEmail, setIsCheckingEmail] = useState(false);

  const [phoneStatus, setPhoneStatus] = useState(null); // { exists: boolean, message: string } | null
  const [isCheckingPhone, setIsCheckingPhone] = useState(false);
  const [codigoPaisReg, setCodigoPaisReg] = useState('+56');
  const [aceptaPrivacidad, setAceptaPrivacidad] = useState(true);

  // Limpiar estados cuando cambia de pestaña o se abre/cierra el modal
  useEffect(() => {
    setEmailStatus(null);
    setIsCheckingEmail(false);
    setPhoneStatus(null);
    setIsCheckingPhone(false);
  }, [authTab, isOpen]);

  // Debounce de 3 segundos para el Correo Electrónico
  useEffect(() => {
    if (authTab !== 'register' || !isOpen) return;

    const email = authForm.email?.trim().toLowerCase() || '';
    if (!email || !email.includes('@') || !email.includes('.') || email.length < 5) {
      setEmailStatus(null);
      setIsCheckingEmail(false);
      return;
    }

    const timer = setTimeout(async () => {
      setIsCheckingEmail(true);
      try {
        let exists = false;
        // 1. Verificar métodos en Firebase Auth
        try {
          const methods = await fetchSignInMethodsForEmail(auth, email);
          if (methods && methods.length > 0) exists = true;
        } catch (e) {
          // Ignorar si la enumeración está protegida por GCP
        }

        // 2. Verificar en Firestore colección 'usuarios'
        if (!exists) {
          try {
            const q = query(
              collection(db, 'usuarios'),
              where('email', '==', email),
              limit(1)
            );
            const snap = await getDocs(q);
            if (!snap.empty) exists = true;
          } catch (e) {
            console.error('Error al consultar email en Firestore:', e);
          }
        }

        if (exists) {
          setEmailStatus({ exists: true, message: 'Este correo ya se encuentra registrado.' });
        } else {
          setEmailStatus({ exists: false, message: 'Correo disponible' });
        }
      } catch (err) {
        console.error('Error verificando email:', err);
      } finally {
        setIsCheckingEmail(false);
      }
    }, 3000);

    return () => clearTimeout(timer);
  }, [authForm.email, authTab, isOpen]);

  // Debounce de 3 segundos para el Teléfono / WhatsApp
  useEffect(() => {
    if (authTab !== 'register' || !isOpen) return;

    const rawWhatsapp = authForm.whatsapp || '';
    const cleanDigits = rawWhatsapp.replace(/\D/g, '');

    if (cleanDigits.length < 8) {
      setPhoneStatus(null);
      setIsCheckingPhone(false);
      return;
    }

    const timer = setTimeout(async () => {
      setIsCheckingPhone(true);
      try {
        const phoneWithout56 = cleanDigits.startsWith('56') && cleanDigits.length > 9 
          ? cleanDigits.slice(2) 
          : cleanDigits;
        const fullWithPlus = `+56${phoneWithout56}`;

        let exists = false;
        try {
          const q1 = query(
            collection(db, 'usuarios'),
            where('whatsapp', '==', fullWithPlus),
            limit(1)
          );
          const snap1 = await getDocs(q1);
          if (!snap1.empty) exists = true;
        } catch (e) {
          console.error('Error al consultar whatsapp en Firestore (q1):', e);
        }

        if (!exists) {
          try {
            const q2 = query(
              collection(db, 'usuarios'),
              where('whatsapp', '==', phoneWithout56),
              limit(1)
            );
            const snap2 = await getDocs(q2);
            if (!snap2.empty) exists = true;
          } catch (e) {
            console.error('Error al consultar whatsapp en Firestore (q2):', e);
          }
        }

        if (exists) {
          setPhoneStatus({ exists: true, message: 'Este número de WhatsApp ya está registrado.' });
        } else {
          setPhoneStatus({ exists: false, message: 'Número disponible' });
        }
      } catch (err) {
        console.error('Error verificando whatsapp:', err);
      } finally {
        setIsCheckingPhone(false);
      }
    }, 3000);

    return () => clearTimeout(timer);
  }, [authForm.whatsapp, authTab, isOpen]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-[150] flex items-center justify-center p-4">
      <div className={`w-full max-w-md rounded-3xl shadow-2xl overflow-hidden relative animate-in zoom-in-95 duration-200 border ${
        isDark ? 'bg-[#1e1e1e] border-white/5' : 'bg-white border-outline-variant/20'
      } ${isAutoDemo && autoDemoStep === 11 ? 'demo-highlight' : ''}`}>
        
        {/* Header del Modal */}
        <div className={`p-6 text-center relative border-b ${isDark ? 'border-white/5' : 'border-outline-variant/10'}`}>
          <h3 className={`font-headline text-2xl font-black italic ${isDark ? 'text-[#e2bd6c]' : 'text-secondary'}`}>
            {authTab === 'login' ? 'Iniciar Sesión' : authTab === 'register' ? 'Crear Cuenta' : 'Recuperar Contraseña'}
          </h3>
          <p className={`text-xs font-bold uppercase tracking-widest mt-2 ${isDark ? 'text-gray-300' : 'text-on-surface-variant'}`}>
            {authTab === 'login' ? 'Bienvenido de vuelta' : authTab === 'register' ? 'Únete a nosotros' : 'Restablece tus credenciales'}
          </p>
          <button 
            type="button"
            onClick={onClose}
            className={`absolute top-4 right-4 w-10 h-10 flex items-center justify-center rounded-full transition-colors ${
              isDark ? 'bg-white/5 text-white hover:bg-white/10' : 'bg-surface-variant/50 text-on-surface hover:bg-surface-variant'
            }`}
          >
            <span className="material-symbols-outlined">close</span>
          </button>
        </div>

        {authTab !== 'forgot' ? (
          <>
            {/* Pestañas */}
            <div className={`flex border-b ${isDark ? 'border-white/5' : 'border-outline-variant/10'}`}>
              <button
                type="button"
                className={`flex-1 py-4 text-sm font-bold uppercase tracking-wider transition-colors ${
                  authTab === 'login' 
                    ? (isDark ? 'text-[#e2bd6c] border-b-2 border-[#e2bd6c]' : 'text-primary border-b-2 border-primary') 
                    : (isDark ? 'text-gray-400 hover:bg-white/5' : 'text-on-surface-variant hover:bg-surface-variant/30')
                }`}
                onClick={() => { setAuthTab('login'); setAuthError(''); setAuthSuccess(''); }}
              >
                Ingresar
              </button>
              <button
                type="button"
                className={`flex-1 py-4 text-sm font-bold uppercase tracking-wider transition-colors ${
                  authTab === 'register' 
                    ? (isDark ? 'text-[#e2bd6c] border-b-2 border-[#e2bd6c]' : 'text-primary border-b-2 border-primary') 
                    : (isDark ? 'text-gray-400 hover:bg-white/5' : 'text-on-surface-variant hover:bg-surface-variant/30')
                }`}
                onClick={() => { setAuthTab('register'); setAuthError(''); setAuthSuccess(''); }}
              >
                Registrarse
              </button>
            </div>

            {/* Formulario de Login/Registro */}
            <form 
              onSubmit={(e) => {
                if (authTab === 'register' && !aceptaPrivacidad) {
                  e.preventDefault();
                  setAuthError('Debes aceptar las Políticas de Privacidad y Términos para crear tu cuenta.');
                  return;
                }
                handleAuthSubmit(e);
              }} 
              className="p-6 space-y-4" 
              autoComplete="off"
            >
              {/* Dummy fields to divert Chrome autofill away from real inputs */}
              <input type="text" name="chrome-username-dummy" style={{ position: 'absolute', left: '-9999px', width: '1px', height: '1px', opacity: 0 }} autoComplete="username" />
              <input type="password" name="chrome-password-dummy" style={{ position: 'absolute', left: '-9999px', width: '1px', height: '1px', opacity: 0 }} autoComplete="new-password" />

              {authTab === 'register' && (
                <div>
                  <label className={`block text-[10px] font-bold uppercase tracking-widest mb-1.5 ml-1 ${isDark ? 'text-gray-400' : 'text-outline'}`}>
                    Nombre Completo
                  </label>
                  <input 
                    type="text" 
                    autoComplete="new-name"
                    value={authForm.nombre}
                    onChange={e => setAuthForm({...authForm, nombre: e.target.value})}
                    required
                    className={`w-full border rounded-xl px-4 py-3 text-sm focus:outline-none font-medium ${
                      isDark ? 'bg-white/5 border-white/10 focus:border-[#e2bd6c] text-white' : 'bg-surface-container border-outline-variant/30 focus:border-primary text-on-surface'
                    }`}
                    placeholder="Ej. Juan Pérez"
                  />
                </div>
              )}
              
              <div>
                <label className={`block text-[10px] font-bold uppercase tracking-widest mb-1.5 ml-1 ${isDark ? 'text-gray-400' : 'text-outline'}`}>
                  Correo Electrónico
                </label>
                <input 
                  type="email" 
                  autoComplete="new-email"
                  value={authForm.email}
                  onChange={e => {
                    setAuthForm({...authForm, email: e.target.value});
                    if (emailStatus) setEmailStatus(null);
                  }}
                  required
                  className={`w-full border rounded-xl px-4 py-3 text-sm focus:outline-none font-medium transition-colors ${
                    isDark ? 'bg-white/5 text-white' : 'bg-surface-container text-on-surface'
                  } ${
                    authTab === 'register' && emailStatus
                      ? (emailStatus.exists 
                          ? 'border-amber-500/70 focus:border-amber-500' 
                          : 'border-emerald-500/70 focus:border-emerald-500')
                      : (isDark ? 'border-white/10 focus:border-[#e2bd6c]' : 'border-outline-variant/30 focus:border-primary')
                  }`}
                  placeholder="tu@correo.com"
                />

                {/* Feedback en tiempo real para Correo en Registro */}
                {authTab === 'register' && (
                  <>
                    {isCheckingEmail && (
                      <div className="flex items-center gap-1.5 text-[11px] text-gray-400 mt-1.5 ml-1 animate-pulse">
                        <span className="w-2.5 h-2.5 border-2 border-gray-400/30 border-t-gray-400 rounded-full animate-spin"></span>
                        <span>Comprobando correo...</span>
                      </div>
                    )}
                    {!isCheckingEmail && emailStatus?.exists && (
                      <div className="flex items-center justify-between mt-1.5 px-2.5 py-1.5 rounded-xl bg-amber-500/10 border border-amber-500/25 text-amber-600 dark:text-amber-400 text-xs font-semibold animate-in fade-in">
                        <span className="flex items-center gap-1.5">
                          <span className="material-symbols-outlined text-[16px] shrink-0">warning</span>
                          <span>{emailStatus.message}</span>
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            setAuthTab('login');
                            setAuthError('');
                            setAuthSuccess('');
                          }}
                          className="underline text-[11px] font-bold hover:opacity-80 shrink-0 ml-2 cursor-pointer"
                        >
                          Iniciar Sesión
                        </button>
                      </div>
                    )}
                    {!isCheckingEmail && emailStatus && !emailStatus.exists && (
                      <div className="flex items-center gap-1 text-[11px] font-semibold text-emerald-600 dark:text-emerald-400 mt-1.5 ml-1 animate-in fade-in">
                        <span className="material-symbols-outlined text-[15px]">check_circle</span>
                        <span>{emailStatus.message}</span>
                      </div>
                    )}
                  </>
                )}
              </div>

              {authTab === 'register' && (
                <div>
                  <label className={`block text-[10px] font-bold uppercase tracking-widest mb-1.5 ml-1 ${isDark ? 'text-gray-400' : 'text-outline'}`}>
                    Número de WhatsApp
                  </label>
                  <div className="grid grid-cols-12 gap-2">
                    <div className="col-span-4 sm:col-span-3">
                      <select
                        value={codigoPaisReg}
                        onChange={e => setCodigoPaisReg(e.target.value)}
                        className={`w-full border rounded-xl px-2 py-3 text-xs font-bold ${
                          isDark ? 'bg-white/5 border-white/10 text-white' : 'bg-surface-container border-outline-variant/30 text-on-surface'
                        }`}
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
                        autoComplete="new-whatsapp"
                        value={authForm.whatsapp}
                        onChange={e => {
                          setAuthForm({...authForm, whatsapp: e.target.value});
                          if (phoneStatus) setPhoneStatus(null);
                        }}
                        required
                        className={`w-full border rounded-xl px-4 py-3 text-sm focus:outline-none font-medium transition-colors ${
                          isDark ? 'bg-white/5 text-white' : 'bg-surface-container text-on-surface'
                        } ${
                          phoneStatus
                            ? (phoneStatus.exists 
                                ? 'border-amber-500/70 focus:border-amber-500' 
                                : 'border-emerald-500/70 focus:border-emerald-500')
                            : (isDark ? 'border-white/10 focus:border-[#e2bd6c]' : 'border-outline-variant/30 focus:border-primary')
                        }`}
                        placeholder="9 1234 5678"
                      />
                    </div>
                  </div>
                  
                  {/* Feedback en tiempo real para Teléfono en Registro */}
                  {isCheckingPhone && (
                    <div className="flex items-center gap-1.5 text-[11px] text-gray-400 mt-1.5 ml-1 animate-pulse">
                      <span className="w-2.5 h-2.5 border-2 border-gray-400/30 border-t-gray-400 rounded-full animate-spin"></span>
                      <span>Comprobando número...</span>
                    </div>
                  )}
                  {!isCheckingPhone && phoneStatus?.exists && (
                    <div className="flex items-center gap-1.5 mt-1.5 px-2.5 py-1.5 rounded-xl bg-amber-500/10 border border-amber-500/25 text-amber-600 dark:text-amber-400 text-xs font-semibold animate-in fade-in">
                      <span className="material-symbols-outlined text-[16px] shrink-0">warning</span>
                      <span>{phoneStatus.message}</span>
                    </div>
                  )}
                  {!isCheckingPhone && phoneStatus && !phoneStatus.exists && (
                    <div className="flex items-center gap-1 text-[11px] font-semibold text-emerald-600 dark:text-emerald-400 mt-1.5 ml-1 animate-in fade-in">
                      <span className="material-symbols-outlined text-[15px]">check_circle</span>
                      <span>{phoneStatus.message}</span>
                    </div>
                  )}

                  <p className={`text-[10px] mt-1 ml-1 ${isDark ? 'text-gray-400' : 'text-outline'}`}>
                    Se usará para autocompletar tus pedidos.
                  </p>
                </div>
              )}

              <div>
                <label className={`block text-[10px] font-bold uppercase tracking-widest mb-1.5 ml-1 ${isDark ? 'text-gray-400' : 'text-outline'}`}>
                  Contraseña
                </label>
                {/* Decoy credentials for Chrome password manager */}
                <input type="text" name="chrome_username_decoy" style={{ position: 'absolute', left: '-9999px', width: '1px', height: '1px', opacity: 0 }} autoComplete="username" />
                <input type="password" name="chrome_password_decoy" style={{ position: 'absolute', left: '-9999px', width: '1px', height: '1px', opacity: 0 }} autoComplete="current-password" />
                <input 
                  type="password" 
                  autoComplete="new-password"
                  value={authForm.password}
                  onChange={e => setAuthForm({...authForm, password: e.target.value})}
                  required
                  minLength={6}
                  className={`w-full border rounded-xl px-4 py-3 text-sm focus:outline-none font-medium ${
                    isDark ? 'bg-white/5 border-white/10 focus:border-[#e2bd6c] text-white' : 'bg-surface-container border-outline-variant/30 focus:border-primary text-on-surface'
                  }`}
                  placeholder="••••••"
                />
                {authTab === 'login' && (
                  <div className="text-right mt-1.5">
                    <button 
                      type="button"
                      onClick={() => { setAuthTab('forgot'); setAuthError(''); setAuthSuccess(''); setResetEmailSuccess(''); setResetEmailError(''); }}
                      className={`text-[10px] font-extrabold uppercase tracking-wider transition-colors ${
                        isDark ? 'text-gray-400 hover:text-[#e2bd6c]' : 'text-outline hover:text-primary'
                      }`}
                    >
                      ¿Olvidaste tu contraseña?
                    </button>
                  </div>
                )}
              </div>

              {authError && (
                <div className="bg-error/10 text-error px-4 py-3 rounded-xl text-xs font-bold text-center border border-error/20">
                  {authError}
                </div>
              )}

              {authSuccess && (
                <div className="bg-green-500/10 text-green-600 dark:text-green-400 px-4 py-3 rounded-xl text-xs font-bold text-center border border-green-500/20 animate-in fade-in">
                  {authSuccess}
                </div>
              )}

              {/* Casilla obligatoria de Políticas de Privacidad y Términos en Registro */}
              {authTab === 'register' && (
                <div className="pt-1 px-1">
                  <label className="flex items-start gap-2.5 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={aceptaPrivacidad}
                      onChange={(e) => setAceptaPrivacidad(e.target.checked)}
                      className="mt-0.5 rounded border-gray-300 dark:border-white/10 text-primary dark:text-[#e2bd6c] focus:ring-primary w-4 h-4 cursor-pointer"
                    />
                    <span className="text-[11px] text-gray-400 font-medium leading-tight">
                      Acepto las{' '}
                      <button
                        type="button"
                        onClick={(e) => {
                          e.preventDefault();
                          e.stopPropagation();
                          if (onOpenLegal) onOpenLegal('privacidad');
                        }}
                        className={`underline font-bold hover:opacity-80 cursor-pointer ${
                          isDark ? 'text-[#e2bd6c]' : 'text-primary'
                        }`}
                      >
                        Políticas de Privacidad
                      </button>
                      {' '}y los{' '}
                      <button
                        type="button"
                        onClick={(e) => {
                          e.preventDefault();
                          e.stopPropagation();
                          if (onOpenLegal) onOpenLegal('terminos');
                        }}
                        className={`underline font-bold hover:opacity-80 cursor-pointer ${
                          isDark ? 'text-[#e2bd6c]' : 'text-primary'
                        }`}
                      >
                        Términos de Compra
                      </button>
                      {' '}de Leis.
                    </span>
                  </label>
                </div>
              )}

              <div className="pt-2">
                <button 
                  type="submit"
                  disabled={
                    isAuthLoading || 
                    (authTab === 'register' && (
                      !aceptaPrivacidad ||
                      isCheckingEmail || 
                      isCheckingPhone || 
                      emailStatus?.exists || 
                      phoneStatus?.exists
                    ))
                  }
                  title={
                    authTab === 'register' && emailStatus?.exists 
                      ? 'Este correo ya está registrado' 
                      : authTab === 'register' && phoneStatus?.exists 
                        ? 'Este número ya está registrado' 
                        : ''
                  }
                  className={`w-full py-4 rounded-2xl font-bold text-sm uppercase tracking-widest transition-all shadow-md disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center ${
                    isDark ? 'bg-[#e2bd6c] text-black hover:bg-[#e2bd6c]/90' : 'bg-primary text-on-primary hover:bg-primary/90'
                  }`}
                >
                  {isAuthLoading ? (
                    <span className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin"></span>
                  ) : (
                    authTab === 'login' ? 'Iniciar Sesión' : 'Crear Cuenta'
                  )}
                </button>
              </div>

              <div className="text-center pt-2">
                <button 
                  type="button"
                  onClick={onClose}
                  className={`text-xs font-bold uppercase tracking-wider transition-colors ${
                    isDark ? 'text-gray-400 hover:text-[#e2bd6c]' : 'text-outline hover:text-on-surface'
                  }`}
                >
                  Continuar como invitado
                </button>
              </div>
            </form>
          </>
        ) : (
          /* Formulario de Recuperación de Contraseña */
          <form onSubmit={handleSendResetEmailForgot} className="p-6 space-y-4">
            <div className={`p-4 rounded-2xl flex gap-3 items-start ${
              isDark ? 'bg-white/5 border border-white/10' : 'bg-surface-container border border-outline-variant/30'
            }`}>
              <span className={`material-symbols-outlined shrink-0 mt-0.5 ${isDark ? 'text-[#e2bd6c]' : 'text-primary'}`}>mail</span>
              <p className={`text-[10px] leading-relaxed ${isDark ? 'text-gray-300' : 'text-on-surface-variant'}`}>
                Ingresa tu correo electrónico a continuación. Si la cuenta existe, te enviaremos un enlace seguro para restablecer tu contraseña.
              </p>
            </div>

            <div>
              <label className={`block text-[10px] font-bold uppercase tracking-widest mb-1.5 ml-1 ${isDark ? 'text-gray-400' : 'text-outline'}`}>
                Correo Electrónico
              </label>
              <input 
                type="email" 
                value={forgotEmail}
                onChange={e => setForgotEmail(e.target.value)}
                required
                className={`w-full border rounded-xl px-4 py-3 text-sm focus:outline-none font-medium ${
                  isDark ? 'bg-white/5 border-white/10 focus:border-[#e2bd6c] text-white' : 'bg-surface-container border-outline-variant/30 focus:border-primary text-on-surface'
                }`}
                placeholder="tu@correo.com"
              />
            </div>

            {resetEmailError && (
              <div className="bg-error/10 text-error px-4 py-3 rounded-xl text-xs font-bold text-center border border-error/20">
                {resetEmailError}
              </div>
            )}

            {resetEmailSuccess && (
              <div className="bg-green-500/10 text-green-600 dark:text-green-400 px-4 py-3 rounded-xl text-xs font-bold text-center border border-green-500/20 animate-in fade-in">
                {resetEmailSuccess}
              </div>
            )}

            <div className="pt-2 space-y-3">
              <button 
                type="submit"
                disabled={isResetEmailLoading}
                className={`w-full py-4 rounded-2xl font-bold text-sm uppercase tracking-widest transition-all shadow-md disabled:opacity-50 flex items-center justify-center ${
                  isDark ? 'bg-[#e2bd6c] text-black hover:bg-[#e2bd6c]/90' : 'bg-primary text-on-primary hover:bg-primary/90'
                }`}
              >
                {isResetEmailLoading ? (
                  <span className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin"></span>
                ) : (
                  'Enviar Enlace'
                )}
              </button>

              <button 
                type="button"
                onClick={() => { setAuthTab('login'); setAuthError(''); setAuthSuccess(''); setResetEmailSuccess(''); setResetEmailError(''); }}
                className={`w-full py-3 rounded-xl font-bold text-xs uppercase tracking-wider transition-colors border ${
                  isDark ? 'bg-transparent border-white/10 text-white hover:bg-white/5' : 'bg-transparent border-outline-variant text-on-surface hover:bg-surface-variant/30'
                }`}
              >
                Volver a Iniciar Sesión
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
