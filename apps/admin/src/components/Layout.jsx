import { NavLink, Outlet, useNavigate, useLocation, Link } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { useState, useEffect, useRef, useMemo } from 'react'
import { doc, getDoc, setDoc, query, collection, where, getDocs, onSnapshot } from 'firebase/firestore'
import { updatePassword, EmailAuthProvider, reauthenticateWithCredential } from 'firebase/auth'
import { db } from '../config/firebase'
import { APP_VERSION, RELEASE_DATE, LATEST_CHANGES } from '../config/updates'
import JSZip from 'jszip'

const navItems = [
  { to: '/dashboard',  icon: 'dashboard',        label: 'Inicio' },
  { to: '/inventario', icon: 'inventory_2',       label: 'Inventario' },
  { to: '/historial',  icon: 'history',          label: 'Historial' },
  { to: '/pedidos',    icon: 'local_shipping',    label: 'Pedidos' },
  { to: '/registro',   icon: 'receipt_long',      label: 'Registros' },
  { to: '/reportes',   icon: 'analytics',         label: 'Reportes' },
  { type: 'action',    icon: 'person',            label: 'Perfil', action: 'openUserMenu' },
]

function Icon({ name, filled = false, className = '' }) {
  return (
    <span
      className={`material-symbols-outlined transition-all duration-300 ${className}`}
      style={filled ? { fontVariationSettings: "'FILL' 1" } : undefined}
    >
      {name}
    </span>
  )
}

// ── Centro de Usuario (Perfil + Tutorial) ──
function UserCenterModal({ isOpen, onClose, onStartTour, isDark, toggleTheme, initialTab = 0 }) {
  const { currentUser, logout } = useAuth()
  const [activeTab, setActiveTab] = useState(initialTab) // 0: Perfil, 1: Ayuda, 2: Novedades

  useEffect(() => {
    if (isOpen) {
      setActiveTab(initialTab)
    }
  }, [isOpen, initialTab])
  
  // State Perfil
  const [profileData, setProfileData] = useState({ nombre: '', username: '', telefono: '' })
  const [passwordData, setPasswordData] = useState({ newPassword: '', confirmPassword: '' })
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState('')
  const [originalUsername, setOriginalUsername] = useState('')

  // Backup & Auth Verification states
  const [showAuthModal, setShowAuthModal] = useState(false)
  const [authModalAction, setAuthModalAction] = useState('download') // 'download' | 'restore'
  const [verifyPasswordInput, setVerifyPasswordInput] = useState('')
  const [isVerifying, setIsVerifying] = useState(false)
  const [verifyError, setVerifyError] = useState('')
  const [fileToRestore, setFileToRestore] = useState(null)
  const [photosProgress, setPhotosProgress] = useState(null) // null | { current, total, text }

  const handleExecuteBackup = async () => {
    if (!verifyPasswordInput) {
      setVerifyError('Ingresa tu contraseña para continuar.')
      return
    }
    setIsVerifying(true)
    setVerifyError('')

    try {
      const credential = EmailAuthProvider.credential(currentUser.email, verifyPasswordInput)
      await reauthenticateWithCredential(currentUser, credential)

      const collectionsToBackup = ['productos', 'movimientos', 'pedidos', 'usuarios', 'mermas', 'configuracion']
      const backupData = {
        version: '1.0',
        appName: 'Leis Inventario & POS',
        exportedAt: new Date().toISOString(),
        exportedBy: currentUser.email,
        collections: {}
      }

      for (const colName of collectionsToBackup) {
        try {
          const snap = await getDocs(collection(db, colName))
          backupData.collections[colName] = snap.docs.map(d => ({
            id: d.id,
            ...d.data()
          }))
        } catch (e) {
          console.warn(`No se pudo leer la colección ${colName}:`, e)
        }
      }

      const jsonString = JSON.stringify(backupData, null, 2)
      const blob = new Blob([jsonString], { type: 'application/json' })
      const url = URL.createObjectURL(blob)
      const dateStr = new Date().toISOString().split('T')[0]

      const link = document.createElement('a')
      link.href = url
      link.download = `backup_leis_database_${dateStr}.json`
      document.body.appendChild(link)
      link.click()
      document.body.removeChild(link)
      URL.revokeObjectURL(url)

      setShowAuthModal(false)
      setVerifyPasswordInput('')
      setMessage('✅ Copia de seguridad generada y descargada exitosamente.')
      setTimeout(() => setMessage(''), 4000)
    } catch (err) {
      console.error("Error al autenticar/exportar backup:", err)
      setVerifyError('Contraseña incorrecta. Acceso denegado.')
    } finally {
      setIsVerifying(false)
    }
  }

  const handleExecuteRestore = async () => {
    if (!verifyPasswordInput) {
      setVerifyError('Ingresa tu contraseña para continuar.')
      return
    }
    if (!fileToRestore) {
      setVerifyError('Selecciona un archivo .json válido.')
      return
    }
    setIsVerifying(true)
    setVerifyError('')

    try {
      const credential = EmailAuthProvider.credential(currentUser.email, verifyPasswordInput)
      await reauthenticateWithCredential(currentUser, credential)

      const fileContent = await fileToRestore.text()
      const parsedBackup = JSON.parse(fileContent)

      if (!parsedBackup || !parsedBackup.collections) {
        throw new Error('El archivo no tiene un formato válido de respaldo.')
      }

      if (!window.confirm("⚠️ ADVERTENCIA DE SEGURIDAD:\n\nSe actualizarán los registros en la base de datos con los datos del respaldo.\n¿Estás completamente seguro de restaurar los datos?")) {
        setIsVerifying(false)
        return
      }

      for (const [colName, docs] of Object.entries(parsedBackup.collections)) {
        if (!Array.isArray(docs)) continue
        for (const docData of docs) {
          const { id, ...data } = docData
          if (id) {
            await setDoc(doc(db, colName, id), data, { merge: true })
          }
        }
      }

      setShowAuthModal(false)
      setVerifyPasswordInput('')
      setFileToRestore(null)
      setMessage('✅ Base de datos restaurada correctamente.')
      setTimeout(() => setMessage(''), 4000)
    } catch (err) {
      console.error("Error al restaurar backup:", err)
      setVerifyError(err.message.includes('auth/') ? 'Contraseña incorrecta. Acceso denegado.' : 'Error al restaurar: ' + err.message)
    } finally {
      setIsVerifying(false)
    }
  }


  const handleExecutePhotosBackup = async () => {
    if (!verifyPasswordInput) {
      setVerifyError('Ingresa tu contraseña para continuar.')
      return
    }
    setIsVerifying(true)
    setVerifyError('')

    try {
      const credential = EmailAuthProvider.credential(currentUser.email, verifyPasswordInput)
      await reauthenticateWithCredential(currentUser, credential)
      
      setShowAuthModal(false)
      setVerifyPasswordInput('')
      
      setPhotosProgress({ current: 0, total: 0, text: 'Consultando productos en la base de datos...' })
      
      const snap = await getDocs(collection(db, 'productos'))
      const productos = snap.docs.map(d => ({ id: d.id, ...d.data() }))
      
      const sanitize = (str) => (str || '').replace(/[\\/:*?"<>|]/g, '').trim() || 'Sin_Nombre'
      
      const tasks = []
      for (const prod of productos) {
        const catName = sanitize(prod.coleccion || 'Sin Categoría')
        const prodName = sanitize(prod.nombre || ('Producto_' + prod.id))
        const seenUrls = new Set()
        
        // Fotos principales
        const fotosList = Array.isArray(prod.fotos) ? prod.fotos : (prod.fotoUrl ? [prod.fotoUrl] : [])
        fotosList.forEach((url, idx) => {
          if (url && typeof url === 'string' && !seenUrls.has(url)) {
            seenUrls.add(url)
            tasks.push({
              url,
              category: catName,
              product: prodName,
              filename: 'Principal_' + (idx + 1) + '.jpg'
            })
          }
        })
        
        // Fotos de variantes
        if (Array.isArray(prod.variantes)) {
          prod.variantes.forEach(v => {
            const vName = sanitize(v.nombre || 'Color')
            const vFotos = Array.isArray(v.fotos) ? v.fotos : (v.fotoUrl ? [v.fotoUrl] : [])
            vFotos.forEach((url, idx) => {
              if (url && typeof url === 'string' && !seenUrls.has(url)) {
                seenUrls.add(url)
                tasks.push({
                  url,
                  category: catName,
                  product: prodName,
                  filename: vName + '_' + (idx + 1) + '.jpg'
                })
              }
            })
          })
        }
      }
      
      if (tasks.length === 0) {
        setPhotosProgress(null)
        setMessage('⚠️ No se encontraron fotos registradas en tus productos.')
        setTimeout(() => setMessage(''), 4000)
        return
      }
      
      const zip = new JSZip()
      let completadas = 0
      setPhotosProgress({ current: 0, total: tasks.length, text: 'Iniciando descarga de ' + tasks.length + ' fotos...' })
      
      const BATCH_SIZE = 4
      for (let i = 0; i < tasks.length; i += BATCH_SIZE) {
        const batch = tasks.slice(i, i + BATCH_SIZE)
        await Promise.all(batch.map(async (t) => {
          try {
            const res = await fetch(t.url)
            if (res.ok) {
              const blob = await res.blob()
              // Guardar en 2 niveles: Categoria / Nombre_Producto / Archivo.jpg
              zip.folder(t.category).folder(t.product).file(t.filename, blob)
            }
          } catch (e) {
            console.warn('No se pudo descargar la foto de ' + t.product + ':', e)
          } finally {
            completadas++
            setPhotosProgress({
              current: completadas,
              total: tasks.length,
              text: 'Descargando ' + completadas + ' de ' + tasks.length + ' (' + t.category + ' > ' + t.product + ')...'
            })
          }
        }))
      }
      
      setPhotosProgress({ current: tasks.length, total: tasks.length, text: 'Comprimiendo archivo ZIP por carpetas...' })
      
      const zipBlob = await zip.generateAsync({
        type: 'blob',
        compression: 'DEFLATE',
        compressionOptions: { level: 6 }
      })
      
      const dateStr = new Date().toISOString().split('T')[0]
      const link = document.createElement('a')
      const blobUrl = URL.createObjectURL(zipBlob)
      link.href = blobUrl
      link.download = 'respaldo_fotos_leis_' + dateStr + '.zip'
      document.body.appendChild(link)
      link.click()
      document.body.removeChild(link)
      URL.revokeObjectURL(blobUrl)
      
      setPhotosProgress(null)
      setMessage('✅ ' + completadas + ' fotos organizadas por carpetas y descargadas en ZIP exitosamente.')
      setTimeout(() => setMessage(''), 5000)
      
    } catch (err) {
      console.error('Error al generar respaldo de fotos:', err)
      setPhotosProgress(null)
      setVerifyError(err.message.includes('auth/') ? 'Contraseña incorrecta. Acceso denegado.' : 'Error: ' + err.message)
    } finally {
      setIsVerifying(false)
    }
  }

  useEffect(() => {
    if (!isOpen || !currentUser) return
    async function fetch() {
      const docSnap = await getDoc(doc(db, 'usuarios', currentUser.uid))
      if (docSnap.exists()) {
        const data = docSnap.data()
        setProfileData(data)
        setOriginalUsername(data.username || '')
      }
      setLoading(false)
    }
    fetch()
  }, [isOpen, currentUser])

  const handleSaveProfile = async (e) => {
    e.preventDefault()
    setSaving(true)
    setMessage('')
    try {
      if (profileData.username && profileData.username !== originalUsername) {
        const q = query(collection(db, 'usuarios'), where('username', '==', profileData.username))
        const qSnap = await getDocs(q)
        if (!qSnap.empty) throw new Error('El nombre de usuario ya existe.')
      }
      if (passwordData.newPassword && passwordData.newPassword !== passwordData.confirmPassword) {
        throw new Error('Las contraseñas no coinciden')
      }
      await setDoc(doc(db, 'usuarios', currentUser.uid), { 
        ...profileData, 
        email: currentUser.email,
        updatedAt: new Date().toISOString()
      }, { merge: true })
      if (passwordData.newPassword) await updatePassword(currentUser, passwordData.newPassword)
      setOriginalUsername(profileData.username)
      setMessage('✅ Perfil actualizado')
      setTimeout(() => setMessage(''), 3000)
    } catch (err) { setMessage('❌ ' + err.message) }
    setSaving(false)
  }

  if (!isOpen) return null

  return (
    <div className="fixed inset-0 z-[120] flex items-center justify-center p-4 modal-overlay bg-black/60 dark:bg-black/80 overflow-y-auto backdrop-blur-md">
      <div className="modal-content w-full max-w-2xl rounded-[2.5rem] p-0 relative shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        
        {/* Header Tabs Luxe */}
        <div className="flex bg-surface-container-low dark:bg-[#121212] border-b border-outline-variant/5 dark:border-white/5 shrink-0">
          <button 
            onClick={() => setActiveTab(0)}
            className={`flex-1 py-6 font-label text-[10px] font-bold uppercase tracking-[0.25em] transition-all flex items-center justify-center gap-3 relative
              ${activeTab === 0 ? 'text-primary dark:text-[#e2bd6c] bg-white dark:bg-[#121212]' : 'text-on-surface-variant dark:text-gray-500 hover:bg-surface-variant/50 dark:hover:bg-white/5'}`}
          >
            <Icon name="person" filled={activeTab === 0} className={activeTab === 0 ? 'scale-110' : 'opacity-50'} />
            Mi Perfil
            {activeTab === 0 && <div className="absolute bottom-0 left-0 right-0 h-1 bg-primary dark:bg-[#e2bd6c] animate-in slide-in-from-bottom-1" />}
          </button>
          <button 
            onClick={() => setActiveTab(1)}
            className={`flex-1 py-6 font-label text-[10px] font-bold uppercase tracking-[0.25em] transition-all flex items-center justify-center gap-3 relative
              ${activeTab === 1 ? 'text-primary dark:text-[#e2bd6c] bg-white dark:bg-[#121212]' : 'text-on-surface-variant dark:text-gray-500 hover:bg-surface-variant/50 dark:hover:bg-white/5'}`}
          >
            <Icon name="school" filled={activeTab === 1} className={activeTab === 1 ? 'scale-110' : 'opacity-50'} />
            Ayuda y Guía
            {activeTab === 1 && <div className="absolute bottom-0 left-0 right-0 h-1 bg-primary dark:bg-[#e2bd6c] animate-in slide-in-from-bottom-1" />}
          </button>
          <button 
            onClick={() => setActiveTab(2)}
            className={`flex-1 py-6 font-label text-[10px] font-bold uppercase tracking-[0.25em] transition-all flex items-center justify-center gap-2 relative ${activeTab === 2 ? 'text-primary dark:text-[#e2bd6c] bg-white dark:bg-[#121212]' : 'text-on-surface-variant dark:text-gray-500 hover:bg-surface-variant/50 dark:hover:bg-white/5'}`}
          >
            <Icon name="new_releases" filled={activeTab === 2} className={activeTab === 2 ? 'scale-110 text-primary dark:text-[#e2bd6c]' : 'opacity-50'} />
            Novedades v{APP_VERSION}
            {activeTab === 2 && <div className="absolute bottom-0 left-0 right-0 h-1 bg-primary dark:bg-[#e2bd6c] animate-in slide-in-from-bottom-1" />}
          </button>
          <button onClick={onClose} className="px-6 text-on-surface-variant dark:text-gray-500 hover:text-error transition-colors">
            <Icon name="close" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-8 md:p-10 bg-white dark:bg-[#1e1e1e] luxe-scrollbar">
          {activeTab === 0 && (
            <div className="animate-in fade-in slide-in-from-left-4 duration-300">
              <h3 className="font-headline text-3xl italic text-secondary dark:text-[#e2bd6c] mb-1">Tu Cuenta</h3>
              <p className="text-[10px] font-bold uppercase tracking-widest text-outline dark:text-gray-500 mb-8">Administra tus accesos y datos personales</p>
              
              {loading ? <p className="text-center py-20 opacity-30 font-bold uppercase text-[10px] tracking-widest">Cargando datos...</p> : (
                <form onSubmit={handleSaveProfile} className="space-y-6">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div>
                      <label className="block text-[9px] font-bold uppercase tracking-widest text-secondary dark:text-[#e2bd6c] mb-2">Usuario Único (@)</label>
                      <input 
                        type="text" 
                        value={profileData.username || ''} 
                        onChange={e => setProfileData({...profileData, username: e.target.value.replace(/\s+/g, '').toLowerCase()})}
                        className="w-full bg-surface-container-highest/20 dark:bg-[#121212] border border-outline-variant/30 dark:border-white/10 rounded-2xl px-5 py-3.5 text-sm focus:outline-none focus:border-primary dark:focus:border-[#e2bd6c] font-bold dark:text-white transition-colors"
                        placeholder="ej: leyn"
                        maxLength={12}
                      />
                    </div>
                    <div>
                      <label className="block text-[9px] font-bold uppercase tracking-widest text-secondary dark:text-[#e2bd6c] mb-2">Teléfono de Contacto</label>
                      <input 
                        type="tel" 
                        value={profileData.telefono || ''} 
                        onChange={e => setProfileData({...profileData, telefono: e.target.value})}
                        className="w-full bg-surface-container-highest/20 dark:bg-[#121212] border border-outline-variant/30 dark:border-white/10 rounded-2xl px-5 py-3.5 text-sm focus:outline-none focus:border-primary dark:focus:border-[#e2bd6c] dark:text-white transition-colors"
                        placeholder="+56 9..."
                      />
                    </div>
                  </div>

                  <div className="pt-6 border-t border-outline-variant/10 dark:border-white/10">
                    <h4 className="text-[10px] font-bold uppercase tracking-[0.2em] text-primary/60 dark:text-[#e2bd6c]/60 mb-5">Preferencias de Interfaz</h4>
                    <button 
                      type="button"
                      onClick={toggleTheme}
                      className="w-full flex items-center justify-between p-6 rounded-[2rem] bg-gradient-to-br from-surface-container-low to-surface-container-high dark:from-[#1a1a1a] dark:to-[#121212] border border-outline-variant/20 dark:border-white/5 hover:border-primary/30 dark:hover:border-[#e2bd6c]/30 transition-all duration-500 group relative overflow-hidden shadow-sm hover:shadow-xl dark:shadow-none"
                    >
                      <div className="absolute -inset-1 bg-gradient-to-r from-primary/0 via-primary/5 dark:via-[#e2bd6c]/5 to-primary/0 opacity-0 group-hover:opacity-100 transition-opacity duration-700 blur-xl" />
                      
                      <div className="flex items-center gap-5 relative z-10">
                        <div className={`w-14 h-14 rounded-2xl flex items-center justify-center transition-all duration-500 shadow-inner ${isDark ? 'bg-[#e2bd6c]/10 text-[#e2bd6c] rotate-[15deg]' : 'bg-primary/10 text-primary rotate-0'}`}>
                          <Icon name={isDark ? 'dark_mode' : 'light_mode'} filled={true} className="text-2xl" />
                        </div>
                        <div className="text-left">
                          <p className="text-sm font-headline font-bold text-on-surface dark:text-white leading-none mb-1.5 italic">
                            Apariencia {isDark ? 'Luxe Dark' : 'Modern Light'}
                          </p>
                          <p className="text-[9px] text-outline dark:text-gray-500 font-bold uppercase tracking-widest">Toque para alternar el ambiente</p>
                        </div>
                      </div>

                      <div className={`w-16 h-8 rounded-full relative transition-all duration-500 border shadow-inner ${isDark ? 'bg-[#e2bd6c] border-[#f3d692]' : 'bg-outline-variant/30 border-outline-variant/10'}`}>
                        {isDark && <div className="absolute inset-0 bg-[#e2bd6c] blur-md opacity-40 animate-pulse" />}
                        <div className={`absolute top-1 w-6 h-6 bg-white rounded-full transition-all duration-500 shadow-2xl flex items-center justify-center ${isDark ? 'left-9' : 'left-1'}`}>
                           <div className={`w-1.5 h-1.5 rounded-full ${isDark ? 'bg-[#e2bd6c]' : 'bg-primary/20'}`} />
                        </div>
                      </div>
                    </button>
                  </div>

                  <div className="pt-6 border-t border-outline-variant/10 dark:border-white/10">
                    <h4 className="text-[10px] font-bold uppercase tracking-widest text-primary dark:text-[#e2bd6c] mb-4">Seguridad</h4>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <input 
                        type="password" 
                        placeholder="Nueva contraseña"
                        onChange={e => setPasswordData({...passwordData, newPassword: e.target.value})}
                        className="w-full bg-surface-container-highest/20 dark:bg-[#121212] border border-outline-variant/30 dark:border-white/10 rounded-2xl px-5 py-3.5 text-sm focus:outline-none focus:border-primary dark:focus:border-[#e2bd6c] dark:text-white transition-colors"
                      />
                      <input 
                        type="password" 
                        placeholder="Confirmar nueva clave"
                        onChange={e => setPasswordData({...passwordData, confirmPassword: e.target.value})}
                        className="w-full bg-surface-container-highest/20 dark:bg-[#121212] border border-outline-variant/30 dark:border-white/10 rounded-2xl px-5 py-3.5 text-sm focus:outline-none focus:border-primary dark:focus:border-[#e2bd6c] dark:text-white transition-colors"
                      />
                    </div>
                  </div>

                  {/* ── Copia de Seguridad & Respaldo de Base de Datos ── */}
                  <div className="pt-6 border-t border-outline-variant/10 dark:border-white/10 space-y-3">
                    <div className="flex items-center justify-between">
                      <div>
                        <h4 className="text-[10px] font-bold uppercase tracking-widest text-primary dark:text-[#e2bd6c]">Copia de Seguridad y Base de Datos</h4>
                        <p className="text-[10px] text-outline dark:text-gray-400">Descarga o restaura un respaldo completo (.json) de la tienda.</p>
                      </div>
                      <Icon name="database" className="text-primary/40 dark:text-[#e2bd6c]/40 text-xl" />
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                      <button
                        type="button"
                        onClick={() => {
                          setAuthModalAction('download');
                          setVerifyError('');
                          setVerifyPasswordInput('');
                          setShowAuthModal(true);
                        }}
                        className="w-full flex items-center justify-center gap-2 py-3.5 px-4 bg-surface-container-high dark:bg-[#151515] border border-outline-variant/20 dark:border-white/10 hover:border-primary dark:hover:border-[#e2bd6c] rounded-2xl font-bold text-xs text-on-surface dark:text-white transition-all shadow-sm group"
                      >
                        <Icon name="download" className="text-primary dark:text-[#e2bd6c] text-lg group-hover:scale-110 transition-transform" />
                        Descargar Backup (.json)
                      </button>

                      <label className="w-full flex items-center justify-center gap-2 py-3.5 px-4 bg-surface-container-high dark:bg-[#151515] border border-outline-variant/20 dark:border-white/10 hover:border-amber-500 rounded-2xl font-bold text-xs text-on-surface dark:text-white transition-all shadow-sm cursor-pointer group">
                        <Icon name="upload" className="text-amber-500 text-lg group-hover:scale-110 transition-transform" />
                        Restaurar Backup
                        <input
                          type="file"
                          accept=".json"
                          className="hidden"
                          onChange={(e) => {
                            if (e.target.files && e.target.files[0]) {
                              setFileToRestore(e.target.files[0]);
                              setAuthModalAction('restore');
                              setVerifyError('');
                              setVerifyPasswordInput('');
                              setShowAuthModal(true);
                            }
                            e.target.value = '';
                          }}
                        />
                      </label>

                      <button
                        type="button"
                        disabled={photosProgress !== null}
                        onClick={() => {
                          setAuthModalAction('download-photos');
                          setVerifyError('');
                          setVerifyPasswordInput('');
                          setShowAuthModal(true);
                        }}
                        className="sm:col-span-2 w-full flex items-center justify-center gap-2.5 py-3.5 px-4 bg-primary/10 dark:bg-[#e2bd6c]/10 border border-primary/30 dark:border-[#e2bd6c]/30 hover:bg-primary/20 dark:hover:bg-[#e2bd6c]/20 text-primary dark:text-[#e2bd6c] rounded-2xl font-bold text-xs transition-all shadow-sm group active:scale-[0.99] disabled:opacity-50"
                      >
                        <Icon name="folder_zip" className="text-xl group-hover:scale-110 transition-transform" />
                        Descargar Fotos en ZIP (.zip por carpetas)
                      </button>
                    </div>

                    {photosProgress && (
                      <div className="p-4 rounded-2xl bg-primary/10 dark:bg-[#e2bd6c]/10 border border-primary/20 dark:border-[#e2bd6c]/20 space-y-2 animate-in fade-in duration-200">
                        <div className="flex justify-between items-center text-xs font-bold text-primary dark:text-[#e2bd6c]">
                          <span className="truncate pr-2">{photosProgress.text}</span>
                          {photosProgress.total > 0 && (
                            <span className="shrink-0">{Math.round((photosProgress.current / photosProgress.total) * 100)}%</span>
                          )}
                        </div>
                        <div className="w-full h-2 bg-surface-container-highest dark:bg-white/10 rounded-full overflow-hidden">
                          <div 
                            className="h-full bg-primary dark:bg-[#e2bd6c] transition-all duration-300 rounded-full"
                            style={{ width: `${photosProgress.total > 0 ? (photosProgress.current / photosProgress.total) * 100 : 0}%` }}
                          />
                        </div>
                      </div>
                    )}
                  </div>

                  {message && (
                    <p className={`text-[10px] font-bold text-center uppercase tracking-widest py-3 rounded-xl animate-in fade-in zoom-in-95 duration-200
                      ${message.includes('❌') ? 'bg-error/10 text-error' : 'bg-primary/10 dark:bg-[#e2bd6c]/10 text-primary dark:text-[#e2bd6c]'}`}>
                      {message}
                    </p>
                  )}

                  <div className="flex flex-col md:flex-row gap-4 pt-6">
                    <button 
                      type="submit" 
                      disabled={saving}
                      className="flex-1 py-4 bg-primary dark:bg-[#e2bd6c] text-on-primary dark:text-black rounded-2xl font-bold uppercase text-[10px] tracking-[0.3em] shadow-lg shadow-primary/20 dark:shadow-[#e2bd6c]/10 hover:scale-[1.02] active:scale-[0.98] transition-all disabled:opacity-50"
                    >
                      {saving ? 'Procesando...' : 'Guardar Perfil'}
                    </button>
                    <button 
                      type="button"
                      onClick={() => logout()}
                      className="md:w-auto px-8 py-4 border-2 border-error/20 text-error rounded-2xl font-bold uppercase text-[10px] tracking-[0.3em] hover:bg-error/5 transition-all active:scale-[0.98]"
                    >
                      Salir
                    </button>
                  </div>
                </form>
              )}
            </div>
          )}

          {activeTab === 1 && (
            <div className="animate-in fade-in slide-in-from-right-4 duration-300">
              <h3 className="font-headline text-3xl italic text-secondary dark:text-[#e2bd6c] mb-1">Manual de Usuario</h3>
              <p className="text-[10px] font-bold uppercase tracking-widest text-outline dark:text-gray-500 mb-8">Aprende a dominar tu herramienta</p>
              
              <div className="space-y-4">
                {[
                  { title: 'Inicio', icon: 'dashboard', text: 'Resumen de valor de inventario y alertas.' },
                  { title: 'Inventario', icon: 'inventory_2', text: 'Gestiona productos y usa el escáner.' },
                  { title: 'Pedidos', icon: 'local_shipping', text: 'Registra ventas y fechas de entrega.' },
                  { title: 'Reportes', icon: 'analytics', text: 'Mira tus ganancias y registra pérdidas.' }
                ].map((s) => (
                  <div key={s.title} className="p-4 rounded-2xl bg-surface-container-low dark:bg-[#121212] border border-outline-variant/5 dark:border-white/5 flex gap-4 items-center">
                    <div className="p-2 rounded-xl bg-primary/10 dark:bg-[#e2bd6c]/10 text-primary dark:text-[#e2bd6c]">
                      <Icon name={s.icon} />
                    </div>
                    <div>
                      <p className="text-sm font-bold text-secondary dark:text-[#e2bd6c] leading-none mb-1">{s.title}</p>
                      <p className="text-[11px] opacity-60 dark:text-white/60 leading-tight">{s.text}</p>
                    </div>
                  </div>
                ))}
              </div>

              <div className="mt-10 p-6 bg-secondary/5 dark:bg-[#e2bd6c]/5 rounded-3xl border border-secondary/10 dark:border-[#e2bd6c]/10 flex flex-col items-center text-center gap-4">
                <div>
                  <p className="text-xs font-bold text-secondary dark:text-[#e2bd6c] uppercase tracking-widest mb-1">¿Necesitas un paseo visual?</p>
                  <p className="text-[10px] opacity-60 dark:text-white/40 italic">Inicia las nubecitas para ver los botones en acción.</p>
                </div>
                <button 
                  onClick={onStartTour}
                  className="w-full flex items-center justify-center gap-3 py-4 bg-secondary dark:bg-[#e2bd6c] text-white dark:text-black rounded-2xl font-bold uppercase text-[10px] tracking-[0.2em] shadow-xl shadow-secondary/20 dark:shadow-[#e2bd6c]/10 hover:scale-[1.02] transition-all"
                >
                  <Icon name="auto_awesome" />
                  Empezar Gira Interactiva
                </button>
              </div>
            </div>
          )}

          {activeTab === 2 && (
            <div className="animate-in fade-in slide-in-from-right-4 duration-300 space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-outline-variant/10 dark:border-white/10 pb-6">
                <div>
                  <div className="flex items-center gap-2 mb-1.5 flex-wrap">
                    <span className="px-3 py-1 bg-primary/10 dark:bg-[#e2bd6c]/15 text-primary dark:text-[#e2bd6c] rounded-full text-[10px] font-black uppercase tracking-widest border border-primary/20 dark:border-[#e2bd6c]/20 flex items-center gap-1.5">
                      <span className="w-2 h-2 rounded-full bg-primary dark:bg-[#e2bd6c] animate-pulse" />
                      Versión {APP_VERSION}
                    </span>
                    <span className="text-[10px] text-outline dark:text-gray-400 font-bold tracking-wider">
                      • {RELEASE_DATE}
                    </span>
                  </div>
                  <h3 className="font-headline text-2xl md:text-3xl italic text-secondary dark:text-[#e2bd6c]">Novedades del Sistema</h3>
                  <p className="text-[10px] font-bold uppercase tracking-widest text-outline dark:text-gray-500 mt-0.5">Historial completo de optimizaciones activas en tu plataforma</p>
                </div>
                <div className="shrink-0 flex items-center gap-2">
                  <span className="px-3 py-1.5 rounded-xl bg-surface-container-high dark:bg-white/5 text-[10px] font-bold uppercase tracking-widest text-outline dark:text-gray-400 border border-outline-variant/10 dark:border-white/5">
                    {LATEST_CHANGES.length} Módulos Nuevos
                  </span>
                </div>
              </div>

              <div className="space-y-4">
                {LATEST_CHANGES.map((change, idx) => (
                  <div 
                    key={idx}
                    className="p-5 md:p-6 rounded-2xl bg-surface-container-low dark:bg-white/[0.03] border border-outline-variant/10 dark:border-white/5 space-y-3.5 hover:border-primary/30 dark:hover:border-[#e2bd6c]/30 transition-all group"
                  >
                    <div className="flex items-start gap-4">
                      <div className="w-12 h-12 bg-primary/10 dark:bg-[#e2bd6c]/10 text-primary dark:text-[#e2bd6c] rounded-2xl flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
                        <Icon name={change.icon} className="text-2xl" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 flex-wrap mb-1">
                          <span className="text-[9px] font-extrabold uppercase tracking-widest text-primary dark:text-[#e2bd6c] bg-primary/10 dark:bg-[#e2bd6c]/10 px-2 py-0.5 rounded-md border border-primary/20 dark:border-[#e2bd6c]/20">
                            {change.tag}
                          </span>
                          <h4 className="font-bold text-sm md:text-base text-on-surface dark:text-white leading-tight">
                            {change.title}
                          </h4>
                        </div>
                        <p className="text-xs text-on-surface-variant dark:text-gray-300 font-medium leading-relaxed">
                          {change.summary}
                        </p>
                      </div>
                    </div>

                    {change.details && change.details.length > 0 && (
                      <div className="pl-0 sm:pl-16 pt-2 border-t border-outline-variant/5 dark:border-white/5">
                        <ul className="space-y-2 text-[11px] text-outline dark:text-gray-400">
                          {change.details.map((detail, dIdx) => (
                            <li key={dIdx} className="flex items-start gap-2 leading-relaxed">
                              <span className="text-primary dark:text-[#e2bd6c] font-black shrink-0 mt-0.5">•</span>
                              <span className="text-on-surface/90 dark:text-gray-200">{detail}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </div>
                ))}
              </div>

              <div className="p-5 rounded-2xl bg-secondary/5 dark:bg-[#e2bd6c]/5 border border-secondary/10 dark:border-[#e2bd6c]/10 flex flex-col sm:flex-row items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-secondary/10 dark:bg-[#e2bd6c]/10 text-secondary dark:text-[#e2bd6c] flex items-center justify-center shrink-0">
                    <Icon name="verified" className="text-xl" />
                  </div>
                  <div>
                    <p className="text-xs font-bold text-secondary dark:text-[#e2bd6c]">Plataforma al día</p>
                    <p className="text-[10px] text-outline dark:text-gray-400">Todas las funciones de la versión {APP_VERSION} están operativas en tu entorno.</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveTab(0)}
                  className="w-full sm:w-auto px-5 py-2.5 bg-secondary dark:bg-[#e2bd6c] text-white dark:text-black rounded-xl font-bold uppercase text-[9px] tracking-widest hover:scale-[1.02] active:scale-95 transition-all shrink-0"
                >
                  Volver a Mi Perfil
                </button>
              </div>
            </div>
)}
        </div>

        {/* Modal de Confirmación por Contraseña para Backup/Restaurar */}
        {showAuthModal && (
          <div className="fixed inset-0 z-[150] flex items-center justify-center p-4 bg-black/70 backdrop-blur-md animate-in fade-in duration-200">
            <div className="w-full max-w-md bg-white dark:bg-[#1a1a1a] rounded-[2.5rem] p-8 border border-outline-variant/20 dark:border-white/10 shadow-2xl space-y-6">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-2xl bg-primary/10 dark:bg-[#e2bd6c]/10 text-primary dark:text-[#e2bd6c] flex items-center justify-center">
                    <Icon name="lock" className="text-xl" />
                  </div>
                  <div>
                    <h4 className="font-headline text-lg font-bold text-on-surface dark:text-white leading-tight">Confirmar Identidad</h4>
                    <p className="text-[10px] text-outline dark:text-gray-400 uppercase tracking-widest font-semibold">Seguridad de la Base de Datos</p>
                  </div>
                </div>
                <button type="button" onClick={() => setShowAuthModal(false)} className="text-outline hover:text-error transition-colors">
                  <Icon name="close" />
                </button>
              </div>

              <p className="text-xs text-on-surface/80 dark:text-white/80 leading-relaxed font-medium">
                {authModalAction === 'download' 
                  ? 'Por seguridad, ingresa tu contraseña de acceso para autorizar la descarga del archivo de respaldo completo (.json).'
                  : authModalAction === 'download-photos'
                  ? 'Por seguridad, ingresa tu contraseña de acceso para autorizar la descarga del archivo ZIP con todas las imágenes organizadas en carpetas.'
                  : `Por seguridad, ingresa tu contraseña de acceso para autorizar la restauración del archivo (${fileToRestore?.name}).`}
              </p>

              <form onSubmit={(e) => {
                e.preventDefault();
                if (authModalAction === 'download') {
                  handleExecuteBackup();
                } else if (authModalAction === 'download-photos') {
                  handleExecutePhotosBackup();
                } else {
                  handleExecuteRestore();
                }
              }} className="space-y-4">
                <div>
                  <label className="block text-[9px] font-bold uppercase tracking-widest text-primary dark:text-[#e2bd6c] mb-2">Contraseña Actual</label>
                  <input
                    type="password"
                    value={verifyPasswordInput}
                    onChange={(e) => setVerifyPasswordInput(e.target.value)}
                    placeholder="••••••••"
                    required
                    autoFocus
                    className="w-full bg-surface-container-highest/20 dark:bg-[#121212] border border-outline-variant/30 dark:border-white/10 rounded-2xl px-5 py-3.5 text-sm focus:outline-none focus:border-primary dark:focus:border-[#e2bd6c] dark:text-white font-bold"
                  />
                </div>

                {verifyError && (
                  <p className="text-[10px] font-bold text-center text-error bg-error/10 py-2.5 rounded-xl uppercase tracking-widest animate-in fade-in">
                    ❌ {verifyError}
                  </p>
                )}

                <div className="flex gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => setShowAuthModal(false)}
                    className="flex-1 py-3.5 border border-outline-variant/30 dark:border-white/10 text-outline dark:text-gray-400 rounded-2xl font-bold uppercase text-[10px] tracking-widest hover:bg-surface-variant/30 transition-all"
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    disabled={isVerifying || !verifyPasswordInput}
                    className="flex-1 py-3.5 bg-primary dark:bg-[#e2bd6c] text-on-primary dark:text-black rounded-2xl font-bold uppercase text-[10px] tracking-widest shadow-lg hover:scale-[1.02] active:scale-[0.98] transition-all disabled:opacity-50"
                  >
                    {isVerifying ? 'Verificando...' : (authModalAction === 'download' ? 'Descargar' : authModalAction === 'download-photos' ? 'Descargar Fotos' : 'Restaurar')}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

// ── Guided Tour (Guía Viajera) ──
function GuidedTour({ active, onComplete }) {
  const [step, setStep] = useState(0)
  const [pos, setPos] = useState({ display: 'none' })
  const navigate = useNavigate()
  const location = useLocation()
  
  const steps = [
    { target: '.tour-inicio-header', text: '¡Bienvenido! Aquí verás un resumen rápido de tu negocio.', path: '/dashboard', align: 'bottom' },
    { target: '.tour-inicio-metricas', text: 'Tus métricas clave: Valor de inventario, Stock y Alertas.', path: '/dashboard', align: 'top' },
    { target: '.tour-inv-nuevo', text: 'Desde aquí puedes agregar nuevos productos escaneando el código de barra.', path: '/inventario', align: 'bottom' },
    { target: '.tour-pedidos-crear', text: 'Registra tus ventas aquí. Los productos se descontarán automáticamente del stock.', path: '/pedidos', align: 'bottom' },
    { target: '.tour-reportes-grafico', text: 'Analiza tu desempeño. Compara tus ganancias contra las pérdidas del periodo.', path: '/reportes', align: 'bottom' },
    { target: '.tour-reportes-mermas', text: '¿Algo se rompió o se perdió? Regístralo aquí como merma para mantener tu stock real.', path: '/reportes', align: 'top' },
    { target: '.tour-perfil', text: 'Haz clic aquí para editar tu perfil, teléfono o cambiar contraseña.', path: '/dashboard', align: 'top' },
  ]

  // Reiniciar cuando se activa
  useEffect(() => {
    if (active) setStep(0)
  }, [active])

  // Recalcular posición
  useEffect(() => {
    if (!active) return
    
    const currentStep = steps[step]
    
    if (location.pathname !== currentStep.path) {
      navigate(currentStep.path)
      setPos({ display: 'none' })
      return
    }

    const timer = setTimeout(() => {
      const el = document.querySelector(currentStep.target)
      if (el) {
        // Traer al centro para asegurar visibilidad
        el.scrollIntoView({ behavior: 'smooth', block: 'center' })
        
        // Esperamos al scroll
        setTimeout(() => {
          const rect = el.getBoundingClientRect()
          let top = rect.bottom + 20
          let left = rect.left

          if (currentStep.align === 'top') {
            top = rect.top - 180
          }
          
          // ── Evitar Sidebar (300px min en Desktop) ──
          if (window.innerWidth >= 768 && left < 300) {
            left = 310
          }

          // ── Clampear Bordes ──
          const bW = 280 // Ancho bubble aprox
          const bH = 180 // Alto bubble aprox
          
          if (left + bW > window.innerWidth) left = window.innerWidth - (bW + 20)
          if (left < 10) left = 10
          if (top + bH > window.innerHeight) top = window.innerHeight - (bH + 20)
          if (top < 10) top = 10

          setPos({ 
            position: 'fixed',
            top: `${top}px`, 
            left: `${left}px`,
            display: 'block'
          })
        }, 500)
      } else {
        setPos({ display: 'none' })
      }
    }, 500)

    return () => clearTimeout(timer)
  }, [active, step, location.pathname])

  if (!active) return null

  const currentStep = steps[step]
  const handleNext = () => (step < steps.length - 1) ? setStep(step + 1) : onComplete()

  return (
    <div className="fixed inset-0 z-[1000] pointer-events-none">
      <div className="absolute inset-0 bg-black/5 pointer-events-auto" onClick={onComplete} />
      <div 
        className="tour-bubble pointer-events-auto shadow-2xl bg-white dark:bg-[#1e1e1e] border border-outline-variant/10 dark:border-white/10"
        style={{ 
          ...pos,
          zIndex: 1001 
        }}
      >
        <p className="text-secondary dark:text-[#e2bd6c] font-label text-[10px] font-bold uppercase tracking-widest mb-2">Paso {step + 1} de {steps.length}</p>
        <p className="text-on-surface dark:text-white/90 text-sm leading-relaxed mb-4">{currentStep.text}</p>
        <div className="flex justify-between items-center">
          <button onClick={onComplete} className="text-[10px] font-bold uppercase tracking-widest text-outline dark:text-gray-500 hover:text-primary dark:hover:text-[#e2bd6c]">Omitir</button>
          <button onClick={handleNext} className="bg-primary dark:bg-[#e2bd6c] text-on-primary dark:text-black px-4 py-2 rounded-xl text-[10px] font-bold uppercase tracking-widest shadow-sm">
            {step === steps.length - 1 ? '¡Entendido!' : 'Siguiente'}
          </button>
        </div>
      </div>
    </div>
  )
}

export default function Layout() {
  const { currentUser } = useAuth();
  const navigate = useNavigate();

  // Acceso de superadministrador / desarrollador exclusivo para Yamir
  const isDev = currentUser?.email?.toLowerCase() === 'yamir.sandoval.zaul@gmail.com';

  const dynamicNavItems = useMemo(() => [
    { to: '/dashboard',  icon: 'dashboard',        label: 'Inicio' },
    { to: '/inventario', icon: 'inventory_2',       label: 'Inventario' },
    { to: '/historial',  icon: 'history',          label: 'Historial' },
    { to: '/pedidos',    icon: 'local_shipping',    label: 'Pedidos' },
    { to: '/registro',   icon: 'receipt_long',      label: 'Registros' },
    { to: '/reportes',   icon: 'analytics',         label: 'Reportes' },
    ...(isDev ? [{ to: '/usuarios', icon: 'manage_accounts', label: 'Usuarios', isDevBadge: true }] : []),
    { type: 'action',    icon: 'person',            label: 'Perfil', action: 'openUserMenu' },
  ], [isDev]);
  const [showUserMenu, setShowUserMenu] = useState(false)
  const [userMenuTab, setUserMenuTab] = useState(0)

  // Escucha para abrir pestaña de notas de actualización o perfil desde cualquier componente
  useEffect(() => {
    const handleOpenTab = (e) => {
      const targetTab = e.detail?.tab ?? 0
      setUserMenuTab(targetTab)
      setShowUserMenu(true)
    }
    window.addEventListener('open-user-profile-tab', handleOpenTab)
    return () => window.removeEventListener('open-user-profile-tab', handleOpenTab)
  }, [])
  const [tourActive, setTourActive] = useState(false)
  const [isCollapsed, setIsCollapsed] = useState(false) // Estado para ocultar sidebar
  const [dbUser, setDbUser] = useState(null)
  const location = useLocation()

  const [isDark, setIsDark] = useState(() => {
    const saved = localStorage.getItem('theme')
    return saved === 'dark' || (!saved && window.matchMedia('(prefers-color-scheme: dark)').matches)
  })

  // ── Reloj y Fecha en Vivo ──
  const [time, setTime] = useState(new Date())

  useEffect(() => {
    const timer = setInterval(() => setTime(new Date()), 1000)
    return () => clearInterval(timer)
  }, [])

  useEffect(() => {
    if (isDark) {
      document.documentElement.classList.add('dark')
      localStorage.setItem('theme', 'dark')
    } else {
      document.documentElement.classList.remove('dark')
      localStorage.setItem('theme', 'light')
    }
  }, [isDark])

  const toggleTheme = () => setIsDark(!isDark)

  useEffect(() => {
    if (!currentUser) {
      setDbUser(null)
      return
    }
    const unsub = onSnapshot(doc(db, 'usuarios', currentUser.uid), (snapshot) => {
      if (snapshot.exists()) setDbUser(snapshot.data())
    })
    return () => unsub()
  }, [currentUser])

  // ── Auto Scroll to Top al cambiar de pantalla o tocar pestañas ──
  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: 'smooth' })
  }, [location.pathname])

  useEffect(() => {
    const hasSeenTour = localStorage.getItem('hasSeenTourV1')
    if (!hasSeenTour && location.pathname === '/dashboard') {
      setTimeout(() => setTourActive(true), 1500)
    }
  }, [location])

  const finishTour = () => {
    localStorage.setItem('hasSeenTourV1', 'true')
    setTourActive(false)
  }

  const handleStartTour = () => {
    setShowUserMenu(false)
    if (location.pathname !== '/dashboard') {
      navigate('/dashboard')
      setTimeout(() => setTourActive(true), 600)
    } else {
      setTourActive(true)
    }
  }

  return (
    <div className="flex min-h-screen bg-background dark:bg-[#121212] transition-colors duration-500 overflow-x-hidden">

      {/* ── Sidebar desktop ── */}
      <aside className={`hidden md:flex flex-col bg-surface-container-low dark:bg-[#181818] border-r border-outline-variant/30 dark:border-white/5 fixed left-0 top-0 h-full overflow-y-auto shrink-0 transition-all duration-700 ease-[cubic-bezier(0.23,1,0.32,1)] z-[110] [.modal-open_&]:hidden
        ${isCollapsed ? 'w-20' : 'w-72'}`}>
        
        {/* Contenido de la sidebar */}
        <div className={`h-full flex flex-col transition-all duration-500 ${isCollapsed ? 'p-4 items-center' : 'p-8'}`}>
          {/* Logo / Brand + Theme Toggle */}
          <div className={`flex items-center mb-12 transition-all ${isCollapsed ? 'justify-center w-full' : 'justify-between'}`}>
            <Link to="/dashboard" className="flex items-center space-x-4 hover:opacity-80 transition-opacity cursor-pointer group" title="Ir al Inicio">
              <div className={`bg-surface-container-highest/50 dark:bg-white/5 rounded-2xl shadow-sm flex items-center justify-center p-1.5 shrink-0 crystal-effect border border-outline-variant/10 dark:border-white/10 transition-all ${isCollapsed ? 'w-12 h-12' : 'w-16 h-16'}`}>
                <img src={isDark ? "/logo-dark.png" : "/logo.jpeg"} alt="Logo Leis" className="w-full h-full object-contain rounded-xl" />
              </div>
              {!isCollapsed && (
                <div>
                  <p className="italic text-3xl text-primary dark:text-[#e2bd6c] leading-none" style={{ fontFamily: "'Noto Serif', serif" }}>Leis</p>
                  <p className="text-[9px] text-on-surface-variant dark:text-gray-500 font-label uppercase tracking-widest mt-1 leading-tight group-hover:text-primary transition-colors">Software</p>
                </div>
              )}
            </Link>

            {!isCollapsed && (
              <button 
                onClick={toggleTheme}
                className="w-10 h-10 rounded-xl bg-surface-container-high/50 dark:bg-white/5 border border-outline-variant/20 dark:border-white/10 flex items-center justify-center text-primary dark:text-[#e2bd6c] hover:bg-primary/10 transition-all active:scale-95"
                title="Cambiar modo claro / oscuro"
              >
                <Icon name={isDark ? 'light_mode' : 'dark_mode'} className="text-xl" />
              </button>
            )}
          </div>

          {/* Reloj y Calendario en tiempo real */}
          {!isCollapsed && (
            <div className="-mt-6 mb-8 px-3.5 py-2.5 rounded-2xl bg-surface-container-high/40 dark:bg-white/5 border border-outline-variant/15 dark:border-white/10 flex items-center justify-between text-[11px] font-bold text-on-surface-variant dark:text-gray-300 shadow-inner">
              <div className="flex items-center gap-1.5 capitalize">
                <Icon name="calendar_month" className="text-sm text-primary dark:text-[#e2bd6c]" />
                <span>{time.toLocaleDateString('es-ES', { weekday: 'short', day: 'numeric', month: 'short' })}</span>
              </div>
              <div className="flex items-center gap-1 font-mono text-xs text-primary dark:text-[#e2bd6c] font-black">
                <Icon name="schedule" className="text-sm" />
                <span>{time.toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit', second: '2-digit' })}</span>
              </div>
            </div>
          )}

          {/* Nav links */}
          <nav className="space-y-2.5 w-full">
            {dynamicNavItems.map((item) => (
              item.type === 'action' ? (
                <button
                  key={item.label}
                  onClick={() => setShowUserMenu(true)}
                  title={item.label}
                  className={`w-full flex items-center rounded-2xl transition-all font-label text-sm font-bold uppercase tracking-widest text-on-surface-variant dark:text-gray-400 hover:bg-surface-variant/50 tour-perfil group ${
                    isCollapsed ? 'justify-center h-12 px-0' : 'space-x-4 px-5 py-3'
                  }`}
                >
                  <Icon name={item.icon} className="group-hover:scale-[1.2] group-hover:-rotate-12 group-hover:text-primary origin-center" />
                  {!isCollapsed && <span>{item.label}</span>}
                </button>
              ) : item.type === 'link' ? (
                <a
                  key={item.label}
                  href={item.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  title={item.label}
                  className={`w-full flex items-center rounded-2xl transition-all font-label text-sm font-bold uppercase tracking-widest text-on-surface-variant dark:text-gray-400 hover:bg-surface-variant/50 dark:hover:bg-white/5 group ${
                    isCollapsed ? 'justify-center h-12 px-0' : 'space-x-4 px-5 py-3'
                  }`}
                >
                  <Icon name={item.icon} className="group-hover:scale-[1.2] group-hover:-rotate-12 group-hover:text-primary dark:group-hover:text-[#e2bd6c] origin-center" />
                  {!isCollapsed && <span>{item.label}</span>}
                </a>
              ) : (
                <NavLink
                  key={item.to}
                  to={item.to}
                  title={item.label}
                  className={({ isActive }) =>
                    `flex items-center rounded-2xl transition-all duration-300 font-label text-sm font-bold uppercase tracking-widest group ${
                      isCollapsed ? 'justify-center h-12 px-0 w-12 mx-auto' : 'w-full space-x-4 px-5 py-3'
                    } ${
                      isActive
                        ? 'bg-primary/10 text-primary dark:bg-[#e2bd6c]/10 dark:text-[#e2bd6c] shadow-sm scale-[1.02]'
                        : 'text-on-surface-variant dark:text-gray-400 hover:bg-surface-variant/50 dark:hover:bg-white/5'
                    }`
                  }
                >
                  {({ isActive }) => (
                    <>
                      <Icon name={item.icon} filled={isActive} className={`${isActive ? 'scale-110 text-primary dark:text-[#e2bd6c]' : ''} group-hover:scale-[1.2] group-hover:-rotate-12 group-hover:text-primary dark:group-hover:text-[#e2bd6c] origin-center`} />
                      {!isCollapsed && (
                        <div className="flex items-center justify-between flex-1 min-w-0">
                          <span className="truncate">{item.label}</span>
                          {item.isDevBadge && (
                            <span className="text-[9px] px-1.5 py-0.5 rounded-md bg-emerald-500/20 text-emerald-600 dark:text-emerald-400 font-black border border-emerald-500/30">
                              DEV
                            </span>
                          )}
                        </div>
                      )}
                    </>
                  )}
                </NavLink>
              )
            ))}
          </nav>

          {/* Branding / Badge at bottom of sidebar */}
          {isCollapsed ? (
            <div className="mt-auto pt-4 flex flex-col items-center gap-3">
              <button 
                onClick={toggleTheme}
                className="w-10 h-10 rounded-xl bg-surface-container-high/50 dark:bg-white/5 border border-outline-variant/20 dark:border-white/10 flex items-center justify-center text-primary dark:text-[#e2bd6c] hover:bg-primary/10 transition-all active:scale-95"
                title={isDark ? 'Modo Claro' : 'Modo Oscuro'}
              >
                <Icon name={isDark ? 'light_mode' : 'dark_mode'} className="text-xl" />
              </button>
            </div>
          ) : (
            <div className="mt-auto pt-8 opacity-40 text-center">
              <p className="text-[11px] font-bold uppercase tracking-widest text-primary dark:text-[#e2bd6c]">Leis Administration V1.5</p>
              <p className="text-[10px] italic mt-1 font-headline text-secondary dark:text-[#e2bd6c]/80">Tu exito esta en nuestros productos</p>
            </div>
          )}
        </div>
      </aside>

      {/* ── Botón Toggle Flotante (Círculo en el Borde) ── */}
      <button
        onClick={() => setIsCollapsed(!isCollapsed)}
        title={isCollapsed ? 'Expandir panel' : 'Ocultar panel (Solo Iconos)'}
        className={`hidden md:flex fixed top-1/2 z-[120] w-8 h-8 items-center justify-center bg-primary dark:bg-[#e2bd6c] text-on-primary dark:text-black rounded-full shadow-[0_0_20px_rgba(var(--primary),0.3)] hover:scale-110 active:scale-95 transition-all duration-700 ease-[cubic-bezier(0.23,1,0.32,1)] group -translate-y-1/2 -translate-x-1/2 [.modal-open_&]:hidden
        ${isCollapsed ? 'left-20' : 'left-72'}`}
      >
        <span className={`material-symbols-outlined text-lg transition-transform duration-700 ${isCollapsed ? 'rotate-0' : 'rotate-180'}`}>
          chevron_right
        </span>
      </button>

      {/* ── Top Bar Mobile Header ── */}
      <header className="md:hidden fixed top-0 left-0 right-0 z-[100] bg-background/90 dark:bg-[#141414]/90 backdrop-blur-xl border-b border-outline-variant/15 dark:border-white/10 px-4 py-2.5 flex items-center justify-between shadow-sm [.modal-open_&]:hidden">
        <Link to="/dashboard" className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-surface-container-highest/60 dark:bg-white/10 p-1 flex items-center justify-center border border-outline-variant/20 dark:border-white/10 shadow-inner">
            <img src={isDark ? "/logo-dark.png" : "/logo.jpeg"} alt="Leis" className="w-full h-full object-contain rounded-lg" />
          </div>
          <div>
            <p className="font-headline italic text-lg font-bold text-primary dark:text-[#e2bd6c] leading-none" style={{ fontFamily: "'Noto Serif', serif" }}>Leis</p>
            <p className="text-[8px] font-bold uppercase tracking-widest text-outline dark:text-gray-400">Software</p>
          </div>
        </Link>

        <div className="flex items-center gap-2">
          <button
            onClick={toggleTheme}
            className="w-9 h-9 rounded-xl bg-surface-container-high/60 dark:bg-white/10 border border-outline-variant/20 dark:border-white/10 flex items-center justify-center text-primary dark:text-[#e2bd6c] active:scale-95 transition-all"
            title="Modo Claro/Oscuro"
          >
            <Icon name={isDark ? 'light_mode' : 'dark_mode'} className="text-lg" />
          </button>
          <button
            onClick={() => setShowUserMenu(true)}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-primary/10 dark:bg-[#e2bd6c]/15 border border-primary/20 dark:border-[#e2bd6c]/30 text-primary dark:text-[#e2bd6c] font-bold text-xs active:scale-95 transition-all shadow-sm tour-perfil"
          >
            <Icon name="person" filled={true} className="text-base" />
            <span className="text-[10px] font-extrabold uppercase tracking-wider">Perfil</span>
          </button>
        </div>
      </header>

      {/* ── Main content ── */}
      <main className={`flex-1 overflow-x-hidden pt-16 md:pt-0 pb-24 md:pb-0 relative transition-all duration-700 ease-[cubic-bezier(0.23,1,0.32,1)] ${isCollapsed ? 'md:pl-20' : 'md:pl-72'}`}>
        <div className={`fixed inset-0 pointer-events-none z-0 flex items-center justify-center transition-all duration-700
          ${isCollapsed ? 'md:pl-20' : 'md:pl-72'}`}>
          
          {/* Estrellitas de fondo */}
          <div className="stars-container opacity-40 dark:opacity-100">
            <div className="stars-layer" />
            <div className="stars-layer" />
            <div className="stars-layer" />
          </div>

          <div className="watermark-container crystal-effect animate-breathe rounded-[4rem] p-4">
            <img 
              src={isDark ? "/logo-dark.png" : "/logo.jpeg"} 
              alt="Watermark" 
              className={`w-[60vw] md:w-[35vw] max-w-xl rounded-[3.5rem] transition-all duration-700
                ${isDark ? 'mix-blend-overlay' : 'mix-blend-multiply opacity-80'}`}
            />
          </div>
        </div>
        
        <div className="relative z-10 h-full">
          <Outlet context={{ isDark }} />
        </div>
      </main>

      {/* ── Bottom Nav Mobile ── */}
      <nav className="md:hidden fixed bottom-0 left-0 w-full z-[100] bg-background/95 dark:bg-[#141414]/95 backdrop-blur-2xl px-2 pt-2 pb-6 shadow-[0_-8px_30px_rgba(0,0,0,0.2)] dark:shadow-[0_-8px_30px_rgba(0,0,0,0.7)] rounded-t-[2rem] border-t border-outline-variant/15 dark:border-white/10 transition-transform duration-300 [.modal-open_&]:translate-y-full">
        <div className={`grid ${isDev ? 'grid-cols-7' : 'grid-cols-6'} gap-0.5 max-w-lg mx-auto items-center`}>
          {[
            { to: '/dashboard',  icon: 'dashboard',     label: 'Inicio' },
            { to: '/inventario', icon: 'inventory_2',    label: 'Inventario' },
            { to: '/historial',  icon: 'history',       label: 'Historial' },
            { to: '/pedidos',    icon: 'local_shipping', label: 'Pedidos' },
            { to: '/registro',   icon: 'receipt_long',   label: 'Registros' },
            { to: '/reportes',   icon: 'analytics',      label: 'Reportes' },
            ...(isDev ? [{ to: '/usuarios', icon: 'manage_accounts', label: 'Usuarios' }] : []),
          ].map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              onClick={() => window.scrollTo({ top: 0, left: 0, behavior: 'smooth' })}
              className={({ isActive }) =>
                `flex flex-col items-center justify-center py-2 px-1 rounded-2xl transition-all duration-300 text-center group
                ${isActive
                  ? 'bg-primary/10 text-primary dark:bg-[#e2bd6c]/20 dark:text-[#e2bd6c] font-black scale-105 shadow-sm'
                  : 'text-on-surface-variant dark:text-gray-400 opacity-70 hover:opacity-100'
                }`
              }
            >
              {({ isActive }) => (
                <>
                  <Icon name={item.icon} filled={isActive} className={`text-xl ${isActive ? 'scale-110' : ''} transition-transform`} />
                  <span className="text-[9px] font-extrabold uppercase tracking-tight mt-1 truncate max-w-full leading-none">{item.label}</span>
                </>
              )}
            </NavLink>
          ))}
        </div>
      </nav>

      {/* ── Modal & Tour ── */}
      <UserCenterModal 
        isOpen={showUserMenu} 
        onClose={() => setShowUserMenu(false)}
        onStartTour={handleStartTour}
        isDark={isDark}
        toggleTheme={toggleTheme}
      />
      <GuidedTour active={tourActive} onComplete={finishTour} />
    </div>
  )
}
