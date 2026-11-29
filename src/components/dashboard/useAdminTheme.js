import { useLayoutEffect, useState } from 'react'

const storageKey = 'ms-admin-theme'

export default function useAdminTheme() {
  const [preference, setPreference] = useState(() => localStorage.getItem(storageKey) ?? 'system')

  useLayoutEffect(() => {
    const system = window.matchMedia('(prefers-color-scheme: dark)')
    function applyTheme() {
      const dark = preference === 'dark' || (preference === 'system' && system.matches)
      document.documentElement.dataset.adminTheme = dark ? 'dark' : 'light'
    }

    localStorage.setItem(storageKey, preference)
    applyTheme()
    system.addEventListener('change', applyTheme)
    return () => system.removeEventListener('change', applyTheme)
  }, [preference])

  return [preference, setPreference]
}
