import React, { useEffect, useState, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import { useKiosk } from '../../context/KioskContext'
import { KioskHeader } from '../../components/KioskHeader'
import { generateAndSaveSummary } from '../../services/summaryService'
import { supabase } from '../../lib/supabase'
import { OpdTokenReceipt } from '../../components/OpdTokenReceipt'
import { detectSpecialty, TriageResult } from '../../services/triageEngine'

export const ScreenSummary: React.FC = () => {
  const navigate = useNavigate()
  const {
    language,
    currentPatient,
    setCurrentPatient,
    currentSession,
    setCurrentSession,
    setScreenAudio,
    playAudio,
  } = useKiosk()

  const [tokenNumber, setTokenNumber] = useState<string>('OPD-101')
  const [departmentName, setDepartmentName] = useState<string>('General OPD')
  const [showReceipt, setShowReceipt] = useState(false)
  const [triage, setTriage] = useState<TriageResult | null>(null)
  const [doctorNotes, setDoctorNotes] = useState<string | null>(null)
  const initialTriggerDone = useRef(false)

  // Load doctor's prescription if available for this session
  useEffect(() => {
    if (!currentSession?.id) return
    supabase
      .from('clinical_summaries')
      .select('physician_notes')
      .eq('session_id', currentSession.id)
      .maybeSingle()
      .then(({ data }) => {
        if (data?.physician_notes) {
          setDoctorNotes(data.physician_notes)
        }
      })
  }, [currentSession?.id])

  // Calming audio confirmation on screen load
  useEffect(() => {
    const audioText =
      language === 'mr'
        ? 'धन्यवाद! तुमची आरोग्य माहिती यशस्वीरीत्या नोंदवून घेण्यात आली आहे. डॉक्टर लवकरच त्याची पाहणी करतील. कृपया आपला टोकन नंबर लक्षात ठेवा आणि पाचारण होईपर्यंत थांबा.'
        : language === 'hi'
        ? 'धन्यवाद! आपकी स्वास्थ्य जानकारी सफलतापूर्वक दर्ज कर ली गई है। डॉक्टर जल्द ही इसकी समीक्षा करेंगे। कृपया अपना टोकन नंबर नोट करें और बुलाए जाने की प्रतीक्षा करें।'
        : 'Thank you, your information has been recorded and the doctor will review it shortly. Please take your token number and wait to be called.'

    setScreenAudio(audioText)
  }, [language, setScreenAudio])

  // Trigger backend summary generation and session finalize
  useEffect(() => {
    if (initialTriggerDone.current) return
    initialTriggerDone.current = true

    const finalizeAndGenerate = async () => {
      let activeSession = currentSession

      // Auto-recover session if refreshed
      if (!activeSession) {
        const { data: latest } = await supabase
          .from('sessions')
          .select('*, patients(*)')
          .order('created_at', { ascending: false })
          .limit(1)
          .maybeSingle()

        if (latest) {
          activeSession = latest
          setCurrentSession(latest)
          if (latest.patients) setCurrentPatient(latest.patients)
        }
      }

      if (activeSession) {
        setTokenNumber(activeSession.token_number || 'OPD-101')

        const dept = activeSession.department || 'general_medicine'
        const isAyush = dept === 'ayush'

        setDepartmentName(
          isAyush
            ? language === 'mr'
              ? 'आयुष (आयुर्वेद) ओपीडी'
              : language === 'hi'
              ? 'आयुष (आयुर्वेद) ओपीडी'
              : 'AYUSH (Ayurveda) OPD'
            : language === 'mr'
            ? 'सामान्य चिकित्सा ओपीडी'
            : language === 'hi'
            ? 'सामान्य चिकित्सा ओपीडी'
            : 'General Medicine OPD'
        )

        // ── Read triage routing from session.metadata (written by ScreenConverse after Q1)
        const savedRouting = (activeSession.metadata as any)?.routing
        if (savedRouting && savedRouting.room) {
          setTriage(savedRouting as TriageResult)
        } else {
          // Fallback: detect from department if interview wasn't fully completed
          const fallbackTriage = detectSpecialty('', dept)
          setTriage(fallbackTriage)
        }

        // 1. Trigger Edge Function generate-summary
        try {
          await generateAndSaveSummary(activeSession.id)
        } catch (err) {
          console.warn('Background summary generation notice:', err)
        }

        // 2. Mark session status as done or ready for consult
        try {
          await supabase
            .from('sessions')
            .update({
              status: 'consult',
              updated_at: new Date().toISOString(),
            })
            .eq('id', activeSession.id)
        } catch (sessErr) {
          console.warn('Could not update session status:', sessErr)
        }
      }
    }

    finalizeAndGenerate()
  }, [currentSession, language, setCurrentPatient, setCurrentSession])

  // Reset kiosk for the next walk-in patient
  const handleResetForNextPatient = () => {
    setCurrentPatient(null)
    setCurrentSession(null)
    sessionStorage.removeItem('medikiosk_patient')
    sessionStorage.removeItem('medikiosk_session')
    navigate('/kiosk')
  }

  // Quick jump to physician consultation view
  const handleGoToClinician = () => {
    navigate('/clinician')
  }

  return (
    <div className="min-h-screen flex flex-col bg-sky-50/50 text-slate-800">
      <KioskHeader
        showBack={false}
        stepNumber={4}
        stepTitle={
          language === 'mr'
            ? 'Step 4: नोंदणी पूर्ण'
            : language === 'hi'
            ? 'Step 4: पंजीकरण पूर्ण'
            : 'Step 4: Check-in Complete'
        }
      />

      <main className="flex-1 flex flex-col items-center justify-center p-4 sm:p-6 max-w-3xl mx-auto w-full text-center">
        {/* Calming Success Icon */}
        <div className="relative mb-6">
          <div className="w-24 h-24 sm:w-28 sm:h-28 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center text-5xl sm:text-6xl border-4 border-emerald-200 shadow-xl mx-auto animate-bounce-short">
            ✓
          </div>
          <div className="absolute -bottom-2 right-1/2 translate-x-1/2 bg-emerald-800 text-white text-xs font-extrabold px-3 py-1 rounded-full uppercase tracking-wider shadow-md">
            {language === 'mr' ? 'यशस्वी' : language === 'hi' ? 'सफल' : 'Recorded'}
          </div>
        </div>

        {/* Calm Primary Heading */}
        <h2
          id="summary-heading"
          className="text-3xl sm:text-4xl lg:text-5xl font-black text-teal-950 mb-3 tracking-tight leading-tight"
        >
          {language === 'mr'
            ? 'तुमचा आरोग्य तपशील नोंदवून घेण्यात आला आहे'
            : language === 'hi'
            ? 'आपका स्वास्थ्य विवरण दर्ज कर लिया गया है'
            : 'All Done, Thank You!'}
        </h2>

        {/* Reassurance Message (No clinical jargon) */}
        <p className="text-lg sm:text-xl font-medium text-slate-600 max-w-xl mx-auto mb-8 leading-relaxed">
          {language === 'mr'
            ? 'डॉक्टर लवकरच आपल्या तपशिलांची पाहणी करतील. आपण पूर्णपणे तयार आहात, कृपया आपली पाळी येईपर्यंत प्रतीक्षा कक्षात बसा.'
            : language === 'hi'
            ? 'डॉक्टर जल्द ही आपके विवरण की समीक्षा करेंगे। आप पूरी तरह तैयार हैं, कृपया अपनी बारी आने तक प्रतीक्षा कक्ष में बैठें।'
            : 'Your information has been recorded and the doctor will review it shortly. You are ready — please wait in the lounge to be called.'}
        </p>

        {/* ── OPD TOKEN & ROUTING CARD ─────────────────────────────────── */}
        <div
          id="card-token-ticket"
          className="w-full max-w-lg bg-white rounded-3xl p-6 sm:p-8 shadow-2xl border-3 border-teal-200 mb-8 relative overflow-hidden text-left"
        >
          {/* Top Ticket Header */}
          <div className="flex items-center justify-between pb-4 border-b-2 border-dashed border-slate-200 mb-5">
            <div>
              <span className="text-xs font-bold text-slate-400 uppercase tracking-widest block">
                {language === 'mr' ? 'ओपीडी टोकन क्रमांक' : language === 'hi' ? 'ओपीडी टोकन नंबर' : 'OPD Token Number'}
              </span>
              <span
                id="text-token-number"
                className="text-4xl sm:text-5xl font-black text-teal-900 tracking-tight font-mono"
              >
                {tokenNumber}
              </span>
            </div>
            <div className="w-16 h-16 rounded-2xl bg-teal-50 border border-teal-200 flex items-center justify-center text-3xl">
              🏥
            </div>
          </div>

          {/* Ticket Details */}
          <div className="space-y-3.5">
            <div className="flex items-center justify-between text-sm sm:text-base">
              <span className="text-slate-500 font-semibold">
                {language === 'mr' ? 'रुग्णाचे नाव' : language === 'hi' ? 'मरीज़ का नाम' : 'Patient Name'}:
              </span>
              <span className="font-extrabold text-slate-900">
                {currentPatient?.name || (language === 'mr' ? 'नोंदणीकृत रुग्ण' : 'Walk-in Patient')}
              </span>
            </div>

            {/* Department Badge (colored by specialty) */}
            <div className="flex items-center justify-between text-sm sm:text-base">
              <span className="text-slate-500 font-semibold">
                {language === 'mr' ? 'ओपीडी विभाग' : language === 'hi' ? 'ओपीडी विभाग' : 'Department'}:
              </span>
              <span className={`font-bold px-3 py-1 rounded-xl text-xs sm:text-sm border ${
                triage ? `${triage.urgencyColor} ${triage.urgencyTextColor} border-current/20` : 'bg-teal-50 text-teal-800 border-teal-200'
              }`}>
                {triage
                  ? language === 'mr' ? triage.specialtyMr : language === 'hi' ? triage.specialtyHi : triage.specialty
                  : departmentName}
              </span>
            </div>

            {/* Assigned Room */}
            <div className="flex items-center justify-between text-sm sm:text-base">
              <span className="text-slate-500 font-semibold">
                {language === 'mr' ? 'कक्ष / रूम नंबर' : language === 'hi' ? 'कक्ष / रूम नंबर' : 'Assigned Room'}:
              </span>
              <span className="font-bold text-emerald-900 bg-emerald-50 px-3 py-1 rounded-xl text-xs sm:text-sm border border-emerald-200">
                {triage
                  ? language === 'mr' ? triage.roomMr : language === 'hi' ? triage.roomHi : triage.room
                  : language === 'mr' ? 'खोली क्र. ४ • डॉ. शर्मा' : language === 'hi' ? 'कमरा नं. ४ • डॉ. शर्मा' : 'Room No. 4 • Dr. Sharma'}
              </span>
            </div>

            {/* Doctor Name */}
            <div className="flex items-center justify-between text-sm sm:text-base">
              <span className="text-slate-500 font-semibold">
                {language === 'mr' ? 'डॉक्टर' : language === 'hi' ? 'डॉक्टर' : 'Doctor'}:
              </span>
              <span className="font-bold text-slate-800 text-xs sm:text-sm">
                {triage ? triage.doctor : 'Dr. S. Sharma, MD'}
              </span>
            </div>

            {/* Estimated Wait */}
            {triage && (
              <div className="flex items-center justify-between text-sm sm:text-base">
                <span className="text-slate-500 font-semibold">
                  {language === 'mr' ? 'अंदाजित प्रतीक्षा' : language === 'hi' ? 'अनुमानित प्रतीक्षा' : 'Est. Wait Time'}:
                </span>
                <span className={`font-extrabold text-xs sm:text-sm px-3 py-1 rounded-xl ${
                  triage.isEmergency ? 'bg-red-100 text-red-800 animate-pulse' : 'bg-amber-50 text-amber-800 border border-amber-200'
                }`}>
                  {triage.isEmergency
                    ? language === 'mr' ? '🚨 तात्काळ लक्ष आवश्यक' : language === 'hi' ? '🚨 तत्काल ध्यान आवश्यक' : '🚨 Urgent — See Staff Now'
                    : `~${triage.estimatedWaitMinutes} min`}
                </span>
              </div>
            )}
          </div>

          {/* Calming footer note inside ticket */}
          <div className="mt-6 pt-4 border-t border-slate-100 flex items-center gap-2 text-xs font-semibold text-slate-500">
            <span className="text-base">🔔</span>
            <span>
              {language === 'mr'
                ? 'स्क्रीनवर आपला टोकन क्रमांक आल्यावर डॉक्टरांच्या कक्षात जा'
                : language === 'hi'
                ? 'स्क्रीन पर आपका टोकन नंबर आने पर डॉक्टर के कक्ष में जाएँ'
                : 'Watch the OPD screen for your token call.'}
            </span>
          </div>
        </div>

        {/* 🩺 DOCTOR'S ISSUED PRESCRIPTION CARD (IF VERIFIED BY PHYSICIAN) */}
        {doctorNotes && (
          <div className="w-full max-w-xl mb-6 bg-teal-50 border-2 border-teal-300 rounded-3xl p-6 text-left shadow-lg">
            <div className="flex items-center justify-between mb-3 pb-2 border-b border-teal-200">
              <span className="font-extrabold text-teal-950 text-base flex items-center gap-2">
                <span>🩺</span>
                <span>
                  {language === 'mr'
                    ? 'डॉक्टरांचे प्रिस्क्रिप्शन आणि सल्ला'
                    : language === 'hi'
                    ? 'डॉक्टर द्वारा जारी प्रिस्क्रिप्शन व सलाह'
                    : "Doctor's Issued Prescription & Advice"}
                </span>
              </span>
              <span className="text-xs font-bold text-teal-800 bg-teal-100 px-2.5 py-0.5 rounded-md border border-teal-300">
                ✓ Official Doctor Rx
              </span>
            </div>
            <pre className="text-sm font-semibold text-slate-900 whitespace-pre-wrap leading-relaxed font-sans mb-2">
              {doctorNotes}
            </pre>
          </div>
        )}

        {/* Audio Replay + Print Receipt row */}
        <div className="flex flex-wrap items-center justify-center gap-3 mb-6">
          <button
            type="button"
            onClick={() =>
              playAudio(
                language === 'mr'
                  ? 'धन्यवाद! तुमची माहिती नोंदवली आहे. कृपया पाचारण होईपर्यंत थांबा.'
                  : language === 'hi'
                  ? 'धन्यवाद! आपकी जानकारी दर्ज कर ली गई है। कृपया बुलाए जाने की प्रतीक्षा करें।'
                  : 'Thank you, your information has been recorded. Please wait to be called.'
              )
            }
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-white border border-slate-200 text-slate-700 font-semibold text-sm hover:bg-slate-50 shadow-xs cursor-pointer"
          >
            <span>🔊</span>
            <span>{language === 'mr' ? 'आवाज पुन्हा ऐका' : language === 'hi' ? 'आवाज़ दोबारा सुनें' : 'Listen Again'}</span>
          </button>

          <button
            id="btn-print-receipt"
            type="button"
            onClick={() => setShowReceipt(true)}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-teal-50 border-2 border-teal-200 text-teal-800 font-bold text-sm hover:bg-teal-100 shadow-xs cursor-pointer transition-colors"
          >
            <span>🖨️</span>
            <span>
              {language === 'mr'
                ? 'टोकन पावती छापा'
                : language === 'hi'
                ? 'टोकन पर्ची प्रिंट करें'
                : 'Print Token Receipt'}
            </span>
          </button>
        </div>

        {/* OPD Token Receipt Modal */}
        {showReceipt && (
          <OpdTokenReceipt
            tokenNumber={tokenNumber}
            patientName={currentPatient?.name || (language === 'mr' ? 'नोंदणीकृत रुग्ण' : 'Walk-in Patient')}
            departmentName={
              triage
                ? language === 'mr' ? triage.specialtyMr : language === 'hi' ? triage.specialtyHi : triage.specialty
                : departmentName
            }
            roomInfo={
              triage
                ? `${language === 'mr' ? triage.roomMr : language === 'hi' ? triage.roomHi : triage.room} • ${triage.doctor}`
                : language === 'mr' ? 'खोली क्र. ४ • डॉ. शर्मा' : language === 'hi' ? 'कमरा नं. ४ • डॉ. शर्मा' : 'Room No. 4 • Dr. Sharma'
            }
            sessionDate={new Date().toLocaleString(language === 'mr' ? 'mr-IN' : language === 'hi' ? 'hi-IN' : 'en-IN', { dateStyle: 'medium', timeStyle: 'short' })}
            language={language}
            estimatedWaitMinutes={triage?.estimatedWaitMinutes}
            isEmergency={triage?.isEmergency}
            onClose={() => setShowReceipt(false)}
          />
        )}

        {/* ── ACTION BUTTONS ───────────────────────────────────────────── */}
        <div className="w-full max-w-md flex flex-col gap-3">
          {/* Finish & Reset for Next Patient Button */}
          <button
            id="btn-finish-kiosk"
            type="button"
            onClick={handleResetForNextPatient}
            className="w-full py-4 sm:py-5 px-6 rounded-2xl bg-teal-700 hover:bg-teal-800 text-white font-extrabold text-xl shadow-lg hover:shadow-xl active:scale-98 transition-all flex items-center justify-center gap-3 cursor-pointer min-h-[64px]"
          >
            <span>{language === 'mr' ? 'पूर्ण • पुढील रुग्ण' : language === 'hi' ? 'समाप्त • नया मरीज़' : 'Done • Next Patient'}</span>
            <span className="text-2xl">➔</span>
          </button>

          {/* Clinician Consult Route Direct Access (Doctor view) */}
          <button
            id="btn-goto-clinician"
            type="button"
            onClick={handleGoToClinician}
            className="w-full py-3 px-4 rounded-xl border-2 border-teal-300 bg-teal-50/50 hover:bg-teal-100 text-teal-900 font-bold text-sm sm:text-base flex items-center justify-center gap-2 cursor-pointer transition-all"
          >
            <span>🩺</span>
            <span>
              {language === 'mr'
                ? 'डॉक्टर दृश्य उघडा (Open Clinician View)'
                : language === 'hi'
                ? 'डॉक्टर दृश्य खोलें (Open Clinician Consult View)'
                : 'Open Clinician Consult View (/clinician)'}
            </span>
          </button>
        </div>
      </main>
    </div>
  )
}
