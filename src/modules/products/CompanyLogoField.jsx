import { useEffect, useRef, useState } from 'react'
import { ImagePlus, X } from 'lucide-react'
import { brandLogoSrc } from '../../lib/api'
import './company-logo.css'

const fileTypes = ['image/png', 'image/jpeg', 'image/webp']

export default function CompanyLogoField({ file, url, onFileChange, onRemoveSavedLogo, disabled, serverError }) {
  return <ImageUploadField label="Company logo" file={file} savedImage={brandLogoSrc(url)} onFileChange={onFileChange} onRemoveSavedImage={onRemoveSavedLogo} disabled={disabled} serverError={serverError} />
}

export function ImageUploadField({ label, required, file, savedImage, onFileChange, onRemoveSavedImage, disabled, serverError }) {
  const inputRef = useRef(null)
  const previewRef = useRef(null)
  const [dragging, setDragging] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!file) return
    const source = URL.createObjectURL(file)
    previewRef.current.src = source
    return () => URL.revokeObjectURL(source)
  }, [file])

  function selectFile(files) {
    if (!files?.length || disabled) return
    const [image] = files
    if (files.length !== 1 || !(fileTypes.includes(image.type) || (!image.type && /\.(png|jpe?g|webp)$/i.test(image.name)))) {
      setError('Choose one PNG, JPG or WebP image.')
      return
    }
    if (!image.size) {
      setError('This image file is empty. Choose another file.')
      return
    }
    if (image.size > 2 * 1024 * 1024) {
      setError('The image must be 2 MB or smaller.')
      return
    }
    setError('')
    onFileChange(image)
  }

  return (
    <fieldset className="company-form-section">
      <legend>{label}{required && <> <span className="req">*</span></>}</legend>
      <div
        className={`company-logo-dropzone${dragging ? ' is-dragging' : ''}`}
        onDragOver={event => {
          event.preventDefault()
          event.dataTransfer.dropEffect = disabled ? 'none' : 'copy'
          if (!disabled) setDragging(true)
        }}
        onDragLeave={event => { if (!event.currentTarget.contains(event.relatedTarget)) setDragging(false) }}
        onDrop={event => {
          event.preventDefault()
          setDragging(false)
          selectFile(event.dataTransfer.files)
        }}
      >
        {file || savedImage
          ? <img ref={previewRef} src={file ? undefined : savedImage} className="company-logo-preview" alt={`${label} preview`} />
          : <ImagePlus size={24} aria-hidden="true" />}
        <div className="company-logo-copy">
          <strong>{file?.name ?? (savedImage ? 'Saved image' : 'Drag and drop an image here')}</strong>
          <small>{file || savedImage ? 'Drop a new image here to replace it' : 'PNG, JPG or WebP · Up to 2 MB'}</small>
        </div>
        <input ref={inputRef} type="file" accept={fileTypes.join(',')} hidden disabled={disabled} onChange={event => {
          selectFile(event.target.files)
          event.target.value = ''
        }} />
        <button type="button" className="admin-button" disabled={disabled} onClick={() => inputRef.current.click()}>
          {file || savedImage ? 'Replace image' : 'Choose file'}
        </button>
        {(file || (savedImage && onRemoveSavedImage)) && <button type="button" className="role-icon-button company-logo-remove" aria-label={file && savedImage ? 'Discard replacement image' : 'Remove image'} title={file && savedImage ? 'Discard replacement image' : 'Remove image'} disabled={disabled} onClick={() => {
          setError('')
          if (file) onFileChange(null)
          else onRemoveSavedImage()
        }}><X size={14} aria-hidden="true" /></button>}
      </div>
      {(error || serverError) && <span className="field-error" role="alert">{error || serverError}</span>}
    </fieldset>
  )
}
