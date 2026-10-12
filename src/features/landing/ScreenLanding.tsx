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
  voicePrompt: string
  listenBtn: string
  featVoiceTitle: string
  featVoiceDesc: string
  featOcrTitle: string
  featOcrDesc: string
  featTriageTitle: string
  featTriageDesc: string
  featTokenTitle: string
  featTokenDesc: string
}

const LANDING_TEXTS: Record<SupportedLanguage, LandingContent> = {
  mr: {
    badge: 'सरकारी रुग्णालय ओपीडी डिजिटल पोर्टल • Government Hospital OPD Portal',
    mainQuestion: 'आम्ही आज तुम्हाला कशी मदत करू शकतो?',
    subQuestion: 'How can we help you today?',
    subtitle: 'खालीलपैकी योग्य पर्याय निवडून आपल्या ओपीडी सेवा पोर्टलवर जा',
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
    voicePrompt: 'सरकारी रुग्णालय ओपीडी पोर्टलमध्ये आपले स्वागत आहे. आम्ही आज तुम्हाला कशी मदत करू शकतो? ओपीडी किओस्क, माझे आरोग्य खाते किंवा डॉक्टर पोर्टल निवडा.',
    listenBtn: '🔊 आवाजाने ऐका (Text to Voice)',
    featVoiceTitle: 'आवाज संवाद (Multilingual Voice AI)',
    featVoiceDesc: 'मराठी, हिंदी आणि ५ प्रादेशिक भाषांमध्ये सहज आवाज संवाद',
    featOcrTitle: 'स्मार्ट औषध चिठ्ठी स्कॅनर (AI OCR)',
    featOcrDesc: 'जुन्या हस्तलिखित चिठ्ठ्या आणि लॅब रिपोर्टचे त्वरित डिजिटायझेशन',
    featTriageTitle: 'स्वयंचलित ओपीडी वर्गवारी (Auto-Triage)',
    featTriageDesc: 'लक्षणांवरून योग्य डॉक्टर, ओपीडी कक्ष आणि रूम नंबर वाटप',
    featTokenTitle: 'त्वरित डिजिटल टोकन पर्ची',
    featTokenDesc: 'प्रतीक्षा वेळेची माहिती आणि छापील टोकन पावती',
  },
  hi: {
    badge: 'सरकारी अस्पताल ओपीडी डिजिटल पोर्टल • Government Hospital OPD Portal',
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
    voicePrompt: 'सरकारी अस्पताल ओपीडी पोर्टल में आपका स्वागत है। आज हम आपकी क्या सहायता कर सकते हैं? ओपीडी कियोस्क, मेरा स्वास्थ्य खाता या डॉक्टर पोर्टल चुनें।',
    listenBtn: '🔊 आवाज़ से सुनें (Text to Voice)',
    featVoiceTitle: 'वॉइस संवाद (Multilingual Voice AI)',
    featVoiceDesc: 'हिंदी, मराठी और 5 क्षेत्रीय भाषाओं में सहज आवाज़ सहायता',
    featOcrTitle: 'स्मार्ट पर्चा स्कैनर (AI OCR)',
    featOcrDesc: 'पुराने हस्तलिखित पर्चे और लैब रिपोर्ट का त्वरित डिजिटलीकरण',
    featTriageTitle: 'स्वचालित ओपीडी वर्गीकरण (Auto-Triage)',
    featTriageDesc: 'लक्षणों के आधार पर सही डॉक्टर और कमरा नंबर का आवंटन',
    featTokenTitle: 'त्वरित डिजिटल टोकन पर्ची',
    featTokenDesc: 'प्रतीक्षा समय की सटीक जानकारी और प्रिंट योग्य टोकन पर्ची',
  },
  en: {
    badge: 'Government Hospital OPD Portal • Digital Health Platform',
    mainQuestion: 'How can we help you today?',
    subQuestion: 'Select your role to get started',
    subtitle: 'Choose your portal below to proceed with your OPD consultation',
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
    voicePrompt: 'Welcome to Government Hospital OPD Portal. How can we help you today? Please choose OPD Kiosk, Patient Dashboard, or Doctor Portal.',
    listenBtn: '🔊 Listen Aloud (Text to Voice)',
    featVoiceTitle: 'Multilingual Voice AI',
    featVoiceDesc: 'Speak naturally in Marathi, Hindi, English, Tamil, Bengali & Telugu',
    featOcrTitle: 'AI Prescription Digitizer',
    featOcrDesc: 'Scan handwritten doctor prescriptions & lab reports instantly',
    featTriageTitle: 'Smart Auto-Triage & Routing',
    featTriageDesc: 'Automatically routes patient symptoms to the correct specialist & OPD room',
    featTokenTitle: 'Instant Token & Waiting Estimate',
    featTokenDesc: 'Generates instant token slips with queue position & estimated wait times',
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
    voicePrompt: 'அரசு மருத்துவமனை OPD போர்ட்டலுக்கு வரவேற்கிறோம். இன்று உங்களுக்கு எவ்வாறு உதவலாம்? OPD கியோஸ்க், நோயாளி கணக்கு அல்லது மருத்துவர் போர்ட்டலைத் தேர்ந்தெடுக்கவும்.',
    listenBtn: '🔊 குரலில் கேட்க (Text to Voice)',
    featVoiceTitle: 'குரல் உதவி (Multilingual Voice AI)',
    featVoiceDesc: 'தமிழ், இந்தி மற்றும் 5 மொழிகளில் இயற்கை குரல் உரையாடல்',
    featOcrTitle: 'மருத்துவ சீட்டு ஸ்கேனர் (AI OCR)',
    featOcrDesc: 'பழைய மருத்துவ சீட்டுகளை உடனே டிஜிட்டல் ஆக்குங்கள்',
    featTriageTitle: 'தானியங்கி OPD பிரிவு (Auto-Triage)',
    featTriageDesc: 'அறிகுறிகளின் அடிப்படையில் சரியான மருத்துவர் அறை ஒதுக்கீடு',
    featTokenTitle: 'உடனடி டோக்கன் சீட்டு',
    featTokenDesc: 'காத்திருப்பு நேரத்துடன் உடனடி டோக்கன் சீட்டு பெறலாம்',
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
    voicePrompt: 'সরকারি হাসপাতাল ওপিডি পোর্টালে আপনাকে স্বাগতম। আজ আমরা আপনাকে কীভাবে সাহায্য করতে পারি? ওপিডি কিওস্ক, রোগীর স্বাস্থ্য অ্যাকাউন্ট अथवा ডাক্তার পোর্টাল পছন্দ করুন।',
    listenBtn: '🔊 কিওস্ক বার্তা শুনুন (Text to Voice)',
    featVoiceTitle: 'ভয়েস অ্যাসিস্ট্যান্ট (Multilingual Voice AI)',
    featVoiceDesc: 'বাংলা, হিন্দি ও প্রসংগীয় ৫টি ভাষায় ভয়েস ইন্টারভিউ',
    featOcrTitle: 'স্মার্ট প্রেসক্রিপশন স্ক্যানার (AI OCR)',
    featOcrDesc: 'হাতে লেখা ডাক্তার প্রেসক্রিপশন ও রিপোর্ট অটো ডিজিটাইজ করুন',
    featTriageTitle: 'স্বয়ংক্রিয় ওপিডি ট্রায়াজ (Auto-Triage)',
    featTriageDesc: 'রোগের লক্ষণ দেখে সঠিক ডাক্তার ও ঘর নাম্বার নির্ধারণ',
    featTokenTitle: 'ইনস্ট্যান্ট টোকেন স্লিপ',
    featTokenDesc: 'ওয়েটিং টাইম সহ সাথে সাথে টোকেন স্লিপ প্রিন্ট নিন',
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
    voicePrompt: 'ప్రభుత్వ ఆసుపత్రి ఓపిడి పోర్టల్‌కు స్వాగతం. నేడు మేము మీకు ఎలా సహాయం చేయగలము? ఓపిడి కియోస్క్, నా ఆరోగ్య ఖాతా లేదా డాక్టర్ పోర్టల్ ఎంచుకోండి.',
    listenBtn: '🔊 వాయిస్‌లో వినండి (Text to Voice)',
    featVoiceTitle: 'వాయిస్ అసిస్టెంట్ (Multilingual Voice AI)',
    featVoiceDesc: 'తెలుగు, హిందీ మరియు 5 ప్రాంతీయ భాషలలో వాయిస్ సంభాషణ',
    featOcrTitle: 'స్మార్ట్ ప్రిస్క్రిప్షన్ స్కానర్ (AI OCR)',
    featOcrDesc: 'చేతిరాత ప్రిస్క్రిప్షన్లను తక్షణమే డిజిటలైజ్ చేయండి',
    featTriageTitle: 'ఆటోమేటిక్ ఓపిడి ట్రయేజ్ (Auto-Triage)',
    featTriageDesc: 'లక్షణాల ఆధారంగా సరైన డాక్టర్ మరియు గది కేటాయింపు',
    featTokenTitle: 'తక్షణ టోకెన్ స్లిప్',
    featTokenDesc: 'వేచి ఉండే సమయంతో తక్షణ టోకెన్ రసీదు పొందండి',
  },
}

// ─── SVG Icons ────────────────────────────────────────────────────────────────

function HospitalKioskIcon({ className }: { className?: string }) {
  return (
    <svg className={className || 'w-6 h-6'} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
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
    <svg className={className || 'w-6 h-6'} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2" />
      <circle cx="12" cy="7" r="4" />
      <path d="M16 3.13a4 4 0 0 1 0 7.75" />
    </svg>
  )
}

function DoctorLoginIcon({ className }: { className?: string }) {
  return (
    <svg className={className || 'w-6 h-6'} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M4.8 2.3A.3.3 0 1 0 5 2H4a2 2 0 0 0-2 2v5a6 6 0 0 0 6 6v0a6 6 0 0 0 6-6V4a2 2 0 0 0-2-2h-1a.2.2 0 1 0 .3.3" />
      <path d="M8 15v1a6 6 0 0 0 6 6v0a6 6 0 0 0 6-6v-4" />
      <circle cx="20" cy="10" r="2" />
    </svg>
  )
}

// ─── Main Component ──────────────────────────────────────────────────────────

export function ScreenLanding() {
  const navigate = useNavigate()
  const {
    language,
    setLanguage,
    isSpeaking,
    isVoiceEnabled,
    toggleVoice,
    playAudio,
    stopAudio,
    setScreenAudio,
    setIsSettingsOpen,
  } = useKiosk()
  const [mounted, setMounted] = useState(false)

  useEffect(() => {
    const t = setTimeout(() => setMounted(true), 40)
    return () => clearTimeout(t)
  }, [])

  const currentLang: SupportedLanguage = LANDING_TEXTS[language] ? language : 'hi'
  const text = LANDING_TEXTS[currentLang]

  useEffect(() => {
    setScreenAudio(text.voicePrompt)
  }, [language, text.voicePrompt, setScreenAudio])

  const handleSelectLanguage = (code: SupportedLanguage) => {
    setLanguage(code)
    const newText = LANDING_TEXTS[code] ? LANDING_TEXTS[code].voicePrompt : text.voicePrompt
    playAudio(newText)
  }

  const handleToggleSpeakText = () => {
    if (isSpeaking) {
      stopAudio()
    } else {
      playAudio(text.voicePrompt)
    }
  }

  return (
    <div className="min-h-screen flex flex-col text-slate-800 relative selection:bg-teal-200 selection:text-teal-900 overflow-x-hidden"
      style={{ background: 'linear-gradient(160deg, #f0fdfa 0%, #e0f2fe 35%, #f8fafc 70%, #f0fdf4 100%)' }}>

      {/* ─── Decorative background orbs ─── */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden z-0" aria-hidden="true">
        <div className="absolute -top-32 -left-32 w-96 h-96 rounded-full opacity-20"
          style={{ background: 'radial-gradient(circle, #0d9488 0%, transparent 70%)' }} />
        <div className="absolute top-1/3 -right-40 w-[28rem] h-[28rem] rounded-full opacity-15"
          style={{ background: 'radial-gradient(circle, #0ea5e9 0%, transparent 70%)' }} />
        <div className="absolute bottom-0 left-1/4 w-80 h-80 rounded-full opacity-10"
          style={{ background: 'radial-gradient(circle, #6366f1 0%, transparent 70%)' }} />
        {/* Subtle grid pattern */}
        <div className="absolute inset-0 opacity-[0.025]"
          style={{ backgroundImage: 'linear-gradient(#0f766e 1px, transparent 1px), linear-gradient(90deg, #0f766e 1px, transparent 1px)', backgroundSize: '48px 48px' }} />
      </div>

      {/* ─── HEADER ─── */}
      <header className="relative z-20 sticky top-0 px-4 sm:px-8 py-0"
        style={{ background: 'rgba(255,255,255,0.82)', backdropFilter: 'blur(20px)', borderBottom: '1px solid rgba(13,148,136,0.15)', boxShadow: '0 1px 24px 0 rgba(13,148,136,0.08)' }}>
        <div className="max-w-7xl mx-auto flex flex-col lg:flex-row items-center justify-between gap-0 py-3">
          {/* Brand */}
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl flex items-center justify-center text-white text-xl font-black shrink-0"
              style={{ background: 'linear-gradient(135deg, #0f766e 0%, #0d9488 60%, #14b8a6 100%)', boxShadow: '0 4px 14px rgba(13,148,136,0.4)' }}>
              ✚
            </div>
            <div>
              <div className="flex items-center gap-2.5">
                <h1 className="text-xl font-black tracking-tight leading-none"
                  style={{ background: 'linear-gradient(90deg, #0f766e, #0369a1)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>
                  MediKiosk
                </h1>
                <span className="text-[10px] font-bold uppercase tracking-widest px-2.5 py-1 rounded-full border"
                  style={{ background: 'linear-gradient(90deg, #f0fdfa, #e0f2fe)', color: '#0f766e', borderColor: 'rgba(13,148,136,0.25)' }}>
                  Gov OPD Kiosk
                </span>
              </div>
              <p className="text-[10.5px] font-semibold tracking-wider uppercase mt-0.5" style={{ color: '#64748b' }}>
                Digital Hospital OPD Healthcare Platform
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5 flex-wrap justify-center lg:justify-end mt-2 lg:mt-0">
            {/* Language Switcher */}
            <div className="flex flex-wrap gap-1 p-1 rounded-2xl border"
              style={{ background: 'rgba(240,253,250,0.8)', borderColor: 'rgba(13,148,136,0.18)', boxShadow: 'inset 0 1px 3px rgba(13,148,136,0.06)' }}>
              {SUPPORTED_LANGUAGES.map((lang) => {
                const isSelected = language === lang.code
                return (
                  <button
                    key={lang.code}
                    type="button"
                    onClick={() => handleSelectLanguage(lang.code)}
                    className="px-3 py-1.5 rounded-xl text-xs font-semibold transition-all duration-200 cursor-pointer"
                    style={isSelected ? {
                      background: 'linear-gradient(135deg, #0f766e, #0d9488)',
                      color: 'white',
                      boxShadow: '0 2px 8px rgba(13,148,136,0.35)',
                      fontWeight: 700,
                    } : { color: '#475569' }}
                    title={`Switch language to ${lang.englishName}`}
                    aria-label={`Switch language to ${lang.englishName}`}
                  >
                    <span>{lang.nativeName}</span>
                  </button>
                )
              })}
            </div>

            {/* Voice & Settings Toggles */}
            <div className="flex items-center gap-1.5 p-1 rounded-2xl border"
              style={{ background: 'rgba(240,253,250,0.8)', borderColor: 'rgba(13,148,136,0.18)' }}>
              <button
                type="button"
                onClick={toggleVoice}
                className="px-3 py-1.5 rounded-xl text-xs font-semibold transition-all duration-200 cursor-pointer flex items-center gap-1.5"
                style={isVoiceEnabled ? {
                  background: 'linear-gradient(135deg, #0f766e, #0d9488)',
                  color: 'white',
                  boxShadow: '0 2px 8px rgba(13,148,136,0.35)',
                  fontWeight: 700,
                } : { color: '#475569' }}
                title={isVoiceEnabled ? 'Voice Auto-Reader Enabled (Click to mute)' : 'Voice Auto-Reader Muted (Click to enable)'}
              >
                <span>{isVoiceEnabled ? '🔊' : '🔇'}</span>
                <span>{isVoiceEnabled ? 'Voice: ON' : 'Voice: OFF'}</span>
              </button>
              <button
                type="button"
                onClick={() => setIsSettingsOpen(true)}
                className="px-3 py-1.5 rounded-xl text-xs font-semibold transition-all duration-200 cursor-pointer flex items-center gap-1 hover:bg-teal-50"
                style={{ color: '#475569', border: '1px solid rgba(13,148,136,0.15)' }}
                title="Open Accessibility Settings"
              >
                <span>⚙️</span>
                <span>सुगम्यता</span>
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* ─── HERO SECTION ─── */}
      <main className="relative z-10 flex-1 flex flex-col items-center px-4 sm:px-6 pt-12 pb-16 sm:pt-16 sm:pb-20 max-w-7xl mx-auto w-full">

        {/* Hero badge + headline */}
        <div className={`text-center mb-12 sm:mb-14 max-w-4xl mx-auto transition-all duration-700 ${mounted ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-6'}`}>

          {/* Intro badge */}
          <div className="inline-flex items-center gap-2.5 px-4 py-1.5 rounded-full mb-7 border text-xs font-semibold"
            style={{ background: 'linear-gradient(90deg, rgba(240,253,250,0.9), rgba(224,242,254,0.9))', borderColor: 'rgba(13,148,136,0.25)', color: '#0f766e', boxShadow: '0 2px 12px rgba(13,148,136,0.12)' }}>
            <span className="w-2 h-2 rounded-full animate-pulse" style={{ background: '#0d9488' }} />
            <span>{text.badge}</span>
          </div>

          <h2 className="text-4xl sm:text-6xl font-black tracking-tight leading-tight mb-4"
            style={{ background: 'linear-gradient(135deg, #0f172a 0%, #0f766e 50%, #0369a1 100%)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>
            {text.mainQuestion}
          </h2>
          <p className="text-xl sm:text-2xl font-bold mb-4" style={{ color: '#334155' }}>
            {text.subQuestion}
          </p>
          <p className="text-sm sm:text-base max-w-2xl mx-auto leading-relaxed" style={{ color: '#64748b' }}>
            {text.subtitle}
          </p>

          {/* Text-to-Voice button */}
          <div className="mt-8 flex justify-center">
            <button
              id="btn-landing-text-to-voice"
              type="button"
              onClick={handleToggleSpeakText}
              className="px-6 py-3 rounded-2xl font-bold text-sm border transition-all duration-300 flex items-center gap-3 cursor-pointer"
              style={isSpeaking ? {
                background: 'linear-gradient(135deg, #fef3c7, #fde68a)',
                borderColor: '#f59e0b',
                color: '#92400e',
                boxShadow: '0 4px 20px rgba(245,158,11,0.25)',
              } : {
                background: 'linear-gradient(135deg, #0f766e 0%, #0d9488 100%)',
                borderColor: '#0f766e',
                color: 'white',
                boxShadow: '0 4px 20px rgba(13,148,136,0.35)',
              }}
            >
              <span className="text-base">{isSpeaking ? '🔊' : '🗣️'}</span>
              <span>{isSpeaking ? 'बोलना जारी है... (रोकने के लिए टैप करें / Tap to Stop)' : text.listenBtn}</span>
            </button>
          </div>
        </div>

        {/* ─── Feature chip row ─── */}
        <div className={`w-full max-w-4xl mx-auto mb-12 sm:mb-14 transition-all duration-700 ${mounted ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4'}`}
          style={{ transitionDelay: '80ms' }}>
          <div className="flex flex-wrap items-center justify-center gap-2.5 py-3 px-5 rounded-2xl border"
            style={{ background: 'rgba(255,255,255,0.7)', borderColor: 'rgba(13,148,136,0.15)', boxShadow: '0 2px 16px rgba(13,148,136,0.07)' }}>
            {[
              { icon: '🎙️', label: 'Voice + Touch Assisted', color: '#0d9488' },
              { icon: '⚡', label: 'Instant OPD Token in < 2 Mins', color: '#f59e0b' },
              { icon: '🩺', label: 'Multi-Specialty Auto-Triage', color: '#6366f1' },
              { icon: '📜', label: 'AI Prescription Digitizer', color: '#0369a1' },
              { icon: '🔒', label: 'ABDM ABHA Compliant', color: '#16a34a' },
            ].map((pill, idx) => (
              <div key={idx} className="flex items-center gap-2 px-3 py-1.5 rounded-xl border text-xs font-semibold"
                style={{ background: 'rgba(255,255,255,0.85)', borderColor: 'rgba(0,0,0,0.06)', color: '#334155' }}>
                <span>{pill.icon}</span>
                <span style={{ color: pill.color }}>{pill.label}</span>
              </div>
            ))}
          </div>
        </div>

        {/* ─── 3 Main Role Cards ─── */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 w-full max-w-6xl mx-auto">

          {/* 1. OPD Kiosk Card */}
          <div className={`transition-all duration-700 ${mounted ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-6'}`}
            style={{ transitionDelay: '100ms' }}>
            <div
              id="card-role-kiosk"
              onClick={() => navigate('/kiosk')}
              className="group h-full flex flex-col justify-between rounded-3xl p-6 sm:p-7 cursor-pointer transition-all duration-300 hover:-translate-y-1"
              style={{
                background: 'linear-gradient(160deg, #ffffff 0%, #f0fdfa 100%)',
                border: '1.5px solid rgba(13,148,136,0.2)',
                boxShadow: '0 4px 24px rgba(13,148,136,0.10)',
              }}
              onMouseEnter={e => { (e.currentTarget as HTMLDivElement).style.boxShadow = '0 12px 40px rgba(13,148,136,0.22)'; (e.currentTarget as HTMLDivElement).style.borderColor = 'rgba(13,148,136,0.45)'; }}
              onMouseLeave={e => { (e.currentTarget as HTMLDivElement).style.boxShadow = '0 4px 24px rgba(13,148,136,0.10)'; (e.currentTarget as HTMLDivElement).style.borderColor = 'rgba(13,148,136,0.2)'; }}
            >
              <div>
                <div className="flex items-start justify-between mb-5">
                  <div className="w-14 h-14 rounded-2xl flex items-center justify-center"
                    style={{ background: 'linear-gradient(135deg, #ccfbf1, #99f6e4)', color: '#0f766e', boxShadow: '0 4px 12px rgba(13,148,136,0.2)' }}>
                    <HospitalKioskIcon className="w-7 h-7" />
                  </div>
                  <span className="text-[10.5px] font-bold uppercase tracking-wider px-3 py-1 rounded-full"
                    style={{ background: 'rgba(13,148,136,0.08)', color: '#0f766e', border: '1px solid rgba(13,148,136,0.2)' }}>
                    Walk-In • OPD Kiosk
                  </span>
                </div>
                <h3 className="text-2xl font-black mb-1 group-hover:text-teal-700 transition-colors" style={{ color: '#0f172a' }}>
                  {text.kioskTitle}
                </h3>
                <p className="text-xs font-semibold mb-3" style={{ color: '#94a3b8' }}>Hospital Kiosk • OPD Registration</p>
                <p className="text-sm leading-relaxed mb-5" style={{ color: '#475569' }}>{text.kioskDesc}</p>
                <div className="flex flex-wrap gap-1.5">
                  {['Voice Interview', 'Instant OPD Token', 'Doctor Triage'].map(feat => (
                    <span key={feat} className="text-[11px] font-semibold px-2.5 py-1 rounded-lg"
                      style={{ background: 'rgba(13,148,136,0.08)', color: '#0f766e', border: '1px solid rgba(13,148,136,0.15)' }}>
                      {feat}
                    </span>
                  ))}
                </div>
              </div>
              <div className="mt-6 pt-5" style={{ borderTop: '1px solid rgba(13,148,136,0.12)' }}>
                <button type="button" tabIndex={-1}
                  className="w-full py-3.5 px-4 rounded-2xl font-bold text-sm text-white flex items-center justify-center gap-2 transition-all duration-200"
                  style={{ background: 'linear-gradient(135deg, #0f766e 0%, #0d9488 100%)', boxShadow: '0 4px 16px rgba(13,148,136,0.35)' }}>
                  <span>{text.kioskAction}</span>
                  <span className="text-base transition-transform group-hover:translate-x-1.5">➔</span>
                </button>
              </div>
            </div>
          </div>

          {/* 2. Patient Account Card */}
          <div className={`transition-all duration-700 ${mounted ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-6'}`}
            style={{ transitionDelay: '180ms' }}>
            <div
              id="card-role-patient"
              onClick={() => navigate('/patient')}
              className="group h-full flex flex-col justify-between rounded-3xl p-6 sm:p-7 cursor-pointer transition-all duration-300 hover:-translate-y-1"
              style={{
                background: 'linear-gradient(160deg, #ffffff 0%, #f0fdf4 100%)',
                border: '1.5px solid rgba(22,163,74,0.18)',
                boxShadow: '0 4px 24px rgba(22,163,74,0.09)',
              }}
              onMouseEnter={e => { (e.currentTarget as HTMLDivElement).style.boxShadow = '0 12px 40px rgba(22,163,74,0.2)'; (e.currentTarget as HTMLDivElement).style.borderColor = 'rgba(22,163,74,0.4)'; }}
              onMouseLeave={e => { (e.currentTarget as HTMLDivElement).style.boxShadow = '0 4px 24px rgba(22,163,74,0.09)'; (e.currentTarget as HTMLDivElement).style.borderColor = 'rgba(22,163,74,0.18)'; }}
            >
              <div>
                <div className="flex items-start justify-between mb-5">
                  <div className="w-14 h-14 rounded-2xl flex items-center justify-center"
                    style={{ background: 'linear-gradient(135deg, #dcfce7, #bbf7d0)', color: '#15803d', boxShadow: '0 4px 12px rgba(22,163,74,0.18)' }}>
                    <PatientDashboardIcon className="w-7 h-7" />
                  </div>
                  <span className="text-[10.5px] font-bold uppercase tracking-wider px-3 py-1 rounded-full"
                    style={{ background: 'rgba(22,163,74,0.07)', color: '#15803d', border: '1px solid rgba(22,163,74,0.2)' }}>
                    Personal Health Account
                  </span>
                </div>
                <h3 className="text-2xl font-black mb-1 group-hover:text-green-700 transition-colors" style={{ color: '#0f172a' }}>
                  {text.patientTitle}
                </h3>
                <p className="text-xs font-semibold mb-3" style={{ color: '#94a3b8' }}>Patient Dashboard • Medical Portal</p>
                <p className="text-sm leading-relaxed mb-5" style={{ color: '#475569' }}>{text.patientDesc}</p>
                <div className="flex flex-wrap gap-1.5">
                  {['Visit History', 'Digital Prescriptions', 'ABHA Linked'].map(feat => (
                    <span key={feat} className="text-[11px] font-semibold px-2.5 py-1 rounded-lg"
                      style={{ background: 'rgba(22,163,74,0.07)', color: '#15803d', border: '1px solid rgba(22,163,74,0.15)' }}>
                      {feat}
                    </span>
                  ))}
                </div>
              </div>
              <div className="mt-6 pt-5" style={{ borderTop: '1px solid rgba(22,163,74,0.12)' }}>
                <button type="button" tabIndex={-1}
                  className="w-full py-3.5 px-4 rounded-2xl font-bold text-sm text-white flex items-center justify-center gap-2 transition-all duration-200"
                  style={{ background: 'linear-gradient(135deg, #15803d 0%, #16a34a 100%)', boxShadow: '0 4px 16px rgba(22,163,74,0.32)' }}>
                  <span>{text.patientAction}</span>
                  <span className="text-base transition-transform group-hover:translate-x-1.5">➔</span>
                </button>
              </div>
            </div>
          </div>

          {/* 3. Doctor Portal Card */}
          <div className={`transition-all duration-700 ${mounted ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-6'}`}
            style={{ transitionDelay: '260ms' }}>
            <div
              id="card-role-clinician"
              onClick={() => navigate('/clinician')}
              className="group h-full flex flex-col justify-between rounded-3xl p-6 sm:p-7 cursor-pointer transition-all duration-300 hover:-translate-y-1"
              style={{
                background: 'linear-gradient(160deg, #ffffff 0%, #eef2ff 100%)',
                border: '1.5px solid rgba(99,102,241,0.18)',
                boxShadow: '0 4px 24px rgba(99,102,241,0.09)',
              }}
              onMouseEnter={e => { (e.currentTarget as HTMLDivElement).style.boxShadow = '0 12px 40px rgba(99,102,241,0.2)'; (e.currentTarget as HTMLDivElement).style.borderColor = 'rgba(99,102,241,0.4)'; }}
              onMouseLeave={e => { (e.currentTarget as HTMLDivElement).style.boxShadow = '0 4px 24px rgba(99,102,241,0.09)'; (e.currentTarget as HTMLDivElement).style.borderColor = 'rgba(99,102,241,0.18)'; }}
            >
              <div>
                <div className="flex items-start justify-between mb-5">
                  <div className="w-14 h-14 rounded-2xl flex items-center justify-center"
                    style={{ background: 'linear-gradient(135deg, #e0e7ff, #c7d2fe)', color: '#4338ca', boxShadow: '0 4px 12px rgba(99,102,241,0.18)' }}>
                    <DoctorLoginIcon className="w-7 h-7" />
                  </div>
                  <span className="text-[10.5px] font-bold uppercase tracking-wider px-3 py-1 rounded-full"
                    style={{ background: 'rgba(99,102,241,0.07)', color: '#4338ca', border: '1px solid rgba(99,102,241,0.2)' }}>
                    Doctor Portal
                  </span>
                </div>
                <h3 className="text-2xl font-black mb-1 group-hover:text-indigo-700 transition-colors" style={{ color: '#0f172a' }}>
                  {text.clinicianTitle}
                </h3>
                <p className="text-xs font-semibold mb-3" style={{ color: '#94a3b8' }}>Clinician Console • Patient Queue</p>
                <p className="text-sm leading-relaxed mb-5" style={{ color: '#475569' }}>{text.clinicianDesc}</p>
                <div className="flex flex-wrap gap-1.5">
                  {['AI Summaries', 'Scanned Rx OCR', 'Queue Management'].map(feat => (
                    <span key={feat} className="text-[11px] font-semibold px-2.5 py-1 rounded-lg"
                      style={{ background: 'rgba(99,102,241,0.07)', color: '#4338ca', border: '1px solid rgba(99,102,241,0.15)' }}>
                      {feat}
                    </span>
                  ))}
                </div>
              </div>
              <div className="mt-6 pt-5" style={{ borderTop: '1px solid rgba(99,102,241,0.12)' }}>
                <button type="button" tabIndex={-1}
                  className="w-full py-3.5 px-4 rounded-2xl font-bold text-sm text-white flex items-center justify-center gap-2 transition-all duration-200"
                  style={{ background: 'linear-gradient(135deg, #4338ca 0%, #6366f1 100%)', boxShadow: '0 4px 16px rgba(99,102,241,0.32)' }}>
                  <span>{text.clinicianAction}</span>
                  <span className="text-base transition-transform group-hover:translate-x-1.5">➔</span>
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* ─── Smart Capabilities Section ─── */}
        <div className={`mt-16 sm:mt-20 w-full max-w-6xl transition-all duration-700 ${mounted ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-6'}`}
          style={{ transitionDelay: '320ms' }}>

          <div className="text-center mb-8">
            <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full text-xs font-bold uppercase tracking-widest mb-4"
              style={{ background: 'rgba(13,148,136,0.08)', color: '#0f766e', border: '1px solid rgba(13,148,136,0.2)' }}>
              ⚡ Powered by AI
            </div>
            <h3 className="text-2xl sm:text-3xl font-black mb-2"
              style={{ background: 'linear-gradient(135deg, #0f172a, #0f766e)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>
              MediKiosk Smart Capabilities
            </h3>
            <p className="text-sm" style={{ color: '#64748b' }}>
              Built to reduce OPD waiting times and assist every patient seamlessly
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {/* Voice AI */}
            <div className="rounded-2xl p-5 transition-all duration-300 hover:-translate-y-0.5 cursor-default"
              style={{ background: 'linear-gradient(145deg, #f0f9ff, #e0f2fe)', border: '1.5px solid rgba(14,165,233,0.22)', boxShadow: '0 4px 20px rgba(14,165,233,0.1)' }}>
              <div className="w-10 h-10 rounded-xl flex items-center justify-center text-lg mb-3"
                style={{ background: 'linear-gradient(135deg, #bae6fd, #7dd3fc)', color: '#0369a1', boxShadow: '0 3px 10px rgba(14,165,233,0.25)' }}>
                🎙️
              </div>
              <h4 className="text-xs font-bold mb-1.5" style={{ color: '#0c4a6e' }}>{text.featVoiceTitle}</h4>
              <p className="text-[11px] font-medium leading-relaxed" style={{ color: '#0369a1' }}>{text.featVoiceDesc}</p>
            </div>

            {/* AI OCR */}
            <div className="rounded-2xl p-5 transition-all duration-300 hover:-translate-y-0.5 cursor-default"
              style={{ background: 'linear-gradient(145deg, #fffbeb, #fef3c7)', border: '1.5px solid rgba(245,158,11,0.25)', boxShadow: '0 4px 20px rgba(245,158,11,0.1)' }}>
              <div className="w-10 h-10 rounded-xl flex items-center justify-center text-lg mb-3"
                style={{ background: 'linear-gradient(135deg, #fde68a, #fcd34d)', color: '#92400e', boxShadow: '0 3px 10px rgba(245,158,11,0.25)' }}>
                📸
              </div>
              <h4 className="text-xs font-bold mb-1.5" style={{ color: '#78350f' }}>{text.featOcrTitle}</h4>
              <p className="text-[11px] font-medium leading-relaxed" style={{ color: '#92400e' }}>{text.featOcrDesc}</p>
            </div>

            {/* Auto-Triage */}
            <div className="rounded-2xl p-5 transition-all duration-300 hover:-translate-y-0.5 cursor-default"
              style={{ background: 'linear-gradient(145deg, #f0fdfa, #ccfbf1)', border: '1.5px solid rgba(13,148,136,0.22)', boxShadow: '0 4px 20px rgba(13,148,136,0.1)' }}>
              <div className="w-10 h-10 rounded-xl flex items-center justify-center text-lg mb-3"
                style={{ background: 'linear-gradient(135deg, #99f6e4, #5eead4)', color: '#0f766e', boxShadow: '0 3px 10px rgba(13,148,136,0.25)' }}>
                🩺
              </div>
              <h4 className="text-xs font-bold mb-1.5" style={{ color: '#134e4a' }}>{text.featTriageTitle}</h4>
              <p className="text-[11px] font-medium leading-relaxed" style={{ color: '#0f766e' }}>{text.featTriageDesc}</p>
            </div>

            {/* Digital Token */}
            <div className="rounded-2xl p-5 transition-all duration-300 hover:-translate-y-0.5 cursor-default"
              style={{ background: 'linear-gradient(145deg, #fdf4ff, #fae8ff)', border: '1.5px solid rgba(168,85,247,0.22)', boxShadow: '0 4px 20px rgba(168,85,247,0.1)' }}>
              <div className="w-10 h-10 rounded-xl flex items-center justify-center text-lg mb-3"
                style={{ background: 'linear-gradient(135deg, #e9d5ff, #d8b4fe)', color: '#7e22ce', boxShadow: '0 3px 10px rgba(168,85,247,0.25)' }}>
                🎫
              </div>
              <h4 className="text-xs font-bold mb-1.5" style={{ color: '#581c87' }}>{text.featTokenTitle}</h4>
              <p className="text-[11px] font-medium leading-relaxed" style={{ color: '#7e22ce' }}>{text.featTokenDesc}</p>
            </div>
          </div>
        </div>

        {/* ─── Tip / CTA Box ─── */}
        <div className={`mt-12 sm:mt-14 w-full max-w-5xl transition-all duration-700 ${mounted ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-6'}`}
          style={{ transitionDelay: '400ms' }}>
          <div className="flex flex-col sm:flex-row items-center sm:items-start gap-5 p-6 rounded-3xl border"
            style={{
              background: 'linear-gradient(145deg, rgba(255,255,255,0.9), rgba(240,253,250,0.85))',
              borderColor: 'rgba(13,148,136,0.2)',
              boxShadow: '0 8px 32px rgba(13,148,136,0.1)',
              backdropFilter: 'blur(12px)',
            }}>
            <div className="w-12 h-12 rounded-2xl flex items-center justify-center text-2xl shrink-0"
              style={{ background: 'linear-gradient(135deg, #d1fae5, #a7f3d0)', boxShadow: '0 4px 12px rgba(16,185,129,0.2)' }}>
              💡
            </div>
            <div className="text-center sm:text-left flex-1">
              <h4 className="text-sm font-black mb-1" style={{ color: '#0f172a' }}>{text.tipTitle}</h4>
              <p className="text-xs leading-relaxed" style={{ color: '#475569' }}>{text.tipDesc}</p>
            </div>
            <button
              type="button"
              onClick={() => navigate('/patient')}
              className="px-5 py-2.5 rounded-2xl text-xs font-bold text-white shrink-0 transition-all duration-200 hover:-translate-y-0.5"
              style={{ background: 'linear-gradient(135deg, #0f172a, #1e293b)', boxShadow: '0 4px 14px rgba(15,23,42,0.3)' }}
            >
              {text.tipBtn}
            </button>
          </div>
        </div>
      </main>

      {/* ─── FOOTER ─── */}
      <footer className="relative z-20 px-6 py-6 sm:py-7 mt-auto"
        style={{
          background: 'linear-gradient(90deg, rgba(15,118,110,0.06) 0%, rgba(3,105,161,0.06) 100%)',
          borderTop: '1px solid rgba(13,148,136,0.15)',
        }}>
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 text-xs font-semibold" style={{ color: '#334155' }}>
            <span className="w-2 h-2 rounded-full animate-pulse" style={{ background: '#16a34a' }} />
            <span>{text.footerCert}</span>
          </div>
          <div className="text-xs font-medium" style={{ color: '#64748b' }}>
            <span>MediKiosk Digital OPD Platform © 2026</span>
          </div>
        </div>
      </footer>
    </div>
  )
}
