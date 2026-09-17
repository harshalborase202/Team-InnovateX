import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useKiosk } from '../../context/KioskContext'
import { SUPPORTED_LANGUAGES, SupportedLanguage } from '../../services/translations'

// ─── Localized Content Map ───────────────────────────────────────────────────

interface LandingContent {
  badge: string
  mainQuestion: string
  subQuestion: string
  subtitle: string
  kioskTitle: string
  kioskDesc: string
  kioskAction: string
  patientTitle: string
  patientDesc: string
  patientAction: string
  clinicianTitle: string
  clinicianDesc: string
  clinicianAction: string
  tipTitle: string
  tipDesc: string
  tipBtn: string
  footerCert: string
}

const LANDING_TEXTS: Record<SupportedLanguage, LandingContent> = {
  mr: {
    badge: 'सरकारी रुग्णालय ओपीडी पोर्टल • Government Hospital OPD Portal',
    mainQuestion: 'आम्ही आज तुम्हाला कशी मदत करू शकतो?',
    subQuestion: 'How can we help you today?',
    subtitle: 'खालीलपैकी योग्य पर्याय निवडून आपल्या पोर्टलवर जा',
    kioskTitle: 'OPD किओस्क',
    kioskDesc: 'ओपीडीमध्ये आलेल्या रुग्णांसाठी थेट नोंदणी, आवाज संवाद व त्वरित टोकन पर्ची',
    kioskAction: 'किओस्क सुरू करा',
    patientTitle: 'माझे आरोग्य खाते',
    patientDesc: 'मागील ओपीडी सल्लामसलत, डिजिटल औषध चिठ्ठ्या आणि अहवाल पाहा',
    patientAction: 'लॉगिन / खाते उघडा',
    clinicianTitle: 'डॉक्टर पोर्टल',
    clinicianDesc: 'रुग्णाचा संपूर्ण वैद्यकीय सारांश, AI-तयार आरोग्य इतिहास आणि नोंदी',
    clinicianAction: 'डॉक्टर पोर्टल उघडा',
    tipTitle: 'आपले आरोग्य रेकॉर्ड जतन करू इच्छिता?',
    tipDesc: 'ओपीडी किओस्कवर नोंदणी केल्यानंतर, माझे आरोग्य खाते मध्ये लॉगिन करून आपले जुने पर्चे, अहवाल व डॉक्टरांचे सारांश कधीही पुन्हा पाहू शकता.',
    tipBtn: 'खाते उघडा ➔',
    footerCert: '🔒 ABDM व आयुष्मान भारत प्रमाणित • सुरक्षित आणि खाजगी',
  },
  hi: {
    badge: 'सरकारी अस्पताल ओपीडी पोर्टल • Government Hospital OPD Portal',
    mainQuestion: 'आज हम आपकी क्या सहायता कर सकते हैं?',
    subQuestion: 'How can we help you today?',
    subtitle: 'आगे बढ़ने के लिए नीचे दिए गए विकल्पों में से अपना पोर्टल चुनें',
    kioskTitle: 'OPD कियोस्क',
    kioskDesc: 'ओपीडी में आए मरीज़: वॉइस इंटरव्यू और त्वरित टोकन पर्ची प्राप्त करें',
    kioskAction: 'कियोस्क शुरू करें',
    patientTitle: 'मेरा स्वास्थ्य खाता',
    patientDesc: 'पुराने ओपीडी परामर्श, डिजिटल पर्चे और लैब रिपोर्ट देखें — लॉगिन करें',
    patientAction: 'लॉगिन / खाता बनाएं',
    clinicianTitle: 'डॉक्टर पोर्टल',
    clinicianDesc: 'मरीज़ का पूरा नैदानिक सारांश, AI-तैयार स्वास्थ्य इतिहास व रिकॉर्ड देखें',
    clinicianAction: 'डॉक्टर पोर्टल खोलें',
    tipTitle: 'क्या आप अपने ओपीडी स्वास्थ्य रिकॉर्ड सहेजना चाहते हैं?',
    tipDesc: 'ओपीडी कियोस्क पर पंजीकरण के बाद, मेरा स्वास्थ्य खाता में लॉगिन करके अपने पुराने पर्चे, रिपोर्ट और सारांश कभी भी देखें।',
    tipBtn: 'खाता खोलें ➔',
    footerCert: '🔒 ABDM एवं आयुष्मान भारत प्रमाणित • सुरक्षित और गोपनीय',
  },
  en: {
    badge: 'Government Hospital OPD Portal • Digital Health Platform',
    mainQuestion: 'How can we help you today?',
    subQuestion: 'Select your role to get started',
    subtitle: 'Choose your portal below to proceed',
    kioskTitle: 'Hospital OPD Kiosk',
    kioskDesc: 'Walk-in OPD patients: start voice symptom interview & get instant token slip',
    kioskAction: 'Start Kiosk',
    patientTitle: 'Patient Dashboard',
    patientDesc: 'View past consultations, digital prescriptions & lab reports anytime',
    patientAction: 'Login / Register',
    clinicianTitle: 'Doctor Portal',
    clinicianDesc: 'Access patient clinical summaries, queue view & scanned prescriptions',
    clinicianAction: 'Open Doctor Portal',
    tipTitle: 'Want to save and view your OPD health records?',
    tipDesc: 'After registering at the OPD Kiosk, log in to Patient Dashboard anytime to access your past prescriptions, summaries & lab reports.',
    tipBtn: 'Open Dashboard ➔',
    footerCert: '🔒 ABDM & Ayushman Bharat Certified • Secure & Private',
  },
  ta: {
    badge: 'அரசு மருத்துவமனை OPD போர்ட்டல் • Government OPD Portal',
    mainQuestion: 'இன்று உங்களுக்கு நாங்கள் எவ்வாறு உதவலாம்?',
    subQuestion: 'How can we help you today?',
    subtitle: 'தொடர உங்கள் சேவையைத் தேர்ந்தெடுக்கவும்',
    kioskTitle: 'OPD கியோஸ்க்',
    kioskDesc: 'நேரடி OPD நோயாளிகள்: குரல் நேர்காணல் மற்றும் உடனடி டோக்கன் சீட்டு பெறலாம்',
    kioskAction: 'கியோஸ்க் தொடங்கவும்',
    patientTitle: 'எனது சுகாதார கணக்கு',
    patientDesc: 'முந்தைய மருத்துவ ஆலோசனைகள், சீட்டுகள் & அறிக்கைகளைப் பார்க்கவும்',
    patientAction: 'லாகின் / பதிவு செய்ய',
    clinicianTitle: 'மருத்துவர் போர்ட்டல்',
    clinicianDesc: 'நோயாளிகளின் மருத்துவ சுருக்கம் மற்றும் வரிசையைப் பார்க்கவும்',
    clinicianAction: 'மருத்துவர் போர்ட்டல் திறக்க',
    tipTitle: 'உங்கள் மருத்துவ பதிவுகளை சேமிக்க வேண்டுமா?',
    tipDesc: 'OPD கியோஸ்க்கில் பதிவு செய்த பிறகு, உங்கள் முந்தைய சீட்டுகள் மற்றும் அறிக்கைகளைப் பார்க்க நோயாளி கணக்கில் லாகின் செய்யவும்.',
    tipBtn: 'கணக்கு திறக்க ➔',
    footerCert: '🔒 ABDM அங்கீகரிக்கப்பட்டது • பாதுகாப்பானது',
  },
  bn: {
    badge: 'সরকারি হাসপাতাল ওপিডি পোর্টাল • Government OPD Portal',
    mainQuestion: 'আজ আমরা আপনাকে কীভাবে সাহায্য করতে পারি?',
    subQuestion: 'How can we help you today?',
    subtitle: 'এগিয়ে যেতে আপনার পোর্টাল নির্বাচন করুন',
    kioskTitle: 'ওপিডি কিওস্ক',
    kioskDesc: 'রোগীরা সরাসরি ভয়েস ইন্টারভিউ শুরু করুন এবং টোকেন স্লিপ পান',
    kioskAction: 'কিওস্ক শুরু করুন',
    patientTitle: 'আমার স্বাস্থ্য অ্যাকাউন্ট',
    patientDesc: 'আগের ডাক্তারের পরামর্শ, ডিজিটাল প্রেসক্রিপশন ও রিপোর্ট দেখুন',
    patientAction: 'লগইন / রেজিস্টার',
    clinicianTitle: 'ডাক্তার পোর্টাল',
    clinicianDesc: 'রোগীর ক্লিনিকাল সামারি এবং পেশেন্ট কিউ ভিউ দেখুন',
    clinicianAction: 'ডাক্তার পোর্টাল খুলুন',
    tipTitle: 'আপনার স্বাস্থ্য রেকর্ড সংরক্ষণ করতে চান?',
    tipDesc: 'ওপিডি কিওস্কে নিবন্ধনের পর, আপনার আগের সমস্ত রিপোর্ট দেখতে পেশেন্ট ড্যাশবোর্ডে লগইন করুন।',
    tipBtn: 'অ্যাকাউন্ট খুলুন ➔',
    footerCert: '🔒 ABDM এবং আয়ুষ্মান ভারত সার্টিফাইড • সুরক্ষিত',
  },
  te: {
    badge: 'ప్రభుత్వ ఆసుపత్రి ఓపిడి పోర్టల్ • Government OPD Portal',
    mainQuestion: 'నేడు మేము మీకు ఎలా సహాయం చేయగలము?',
    subQuestion: 'How can we help you today?',
    subtitle: 'కొనసాగడానికి మీ పోర్టల్‌ని ఎంచుకోండి',
    kioskTitle: 'OPD కియోస్క్',
    kioskDesc: 'ఓపిడి రోగులు: వాయిస్ ఇంటర్వ్యూ ప్రారంభించి తక్షణ టోకెన్ పొందండి',
    kioskAction: 'కియోస్క్ ప్రారంభించండి',
    patientTitle: 'నా ఆరోగ్య ఖాతా',
    patientDesc: 'గత సంప్రదింపులు, ప్రిస్క్రిప్షన్లు మరియు నివేదికలను ఎప్పుడైనా చూడండి',
    patientAction: 'లాగిన్ / రిజిస్టర్',
    clinicianTitle: 'వైద్యుల పోర్టల్',
    clinicianDesc: 'రోగుల క్లినికల్ సారాంశాలు మరియు క్యూ వీక్షణను చూడండి',
    clinicianAction: 'డాక్టర్ పోర్టల్ తెరవండి',
    tipTitle: 'మీ ఆరోగ్య రికార్డులను సేవ్ చేయాలనుకుంటున్నారా?',
    tipDesc: 'ఓపిడి కియోస్క్‌లో నమోదు చేసుకున్న తర్వాత, మీ పాత నివేదికలను చూడటానికి పేషెంట్ డ్యాష్‌బోర్డ్‌కి లాగిన్ చేయండి.',
    tipBtn: 'ఖాతా తెరవండి ➔',
    footerCert: '🔒 ABDM ధృవీకరించబడింది • సురక్షితం',
  },
}

// ─── Neat SVG Icons ──────────────────────────────────────────────────────────

function HospitalKioskIcon({ className }: { className?: string }) {
  return (
    <svg
      className={className || 'w-7 h-7'}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M3 21h18" />
      <path d="M5 21V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v16" />
      <path d="M9 21v-4a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v4" />
      <path d="M12 7v4" />
      <path d="M10 9h4" />
    </svg>
  )
}

function PatientDashboardIcon({ className }: { className?: string }) {
  return (
    <svg
      className={className || 'w-7 h-7'}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2" />
      <circle cx="12" cy="7" r="4" />
      <path d="M16 3.13a4 4 0 0 1 0 7.75" />
    </svg>
  )
}

function DoctorLoginIcon({ className }: { className?: string }) {
  return (
    <svg
      className={className || 'w-7 h-7'}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M4.8 2.3A.3.3 0 1 0 5 2H4a2 2 0 0 0-2 2v5a6 6 0 0 0 6 6v0a6 6 0 0 0 6-6V4a2 2 0 0 0-2-2h-1a.2.2 0 1 0 .3.3" />
      <path d="M8 15v1a6 6 0 0 0 6 6v0a6 6 0 0 0 6-6v-4" />
      <circle cx="20" cy="10" r="2" />
    </svg>
  )
}

// ─── Main Component ──────────────────────────────────────────────────────────

export function ScreenLanding() {
  const navigate = useNavigate()
  const { language, setLanguage } = useKiosk()
  const [mounted, setMounted] = useState(false)

  useEffect(() => {
    const t = setTimeout(() => setMounted(true), 40)
    return () => clearTimeout(t)
  }, [])

  const currentLang: SupportedLanguage = LANDING_TEXTS[language] ? language : 'hi'
  const text = LANDING_TEXTS[currentLang]

  const handleSelectLanguage = (code: SupportedLanguage) => {
    setLanguage(code)
  }

  return (
    <div className="min-h-screen flex flex-col bg-gradient-to-b from-white via-sky-50/40 to-slate-100/70 text-slate-800 relative selection:bg-teal-100 selection:text-teal-900">
      {/* ── Soft decorative background mesh ── */}
      <div className="fixed inset-0 pointer-events-none overflow-hidden z-0">
        <div
          className="absolute -top-32 -left-32 w-[550px] h-[550px] rounded-full opacity-40 blur-3xl"
          style={{
            background: 'radial-gradient(circle, rgba(15, 107, 142, 0.12) 0%, transparent 70%)',
          }}
        />
        <div
          className="absolute top-1/3 -right-40 w-[600px] h-[600px] rounded-full opacity-35 blur-3xl"
          style={{
            background: 'radial-gradient(circle, rgba(5, 150, 105, 0.10) 0%, transparent 70%)',
          }}
        />
        <div
          className="absolute -bottom-40 left-1/3 w-[500px] h-[500px] rounded-full opacity-30 blur-3xl"
          style={{
            background: 'radial-gradient(circle, rgba(99, 102, 241, 0.08) 0%, transparent 70%)',
          }}
        />
      </div>

      {/* ── Top Header ── */}
      <header className="relative z-10 px-4 sm:px-6 py-4 border-b border-slate-200/80 bg-white/90 backdrop-blur-md sticky top-0 shadow-xs">
        <div className="max-w-6xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-3">
          {/* Brand Logo */}
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl flex items-center justify-center text-white text-xl font-black bg-gradient-to-br from-teal-700 to-cyan-800 shadow-md shadow-teal-900/15 border border-teal-600/30">
              ✚
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-xl font-black text-slate-900 leading-tight tracking-tight">
                  MediKiosk
                </h1>
                <span className="text-[10px] font-extrabold uppercase tracking-wider bg-teal-100/80 text-teal-800 px-2 py-0.5 rounded-full border border-teal-200">
                  Gov OPD
                </span>
              </div>
              <p className="text-[11px] font-bold text-teal-700 tracking-wider uppercase">
                Digital Hospital Healthcare Platform
              </p>
            </div>
          </div>

          {/* Interactive Multilingual Selector Pills */}
          <div className="flex items-center gap-1.5 flex-wrap justify-center sm:justify-end">
            {SUPPORTED_LANGUAGES.map((lang) => {
              const isSelected = language === lang.code
              return (
                <button
                  key={lang.code}
                  type="button"
                  onClick={() => handleSelectLanguage(lang.code)}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-black border transition-all cursor-pointer shadow-xs active:scale-95 ${
                    isSelected
                      ? 'bg-amber-50 border-amber-400 text-amber-950 ring-2 ring-amber-300 scale-105'
                      : 'bg-slate-50 hover:bg-slate-100 border-slate-200 text-slate-700 hover:text-slate-900'
                  }`}
                  title={`Switch language to ${lang.englishName}`}
                  aria-label={`Switch language to ${lang.englishName}`}
                >
                  <span>{lang.nativeName}</span>
                </button>
              )
            })}
          </div>
        </div>
      </header>

      {/* ── Main Hero Content ── */}
      <main className="relative z-10 flex-1 flex flex-col items-center justify-center px-4 py-8 sm:py-12 max-w-6xl mx-auto w-full">
        {/* Intro Badge & Heading */}
        <div
          className={`text-center mb-8 sm:mb-10 transition-all duration-700 ${
            mounted ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4'
          }`}
        >
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full border border-teal-200 bg-teal-50 text-teal-900 text-xs sm:text-sm font-bold mb-4 shadow-xs">
            <span className="w-2 h-2 rounded-full bg-teal-600 animate-pulse" />
            <span>{text.badge}</span>
          </div>

          <h2 className="text-3xl sm:text-5xl lg:text-6xl font-black text-slate-900 leading-tight tracking-tight mb-3">
            {text.mainQuestion}
            <br />
            <span className="bg-gradient-to-r from-teal-700 via-cyan-700 to-indigo-700 bg-clip-text text-transparent text-2xl sm:text-4xl lg:text-5xl font-extrabold block mt-1">
              {text.subQuestion}
            </span>
          </h2>

          <p className="text-sm sm:text-base text-slate-600 max-w-2xl mx-auto font-medium mt-2">
            {text.subtitle}
          </p>
        </div>

        {/* ── 3 Role Cards with Crisp Icons & Localized Content ── */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 w-full">
          {/* 1. Kiosk Card */}
          <div
            className={`transition-all duration-700 ${
              mounted ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-6'
            }`}
            style={{ transitionDelay: '80ms' }}
          >
            <div
              id="card-role-kiosk"
              onClick={() => navigate('/kiosk')}
              className="group relative h-full flex flex-col justify-between bg-white rounded-3xl border-2 border-slate-200/90 hover:border-teal-500 p-6 sm:p-7 transition-all duration-300 cursor-pointer shadow-md hover:shadow-xl hover:-translate-y-1"
            >
              <div>
                <div className="flex items-center justify-between mb-5">
                  <div className="w-14 h-14 rounded-2xl flex items-center justify-center border-2 transition-all duration-200 shadow-xs bg-teal-50 border-teal-200 group-hover:border-teal-400 group-hover:bg-teal-100/80 text-teal-700">
                    <HospitalKioskIcon className="w-8 h-8" />
                  </div>
                  <span className="text-xs font-extrabold px-3 py-1 rounded-full border shadow-xs bg-teal-50 border-teal-200 text-teal-800">
                    Walk-In • OPD Kiosk
                  </span>
                </div>

                <div className="mb-3">
                  <h3 className="text-2xl font-black text-slate-900 leading-snug group-hover:text-teal-900 transition-colors">
                    {text.kioskTitle}
                  </h3>
                  <p className="text-xs font-bold text-slate-500 mt-0.5">
                    Hospital Kiosk • OPD Registration
                  </p>
                </div>

                <p className="text-sm font-medium text-slate-700 leading-relaxed mb-4">
                  {text.kioskDesc}
                </p>

                <div className="flex flex-wrap gap-1.5 mb-6">
                  {['Voice + Touch Assisted', 'Instant OPD Token', 'Symptom Triage'].map((feat) => (
                    <span
                      key={feat}
                      className="text-[11px] font-semibold text-slate-600 bg-slate-50 border border-slate-200 px-2.5 py-1 rounded-lg"
                    >
                      {feat}
                    </span>
                  ))}
                </div>
              </div>

              <div className="pt-2 border-t border-slate-100 mt-auto">
                <button
                  type="button"
                  tabIndex={-1}
                  className="w-full py-3.5 px-4 rounded-2xl font-extrabold text-sm sm:text-base border shadow-sm transition-all duration-200 flex items-center justify-center gap-2 cursor-pointer bg-teal-700 hover:bg-teal-800 text-white border-teal-600 active:scale-98"
                >
                  <span>{text.kioskAction}</span>
                  <span className="text-lg transition-transform group-hover:translate-x-1">➔</span>
                </button>
              </div>
            </div>
          </div>

          {/* 2. Patient Account Card */}
          <div
            className={`transition-all duration-700 ${
              mounted ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-6'
            }`}
            style={{ transitionDelay: '180ms' }}
          >
            <div
              id="card-role-patient"
              onClick={() => navigate('/patient')}
              className="group relative h-full flex flex-col justify-between bg-white rounded-3xl border-2 border-slate-200/90 hover:border-emerald-500 p-6 sm:p-7 transition-all duration-300 cursor-pointer shadow-md hover:shadow-xl hover:-translate-y-1"
            >
              <div>
                <div className="flex items-center justify-between mb-5">
                  <div className="w-14 h-14 rounded-2xl flex items-center justify-center border-2 transition-all duration-200 shadow-xs bg-emerald-50 border-emerald-200 group-hover:border-emerald-400 group-hover:bg-emerald-100/80 text-emerald-700">
                    <PatientDashboardIcon className="w-8 h-8" />
                  </div>
                  <span className="text-xs font-extrabold px-3 py-1 rounded-full border shadow-xs bg-emerald-50 border-emerald-200 text-emerald-800">
                    Personal Health Account
                  </span>
                </div>

                <div className="mb-3">
                  <h3 className="text-2xl font-black text-slate-900 leading-snug group-hover:text-emerald-900 transition-colors">
                    {text.patientTitle}
                  </h3>
                  <p className="text-xs font-bold text-slate-500 mt-0.5">
                    Patient Dashboard • Medical Portal
                  </p>
                </div>

                <p className="text-sm font-medium text-slate-700 leading-relaxed mb-4">
                  {text.patientDesc}
                </p>

                <div className="flex flex-wrap gap-1.5 mb-6">
                  {['Visit History & Summaries', 'Digital Prescriptions', 'ABHA ID Linking'].map((feat) => (
                    <span
                      key={feat}
                      className="text-[11px] font-semibold text-slate-600 bg-slate-50 border border-slate-200 px-2.5 py-1 rounded-lg"
                    >
                      {feat}
                    </span>
                  ))}
                </div>
              </div>

              <div className="pt-2 border-t border-slate-100 mt-auto">
                <button
                  type="button"
                  tabIndex={-1}
                  className="w-full py-3.5 px-4 rounded-2xl font-extrabold text-sm sm:text-base border shadow-sm transition-all duration-200 flex items-center justify-center gap-2 cursor-pointer bg-emerald-700 hover:bg-emerald-800 text-white border-emerald-600 active:scale-98"
                >
                  <span>{text.patientAction}</span>
                  <span className="text-lg transition-transform group-hover:translate-x-1">➔</span>
                </button>
              </div>
            </div>
          </div>

          {/* 3. Clinician Card */}
          <div
            className={`transition-all duration-700 ${
              mounted ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-6'
            }`}
            style={{ transitionDelay: '280ms' }}
          >
            <div
              id="card-role-clinician"
              onClick={() => navigate('/clinician')}
              className="group relative h-full flex flex-col justify-between bg-white rounded-3xl border-2 border-slate-200/90 hover:border-indigo-500 p-6 sm:p-7 transition-all duration-300 cursor-pointer shadow-md hover:shadow-xl hover:-translate-y-1"
            >
              <div>
                <div className="flex items-center justify-between mb-5">
                  <div className="w-14 h-14 rounded-2xl flex items-center justify-center border-2 transition-all duration-200 shadow-xs bg-indigo-50 border-indigo-200 group-hover:border-indigo-400 group-hover:bg-indigo-100/80 text-indigo-700">
                    <DoctorLoginIcon className="w-8 h-8" />
                  </div>
                  <span className="text-xs font-extrabold px-3 py-1 rounded-full border shadow-xs bg-indigo-50 border-indigo-200 text-indigo-800">
                    Doctor Portal
                  </span>
                </div>

                <div className="mb-3">
                  <h3 className="text-2xl font-black text-slate-900 leading-snug group-hover:text-indigo-900 transition-colors">
                    {text.clinicianTitle}
                  </h3>
                  <p className="text-xs font-bold text-slate-500 mt-0.5">
                    Clinician Console • Patient Queue
                  </p>
                </div>

                <p className="text-sm font-medium text-slate-700 leading-relaxed mb-4">
                  {text.clinicianDesc}
                </p>

                <div className="flex flex-wrap gap-1.5 mb-6">
                  {['AI Clinical Summaries', 'Scanned Prescriptions', 'Patient Queue View'].map((feat) => (
                    <span
                      key={feat}
                      className="text-[11px] font-semibold text-slate-600 bg-slate-50 border border-slate-200 px-2.5 py-1 rounded-lg"
                    >
                      {feat}
                    </span>
                  ))}
                </div>
              </div>

              <div className="pt-2 border-t border-slate-100 mt-auto">
                <button
                  type="button"
                  tabIndex={-1}
                  className="w-full py-3.5 px-4 rounded-2xl font-extrabold text-sm sm:text-base border shadow-sm transition-all duration-200 flex items-center justify-center gap-2 cursor-pointer bg-indigo-700 hover:bg-indigo-800 text-white border-indigo-600 active:scale-98"
                >
                  <span>{text.clinicianAction}</span>
                  <span className="text-lg transition-transform group-hover:translate-x-1">➔</span>
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* ── Clean Bottom Information Tip ── */}
        <div
          className={`mt-10 sm:mt-12 w-full max-w-4xl transition-all duration-700 ${
            mounted ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4'
          }`}
          style={{ transitionDelay: '380ms' }}
        >
          <div className="flex flex-col sm:flex-row items-center sm:items-start gap-4 p-5 rounded-3xl bg-white border-2 border-emerald-200/80 shadow-md">
            <div className="w-12 h-12 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-800 flex items-center justify-center text-2xl shrink-0">
              💡
            </div>
            <div className="text-center sm:text-left flex-1">
              <h4 className="text-base font-extrabold text-emerald-950">
                {text.tipTitle}
              </h4>
              <p className="text-xs sm:text-sm text-slate-600 mt-1 leading-relaxed">
                {text.tipDesc}
              </p>
            </div>
            <button
              type="button"
              onClick={() => navigate('/patient')}
              className="px-4 py-2 rounded-xl text-xs font-bold text-emerald-900 bg-emerald-100 hover:bg-emerald-200 border border-emerald-300 cursor-pointer shrink-0 transition-colors"
            >
              {text.tipBtn}
            </button>
          </div>
        </div>
      </main>

      {/* ── Footer ── */}
      <footer className="relative z-10 border-t border-slate-200/80 bg-white/70 px-6 py-4 mt-auto">
        <div className="max-w-6xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-3 text-xs font-semibold text-slate-500">
          <div className="flex items-center gap-2.5">
            <span className="w-2 h-2 rounded-full bg-emerald-500" />
            <span>{text.footerCert}</span>
          </div>
          <div>
            <span>MediKiosk Digital OPD Platform © 2026</span>
          </div>
        </div>
      </footer>
    </div>
  )
}
