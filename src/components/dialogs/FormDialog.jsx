import { useEffect, useId, useRef } from 'react'
import { TriangleAlert, X } from 'lucide-react'
import './form-dialog.css'

export default function FormDialog({ title, subtitle, confirmation = false, compact = false, saving, onClose, onSubmit, noValidate, className = '', children }) {
  const dialogRef = useRef(null)
  const titleId = useId()
  const subtitleId = useId()
  const Content = onSubmit ? 'form' : 'div'

  useEffect(() => {
    const dialog = dialogRef.current
    dialog.showModal()
    const initialFocus = dialog.querySelector('[data-dialog-initial-focus]') ??
      dialog.querySelector('.admin-dialog-body :is(input, select, textarea):enabled')
    initialFocus?.focus()
    return () => dialog.close()
  }, [])

  function requestClose() {
    if (!saving) onClose()
  }

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      aria-describedby={subtitle ? subtitleId : undefined}
      role={confirmation ? 'alertdialog' : undefined}
      className={`admin-form-dialog${confirmation ? ' admin-form-dialog-confirmation' : compact ? ' admin-form-dialog-compact' : ''}${className ? ' ' + className : ''}`}
      onCancel={event => { event.preventDefault(); requestClose() }}
      onClick={event => { if (event.target === event.currentTarget) requestClose() }}
    >
      <Content className="admin-dialog-form" {...(onSubmit ? { onSubmit, noValidate } : {})}>
        <header className="admin-dialog-header">
          {confirmation && <span className="admin-confirmation-icon"><TriangleAlert size={21} aria-hidden="true" /></span>}
          <div>
            <h2 id={titleId}>{title}</h2>
            {subtitle && <p id={subtitleId}>{subtitle}</p>}
          </div>
          <button type="button" className="admin-dialog-close" aria-label="Close dialog" disabled={saving} onClick={requestClose}><X size={18} /></button>
        </header>
        {children}
      </Content>
    </dialog>
  )
}
