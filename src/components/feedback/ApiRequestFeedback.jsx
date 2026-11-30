import { useEffect, useRef, useState, useSyncExternalStore } from 'react'
import { createPortal } from 'react-dom'
import Swal from 'sweetalert2'
import 'sweetalert2/dist/sweetalert2.min.css'
import { API_NOTIFICATION_EVENT } from '../../lib/api'
import { hasPendingApiRequests, subscribeToApiRequests } from '../../lib/apiRequestState'
import LoadingDots from './LoadingDots'

const toast = Swal.mixin({
  toast: true,
  position: 'top-end',
  showConfirmButton: false,
  timer: 3200,
  timerProgressBar: true,
  customClass: {
    popup: 'admin-api-toast',
    title: 'admin-api-toast-title',
  },
})

function RequestLoader() {
  const loaderRef = useRef(null)

  useEffect(() => {
    const loader = loaderRef.current
    loader.showPopover?.()
    return () => loader.hidePopover?.()
  }, [])

  return createPortal(
    <aside className="admin-request-loader" popover="manual" ref={loaderRef} role="status">
      <div className="admin-request-loader-content">
        <LoadingDots />
        <span>Working…</span>
      </div>
    </aside>,
    document.body,
  )
}

function ApiRequestFeedback({ suppressSpinner = false }) {
  const requestPending = useSyncExternalStore(subscribeToApiRequests, hasPendingApiRequests)
  const [visible, setVisible] = useState(false)
  const shownAt = useRef(0)

  useEffect(() => {
    if (requestPending && !suppressSpinner && !visible) {
      const timer = window.setTimeout(() => {
        shownAt.current = performance.now()
        setVisible(true)
      }, 140)
      return () => window.clearTimeout(timer)
    }
    if (visible && (!requestPending || suppressSpinner)) {
      // Keep the indicator through the post-response render and immediate refetches.
      const delay = Math.max(120, 260 - (performance.now() - shownAt.current))
      const timer = window.setTimeout(() => setVisible(false), delay)
      return () => window.clearTimeout(timer)
    }
  }, [requestPending, suppressSpinner, visible])

  useEffect(() => {
    function handleNotification(event) {
      if (event.detail.icon === 'resolved') return
      toast.fire({ icon: event.detail.icon, title: event.detail.message, theme: document.documentElement.dataset.adminTheme === 'dark' ? 'dark' : 'light' })
    }

    window.addEventListener(API_NOTIFICATION_EVENT, handleNotification)
    return () => {
      window.removeEventListener(API_NOTIFICATION_EVENT, handleNotification)
    }
  }, [])

  return visible && !suppressSpinner ? <RequestLoader /> : null
}

export default ApiRequestFeedback
