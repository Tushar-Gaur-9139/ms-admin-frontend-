import { useState } from 'react'
import { Package } from 'lucide-react'
import { catalogImageSrc } from '../lib/api'

export default function CatalogThumbnail({ image, name }) {
  const [failedImage, setFailedImage] = useState(null)
  const url = image !== failedImage ? catalogImageSrc(image) : null

  return (
    <div className="catalog-thumbnail">
      {url ? (
        <a href={url} target="_blank" rel="noopener noreferrer" aria-label={`Open image for ${name} in a new tab`}>
          <img key={url} src={url} alt={name} loading="lazy" onError={() => setFailedImage(image)} />
        </a>
      ) : <span role="img" aria-label="Image unavailable" title="Image unavailable"><Package size={18} aria-hidden="true" /></span>}
    </div>
  )
}
