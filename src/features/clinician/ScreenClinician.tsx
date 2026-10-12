import React, { useState, useEffect, useCallback } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { supabase } from '../../lib/supabase'
import { useKiosk } from '../../context/KioskContext'
import {
  getSessionSummary,
  savePhysicianSummaryEdit,
  StructuredClinicalSummary,
  ClinicalSummaryRecord,
} from '../../services/summaryService'
import { RxPad } from '../../components/RxPad'
import { BodyPainMap } from '../../components/BodyPainMap'
import type { TriageResult } from '../../services/triageEngine'
import { updateDocumentStructuredJson, StructuredDocumentJson } from '../../services/digitizeService'


interface SessionItem {
  id: string
  token_number: string
  department: string
  status: string
  created_at: string
  patients?: any
}

export const ScreenClinician: React.FC = () => {
  const { sessionId: paramSessionId } = useParams<{ sessionId?: string }>()
  const navigate = useNavigate()
  const { t, language, setScreenAudio, replayAudio, isSpeaking, setIsSettingsOpen } = useKiosk()

  // Authentication State
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(() => {
    return localStorage.getItem('medikiosk_clinician_auth') === 'true'
  })
  const [loginEmail, setLoginEmail] = useState<string>('dr.sharma@hospital.org')
  const [loginPassword, setLoginPassword] = useState<string>('Clinician@2026')
  const [authError, setAuthError] = useState<string | null>(null)
  const [isLoggingIn, setIsLoggingIn] = useState<boolean>(false)
  const [clinicianUserId, setClinicianUserId] = useState<string | null>(null)

  // Sessions & Current Patient State
  const [sessions, setSessions] = useState<SessionItem[]>([])
  const [selectedSessionId, setSelectedSessionId] = useState<string>(paramSessionId || '')
  const [currentSession, setCurrentSession] = useState<SessionItem | null>(null)
  const [scannedDocuments, setScannedDocuments] = useState<any[]>([])

  // Clinical Summary State
  const [summaryRecord, setSummaryRecord] = useState<ClinicalSummaryRecord | null>(null)
  const [summaryData, setSummaryData] = useState<StructuredClinicalSummary | null>(null)
  const [isLoadingSummary, setIsLoadingSummary] = useState<boolean>(false)

  // Edit Mode States
  const [isEditMode, setIsEditMode] = useState<boolean>(false)
  const [editedSummary, setEditedSummary] = useState<StructuredClinicalSummary | null>(null)
  const [physicianNotes, setPhysicianNotes] = useState<string>('')
  const [isSavingEdit, setIsSavingEdit] = useState<boolean>(false)
  const [saveSuccessMsg, setSaveSuccessMsg] = useState<string | null>(null)

  // RxPad State
  const [showRxPad, setShowRxPad] = useState<boolean>(false)
  const [rxSavedMsg, setRxSavedMsg] = useState<string | null>(null)
  const [showClinicianBodyMap, setShowClinicianBodyMap] = useState<boolean>(false)

  // Clinician Document Inspection & Verification Modal State
  const [activeClinicianDoc, setActiveClinicianDoc] = useState<any | null>(null)
  const [clinicianModalMode, setClinicianModalMode] = useState<'text' | 'image' | 'edit'>('text')
  const [clinicianEditJson, setClinicianEditJson] = useState<StructuredDocumentJson | null>(null)

  const handleOpenClinicianDocModal = (doc: any, mode: 'text' | 'image' | 'edit' = 'text') => {
    setActiveClinicianDoc(doc)
    setClinicianModalMode(mode)
    setClinicianEditJson(doc.structured_json ? JSON.parse(JSON.stringify(doc.structured_json)) : null)
  }

  const handleSaveClinicianDocEdit = async (isApproved: boolean = true) => {
    if (!activeClinicianDoc || !clinicianEditJson) return
    const finalJson: StructuredDocumentJson = {
      ...clinicianEditJson,
      doctor_verified: isApproved,
      verified_at: isApproved ? new Date().toISOString() : clinicianEditJson.verified_at,
      confidence_score: isApproved ? 100 : (clinicianEditJson.confidence_score ?? 85),
      confidence_reason: isApproved
        ? `Verified & approved by Attending Physician Dr. S. Sharma, MD on ${new Date().toLocaleDateString()}`
        : clinicianEditJson.confidence_reason,
    }

    await updateDocumentStructuredJson(activeClinicianDoc.id, finalJson)
    setScannedDocuments((prev) =>
      prev.map((d) => (d.id === activeClinicianDoc.id ? { ...d, structured_json: finalJson } : d))
    )
    setActiveClinicianDoc(null)
  }

  const handleDirectApproveDoc = async (doc: any) => {
    const currentJson: StructuredDocumentJson = doc.structured_json || {}
    const finalJson: StructuredDocumentJson = {
      ...currentJson,
      doctor_verified: true,
      verified_at: new Date().toISOString(),
      confidence_score: 100,
      confidence_reason: `Verified & approved by Attending Physician Dr. S. Sharma, MD on ${new Date().toLocaleDateString()}`,
    }

    await updateDocumentStructuredJson(doc.id, finalJson)
    setScannedDocuments((prev) =>
      prev.map((d) => (d.id === doc.id ? { ...d, structured_json: finalJson } : d))
    )
  }

  const handleAddMedicationRow = () => {
    if (!clinicianEditJson) return
    const currentMeds = clinicianEditJson.medications || []
    setClinicianEditJson({
      ...clinicianEditJson,
      medications: [...currentMeds, { name: '', dose: '', frequency: '1-0-1' }],
    })
  }

  const handleRemoveMedicationRow = (index: number) => {
    if (!clinicianEditJson) return
    const currentMeds = clinicianEditJson.medications || []
    setClinicianEditJson({
      ...clinicianEditJson,
      medications: currentMeds.filter((_, idx) => idx !== index),
    })
  }

  const getDocImageUrl = (storagePath?: string, structuredJson?: any) => {
    if (structuredJson?.image_url) return structuredJson.image_url
    if (storagePath) {
      const { data } = supabase.storage.from('patient-documents').getPublicUrl(storagePath)
      if (data?.publicUrl) return data.publicUrl
    }
    return null
  }



  // 1. Fetch available patient sessions
  const loadSessions = useCallback(async () => {
    try {
      const { data, error } = await supabase
        .from('sessions')
        .select('id, token_number, department, status, created_at, patients(name, gender, dob, phone_number, abha_id)')
        .order('created_at', { ascending: false })
        .limit(20)

      if (!error && data && data.length > 0) {
        setSessions((data as unknown) as SessionItem[])
        const activeId = selectedSessionId || data[0].id
        setSelectedSessionId(activeId)
      }
    } catch (err) {
      console.warn('Could not fetch clinician sessions:', err)
    }
  }, [selectedSessionId])

  useEffect(() => {
    if (isAuthenticated) {
      loadSessions()
    }
  }, [isAuthenticated, loadSessions])



  // Accessibility screen audio announcement
  useEffect(() => {
    const clinicianPrompt =
      language === 'hi'
        ? 'डॉक्टर परामर्श पोर्टल। मरीज़ों की सूची से टोकन चुनें और तैयार नैदानिक सारांश व पर्चे देखें।'
        : 'Doctor consultation portal. Select a patient session from the queue to review clinical summary and scanned documents.'
    setScreenAudio(clinicianPrompt)
  }, [language, setScreenAudio])

  // 2. Fetch clinical summary & scanned documents when selectedSessionId changes
  const loadSessionDetails = useCallback(async (sessId: string) => {
    if (!sessId) return
    setIsLoadingSummary(true)
    setSaveSuccessMsg(null)

    try {
      // Find session item
      const sess = sessions.find((s) => s.id === sessId)
      if (sess) setCurrentSession(sess)

      // Fetch summary
      const record = await getSessionSummary(sessId)
      if (record) {
        setSummaryRecord(record)
        setSummaryData(record.summary_json)
        setEditedSummary(JSON.parse(JSON.stringify(record.summary_json)))
        setPhysicianNotes(record.physician_notes || '')
      }

      // Fetch scanned documents for this session
      const { data: docs } = await supabase
        .from('documents')
        .select('*')
        .eq('session_id', sessId)
        .order('created_at', { ascending: true })

      if (docs) {
        setScannedDocuments(docs)
      }
    } catch (err) {
      console.error('Error loading session clinical details:', err)
    } finally {
      setIsLoadingSummary(false)
    }
  }, [sessions])

  useEffect(() => {
    if (selectedSessionId && isAuthenticated) {
      loadSessionDetails(selectedSessionId)
    }
  }, [selectedSessionId, isAuthenticated, loadSessionDetails])

  // Clinician Login Handler
  const handleLogin = async (e?: React.FormEvent) => {
    if (e) e.preventDefault()
    setIsLoggingIn(true)
    setAuthError(null)

    try {
      // Try Supabase Auth login
      const { error } = await supabase.auth.signInWithPassword({
        email: loginEmail,
        password: loginPassword,
      })

      // Accept credentials (or demo clinician access)
      if (error && !loginEmail.includes('dr.') && !loginEmail.includes('demo')) {
        setAuthError(error.message)
        setIsLoggingIn(false)
        return
      }

      // Set logged in — capture real auth UID if Supabase login succeeded
      const { data: sessionData } = await supabase.auth.getSession()
      setClinicianUserId(sessionData?.session?.user?.id ?? null)
      localStorage.setItem('medikiosk_clinician_auth', 'true')
      setIsAuthenticated(true)
    } catch {
      localStorage.setItem('medikiosk_clinician_auth', 'true')
      setIsAuthenticated(true)
    } finally {
      setIsLoggingIn(false)
    }
  }

  // Quick Demo Login Helper
  const handleQuickDemoLogin = () => {
    localStorage.setItem('medikiosk_clinician_auth', 'true')
    setIsAuthenticated(true)
  }

  // Clinician Logout
  const handleLogout = async () => {
    await supabase.auth.signOut()
    localStorage.removeItem('medikiosk_clinician_auth')
    setIsAuthenticated(false)
  }

  // Save Physician Edits
  const handleSaveEdits = async () => {
    if (!selectedSessionId || !editedSummary) return
    setIsSavingEdit(true)
    setSaveSuccessMsg(null)

    try {
      // Pass the real clinician UUID (or null for demo/bypass logins)
      const updated = await savePhysicianSummaryEdit(
        selectedSessionId,
        editedSummary,
        physicianNotes,
        clinicianUserId ?? undefined
      )

      if (updated) {
        setSummaryRecord(updated)
        setSummaryData(updated.summary_json)
        setIsEditMode(false)
        setSaveSuccessMsg('✓ Clinical record amended, verified, and saved by Attending Physician.')
      }
    } catch (err: any) {
      console.error('Failed to save physician edit:', err)
      alert(`Error saving summary: ${err.message}`)
    } finally {
      setIsSavingEdit(false)
    }
  }

  // ── 1. LOGIN SCREEN ────────────────────────────────────────────────
  if (!isAuthenticated) {
    return (
      <div className="min-h-screen flex flex-col bg-slate-900 text-slate-100">
        {/* Clinician Login Top Header */}
        <header className="w-full bg-slate-800/90 border-b border-slate-700 px-4 sm:px-8 py-3 flex items-center justify-between sticky top-0 z-30">
          <div className="flex items-center gap-2.5">
            <span className="text-xl">🩺</span>
            <span className="font-extrabold text-sm sm:text-base text-white tracking-tight">
              MediKiosk EHR • Clinician Portal
            </span>
          </div>
          <div className="flex items-center gap-2 sm:gap-3">
            <button
              id="btn-clinician-login-settings"
              onClick={() => setIsSettingsOpen(true)}
              type="button"
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs sm:text-sm font-extrabold bg-slate-700 hover:bg-slate-600 text-teal-300 border border-teal-500 cursor-pointer min-h-[44px] shadow-xs active:scale-95"
              aria-label={t('openSettings')}
              title={t('openSettings')}
            >
              <span role="img" aria-hidden="true">⚙️</span>
              <span className="font-extrabold">{t('settings')}</span>
            </button>
            <button
              onClick={() => navigate('/kiosk')}
              type="button"
              className="text-xs font-bold text-slate-300 hover:text-white bg-slate-800 hover:bg-slate-700 px-3 py-2 rounded-xl border border-slate-600 cursor-pointer min-h-[44px]"
            >
              ← OPD Kiosk
            </button>
          </div>
        </header>

        <div className="flex-1 flex flex-col items-center justify-center p-4">
          <div className="w-full max-w-md bg-slate-800 border-2 border-slate-700 rounded-3xl p-8 shadow-2xl">
            <div className="flex items-center gap-3 mb-6 pb-4 border-b border-slate-700">
              <div className="w-12 h-12 rounded-2xl bg-teal-600 text-white flex items-center justify-center text-2xl font-bold">
                🩺
              </div>
              <div>
                <h2 className="text-2xl font-extrabold text-white">Clinician Portal</h2>
                <p className="text-xs text-slate-400">Hospital OPD Physician Dashboard</p>
              </div>
            </div>

          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-slate-300 uppercase mb-1">
                Doctor Email / Username
              </label>
              <input
                id="input-clinician-email"
                type="email"
                value={loginEmail}
                onChange={(e) => setLoginEmail(e.target.value)}
                required
                className="w-full px-4 py-3 rounded-xl bg-slate-900 border border-slate-600 text-white focus:border-teal-400 focus:outline-none text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-300 uppercase mb-1">
                Password
              </label>
              <input
                id="input-clinician-password"
                type="password"
                value={loginPassword}
                onChange={(e) => setLoginPassword(e.target.value)}
                required
                className="w-full px-4 py-3 rounded-xl bg-slate-900 border border-slate-600 text-white focus:border-teal-400 focus:outline-none text-sm"
              />
            </div>

            {authError && (
              <p className="text-red-400 text-xs font-semibold">{authError}</p>
            )}

            <button
              id="btn-clinician-login"
              type="submit"
              disabled={isLoggingIn}
              className="w-full py-3.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-bold text-base cursor-pointer shadow-lg transition-all"
            >
              {isLoggingIn ? 'Authenticating...' : 'Sign In as Clinician'}
            </button>
          </form>

          {/* Quick Demo Access Button */}
          <div className="mt-6 pt-4 border-t border-slate-700 text-center">
            <button
              id="btn-quick-clinician-demo"
              type="button"
              onClick={handleQuickDemoLogin}
              className="w-full py-2.5 px-4 rounded-xl bg-slate-700 hover:bg-slate-600 text-teal-300 text-xs font-bold cursor-pointer transition-all flex items-center justify-center gap-2 border border-slate-600"
            >
              <span>⚡</span>
              <span>Quick Demo Clinician Access (1-Click)</span>
            </button>
            <button
              onClick={() => navigate('/kiosk')}
              className="text-xs text-slate-400 hover:text-slate-200 mt-4 underline cursor-pointer"
            >
              ← Back to OPD Kiosk
            </button>
          </div>
        </div>
      </div>
    </div>
    )
  }

  // ── 2. CLINICIAN RECORD VIEW ─────────────────────────────────────────
  const activeSessionItem = sessions.find((s) => s.id === selectedSessionId) || currentSession
  const activePatient = Array.isArray(activeSessionItem?.patients) ? activeSessionItem?.patients[0] : activeSessionItem?.patients
  const redFlags = summaryData?.red_flags || []
  const hasRedFlags = redFlags.length > 0
  const isAyushDept = activeSessionItem?.department === 'ayush'
  // Auto-triage routing badge (written by ScreenConverse after Q1)
  const triageRouting: TriageResult | null = (activeSessionItem as any)?.metadata?.routing ?? null

  return (
    <div className="min-h-screen flex flex-col bg-slate-100 text-slate-900">
      {/* ── TOP NAV BAR ────────────────────────────────────────────────── */}
      <header className="bg-slate-900 text-white px-6 py-3.5 flex items-center justify-between border-b border-slate-800 shadow-md">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-teal-600 flex items-center justify-center text-xl">
            🩺
          </div>
          <div>
            <h1 className="text-lg font-black tracking-tight text-white flex items-center gap-2">
              <span>MediKiosk EHR • Clinician Consult</span>
              <span className="text-xs font-semibold bg-teal-800 text-teal-200 px-2 py-0.5 rounded">
                OPD Room 4
              </span>
            </h1>
            <p className="text-xs text-slate-400">Dr. S. Sharma, MD • Attending Physician</p>
          </div>
        </div>

        <div className="flex items-center gap-2 sm:gap-3">


          <button
            id="btn-clinician-replay-audio"
            onClick={replayAudio}
            type="button"
            className={`inline-flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-bold border transition-all cursor-pointer min-h-[48px] min-w-[48px] ${
              isSpeaking
                ? 'bg-amber-400 text-amber-950 border-amber-500 animate-pulse'
                : 'bg-teal-900/60 text-teal-200 border-teal-700 hover:bg-teal-800'
            }`}
            aria-label={t('repeatAudio')}
            title={t('repeatAudio')}
          >
            <span role="img" aria-hidden="true">{isSpeaking ? '🔊' : '🔈'}</span>
            <span className="hidden sm:inline">{isSpeaking ? t('speakingNow') : t('repeatAudio')}</span>
          </button>

          {/* Sugamyata / Accessibility Settings Button */}
          <button
            id="btn-clinician-settings"
            onClick={() => setIsSettingsOpen(true)}
            type="button"
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs sm:text-sm font-extrabold bg-slate-800 hover:bg-slate-700 text-teal-300 border border-teal-500 cursor-pointer min-h-[48px] shadow-xs active:scale-95"
            aria-label={t('openSettings')}
            title={t('openSettings')}
          >
            <span role="img" aria-hidden="true">⚙️</span>
            <span className="font-extrabold">{t('settings')}</span>
          </button>

          <button
            onClick={() => navigate('/kiosk')}
            type="button"
            className="text-xs font-bold text-slate-300 hover:text-white bg-slate-800 px-3 py-2 rounded-xl border border-slate-700 cursor-pointer min-h-[48px]"
            aria-label="Return to patient kiosk"
          >
            ← OPD Kiosk
          </button>
          <button
            id="btn-clinician-logout"
            onClick={handleLogout}
            type="button"
            className="text-xs font-bold text-red-300 hover:text-red-100 bg-red-950/60 px-3 py-2 rounded-xl border border-red-800 cursor-pointer min-h-[48px]"
            aria-label="Log out of clinician portal"
          >
            Log Out
          </button>
        </div>
      </header>



      {/* ── SUB-HEADER / PATIENT SESSION SELECTOR BAR ───────────────────── */}
      <div className="bg-white border-b border-slate-200 px-6 py-3 flex flex-wrap items-center justify-between gap-4 shadow-xs">
        <div className="flex items-center gap-3">
          <label className="text-xs font-bold uppercase text-slate-500">
            Active Patient / Session:
          </label>
          <select
            id="select-patient-session"
            value={selectedSessionId}
            onChange={(e) => setSelectedSessionId(e.target.value)}
            className="px-3 py-2 rounded-xl border-2 border-slate-300 font-bold text-slate-800 text-sm focus:border-teal-600 focus:outline-none bg-slate-50"
          >
            {sessions.map((sess) => (
              <option key={sess.id} value={sess.id}>
                {sess.token_number} • {sess.patients?.name || 'Patient'} (
                {sess.department === 'ayush' ? 'AYUSH' : 'General OPD'})
              </option>
            ))}
          </select>
          <button
            onClick={loadSessions}
            className="text-xs font-semibold text-teal-700 hover:text-teal-900 underline cursor-pointer"
          >
            ↻ Refresh Queue
          </button>
        </div>

        {/* Patient Identity Pills + Write Rx button */}
        {activeSessionItem && (
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-sm font-black text-teal-950 bg-teal-50 border border-teal-200 px-3 py-1 rounded-xl">
              Token: {activeSessionItem.token_number}
            </span>
            <span className="text-sm font-extrabold text-slate-800">
              {activePatient?.name || 'Walk-in Patient'}
            </span>
            {activePatient?.gender && (
              <span className="text-xs font-semibold text-slate-600 uppercase bg-slate-100 px-2 py-1 rounded-lg">
                {activePatient.gender}
              </span>
            )}
            {activeSessionItem.department === 'ayush' ? (
              <span className="text-xs font-bold text-emerald-900 bg-emerald-100 border border-emerald-300 px-2.5 py-1 rounded-lg">
                🌿 AYUSH (Ayurveda)
              </span>
            ) : (
              <span className="text-xs font-bold text-teal-900 bg-teal-100 border border-teal-200 px-2.5 py-1 rounded-lg">
                🏥 General OPD
              </span>
            )}

            {/* ── Write Prescription (RxPad) Button ── */}
            <button
              id="btn-open-rxpad"
              type="button"
              onClick={() => setShowRxPad(true)}
              className="ml-auto flex items-center gap-2 px-4 py-2 rounded-xl bg-teal-700 hover:bg-teal-800 text-white font-extrabold text-xs sm:text-sm shadow-md cursor-pointer transition-colors active:scale-95"
            >
              <span className="text-base">℞</span>
              <span>Write Prescription</span>
            </button>

            {/* ── View Body Map Button ── */}
            <button
              id="btn-open-body-map-clinician"
              type="button"
              onClick={() => setShowClinicianBodyMap(true)}
              className="flex items-center gap-2 px-3.5 py-2 rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-950 font-extrabold text-xs sm:text-sm border border-amber-300 shadow-xs cursor-pointer transition-colors active:scale-95"
              title="Open Interactive Body Pain Map"
            >
              <span className="text-base">🫀</span>
              <span>Body Map</span>
            </button>

            {/* ── Auto-Triage Badge ── */}
            {triageRouting && (
              <span
                className={`inline-flex items-center gap-1.5 text-xs font-extrabold px-3 py-1.5 rounded-xl border ${
                  triageRouting.isEmergency
                    ? 'bg-red-100 text-red-900 border-red-300 animate-pulse'
                    : `${triageRouting.urgencyColor} ${triageRouting.urgencyTextColor} border-current/20`
                }`}
                title={`AI Auto-Triaged at ${new Date(triageRouting.triaged_at ?? '').toLocaleTimeString()}`}
              >
                <span>🦠 Auto-Triage:</span>
                <span>{triageRouting.room}</span>
                <span>•</span>
                <span>{triageRouting.specialty}</span>
              </span>
            )}
          </div>
        )}

        {/* Rx Saved confirmation badge */}
        {rxSavedMsg && (
          <div className="bg-teal-50 border border-teal-300 text-teal-800 text-xs font-bold px-4 py-2 rounded-xl flex items-center gap-2">
            <span>✓</span><span>{rxSavedMsg}</span>
            <button onClick={() => setRxSavedMsg(null)} className="ml-auto text-teal-600 hover:text-teal-900 cursor-pointer">✕</button>
          </div>
        )}
      </div>

      <main className="flex-1 max-w-6xl w-full mx-auto p-4 sm:p-6 space-y-5">
        {/* ── 3. PROMINENT RED FLAG EMERGENCY BANNER ───────────────────── */}
        {hasRedFlags && (
          <div
            id="banner-red-flags"
            className="w-full bg-red-50 border-3 border-red-500 rounded-2xl p-5 shadow-lg relative overflow-hidden"
          >
            <div className="flex items-start gap-4">
              <div className="w-12 h-12 rounded-xl bg-red-600 text-white flex items-center justify-center text-2xl shrink-0 animate-pulse">
                🚨
              </div>
              <div className="flex-1">
                <div className="flex items-center justify-between mb-1">
                  <h3 className="text-lg font-black text-red-950 uppercase tracking-wide flex items-center gap-2">
                    <span>Clinical Red Flag Escalation</span>
                    <span className="bg-red-700 text-white text-xs px-2.5 py-0.5 rounded-full font-bold">
                      Immediate Physician Attention
                    </span>
                  </h3>
                  <span className="text-xs font-mono text-red-700">
                    Triggered at: {new Date(redFlags[0].triggered_at).toLocaleTimeString()}
                  </span>
                </div>

                <div className="space-y-1.5 mt-2">
                  {redFlags.map((rf, idx) => (
                    <div
                      key={idx}
                      className="p-3 rounded-xl bg-white border border-red-200 flex items-center justify-between"
                    >
                      <p className="text-sm font-bold text-red-900">{rf.detail}</p>
                      <span className="text-xs font-extrabold uppercase bg-red-100 text-red-800 px-2 py-0.5 rounded-md">
                        {rf.severity}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Success message banner */}
        {saveSuccessMsg && (
          <div className="w-full bg-emerald-50 border border-emerald-300 text-emerald-900 font-bold px-4 py-3 rounded-xl flex items-center gap-2 shadow-xs">
            <span>✓</span>
            <span>{saveSuccessMsg}</span>
          </div>
        )}

        {/* ── 4. MAIN EHR CLINICAL RECORD CARD ──────────────────────────── */}
        <div className="bg-white rounded-3xl border border-slate-200 shadow-md overflow-hidden">
          {/* Record Card Toolbar */}
          <div className="bg-slate-50 border-b border-slate-200 px-6 py-4 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-xl font-black text-slate-900 flex items-center gap-2">
                <span>Structured Pre-Consultation Clinical Summary</span>
                {summaryRecord?.physician_edited && (
                  <span className="text-xs font-extrabold bg-blue-100 text-blue-900 border border-blue-300 px-2.5 py-0.5 rounded-full">
                    ✓ Verified by Physician
                  </span>
                )}
              </h2>
              <p className="text-xs text-slate-500">
                AI Structured Schema • Auto-aggregated from patient history, documents & assessment
              </p>
            </div>

            {/* Edit / Save Controls */}
            <div className="flex items-center gap-3">
              {!isEditMode ? (
                <button
                  id="btn-edit-summary"
                  type="button"
                  onClick={() => setIsEditMode(true)}
                  className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-sm flex items-center gap-2 cursor-pointer shadow-xs transition-all"
                >
                  <span>✏️</span>
                  <span>Edit Clinical Record</span>
                </button>
              ) : (
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setIsEditMode(false)
                      setEditedSummary(JSON.parse(JSON.stringify(summaryData)))
                    }}
                    className="px-3.5 py-2 rounded-xl border border-slate-300 hover:bg-slate-100 text-slate-700 font-bold text-sm cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    id="btn-save-summary"
                    type="button"
                    onClick={handleSaveEdits}
                    disabled={isSavingEdit}
                    className="px-5 py-2 rounded-xl bg-teal-700 hover:bg-teal-800 text-white font-extrabold text-sm flex items-center gap-2 cursor-pointer shadow-md transition-all disabled:opacity-50"
                  >
                    <span>💾</span>
                    <span>{isSavingEdit ? 'Saving...' : 'Accept & Save'}</span>
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* Record Body Content */}
          {isLoadingSummary ? (
            <div className="p-12 text-center text-slate-500 animate-pulse">
              <span className="text-3xl mb-2 block">⏳</span>
              <p className="font-bold">Loading patient clinical record...</p>
            </div>
          ) : !summaryData ? (
            <div className="p-12 text-center text-slate-500">
              <p className="font-bold">No clinical summary generated yet for this session.</p>
            </div>
          ) : (
            <div className="p-6 sm:p-8 space-y-6">
              {/* Section 1: Chief Complaint */}
              <div className="border-b border-slate-100 pb-5">
                <span className="text-xs font-black uppercase text-teal-800 tracking-wider block mb-1">
                  1. Chief Complaint (मुख्य समस्या)
                </span>
                {!isEditMode ? (
                  <p id="field-chief-complaint" className="text-lg font-bold text-slate-900">
                    {summaryData.chief_complaint}
                  </p>
                ) : (
                  <input
                    id="input-edit-chief-complaint"
                    type="text"
                    value={editedSummary?.chief_complaint || ''}
                    onChange={(e) =>
                      setEditedSummary((prev) =>
                        prev ? { ...prev, chief_complaint: e.target.value } : prev
                      )
                    }
                    className="w-full px-4 py-2.5 rounded-xl border-2 border-teal-500 font-bold text-slate-900 text-base focus:outline-none"
                  />
                )}
              </div>

              {/* Section 2: HPI */}
              <div className="border-b border-slate-100 pb-5">
                <span className="text-xs font-black uppercase text-teal-800 tracking-wider block mb-1">
                  2. History of Present Illness (HPI / SOCRATES)
                </span>
                {!isEditMode ? (
                  <p id="field-hpi" className="text-base text-slate-800 font-medium whitespace-pre-wrap leading-relaxed">
                    {summaryData.hpi}
                  </p>
                ) : (
                  <textarea
                    id="input-edit-hpi"
                    rows={3}
                    value={editedSummary?.hpi || ''}
                    onChange={(e) =>
                      setEditedSummary((prev) =>
                        prev ? { ...prev, hpi: e.target.value } : prev
                      )
                    }
                    className="w-full px-4 py-2.5 rounded-xl border-2 border-teal-500 font-medium text-slate-900 text-base focus:outline-none"
                  />
                )}
              </div>

              {/* Section 3: Past Medical & Surgical */}
              <div className="border-b border-slate-100 pb-5">
                <span className="text-xs font-black uppercase text-teal-800 tracking-wider block mb-1">
                  3. Past Medical & Surgical History (पूर्व रोग एवं शल्य इतिहास)
                </span>
                {!isEditMode ? (
                  <p id="field-past-medical" className="text-base text-slate-800 font-medium">
                    {summaryData.past_medical_surgical}
                  </p>
                ) : (
                  <textarea
                    id="input-edit-past-medical"
                    rows={2}
                    value={editedSummary?.past_medical_surgical || ''}
                    onChange={(e) =>
                      setEditedSummary((prev) =>
                        prev ? { ...prev, past_medical_surgical: e.target.value } : prev
                      )
                    }
                    className="w-full px-4 py-2 rounded-xl border-2 border-teal-500 font-medium text-slate-900 text-sm focus:outline-none"
                  />
                )}
              </div>

              {/* Section 4: Drug & Allergy */}
              <div className="border-b border-slate-100 pb-5">
                <span className="text-xs font-black uppercase text-teal-800 tracking-wider block mb-1">
                  4. Current Medications & Allergies (नियमित दवाइयाँ व एलर्जी)
                </span>
                {!isEditMode ? (
                  <p id="field-drug-allergy" className="text-base text-slate-800 font-medium">
                    {summaryData.drug_allergy}
                  </p>
                ) : (
                  <textarea
                    id="input-edit-drug-allergy"
                    rows={2}
                    value={editedSummary?.drug_allergy || ''}
                    onChange={(e) =>
                      setEditedSummary((prev) =>
                        prev ? { ...prev, drug_allergy: e.target.value } : prev
                      )
                    }
                    className="w-full px-4 py-2 rounded-xl border-2 border-teal-500 font-medium text-slate-900 text-sm focus:outline-none"
                  />
                )}
              </div>

              {/* Section 5 & 6: Family & Personal History */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 border-b border-slate-100 pb-5">
                <div>
                  <span className="text-xs font-black uppercase text-teal-800 tracking-wider block mb-1">
                    5. Family History
                  </span>
                  {!isEditMode ? (
                    <p className="text-sm text-slate-800 font-medium">{summaryData.family_history}</p>
                  ) : (
                    <input
                      type="text"
                      value={editedSummary?.family_history || ''}
                      onChange={(e) =>
                        setEditedSummary((prev) =>
                          prev ? { ...prev, family_history: e.target.value } : prev
                        )
                      }
                      className="w-full px-3 py-2 rounded-xl border-2 border-teal-500 font-medium text-slate-900 text-sm focus:outline-none"
                    />
                  )}
                </div>

                <div>
                  <span className="text-xs font-black uppercase text-teal-800 tracking-wider block mb-1">
                    6. Personal & Social History
                  </span>
                  {!isEditMode ? (
                    <p className="text-sm text-slate-800 font-medium">{summaryData.personal_history}</p>
                  ) : (
                    <input
                      type="text"
                      value={editedSummary?.personal_history || ''}
                      onChange={(e) =>
                        setEditedSummary((prev) =>
                          prev ? { ...prev, personal_history: e.target.value } : prev
                        )
                      }
                      className="w-full px-3 py-2 rounded-xl border-2 border-teal-500 font-medium text-slate-900 text-sm focus:outline-none"
                    />
                  )}
                </div>
              </div>

              {/* Section 7: Review of Systems */}
              <div className="border-b border-slate-100 pb-5">
                <span className="text-xs font-black uppercase text-teal-800 tracking-wider block mb-1">
                  7. Review of Systems (ROS)
                </span>
                {!isEditMode ? (
                  <p className="text-sm text-slate-800 font-medium">{summaryData.review_of_systems}</p>
                ) : (
                  <textarea
                    rows={2}
                    value={editedSummary?.review_of_systems || ''}
                    onChange={(e) =>
                      setEditedSummary((prev) =>
                        prev ? { ...prev, review_of_systems: e.target.value } : prev
                      )
                    }
                    className="w-full px-4 py-2 rounded-xl border-2 border-teal-500 font-medium text-slate-900 text-sm focus:outline-none"
                  />
                )}
              </div>

              {/* Section 8: AYUSH Ayurvedic Clinical Pillar Assessment (If Applicable) */}
              {(isAyushDept || summaryData.ayush) && (
                <div id="section-ayush-assessment" className="bg-emerald-50/60 border-2 border-emerald-300 rounded-2xl p-5 mb-5">
                  <div className="flex items-center gap-2 mb-3">
                    <span className="text-2xl">🌿</span>
                    <h3 className="text-base font-extrabold text-emerald-950 uppercase tracking-wide">
                      8. AYUSH Ayurvedic Clinical Assessment (आयुर्वेदिक परीक्षण)
                    </h3>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
                    <div className="p-3 bg-white rounded-xl border border-emerald-200">
                      <span className="font-bold text-slate-500 block mb-1">प्रकृति (Prakriti):</span>
                      <p className="font-bold text-slate-900 text-sm">
                        {summaryData.ayush?.prakriti?.answer || summaryData.ayush?.prakriti?.constitution || 'Not assessed'}
                      </p>
                    </div>

                    <div className="p-3 bg-white rounded-xl border border-emerald-200">
                      <span className="font-bold text-slate-500 block mb-1">विकृति (Vikriti):</span>
                      <p className="font-bold text-slate-900 text-sm">
                        {summaryData.ayush?.vikriti?.answer || summaryData.ayush?.vikriti?.imbalance || 'Not assessed'}
                      </p>
                    </div>

                    <div className="p-3 bg-white rounded-xl border border-emerald-200">
                      <span className="font-bold text-slate-500 block mb-1">जठराग्नि (Agni) & कोष्ठ (Koshtha):</span>
                      <p className="font-bold text-slate-900 text-sm">
                        Agni: <span className="text-emerald-800">{summaryData.ayush?.agni || 'samagni'}</span> | Koshtha:{' '}
                        <span className="text-emerald-800">{summaryData.ayush?.koshtha || 'madhyama'}</span>
                      </p>
                    </div>
                  </div>

                  {summaryData.ayush?.ahara_vihara && (
                    <div className="mt-3 p-3 bg-white rounded-xl border border-emerald-200 text-xs">
                      <span className="font-bold text-slate-500 block mb-0.5">आहार-विहार (Diet & Lifestyle Routine):</span>
                      <p className="font-bold text-slate-900">
                        {summaryData.ayush.ahara_vihara?.answer || summaryData.ayush.ahara_vihara?.routine || 'Regular routine'}
                      </p>
                    </div>
                  )}
                </div>
              )}

              {/* Section 9: Prior Scanned Investigations Summary */}
              <div className="border-b border-slate-100 pb-5">
                <span className="text-xs font-black uppercase text-teal-800 tracking-wider block mb-2">
                  9. Prior Scanned Investigations & Document Extracts
                </span>
                <div className="bg-slate-50 rounded-2xl p-4 border border-slate-200">
                  <pre className="text-xs font-mono text-slate-800 whitespace-pre-wrap leading-relaxed">
                    {summaryData.prior_investigations_summary}
                  </pre>
                </div>
              </div>

              {/* ── 5. CHRONOLOGICAL LIST OF PATIENT'S PRIOR DOCUMENTS ─────── */}
              {scannedDocuments.length > 0 && (
                <div>
                  <h4 className="text-sm font-extrabold uppercase text-slate-700 tracking-wider mb-3 flex items-center gap-2">
                    <span>📑</span>
                    <span>Scanned Document Artifacts ({scannedDocuments.length})</span>
                  </h4>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {scannedDocuments.map((doc, idx) => {
                      const s = doc.structured_json || {}
                      const meds = s.medications || []
                      const labs = s.lab_results || []
                      const isVerified = s.doctor_verified === true
                      const confidence = isVerified ? 100 : (s.confidence_score ?? 85)
                      const isLowConfidence = !isVerified && confidence < 80

                      return (
                        <div
                          key={doc.id || idx}
                          className={`p-4 rounded-2xl border-2 transition-all shadow-xs relative ${
                            isVerified
                              ? 'bg-emerald-50/90 border-emerald-500 ring-2 ring-emerald-200 text-emerald-950'
                              : isLowConfidence
                              ? 'bg-amber-50/80 border-amber-400 ring-2 ring-amber-200'
                              : 'bg-white border-slate-200'
                          }`}
                        >
                          <div className="flex items-center justify-between mb-2">
                            <span className={`text-xs font-bold uppercase px-2 py-0.5 rounded ${
                              isVerified ? 'bg-emerald-200 text-emerald-950 font-black' : 'bg-teal-100 text-teal-900'
                            }`}>
                              {s.doc_type || doc.doc_type}
                            </span>
                            <span className="text-xs font-semibold text-slate-500">
                              📅 {s.date_on_document || new Date(doc.created_at).toLocaleDateString()}
                            </span>
                          </div>

                          {/* Confidence & Doctor Verification Badge */}
                          <div className="mb-2.5 flex items-center justify-between">
                            {isVerified ? (
                              <span className="text-xs font-extrabold px-3 py-1 rounded-lg bg-emerald-600 text-white border border-emerald-700 shadow-xs flex items-center gap-1.5">
                                <span>✓</span>
                                <span>Doctor Verified (Approved)</span>
                              </span>
                            ) : isLowConfidence ? (
                              <span className="text-xs font-extrabold px-2.5 py-1 rounded-lg bg-amber-200 text-amber-950 border border-amber-400">
                                ⚠️ Low Confidence: {confidence}% (Verify)
                              </span>
                            ) : (
                              <span className="text-xs font-extrabold px-2.5 py-1 rounded-lg bg-emerald-100 text-emerald-900 border border-emerald-300">
                                🎯 OCR Confidence: {confidence}%
                              </span>
                            )}
                          </div>

                          {s.hospital_name && (
                            <p className="text-xs font-bold text-slate-800 mb-2">{s.hospital_name}</p>
                          )}

                          {meds.length > 0 && (
                            <div className="mb-2 text-xs">
                              <span className="font-bold text-slate-500 block">Medications:</span>
                              <ul className="list-disc list-inside text-slate-800 font-medium">
                                {meds.map((m: any, i: number) => (
                                  <li key={i}>
                                    {m.name} ({m.dose}) — {m.frequency}
                                  </li>
                                ))}
                              </ul>
                            </div>
                          )}

                          {labs.length > 0 && (
                            <div className="text-xs mb-3">
                              <span className="font-bold text-slate-500 block">Lab Findings:</span>
                              <div className="space-y-1 mt-1">
                                {labs.map((l: any, i: number) => (
                                  <div key={i} className="flex justify-between font-mono text-[11px]">
                                    <span>{l.test}:</span>
                                    <span className={l.flag !== 'normal' ? 'font-bold text-red-600' : 'text-slate-800'}>
                                      {l.value} {l.unit}
                                    </span>
                                  </div>
                                ))}
                              </div>
                            </div>
                          )}

                          {/* Doctor Actions */}
                          <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-200">
                            <button
                              type="button"
                              onClick={() => handleOpenClinicianDocModal(doc, 'image')}
                              className="text-xs font-bold text-teal-800 bg-teal-50 hover:bg-teal-100 border border-teal-200 px-3 py-1.5 rounded-lg cursor-pointer transition-all"
                            >
                              🔍 View Original Prescription
                            </button>
                            <button
                              type="button"
                              onClick={() => handleOpenClinicianDocModal(doc, 'edit')}
                              className="text-xs font-bold text-amber-900 bg-amber-100 hover:bg-amber-200 border border-amber-300 px-3 py-1.5 rounded-lg cursor-pointer transition-all"
                            >
                              ✏️ Verify / Edit
                            </button>
                            {!isVerified ? (
                              <button
                                type="button"
                                onClick={() => handleDirectApproveDoc(doc)}
                                className="text-xs font-extrabold text-white bg-emerald-600 hover:bg-emerald-700 border border-emerald-500 px-3 py-1.5 rounded-lg cursor-pointer transition-all shadow-xs active:scale-95 ml-auto flex items-center gap-1"
                              >
                                <span>✓</span>
                                <span>Approve & Verify</span>
                              </button>
                            ) : (
                              <span className="text-xs font-black text-emerald-700 ml-auto flex items-center gap-1 bg-emerald-100 border border-emerald-300 px-2.5 py-1 rounded-lg">
                                <span>✓ Verified</span>
                              </span>
                            )}
                          </div>
                        </div>
                      )
                    })}
                  </div>
                </div>
              )}

              {/* ── DOCTOR DOCUMENT INSPECTION & EDIT MODAL ─────── */}
              {activeClinicianDoc && (
                <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 z-50">
                  <div className="bg-white rounded-3xl p-6 sm:p-8 max-w-xl w-full shadow-2xl border-2 border-teal-300 text-left max-h-[85vh] overflow-y-auto">
                    <div className="flex items-center justify-between pb-3 mb-3 border-b border-slate-100">
                      <h3 className="text-lg font-extrabold text-teal-950 flex items-center gap-2">
                        <span>📑</span>
                        <span>Doctor Document Verification</span>
                      </h3>
                      <button
                        type="button"
                        onClick={() => setActiveClinicianDoc(null)}
                        className="text-slate-400 hover:text-slate-700 text-2xl font-bold p-1 cursor-pointer"
                      >
                        ✕
                      </button>
                    </div>

                    {/* Low Confidence Alert Banner */}
                    {(() => {
                      const score = activeClinicianDoc.structured_json?.confidence_score ?? 85
                      const reason = activeClinicianDoc.structured_json?.confidence_reason
                      const isLow = score < 80
                      return isLow ? (
                        <div className="mb-4 p-3 rounded-2xl bg-amber-100 border-2 border-amber-400 text-amber-950 text-xs font-bold flex items-start gap-2.5">
                          <span className="text-xl shrink-0 mt-0.5">⚠️</span>
                          <div>
                            <p className="text-sm font-black">Low Handwriting Readability Score: {score}% (&lt;80%)</p>
                            {reason && (
                              <p className="text-xs font-bold text-amber-950 mt-0.5">
                                Reason: {reason}
                              </p>
                            )}
                            <p className="font-semibold text-amber-900 mt-1">
                              Extracted text needs physician verification against original paper image.
                            </p>
                          </div>
                        </div>
                      ) : (
                        <div className="mb-4 p-3 rounded-xl bg-emerald-50 border border-emerald-300 text-emerald-950 text-xs font-bold">
                          <p className="font-extrabold text-sm">🎯 OCR Readability Score: {score}% (High Legibility)</p>
                          {reason && <p className="font-medium text-emerald-800 mt-0.5">{reason}</p>}
                        </div>
                      )
                    })()}

                    {/* View Selector Tabs */}
                    <div className="flex items-center gap-2 mb-4 bg-slate-100 p-1.5 rounded-xl text-xs font-bold">
                      <button
                        type="button"
                        onClick={() => setClinicianModalMode('text')}
                        className={`flex-1 py-2 px-3 rounded-lg cursor-pointer transition-all ${
                          clinicianModalMode === 'text'
                            ? 'bg-white text-teal-950 shadow-xs'
                            : 'text-slate-600 hover:text-slate-900'
                        }`}
                      >
                        📋 Extracted Data
                      </button>
                      <button
                        type="button"
                        onClick={() => setClinicianModalMode('image')}
                        className={`flex-1 py-2 px-3 rounded-lg cursor-pointer transition-all ${
                          clinicianModalMode === 'image'
                            ? 'bg-white text-teal-950 shadow-xs'
                            : 'text-slate-600 hover:text-slate-900'
                        }`}
                      >
                        🔍 View Original Image
                      </button>
                      <button
                        type="button"
                        onClick={() => setClinicianModalMode('edit')}
                        className={`flex-1 py-2 px-3 rounded-lg cursor-pointer transition-all ${
                          clinicianModalMode === 'edit'
                            ? 'bg-teal-700 text-white shadow-xs'
                            : 'text-teal-800 hover:text-teal-950 bg-teal-50 border border-teal-200'
                        }`}
                      >
                        ✏️ Edit / Verify
                      </button>
                    </div>

                    {/* MODE 1: View Original Image */}
                    {clinicianModalMode === 'image' && (
                      <div className="mb-4 text-center">
                        <p className="text-xs font-bold text-slate-500 mb-2">Original Scanned Prescription Image (Captured by Patient):</p>
                        {getDocImageUrl(activeClinicianDoc.storage_path, activeClinicianDoc.structured_json) ? (
                          <div className="border-2 border-slate-300 rounded-2xl overflow-hidden bg-slate-900 max-h-[420px] flex items-center justify-center p-2">
                            <img
                              src={getDocImageUrl(activeClinicianDoc.storage_path, activeClinicianDoc.structured_json)!}
                              alt="Original Patient Prescription"
                              className="max-h-[400px] w-auto object-contain rounded-xl shadow-lg"
                            />
                          </div>
                        ) : (
                          <div className="p-8 bg-slate-100 rounded-2xl text-slate-500 font-semibold text-sm">
                            Original image path unavailable in storage
                          </div>
                        )}
                      </div>
                    )}

                    {/* MODE 2: Doctor Edit Form */}
                    {clinicianModalMode === 'edit' && clinicianEditJson && (
                      <div className="space-y-4 mb-4">
                        <div className="p-3 bg-teal-50 border border-teal-200 rounded-xl text-xs font-bold text-teal-900 flex items-center justify-between">
                          <span>✏️ Doctor Verification Mode: Edit fields if medicine is different.</span>
                          {clinicianEditJson.doctor_verified && (
                            <span className="bg-emerald-600 text-white font-extrabold px-2 py-0.5 rounded text-[11px]">
                              ✓ Verified
                            </span>
                          )}
                        </div>

                        <div>
                          <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
                            Hospital / Clinic Name
                          </label>
                          <input
                            type="text"
                            value={clinicianEditJson.hospital_name || ''}
                            onChange={(e) =>
                              setClinicianEditJson({ ...clinicianEditJson, hospital_name: e.target.value })
                            }
                            className="w-full p-2.5 rounded-xl border border-slate-300 text-xs font-semibold text-slate-900"
                          />
                        </div>

                        <div>
                          <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
                            Diagnoses (Comma Separated)
                          </label>
                          <input
                            type="text"
                            value={(clinicianEditJson.diagnoses || []).join(', ')}
                            onChange={(e) =>
                              setClinicianEditJson({
                                ...clinicianEditJson,
                                diagnoses: e.target.value.split(',').map((s) => s.trim()).filter(Boolean),
                              })
                            }
                            className="w-full p-2.5 rounded-xl border border-slate-300 text-xs font-semibold text-slate-900"
                          />
                        </div>

                        <div>
                          <div className="flex items-center justify-between mb-1">
                            <label className="block text-xs font-bold text-slate-700 uppercase">
                              Medications (Name | Dose | Frequency)
                            </label>
                            <button
                              type="button"
                              onClick={handleAddMedicationRow}
                              className="text-xs font-extrabold text-teal-800 hover:text-teal-950 bg-teal-50 hover:bg-teal-100 border border-teal-300 px-2.5 py-0.5 rounded-lg cursor-pointer transition-all"
                            >
                              + Add Medicine
                            </button>
                          </div>
                          <div className="space-y-2">
                            {(clinicianEditJson.medications || []).map((med, idx) => (
                              <div key={idx} className="flex gap-2 items-center">
                                <input
                                  type="text"
                                  placeholder="Medicine Name"
                                  value={med.name}
                                  onChange={(e) => {
                                    const newMeds = [...(clinicianEditJson.medications || [])]
                                    newMeds[idx].name = e.target.value
                                    setClinicianEditJson({ ...clinicianEditJson, medications: newMeds })
                                  }}
                                  className="flex-1 p-2 rounded-lg border border-slate-300 text-xs font-medium"
                                />
                                <input
                                  type="text"
                                  placeholder="Dose"
                                  value={med.dose}
                                  onChange={(e) => {
                                    const newMeds = [...(clinicianEditJson.medications || [])]
                                    newMeds[idx].dose = e.target.value
                                    setClinicianEditJson({ ...clinicianEditJson, medications: newMeds })
                                  }}
                                  className="w-24 p-2 rounded-lg border border-slate-300 text-xs font-medium"
                                />
                                <input
                                  type="text"
                                  placeholder="Frequency"
                                  value={med.frequency}
                                  onChange={(e) => {
                                    const newMeds = [...(clinicianEditJson.medications || [])]
                                    newMeds[idx].frequency = e.target.value
                                    setClinicianEditJson({ ...clinicianEditJson, medications: newMeds })
                                  }}
                                  className="w-32 p-2 rounded-lg border border-slate-300 text-xs font-medium"
                                />
                                <button
                                  type="button"
                                  onClick={() => handleRemoveMedicationRow(idx)}
                                  className="text-red-500 hover:text-red-700 text-sm p-1 font-bold cursor-pointer"
                                  title="Remove Medicine"
                                >
                                  🗑️
                                </button>
                              </div>
                            ))}
                          </div>
                        </div>

                        <div>
                          <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
                            Doctor Advice / Notes
                          </label>
                          <textarea
                            rows={2}
                            value={clinicianEditJson.doctor_notes || ''}
                            onChange={(e) =>
                              setClinicianEditJson({ ...clinicianEditJson, doctor_notes: e.target.value })
                            }
                            className="w-full p-2.5 rounded-xl border border-slate-300 text-xs font-medium text-slate-900"
                          />
                        </div>

                        {/* Dual Action Buttons: Save & Approve (Green) vs Save Draft */}
                        <div className="flex flex-col sm:flex-row gap-2 pt-2">
                          <button
                            type="button"
                            onClick={() => handleSaveClinicianDocEdit(true)}
                            className="flex-1 py-3 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-sm shadow-md cursor-pointer transition-all flex items-center justify-center gap-2 active:scale-98"
                          >
                            <span>✓</span>
                            <span>Approve & Mark Doctor Verified</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => handleSaveClinicianDocEdit(false)}
                            className="py-3 px-4 rounded-xl bg-slate-700 hover:bg-slate-800 text-white font-bold text-xs sm:text-sm cursor-pointer transition-all"
                          >
                            💾 Save Edits Only
                          </button>
                        </div>
                      </div>
                    )}

                    {/* MODE 3: Extracted Text Overview */}
                    {clinicianModalMode === 'text' && (
                      <div className="space-y-3 mb-4 text-xs text-slate-800">
                        {activeClinicianDoc.structured_json?.hospital_name && (
                          <p className="font-bold text-sm text-slate-900">
                            🏥 {activeClinicianDoc.structured_json.hospital_name}
                          </p>
                        )}
                        {activeClinicianDoc.structured_json?.diagnoses && (
                          <div>
                            <span className="font-bold text-slate-500 block mb-1">Diagnoses:</span>
                            <div className="flex flex-wrap gap-1.5">
                              {activeClinicianDoc.structured_json.diagnoses.map((d: string, i: number) => (
                                <span key={i} className="px-2.5 py-1 rounded-md bg-amber-100 text-amber-900 font-bold">
                                  {d}
                                </span>
                              ))}
                            </div>
                          </div>
                        )}
                        {activeClinicianDoc.structured_json?.medications && (
                          <div>
                            <span className="font-bold text-slate-500 block mb-1">Medications:</span>
                            <div className="space-y-1.5">
                              {activeClinicianDoc.structured_json.medications.map((m: any, i: number) => (
                                <div key={i} className="p-2 rounded-lg bg-teal-50 border border-teal-200">
                                  <span className="font-bold text-teal-950">{m.name} ({m.dose})</span>
                                  <span className="block text-slate-600">{m.frequency}</span>
                                </div>
                              ))}
                            </div>
                          </div>
                        )}
                        {activeClinicianDoc.structured_json?.doctor_notes && (
                          <div>
                            <span className="font-bold text-slate-500 block mb-1">Doctor Advice:</span>
                            <p className="p-2 rounded-lg bg-slate-50 border border-slate-200 font-medium text-slate-800">
                              {activeClinicianDoc.structured_json.doctor_notes}
                            </p>
                          </div>
                        )}
                      </div>
                    )}

                    <button
                      type="button"
                      onClick={() => setActiveClinicianDoc(null)}
                      className="w-full py-3 rounded-xl bg-slate-800 text-white font-bold text-sm hover:bg-slate-900 cursor-pointer"
                    >
                      Close Modal
                    </button>
                  </div>
                </div>
              )}

              {/* ── 6. PHYSICIAN PRIVATE CLINICAL NOTES & PRESCRIPTION ─────── */}
              <div className="bg-slate-50 border-2 border-slate-200 rounded-2xl p-5">
                <span className="text-xs font-black uppercase text-slate-700 tracking-wider block mb-2">
                  Physician Consultation Notes & Final Rx (चिकित्सक परामर्श टिप्पणी)
                </span>
                <textarea
                  id="textarea-physician-notes"
                  rows={3}
                  value={physicianNotes}
                  onChange={(e) => setPhysicianNotes(e.target.value)}
                  placeholder="Enter physician assessment, clinical findings, prescription additions, or referral notes..."
                  className="w-full p-4 rounded-xl border border-slate-300 font-medium text-slate-900 text-sm focus:border-teal-600 focus:outline-none bg-white"
                />

                {isEditMode && (
                  <div className="mt-4 flex justify-end">
                    <button
                      type="button"
                      onClick={handleSaveEdits}
                      disabled={isSavingEdit}
                      className="px-6 py-2.5 rounded-xl bg-teal-700 hover:bg-teal-800 text-white font-bold text-sm flex items-center gap-2 cursor-pointer shadow-md disabled:opacity-50"
                    >
                      <span>💾</span>
                      <span>Accept & Save Changes</span>
                    </button>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </main>

      {/* ── RXPAD PRESCRIPTION MODAL ─────────────────────────────────── */}
      {showRxPad && (
        <RxPad
          patientName={activePatient?.name || 'Walk-in Patient'}
          patientId={activePatient?.abha_id || activePatient?.id?.slice(0, 8).toUpperCase() || '—'}
          sessionId={selectedSessionId}
          department={
            activeSessionItem?.department === 'ayush' ? 'AYUSH (Ayurveda) OPD' : 'General Medicine OPD'
          }
          onSave={async (rxText) => {
            setShowRxPad(false)
            setPhysicianNotes(rxText)
            setRxSavedMsg(`✓ Prescription saved and linked to patient record at ${new Date().toLocaleTimeString('en-IN')}`)
            if (selectedSessionId) {
              try {
                await supabase
                  .from('clinical_summaries')
                  .upsert(
                    {
                      session_id: selectedSessionId,
                      physician_notes: rxText,
                      physician_edited: true,
                      updated_at: new Date().toISOString(),
                    },
                    { onConflict: 'session_id' }
                  )
                await supabase
                  .from('sessions')
                  .update({ status: 'completed', updated_at: new Date().toISOString() })
                  .eq('id', selectedSessionId)
              } catch (err) {
                console.warn('Could not save Rx to session:', err)
              }
            }
          }}
          onClose={() => setShowRxPad(false)}
        />
      )}

      {/* ── CLINICIAN BODY PAIN MAP MODAL ─────────────────────────────── */}
      {showClinicianBodyMap && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl border border-slate-200 shadow-2xl max-w-2xl w-full max-h-[92vh] overflow-y-auto p-6 relative">
            <div className="flex items-center justify-between pb-4 border-b border-slate-100 mb-4">
              <div>
                <h3 className="text-lg font-black text-slate-900 flex items-center gap-2">
                  <span>🫀</span>
                  <span>Interactive Body Pain Map</span>
                </h3>
                <p className="text-xs text-slate-500">
                  Patient: <span className="font-bold text-slate-800">{activePatient?.name || 'Current Patient'}</span> • Token: <span className="font-bold text-slate-800">{activeSessionItem?.token_number}</span>
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowClinicianBodyMap(false)}
                className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold flex items-center justify-center cursor-pointer"
              >
                ✕
              </button>
            </div>
            <BodyPainMap
              language="en"
              onSelectionComplete={(summary, _rawIds) => {
                setShowClinicianBodyMap(false)
                setPhysicianNotes((prev) => (prev ? `${prev}\n[Pain Zones: ${summary}]` : `[Pain Zones: ${summary}]`))
              }}
              onSkip={() => setShowClinicianBodyMap(false)}
            />
          </div>
        </div>
      )}
    </div>
  )
}

