import { useCallback, useState } from 'react'
import { Outlet } from 'react-router-dom'
import Sidebar from './Sidebar'
import Topbar from './Topbar'

const SIDEBAR_STORAGE_KEY = 'creatoros-sidebar-collapsed'

function getInitialCollapsed() {
  try {
    return localStorage.getItem(SIDEBAR_STORAGE_KEY) === 'true'
  } catch {
    return false
  }
}

export default function Layout() {
  const [collapsed, setCollapsed] = useState(getInitialCollapsed)
  const [mobileOpen, setMobileOpen] = useState(false)

  const handleToggleCollapse = useCallback(() => {
    setCollapsed((prev) => {
      const next = !prev
      try {
        localStorage.setItem(SIDEBAR_STORAGE_KEY, String(next))
      } catch {
        // Ignore restricted storage environments.
      }
      return next
    })
  }, [])

  const handleOpenMobile = useCallback(() => setMobileOpen(true), [])
  const handleCloseMobile = useCallback(() => setMobileOpen(false), [])

  return (
    <div className="flex min-h-screen surface-canvas text-zinc-900 dark:text-zinc-100">
      <Sidebar
        collapsed={collapsed}
        onToggleCollapse={handleToggleCollapse}
        mobileOpen={mobileOpen}
        onCloseMobile={handleCloseMobile}
      />
      <div className="flex min-w-0 flex-1 flex-col">
        <Topbar mobileOpen={mobileOpen} onOpenMobile={handleOpenMobile} />
        <main className="flex-1 px-4 py-6 sm:px-6 lg:px-8 lg:py-7">
          <div className="mx-auto w-full max-w-[1380px]">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  )
}
