import React, { useState, useEffect, useRef, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import { useKiosk } from '../../context/KioskContext'
import { KioskHeader } from '../../components/KioskHeader'
import { supabase } from '../../lib/supabase'
import {
  uploadDocumentToStorage,
  createDocumentRecord,
  processAndSaveOcr,
  StructuredDocumentJson,
  updateDocumentStructuredJson,
} from '../../services/digitizeService'
import { SupportedLanguage } from '../../services/translations'

interface ScannedDocItem {
  id: string
  storagePath: string
  previewUrl: string
  docType: string
  ocrStatus: string
  dateOnDocument?: string
  structuredJson?: StructuredDocumentJson
  createdAt: string
}

interface ScanContent {
  stepTitle: string
  audioPrompt: string
  heading: string
  subtitle: string
  takePhotoBtn: string
  demoRxBtn: string
  demoLabBtn: string
  scannedBadge: string
  processingStatus: string
  processingSub: string
  successAudio: string
  errorMsg: string
  scannedHeader: string
  sortedBadge: string
  rxLabel: string
  labLabel: string
  digitizedBadge: string
  viewExtractedBtn: string
  deleteBtn: string
  extractedTitle: string
  docDate: string
  diagnosesHeader: string
  medsHeader: string
  labHeader: string
  closeBtn: string
  skipBtn: string
  continueBtn: string
}

const SCAN_TEXTS: Record<SupportedLanguage, ScanContent> = {
  mr: {
    stepTitle: 'Step 3: जुने रिपोर्ट व औषधपत्रिका स्कॅन',
    audioPrompt: 'तुमच्याकडे कोणतेही जुने डॉक्टरांचे पर्चे, प्रयोगशाळा चाचणी अहवाल किंवा डिस्चार्ज कार्ड आहे का? फोटो काढण्यासाठी खालील मोठ्या कॅमेरा बटणावर क्लिक करा, किंवा कागदपत्रे नसल्यास पुढे जा.',
    heading: 'जुने प्रिस्क्रिप्शन किंवा तपासणी अहवालाचा फोटो घ्या',
    subtitle: 'तुमच्याकडे जुनी औषधपत्रिका, रक्त तपासणी किंवा डिस्चार्ज कार्ड आहे का? खालील कॅमेरा बटण दाबून फोटो काढा.',
    takePhotoBtn: 'फोटो काढा (Take Photo)',
    demoRxBtn: '⚡ नमुना औषधपत्रिका (Demo Rx)',
    demoLabBtn: '🧪 नमुना लॅब रिपोर्ट (Demo Lab)',
    scannedBadge: 'कागदपत्रे तपासली गेली',
    processingStatus: 'एआई द्वारे औषध चिठ्ठी व अहवाल वाचले जात आहेत...',
    processingSub: 'कृपया एक क्षण थांबा...',
    successAudio: 'कागदपत्र यशस्वीरीत्या स्कॅन करून जतन केले गेले आहे.',
    errorMsg: 'कागदपत्र स्कॅन करताना त्रुटी आली. कृपया पुन्हा प्रयत्न करा.',
    scannedHeader: 'स्कॅन केलेली कागदपत्रे',
    sortedBadge: 'तारीख अनुसार व्यवस्थित',
    rxLabel: 'पर्चा (Prescription)',
    labLabel: 'लॅब रिपोर्ट (Lab Report)',
    digitizedBadge: 'जाँचा गया',
    viewExtractedBtn: 'विवरण देखें',
    deleteBtn: 'हटाएँ',
    extractedTitle: 'पहचाने गए विवरण',
    docDate: 'दस्तावेज़ की तारीख',
    diagnosesHeader: 'बीमारियाँ (Diagnoses)',
    medsHeader: 'दवाइयाँ (Medications)',
    labHeader: 'जाँच रिपोर्ट (Lab Results)',
    closeBtn: 'बंद करें',
    skipBtn: 'पुढे जा, जुने कागदपत्रे नाहीत',
    continueBtn: 'Step 3 पूर्ण: नोंदणी सारांश पहा',
  },
  hi: {
    stepTitle: 'चरण 3: पुराने पर्चे व जाँच स्कैन',
    audioPrompt: 'क्या आपके पास कोई पुराना डॉक्टर का पर्चा, खून की जाँच रिपोर्ट या अस्पताल का डिस्चार्ज कार्ड है? नीचे दिए गए बड़े कैमरा बटन को दबाकर फ़ोटो लें, या यदि कोई पर्चा नहीं है तो आगे बढ़ें।',
    heading: 'पुराने पर्चे या जाँच रिपोर्ट की फ़ोटो लें',
    subtitle: 'क्या आपके पास कोई पुराना डॉक्टर का पर्चा, खून की जाँच या डिस्चार्ज कार्ड है? नीचे कैमरा बटन दबाकर फ़ोटो खींचें।',
    takePhotoBtn: 'फ़ोटो खींचें (Take Photo)',
    demoRxBtn: '⚡ नमूना पर्चा (Demo Rx)',
    demoLabBtn: '🧪 नमूना लैब रिपोर्ट (Demo Lab)',
    scannedBadge: 'दस्तावेज़ जाँचे गए',
    processingStatus: 'एआई द्वारा पर्चे की दवाइयाँ व जाँच पढ़ी जा रही हैं...',
    processingSub: 'कृपया एक क्षण प्रतीक्षा करें...',
    successAudio: 'दस्तावेज़ सफलतापूर्वक डिजिटाइज़ कर लिया गया है।',
    errorMsg: 'दस्तावेज़ स्कैन करने में त्रुटि आई। कृपया पुनः प्रयास करें।',
    scannedHeader: 'स्कैन किए गए दस्तावेज़',
    sortedBadge: 'तारीख अनुसार व्यवस्थित',
    rxLabel: 'पर्चा (Prescription)',
    labLabel: 'लैब रिपोर्ट (Lab Report)',
    digitizedBadge: 'जाँचा गया',
    viewExtractedBtn: 'विवरण देखें',
    deleteBtn: 'हटाएँ',
    extractedTitle: 'पहचाने गए विवरण',
    docDate: 'दस्तावेज़ की तारीख',
    diagnosesHeader: 'बीमारियाँ (Diagnoses)',
    medsHeader: 'दवाइयाँ (Medications)',
    labHeader: 'जाँच रिपोर्ट (Lab Results)',
    closeBtn: 'बंद करें',
    skipBtn: 'आगे बढ़ें, कोई पर्चा नहीं है',
    continueBtn: 'अगला चरण: डॉक्टर सारांश देखें',
  },
  en: {
    stepTitle: 'Step 3: Medical Document Scan',
    audioPrompt: "Have any old prescriptions, lab reports, or discharge papers? Let's take a photo, or skip if you don't have any.",
    heading: 'Take a photo of your medical documents',
    subtitle: 'Have any old prescriptions, lab reports, or discharge papers? Capture a quick photo below so the doctor has your complete history.',
    takePhotoBtn: 'Take Document Photo',
    demoRxBtn: '⚡ Sample Prescription (Demo Rx)',
    demoLabBtn: '🧪 Sample Lab Report (Demo Lab)',
    scannedBadge: 'Scanned',
    processingStatus: 'Digitizing prescriptions & lab values with AI OCR...',
    processingSub: 'Please wait a moment while AI processes your document...',
    successAudio: 'Document successfully digitized.',
    errorMsg: 'Failed to process document. Please try again.',
    scannedHeader: 'Scanned Documents',
    sortedBadge: 'Auto-sorted by Date',
    rxLabel: 'Prescription',
    labLabel: 'Lab Report',
    digitizedBadge: 'Digitized',
    viewExtractedBtn: 'View Extracted',
    deleteBtn: 'Delete',
    extractedTitle: 'Extracted Details',
    docDate: 'Document Date',
    diagnosesHeader: 'Diagnoses',
    medsHeader: 'Medications',
    labHeader: 'Lab Results',
    closeBtn: 'Close',
    skipBtn: "Skip, I don't have any",
    continueBtn: 'Continue to Summary',
  },
  ta: {
    stepTitle: 'படி 3: மருத்துவ ஆவணங்கள் ஸ்கேன்',
    audioPrompt: 'பழைய மருத்துவச் சீட்டுகள், ஆய்வக அறிக்கைகள் அல்லது டிஸ்சார்ஜ் தாள்கள் ஏதேனும் உள்ளதா? புகைப்படம் எடுக்க கீழே உள்ள கேமரா பொத்தானை அழுத்தவும்.',
    heading: 'உங்கள் மருத்துவ ஆவணங்களை படம் எடுக்கவும்',
    subtitle: 'பழைய மருந்துச் சீட்டுகள் அல்லது ஆய்வக அறிக்கைகள் இருந்தால் கீழே படம் எடுக்கவும்.',
    takePhotoBtn: 'புகைப்படம் எடுக்கவும் (Take Photo)',
    demoRxBtn: '⚡ மாதிரி மருந்துச் சீட்டு (Demo Rx)',
    demoLabBtn: '🧪 மாதிரி ஆய்வக அறிக்கை (Demo Lab)',
    scannedBadge: 'ஸ்கேன் செய்யப்பட்டது',
    processingStatus: 'AI மூலம் சீட்டு மற்றும் அறிக்கைகள் படிக்கப்படுகின்றன...',
    processingSub: 'தயவுசெய்து சிறிது நேரம் காத்திருக்கவும்...',
    successAudio: 'ஆவணம் வெற்றிகரமாக ஸ்கேன் செய்யப்பட்டது.',
    errorMsg: 'ஆவணத்தை ஸ்கேன் செய்வதில் பிழை ஏற்பட்டது. தயவுசெய்து மீண்டும் முயற்சிக்கவும்.',
    scannedHeader: 'ஸ்கேன் செய்யப்பட்ட ஆவணங்கள்',
    sortedBadge: 'தேதி அடிப்படையில் வரிசைப்படுத்தப்பட்டது',
    rxLabel: 'மருந்துச் சீட்டு (Prescription)',
    labLabel: 'ஆய்வக அறிக்கை (Lab Report)',
    digitizedBadge: 'சரிபார்க்கப்பட்டது',
    viewExtractedBtn: 'விவரங்களைப் பார்',
    deleteBtn: 'நீக்கு',
    extractedTitle: 'கண்டறியப்பட்ட விவரங்கள்',
    docDate: 'ஆவணத்தின் தேதி',
    diagnosesHeader: 'நோயறிதல் (Diagnoses)',
    medsHeader: 'மருந்துகள் (Medications)',
    labHeader: 'ஆய்வக முடிவுகள் (Lab Results)',
    closeBtn: 'மூடு',
    skipBtn: 'ஆவணங்கள் எதுவும் இல்லை (Skip / Continue)',
    continueBtn: 'அடுத்த கட்டத்திற்குச் செல்லவும்',
  },
  bn: {
    stepTitle: 'ধাপ ৩: মেডিকেল ডকুমেন্ট স্ক্যান',
    audioPrompt: 'আপনার কাছে কি কোনো পুরোনো ডাক্তারের প্রেসক্রিপশন বা ল্যাব রিপোর্ট আছে? ছবি তুলতে নিচের ক্যামেরা বোতামে চাপ দিন অথবা স্কিপ করুন।',
    heading: 'আপনার মেডিকেল ডকুমেন্টের ছবি তুলুন',
    subtitle: 'পুরোনো প্রেসক্রিপশন বা ল্যাব রিপোর্ট থাকলে নিচের ক্যামেরা চেপে ছবি তুলুন।',
    takePhotoBtn: 'ছবি তুলুন (Take Photo)',
    demoRxBtn: '⚡ নমুনা প্রেসক্রিপশন (Demo Rx)',
    demoLabBtn: '🧪 নমুনা ল্যাব রিপোর্ট (Demo Lab)',
    scannedBadge: 'স্ক্যান করা হয়েছে',
    processingStatus: 'এআই দ্বারা প্রেসক্রিপশন এবং রিপোর্ট পড়া হচ্ছে...',
    processingSub: 'অনুগ্রহ করে কিছুক্ষণ অপেক্ষা করুন...',
    successAudio: 'নথিটি সফলভাবে স্ক্যান করা হয়েছে।',
    errorMsg: 'নথি স্ক্যান করতে ত্রুটি হয়েছে। অনুগ্রহ করে আবার চেষ্টা করুন।',
    scannedHeader: 'স্ক্যান করা নথিগুলি',
    sortedBadge: 'তারিখ অনুযায়ী সাজানো',
    rxLabel: 'প্রেসক্রিপশন (Prescription)',
    labLabel: 'ল্যাব রিপোর্ট (Lab Report)',
    digitizedBadge: 'যাচাইকৃত',
    viewExtractedBtn: 'বিস্তারিত দেখুন',
    deleteBtn: 'মুছে ফেলুন',
    extractedTitle: 'শনাক্ত করা বিবরণ',
    docDate: 'নথির তারিখ',
    diagnosesHeader: 'রোগ নির্ণয় (Diagnoses)',
    medsHeader: 'ওষুধগুলি (Medications)',
    labHeader: 'ল্যাব ফলাফল (Lab Results)',
    closeBtn: 'বন্ধ করুন',
    skipBtn: 'আমার কোনো পুরোনো কাগজ নেই (Skip / Continue)',
    continueBtn: 'পরবর্তী ধাপে যান',
  },
  te: {
    stepTitle: 'దశ 3: వైద్య పత్రాల స్కాన్',
    audioPrompt: 'మీ దగ్గర పాత డాక్టర్ ప్రిస్క్రిప్షన్లు లేదా ల్యాబ్ నివేదికలు ఉన్నాయా? ఫోటో తీయడానికి క్రింది కెమెరా బటన్‌ను నొక్కండి.',
    heading: 'మీ వైద్య పత్రాలను ఫోటో తీయండి',
    subtitle: 'పాత ప్రిస్క్రిప్షన్లు లేదా ల్యాబ్ నివేదికలు ఉంటే క్రింది కెమెరా నొక్కి ఫోటో తీయండి.',
    takePhotoBtn: 'ఫోటో తీయండి (Take Photo)',
    demoRxBtn: '⚡ నమూనా ప్రిస్క్రిప్షన్ (Demo Rx)',
    demoLabBtn: '🧪 నమూనా ల్యాబ్ నివేదిక (Demo Lab)',
    scannedBadge: 'స్కాన్ చేయబడింది',
    processingStatus: 'AI ద్వారా ప్రిస్క్రిప్షన్లు మరియు నివేదికలు చదవబడుతున్నాయి...',
    processingSub: 'దయచేసి ఒక క్షణం వేచి ఉండండి...',
    successAudio: 'పత్రం విజ‌య‌వంతంగా డిజిటైజ్ చేయబడింది.',
    errorMsg: 'పత్రాన్ని స్కాన్ చేయడంలో లోపం సంభవించింది. దయచేసి మళ్లీ ప్రయత్నించండి.',
    scannedHeader: 'స్కాన్ చేసిన పత్రాలు',
    sortedBadge: 'తేదీ వారీగా సర్దబడింది',
    rxLabel: 'ప్రిస్క్రిప్షన్ (Prescription)',
    labLabel: 'ల్యాబ్ నివేదిక (Lab Report)',
    digitizedBadge: 'తనిఖీ చేయబడింది',
    viewExtractedBtn: 'వివరాలు చూడండి',
    deleteBtn: 'తొలగించు',
    extractedTitle: 'గుర్తించిన వివరాలు',
    docDate: 'పత్రం తేదీ',
    diagnosesHeader: 'వ్యాధి నిర్ధారణ (Diagnoses)',
    medsHeader: 'మందులు (Medications)',
    labHeader: 'ల్యాబ్ ఫలితాలు (Lab Results)',
    closeBtn: 'మూసివేయి',
    skipBtn: 'నా దగ్గర పత్రాలు లేవు (Skip / Continue)',
    continueBtn: 'సారాంశానికి కొనసాగండి',
  },
}

export const ScreenScan: React.FC = () => {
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

  // Localized texts object
  const txt: ScanContent = SCAN_TEXTS[language] || SCAN_TEXTS.en

  // Captured documents list
  const [documents, setDocuments] = useState<ScannedDocItem[]>([])
  const [isProcessing, setIsProcessing] = useState<boolean>(false)
  const [processingStatusText, setProcessingStatusText] = useState<string>('')
  const [errorMsg, setErrorMsg] = useState<string | null>(null)
  const [activePreviewDoc, setActivePreviewDoc] = useState<ScannedDocItem | null>(null)
  const [isEditingDoc, setIsEditingDoc] = useState<boolean>(false)
  const [isViewingOriginalImage, setIsViewingOriginalImage] = useState<boolean>(false)
  const [editFormJson, setEditFormJson] = useState<StructuredDocumentJson | null>(null)

  const handleOpenPreviewDoc = (doc: ScannedDocItem) => {
    setActivePreviewDoc(doc)
    setIsEditingDoc(false)
    setIsViewingOriginalImage(false)
    setEditFormJson(doc.structuredJson ? JSON.parse(JSON.stringify(doc.structuredJson)) : null)
  }

  const handleSaveDocEdit = async () => {
    if (!activePreviewDoc || !editFormJson) return
    const updated: ScannedDocItem = {
      ...activePreviewDoc,
      structuredJson: editFormJson,
      dateOnDocument: editFormJson.date_on_document || activePreviewDoc.dateOnDocument,
    }
    await updateDocumentStructuredJson(activePreviewDoc.id, editFormJson)
    setActivePreviewDoc(updated)
    setDocuments((prev) => prev.map((d) => (d.id === activePreviewDoc.id ? updated : d)))
    setIsEditingDoc(false)
  }

  // File input ref for camera capture
  const fileInputRef = useRef<HTMLInputElement | null>(null)

  // Localized audio prompt on screen load in user's preferred language
  useEffect(() => {
    setScreenAudio(txt.audioPrompt)
  }, [language, setScreenAudio, txt.audioPrompt])

  // Load existing documents for this session (resilience on refresh)
  const loadExistingDocuments = useCallback(async () => {
    let activeSessionId = currentSession?.id

    if (!activeSessionId) {
      const { data: latest } = await supabase
        .from('sessions')
        .select('*, patients(*)')
        .order('created_at', { ascending: false })
        .limit(1)
        .maybeSingle()

      if (latest) {
        activeSessionId = latest.id
        setCurrentSession(latest)
        if (latest.patients) setCurrentPatient(latest.patients)
      }
    }

    if (!activeSessionId) return

    try {
      const { data, error } = await supabase
        .from('documents')
        .select('*')
        .eq('session_id', activeSessionId)
        .order('created_at', { ascending: true })

      if (!error && data) {
        const mapped: ScannedDocItem[] = data.map((doc: any) => {
          const { data: urlData } = supabase.storage
            .from('patient-documents')
            .getPublicUrl(doc.storage_path)

          return {
            id: doc.id,
            storagePath: doc.storage_path,
            previewUrl: urlData?.publicUrl || '',
            docType: doc.doc_type,
            ocrStatus: doc.ocr_status,
            dateOnDocument: doc.structured_json?.date_on_document,
            structuredJson: doc.structured_json,
            createdAt: doc.created_at,
          }
        })
        setDocuments(mapped)
      }
    } catch (err) {
      console.warn('Error loading session documents:', err)
    }
  }, [currentSession?.id, setCurrentPatient, setCurrentSession])

  useEffect(() => {
    loadExistingDocuments()
  }, [loadExistingDocuments])

  // Process selected image file with real Gemini Vision OCR / Edge Function
  const handleProcessImage = async (file: File | Blob, filename: string) => {
    setIsProcessing(true)
    setErrorMsg(null)
    setProcessingStatusText(txt.processingStatus)

    try {
      let activeSessionId = currentSession?.id

      if (!activeSessionId) {
        const { data: latest } = await supabase
          .from('sessions')
          .select('*')
          .order('created_at', { ascending: false })
          .limit(1)
          .maybeSingle()
        if (latest) {
          activeSessionId = latest.id
          setCurrentSession(latest)
        }
      }

      const sessionId = activeSessionId || `session-${Date.now()}`

      // 1. Upload raw image to Supabase storage bucket
      const { storagePath, publicUrl } = await uploadDocumentToStorage(sessionId, file, filename)
      const localPreviewUrl = URL.createObjectURL(file)

      setProcessingStatusText(txt.processingStatus)

      // 2. Insert row into documents table
      const docRecord = await createDocumentRecord(sessionId, storagePath)
      const docId = docRecord?.id || `doc-${Date.now()}`

      // 3. Call OCR model for image digitization
      const structuredData = await processAndSaveOcr(
        docId,
        sessionId,
        storagePath,
        filename,
        documents.length,
        file
      )

      if (!structuredData.image_url) {
        structuredData.image_url = publicUrl || localPreviewUrl
      }

      // 4. Update UI document state
      const newDocItem: ScannedDocItem = {
        id: docId,
        storagePath,
        previewUrl: publicUrl || localPreviewUrl,
        docType: structuredData.doc_type || 'prescription',
        ocrStatus: 'done',
        dateOnDocument: structuredData.date_on_document,
        structuredJson: structuredData,
        createdAt: new Date().toISOString(),
      }

      setDocuments((prev) => [...prev, newDocItem])
      setActivePreviewDoc(newDocItem)

      // Announce success in user's preferred language
      playAudio(txt.successAudio)
    } catch (err: any) {
      console.error('Document digitization error:', err)
      setErrorMsg(txt.errorMsg)
      playAudio(txt.errorMsg)
    } finally {
      setIsProcessing(false)
      setProcessingStatusText('')
    }
  }

  // Camera file input change handler
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files
    if (files && files.length > 0) {
      const file = files[0]
      handleProcessImage(file, file.name)
    }
    if (fileInputRef.current) {
      fileInputRef.current.value = ''
    }
  }

  // Helper to generate a realistic synthetic prescription / lab image for instant testing
  const createSampleCanvasImage = (type: 'prescription' | 'lab'): Promise<{ blob: Blob; filename: string }> => {
    return new Promise((resolve) => {
      const canvas = document.createElement('canvas')
      canvas.width = 600
      canvas.height = 800
      const ctx = canvas.getContext('2d')
      if (!ctx) {
        resolve({ blob: new Blob(['sample'], { type: 'image/png' }), filename: `${type}_sample.png` })
        return
      }

      ctx.fillStyle = type === 'prescription' ? '#fcfbf7' : '#f8fafc'
      ctx.fillRect(0, 0, 600, 800)

      ctx.fillStyle = type === 'prescription' ? '#0f766e' : '#0369a1'
      ctx.fillRect(0, 0, 600, 90)

      ctx.fillStyle = '#ffffff'
      ctx.font = 'bold 24px sans-serif'
      ctx.fillText(
        type === 'prescription' ? '🏥 CITY GENERAL HOSPITAL OPD' : '🧪 APEX PATHOLOGY LABS',
        30,
        50
      )

      ctx.font = '14px sans-serif'
      ctx.fillText(
        type === 'prescription' ? 'Medical Prescription & Treatment Advice' : 'Diagnostic Report',
        30,
        75
      )

      ctx.fillStyle = '#334155'
      ctx.font = 'bold 16px sans-serif'
      ctx.fillText(`Patient: ${currentPatient?.name || 'Walk-in Patient'}`, 30, 130)
      ctx.font = '14px sans-serif'
      ctx.fillText(`Date: 20 Aug 2026    OPD No: ${currentSession?.token_number || 'OPD-102'}`, 30, 155)

      ctx.strokeStyle = '#cbd5e1'
      ctx.lineWidth = 2
      ctx.beginPath()
      ctx.moveTo(30, 175)
      ctx.lineTo(570, 175)
      ctx.stroke()

      if (type === 'prescription') {
        ctx.fillStyle = '#0f766e'
        ctx.font = 'bold 36px serif'
        ctx.fillText('℞', 30, 225)

        ctx.fillStyle = '#1e293b'
        ctx.font = 'bold 18px sans-serif'
        ctx.fillText('1. Tab. Metformin 500mg', 65, 230)
        ctx.font = '14px sans-serif'
        ctx.fillText('   1 tablet twice daily after meals (1-0-1)', 65, 255)

        ctx.font = 'bold 18px sans-serif'
        ctx.fillText('2. Tab. Telmisartan 40mg', 65, 300)
        ctx.font = '14px sans-serif'
        ctx.fillText('   1 tablet once daily morning (1-0-0)', 65, 325)
      } else {
        ctx.fillStyle = '#0369a1'
        ctx.font = 'bold 14px sans-serif'
        ctx.fillText('Verified by Pathologist', 380, 710)
      }

      canvas.toBlob((blob) => {
        if (blob) {
          resolve({ blob, filename: `${type}_report_${Date.now()}.png` })
        } else {
          resolve({ blob: new Blob(['sample'], { type: 'image/png' }), filename: `${type}_sample.png` })
        }
      }, 'image/png')
    })
  }

  const handleCaptureSamplePrescription = async () => {
    const { blob, filename } = await createSampleCanvasImage('prescription')
    await handleProcessImage(blob, filename)
  }

  const handleCaptureSampleLab = async () => {
    const { blob, filename } = await createSampleCanvasImage('lab')
    await handleProcessImage(blob, filename)
  }

  const handleDeleteDocument = async (docId: string, storagePath: string) => {
    try {
      await supabase.from('documents').delete().eq('id', docId)
      if (storagePath) {
        await supabase.storage.from('patient-documents').remove([storagePath])
      }
      setDocuments((prev) => prev.filter((d) => d.id !== docId))
      if (activePreviewDoc?.id === docId) {
        setActivePreviewDoc(null)
      }
    } catch (err) {
      console.warn('Error deleting document:', err)
      setDocuments((prev) => prev.filter((d) => d.id !== docId))
    }
  }

  const handleAdvanceToSummarize = async () => {
    const activeSessionId = currentSession?.id

    if (activeSessionId) {
      try {
        const { data: updatedSession } = await supabase
          .from('sessions')
          .update({
            status: 'summarize',
            updated_at: new Date().toISOString(),
          })
          .eq('id', activeSessionId)
          .select()
          .single()

        if (updatedSession) {
          setCurrentSession(updatedSession)
        }
      } catch (err) {
        console.error('Failed to advance session to summarize:', err)
      }
    }

    navigate('/summary')
  }

  return (
    <div className="min-h-screen flex flex-col bg-sky-50/50 text-slate-800">
      <KioskHeader
        showBack={true}
        onBack={() => navigate('/converse')}
        stepNumber={3}
        stepTitle={txt.stepTitle}
      />

      <main className="flex-1 flex flex-col items-center justify-center p-4 sm:p-6 max-w-4xl mx-auto w-full">
        {/* Patient & Token Bar */}
        {currentPatient && (
          <div className="w-full max-w-3xl flex flex-wrap items-center justify-between gap-3 bg-white border border-teal-200 px-5 py-3 rounded-2xl shadow-xs mb-4">
            <div className="flex items-center gap-2">
              <span className="text-xl">👤</span>
              <span className="font-bold text-slate-900">{currentPatient.name}</span>
            </div>
            <div className="flex items-center gap-2">
              {currentSession?.token_number && (
                <span className="font-bold text-teal-900 bg-teal-50 border border-teal-200 px-3 py-1 rounded-xl text-xs sm:text-sm font-mono">
                  Token: {currentSession.token_number}
                </span>
              )}
              {documents.length > 0 && (
                <span className="font-bold text-emerald-900 bg-emerald-100 border border-emerald-300 px-3 py-1 rounded-xl text-xs sm:text-sm">
                  ✓ {documents.length} {txt.scannedBadge}
                </span>
              )}
            </div>
          </div>
        )}

        {/* ── MAIN SCAN CARD CONTAINER ─────────────────────────────────── */}
        <div className="w-full max-w-3xl bg-white rounded-3xl p-6 sm:p-8 shadow-xl border border-teal-100 flex flex-col items-center text-center relative">
          <div className="w-20 h-20 sm:w-24 sm:h-24 rounded-3xl bg-teal-100 text-teal-800 flex items-center justify-center text-4xl sm:text-5xl mb-4 border-2 border-teal-200 shadow-xs">
            📄
          </div>

          <h2
            id="scan-heading-text"
            className="text-2xl sm:text-3xl lg:text-4xl font-extrabold text-teal-950 mb-3 tracking-tight leading-snug"
          >
            {txt.heading}
          </h2>

          <p className="text-base sm:text-lg font-medium text-slate-600 max-w-xl mb-6">
            {txt.subtitle}
          </p>

          <input
            ref={fileInputRef}
            id="camera-file-input"
            type="file"
            accept="image/*"
            capture="environment"
            onChange={handleFileChange}
            className="hidden"
          />

          {/* Camera Capture Button */}
          <div className="w-full max-w-md flex flex-col items-center mb-6">
            <button
              id="btn-take-photo"
              onClick={() => fileInputRef.current?.click()}
              disabled={isProcessing}
              type="button"
              className="w-full py-5 px-6 rounded-3xl bg-teal-700 hover:bg-teal-800 text-white font-extrabold text-xl sm:text-2xl shadow-xl hover:shadow-2xl active:scale-98 transition-all flex items-center justify-center gap-4 cursor-pointer min-h-[76px] border-3 border-teal-600 ring-4 ring-teal-100 disabled:opacity-50"
            >
              <span className="text-3xl sm:text-4xl">📸</span>
              <span>{txt.takePhotoBtn}</span>
            </button>

            <div className="flex flex-wrap items-center justify-center gap-2 mt-3">
              <button
                id="btn-sample-prescription"
                type="button"
                onClick={handleCaptureSamplePrescription}
                disabled={isProcessing}
                className="text-xs font-bold text-teal-800 bg-teal-50 hover:bg-teal-100 px-3.5 py-2 rounded-xl border border-teal-200 cursor-pointer transition-all"
              >
                {txt.demoRxBtn}
              </button>
              <button
                id="btn-sample-lab"
                type="button"
                onClick={handleCaptureSampleLab}
                disabled={isProcessing}
                className="text-xs font-bold text-sky-800 bg-sky-50 hover:bg-sky-100 px-3.5 py-2 rounded-xl border border-sky-200 cursor-pointer transition-all"
              >
                {txt.demoLabBtn}
              </button>
            </div>
          </div>

          {/* Active OCR Processing Indicator */}
          {isProcessing && (
            <div className="w-full bg-teal-50 border-2 border-teal-300 rounded-2xl p-5 mb-6 text-center animate-pulse">
              <div className="inline-block animate-spin text-3xl mb-2">⚙️</div>
              <p className="text-lg font-bold text-teal-950">{processingStatusText}</p>
              <p className="text-xs font-semibold text-slate-500 mt-1">
                {txt.processingSub}
              </p>
            </div>
          )}

          {errorMsg && (
            <div className="w-full p-4 rounded-2xl bg-red-50 border border-red-200 text-red-800 font-semibold text-base mb-6 flex items-center justify-center gap-2">
              <span>⚠️</span>
              <span>{errorMsg}</span>
            </div>
          )}

          {/* Scanned Documents Strip */}
          {documents.length > 0 && (
            <div className="w-full text-left mb-6 pt-4 border-t border-slate-100">
              <div className="flex items-center justify-between mb-3">
                <span className="text-base sm:text-lg font-bold text-teal-950 flex items-center gap-2">
                  <span>📂</span>
                  <span>
                    {txt.scannedHeader} ({documents.length})
                  </span>
                </span>
                <span className="text-xs font-bold text-teal-700 bg-teal-50 px-2.5 py-1 rounded-lg">
                  {txt.sortedBadge}
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                {documents.map((doc, idx) => {
                  const isRx = doc.docType === 'prescription'
                  const medCount = doc.structuredJson?.medications?.length || 0
                  const labCount = doc.structuredJson?.lab_results?.length || 0
                  const confidence = doc.structuredJson?.confidence_score ?? 85
                  const isLowConfidence = confidence < 80

                  return (
                    <div
                      key={doc.id || idx}
                      id={`card-scanned-doc-${idx}`}
                      className={`flex items-start gap-3.5 p-3.5 rounded-2xl border-2 transition-all shadow-xs relative ${
                        isLowConfidence
                          ? 'bg-amber-50/80 border-amber-400 ring-2 ring-amber-200'
                          : 'bg-slate-50 border-teal-200 hover:border-teal-500'
                      }`}
                    >
                      <div className="w-20 h-24 rounded-xl bg-white border border-slate-200 overflow-hidden shrink-0 flex items-center justify-center shadow-xs relative">
                        {doc.previewUrl ? (
                          <img
                            src={doc.previewUrl}
                            alt="Document Thumbnail"
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <span className="text-3xl">{isRx ? '📄' : '🧪'}</span>
                        )}
                      </div>

                      <div className="flex-1 min-w-0">
                        <div className="flex flex-wrap items-center gap-1.5 mb-1">
                          <span
                            className={`text-[11px] font-bold px-2 py-0.5 rounded-md ${
                              isRx ? 'bg-teal-100 text-teal-900' : 'bg-sky-100 text-sky-900'
                            }`}
                          >
                            {isRx ? txt.rxLabel : txt.labLabel}
                          </span>

                          {isLowConfidence ? (
                            <span className="text-[11px] font-extrabold px-2 py-0.5 rounded-md bg-amber-200 text-amber-950 border border-amber-400 animate-pulse">
                              ⚠️ Low Confidence: {confidence}%
                            </span>
                          ) : (
                            <span className="text-[11px] font-extrabold px-2 py-0.5 rounded-md bg-emerald-100 text-emerald-900 border border-emerald-300">
                              🎯 {confidence}% Accuracy
                            </span>
                          )}
                        </div>

                        {isLowConfidence && (
                          <p className="text-[11px] font-bold text-amber-900 mb-1">
                            ⚠️ Verification Recommended (&lt;80%)
                          </p>
                        )}

                        {doc.dateOnDocument && (
                          <p className="text-xs font-semibold text-slate-500 mb-1">
                            📅 {doc.dateOnDocument}
                          </p>
                        )}

                        <div className="text-xs text-slate-700 font-medium space-y-0.5">
                          {medCount > 0 && (
                            <p className="truncate">
                              💊 <b>{medCount}:</b>{' '}
                              {doc.structuredJson?.medications
                                .map((m) => m.name)
                                .slice(0, 2)
                                .join(', ')}
                            </p>
                          )}
                          {labCount > 0 && (
                            <p className="truncate">
                              🔬 <b>{labCount}:</b>{' '}
                              {doc.structuredJson?.lab_results
                                .map((l) => `${l.test} (${l.value})`)
                                .slice(0, 2)
                                .join(', ')}
                            </p>
                          )}
                        </div>

                        <div className="flex items-center gap-3 mt-2">
                          <button
                            type="button"
                            onClick={() => handleOpenPreviewDoc(doc)}
                            className="text-xs font-bold text-teal-700 hover:text-teal-900 underline cursor-pointer"
                          >
                            {txt.viewExtractedBtn}
                          </button>
                          <button
                            id={`btn-delete-doc-${idx}`}
                            type="button"
                            onClick={() => handleDeleteDocument(doc.id, doc.storagePath)}
                            className="text-xs font-bold text-red-600 hover:text-red-800 cursor-pointer"
                          >
                            🗑️ {txt.deleteBtn}
                          </button>
                        </div>
                      </div>
                    </div>
                  )
                })}
              </div>
            </div>
          )}

          {/* Modal Extracted Preview, Original Image Viewer & Doctor Editor */}
          {activePreviewDoc && (
            <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 z-50">
              <div className="bg-white rounded-3xl p-6 sm:p-8 max-w-xl w-full shadow-2xl border-2 border-teal-300 text-left max-h-[85vh] overflow-y-auto">
                {/* Header */}
                <div className="flex items-center justify-between pb-3 mb-3 border-b border-slate-100">
                  <div className="flex items-center gap-2">
                    <span className="text-2xl">
                      {activePreviewDoc.docType === 'prescription' ? '📄' : '🧪'}
                    </span>
                    <h3 className="text-xl font-bold text-teal-950">
                      {txt.extractedTitle}
                    </h3>
                  </div>
                  <button
                    onClick={() => setActivePreviewDoc(null)}
                    type="button"
                    className="text-slate-400 hover:text-slate-700 text-2xl font-bold p-1 cursor-pointer"
                  >
                    ✕
                  </button>
                </div>

                {/* Confidence Badge & Warning Banner */}
                {(() => {
                  const score = activePreviewDoc.structuredJson?.confidence_score ?? 85
                  const reason = activePreviewDoc.structuredJson?.confidence_reason
                  const isLow = score < 80
                  return isLow ? (
                    <div className="mb-4 p-3 rounded-2xl bg-amber-100 border-2 border-amber-400 text-amber-950 text-xs font-bold flex items-start gap-2.5">
                      <span className="text-xl shrink-0 mt-0.5">⚠️</span>
                      <div>
                        <p className="text-sm font-black">Low Handwriting Readability Confidence: {score}% (&lt;80%)</p>
                        {reason && (
                          <p className="text-xs font-bold text-amber-950 mt-0.5">
                            Reason: {reason}
                          </p>
                        )}
                        <p className="font-semibold text-amber-900 mt-1">
                          Extracted handwriting may contain inaccuracies. Please inspect the original image and verify/edit below.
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

                {/* View Switcher Tabs */}
                <div className="flex items-center gap-2 mb-4 bg-slate-100 p-1.5 rounded-xl text-xs font-bold">
                  <button
                    type="button"
                    onClick={() => {
                      setIsViewingOriginalImage(false)
                      setIsEditingDoc(false)
                    }}
                    className={`flex-1 py-2 px-3 rounded-lg cursor-pointer transition-all ${
                      !isViewingOriginalImage && !isEditingDoc
                        ? 'bg-white text-teal-950 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    📋 Extracted Text
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setIsViewingOriginalImage(true)
                      setIsEditingDoc(false)
                    }}
                    className={`flex-1 py-2 px-3 rounded-lg cursor-pointer transition-all ${
                      isViewingOriginalImage
                        ? 'bg-white text-teal-950 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    🔍 View Original Image
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setIsViewingOriginalImage(false)
                      setIsEditingDoc(true)
                    }}
                    className={`flex-1 py-2 px-3 rounded-lg cursor-pointer transition-all ${
                      isEditingDoc
                        ? 'bg-teal-700 text-white shadow-xs'
                        : 'text-teal-800 hover:text-teal-950 bg-teal-50 border border-teal-200'
                    }`}
                  >
                    ✏️ Edit / Verify
                  </button>
                </div>

                {/* VIEW 1: Original Scanned Image View */}
                {isViewingOriginalImage && (
                  <div className="mb-4 text-center">
                    <p className="text-xs font-bold text-slate-500 mb-2">Original Scanned Prescription Image:</p>
                    {activePreviewDoc.previewUrl ? (
                      <div className="border-2 border-slate-300 rounded-2xl overflow-hidden bg-slate-900 max-h-[350px] flex items-center justify-center">
                        <img
                          src={activePreviewDoc.previewUrl}
                          alt="Original Scanned Prescription"
                          className="max-h-[350px] w-auto object-contain"
                        />
                      </div>
                    ) : (
                      <div className="p-8 bg-slate-100 rounded-2xl text-slate-500 font-semibold text-sm">
                        Original document image preview unavailable
                      </div>
                    )}
                  </div>
                )}

                {/* VIEW 2: Doctor Edit Form */}
                {isEditingDoc && editFormJson && (
                  <div className="space-y-4 mb-4">
                    <div className="p-3 bg-teal-50 border border-teal-200 rounded-xl text-xs font-bold text-teal-900 mb-2">
                      ✏️ Doctor Verification Mode: Correct any OCR mistakes below and save.
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
                        Hospital / Clinic Name
                      </label>
                      <input
                        type="text"
                        value={editFormJson.hospital_name || ''}
                        onChange={(e) => setEditFormJson({ ...editFormJson, hospital_name: e.target.value })}
                        className="w-full p-2.5 rounded-xl border border-slate-300 text-xs font-semibold text-slate-900"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
                        Diagnoses (Comma Separated)
                      </label>
                      <input
                        type="text"
                        value={(editFormJson.diagnoses || []).join(', ')}
                        onChange={(e) =>
                          setEditFormJson({
                            ...editFormJson,
                            diagnoses: e.target.value.split(',').map((s) => s.trim()).filter(Boolean),
                          })
                        }
                        className="w-full p-2.5 rounded-xl border border-slate-300 text-xs font-semibold text-slate-900"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
                        Medications (Format: Name | Dose | Frequency)
                      </label>
                      <div className="space-y-2">
                        {(editFormJson.medications || []).map((med, idx) => (
                          <div key={idx} className="flex gap-2">
                            <input
                              type="text"
                              placeholder="Name"
                              value={med.name}
                              onChange={(e) => {
                                const newMeds = [...(editFormJson.medications || [])]
                                newMeds[idx].name = e.target.value
                                setEditFormJson({ ...editFormJson, medications: newMeds })
                              }}
                              className="flex-1 p-2 rounded-lg border border-slate-300 text-xs font-medium"
                            />
                            <input
                              type="text"
                              placeholder="Dose"
                              value={med.dose}
                              onChange={(e) => {
                                const newMeds = [...(editFormJson.medications || [])]
                                newMeds[idx].dose = e.target.value
                                setEditFormJson({ ...editFormJson, medications: newMeds })
                              }}
                              className="w-24 p-2 rounded-lg border border-slate-300 text-xs font-medium"
                            />
                            <input
                              type="text"
                              placeholder="Frequency"
                              value={med.frequency}
                              onChange={(e) => {
                                const newMeds = [...(editFormJson.medications || [])]
                                newMeds[idx].frequency = e.target.value
                                setEditFormJson({ ...editFormJson, medications: newMeds })
                              }}
                              className="w-32 p-2 rounded-lg border border-slate-300 text-xs font-medium"
                            />
                          </div>
                        ))}
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-700 uppercase mb-1">
                        Doctor Notes
                      </label>
                      <textarea
                        rows={2}
                        value={editFormJson.doctor_notes || ''}
                        onChange={(e) => setEditFormJson({ ...editFormJson, doctor_notes: e.target.value })}
                        className="w-full p-2.5 rounded-xl border border-slate-300 text-xs font-medium text-slate-900"
                      />
                    </div>

                    <button
                      type="button"
                      onClick={handleSaveDocEdit}
                      className="w-full py-3 rounded-xl bg-teal-700 hover:bg-teal-800 text-white font-extrabold text-sm shadow-md cursor-pointer"
                    >
                      💾 Save Verified Changes
                    </button>
                  </div>
                )}

                {/* VIEW 3: Standard Extracted Text View */}
                {!isViewingOriginalImage && !isEditingDoc && (
                  <div>
                    {activePreviewDoc.dateOnDocument && (
                      <p className="text-sm font-semibold text-slate-500 mb-3">
                        📅 {txt.docDate}:{' '}
                        <span className="text-slate-900 font-bold">
                          {activePreviewDoc.dateOnDocument}
                        </span>
                      </p>
                    )}

                    {activePreviewDoc.structuredJson?.diagnoses &&
                      activePreviewDoc.structuredJson.diagnoses.length > 0 && (
                        <div className="mb-4">
                          <h4 className="text-sm font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                            {txt.diagnosesHeader}:
                          </h4>
                          <div className="flex flex-wrap gap-1.5">
                            {activePreviewDoc.structuredJson.diagnoses.map((d, i) => (
                              <span
                                key={i}
                                className="bg-amber-100 text-amber-900 text-xs font-bold px-3 py-1 rounded-lg"
                              >
                                {d}
                              </span>
                            ))}
                          </div>
                        </div>
                      )}

                    {activePreviewDoc.structuredJson?.medications &&
                      activePreviewDoc.structuredJson.medications.length > 0 && (
                        <div className="mb-4">
                          <h4 className="text-sm font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                            {txt.medsHeader}:
                          </h4>
                          <div className="space-y-2">
                            {activePreviewDoc.structuredJson.medications.map((m, i) => (
                              <div
                                key={i}
                                className="p-2.5 rounded-xl bg-teal-50 border border-teal-200 text-xs text-slate-800"
                              >
                                <p className="font-bold text-teal-950 text-sm">{m.name} ({m.dose})</p>
                                <p className="text-slate-600 mt-0.5">{m.frequency}</p>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}

                    {activePreviewDoc.structuredJson?.lab_results &&
                      activePreviewDoc.structuredJson.lab_results.length > 0 && (
                        <div className="mb-4">
                          <h4 className="text-sm font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                            {txt.labHeader}:
                          </h4>
                          <div className="space-y-2">
                            {activePreviewDoc.structuredJson.lab_results.map((l, i) => (
                              <div
                                key={i}
                                className="flex items-center justify-between p-2.5 rounded-xl bg-sky-50 border border-sky-200 text-xs"
                              >
                                <div>
                                  <p className="font-bold text-slate-900">{l.test}</p>
                                  <p className="text-slate-500">Ref: {l.reference_range}</p>
                                </div>
                                <div className="text-right">
                                  <span className="font-extrabold text-sm text-slate-900 block">
                                    {l.value} {l.unit}
                                  </span>
                                  {l.flag !== 'normal' && (
                                    <span className="text-[10px] font-bold uppercase text-red-600 bg-red-100 px-1.5 py-0.5 rounded">
                                      {l.flag}
                                    </span>
                                  )}
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                  </div>
                )}

                <button
                  type="button"
                  onClick={() => setActivePreviewDoc(null)}
                  className="w-full mt-2 py-3 rounded-xl bg-slate-800 text-white font-bold text-base cursor-pointer hover:bg-slate-900"
                >
                  {txt.closeBtn}
                </button>
              </div>
            </div>
          )}

          {/* Bottom Actions */}
          <div className="w-full flex flex-col sm:flex-row items-center justify-between gap-4 pt-4 border-t border-slate-100">
            <button
              id="btn-skip-scan"
              type="button"
              onClick={handleAdvanceToSummarize}
              disabled={isProcessing}
              className="w-full sm:w-auto px-6 py-3.5 rounded-2xl border-2 border-slate-300 text-slate-600 hover:text-slate-900 hover:bg-slate-100 font-bold text-base cursor-pointer transition-all text-center min-h-[56px]"
            >
              <span>{txt.skipBtn}</span>
              <span className="ml-2">➔</span>
            </button>

            {documents.length > 0 && (
              <button
                id="btn-continue-summary"
                type="button"
                onClick={handleAdvanceToSummarize}
                disabled={isProcessing}
                className="w-full sm:w-auto flex-1 px-8 py-4 rounded-2xl bg-teal-700 hover:bg-teal-800 text-white font-extrabold text-lg sm:text-xl shadow-lg hover:shadow-xl active:scale-98 transition-all flex items-center justify-center gap-3 cursor-pointer min-h-[56px]"
              >
                <span>{txt.continueBtn}</span>
                <span className="text-2xl">➔</span>
              </button>
            )}
          </div>
        </div>
      </main>
    </div>
  )
}
