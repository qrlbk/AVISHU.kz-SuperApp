import { useEffect } from 'react'
import { RouterProvider } from 'react-router-dom'
import { router } from '@/app/router'
import { useAuthStore } from '@/app/store/auth'
import { FullPageSpinner } from '@/shared/ui'
import i18n from '@/shared/i18n/config'

export default function App() {
  const { initialize, isLoading } = useAuthStore()

  useEffect(() => {
    initialize()
  }, [initialize])

  useEffect(() => {
    const setHtmlLang = (lng: string) => {
      document.documentElement.lang = lng.split('-')[0] || 'en'
    }
    setHtmlLang(i18n.language)
    i18n.on('languageChanged', setHtmlLang)
    return () => {
      i18n.off('languageChanged', setHtmlLang)
    }
  }, [])

  if (isLoading) {
    return <FullPageSpinner />
  }

  return <RouterProvider router={router} />
}
