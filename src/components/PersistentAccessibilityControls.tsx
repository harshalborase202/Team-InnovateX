import React from 'react'
import { useKiosk } from '../context/KioskContext'
import { AccessibilitySettingsModal } from './AccessibilitySettingsModal'

export const PersistentAccessibilityControls: React.FC = () => {
  const { isSettingsOpen, setIsSettingsOpen } = useKiosk()

  return (
    <>
      {/* Settings Modal (Text size, High Contrast, Language Switcher) */}
      <AccessibilitySettingsModal
        isOpen={isSettingsOpen}
        onClose={() => setIsSettingsOpen(false)}
      />
    </>
  )
}
