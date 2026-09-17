import React, { useEffect } from 'react'
import { useKiosk } from '../../context/KioskContext'

interface RedFlagAlertProps {
  reason: string | null
  severity: 'critical' | 'high' | 'medium' | null
  redFlagRecordId?: string | null
  onDismiss: () => void
}

export const RedFlagAlert: React.FC<RedFlagAlertProps> = ({
  reason,
  onDismiss,
}) => {
  const { language, setScreenAudio } = useKiosk()

  // Audio announcement for detected red flag
  useEffect(() => {
    const audioText =
      language === 'hi'
        ? 'कृपया ध्यान दें। आपके लक्षणों के लिए डॉक्टर से प्राथमिकता सलाह की आवश्यकता हो सकती है।'
        : 'Important health alert: based on your symptoms, a clinical red flag has been detected for priority medical review.'
    setScreenAudio(audioText)
  }, [language, setScreenAudio])

  return (
    <div className="fixed inset-0 bg-slate-900/70 backdrop-blur-xs flex items-center justify-center p-4 z-50 animate-fade-in">
      <div className="bg-white rounded-3xl p-6 sm:p-10 max-w-2xl w-full shadow-2xl border-3 border-amber-400 text-center">
        {/* Priority Care Attention Badge */}
        <div className="w-20 h-20 rounded-3xl bg-amber-100 text-amber-900 flex items-center justify-center text-4xl mx-auto mb-4 border-2 border-amber-300">
          🏥
        </div>

        <div className="inline-flex items-center gap-2 bg-amber-50 text-amber-900 font-bold px-4 py-1.5 rounded-full text-sm mb-3 border border-amber-200">
          <span>⚠️</span>
          <span>
            {language === 'hi'
              ? 'रेड फ्लैग पहचाना गया / Red Flag Detected'
              : 'Clinical Red Flag Detected'}
          </span>
        </div>

        <h2 className="text-3xl sm:text-4xl font-extrabold text-slate-900 mb-3 tracking-tight">
          {language === 'hi'
            ? 'प्राथमिकता स्वास्थ्य चेतवानी'
            : 'Priority Health Alert'}
        </h2>

        <p className="text-lg sm:text-xl font-medium text-slate-600 mb-6 leading-relaxed max-w-lg mx-auto">
          {language === 'hi'
            ? 'आपके द्वारा बताए गए लक्षणों के आधार पर संभावित रेड फ्लैग का पता चला है। इसे डॉक्टर के साथ परामर्श के लिए दर्ज कर लिया गया है।'
            : 'Based on your symptoms, a potential clinical red flag was identified. This has been flagged for priority review by your attending physician.'}
        </p>

        {/* Clinical Flag Reason Box */}
        {reason && (
          <div className="bg-amber-50/80 border border-amber-300 rounded-2xl p-4 mb-6 text-left">
            <span className="text-xs font-bold uppercase tracking-wider text-amber-900 block mb-1">
              Clinical Trigger Identified:
            </span>
            <span className="text-base font-semibold text-slate-800">{reason}</span>
          </div>
        )}

        {/* Continue Button */}
        <div className="flex justify-center pt-2">
          <button
            id="btn-dismiss-red-flag"
            onClick={onDismiss}
            type="button"
            className="w-full py-4 px-8 rounded-2xl bg-amber-600 hover:bg-amber-700 active:bg-amber-800 text-white font-extrabold text-xl shadow-lg hover:shadow-xl active:scale-98 transition-all cursor-pointer min-h-[60px]"
          >
            {language === 'hi'
              ? 'समझ गया, बातचीत जारी रखें (Acknowledge & Continue)'
              : 'Acknowledge & Continue'}
          </button>
        </div>
      </div>
    </div>
  )
}
