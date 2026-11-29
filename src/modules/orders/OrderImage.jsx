import { Maximize2, Package } from 'lucide-react'
import { useState } from 'react'
import { catalogImageSrc } from '../../lib/api'

export default function OrderImage({ item }) {
  const [failed, setFailed] = useState(null)
  const image = catalogImageSrc(item.img)

  return (
    <div className="order-catalog-image">
      {image && image !== failed
        ? <a href={image} target="_blank" rel="noopener noreferrer" aria-label={'Open image for ' + item.name + ' in a new tab'}>
          <img alt="" src={image} loading="lazy" onError={() => setFailed(image)} />
          <span className="order-image-action"><Maximize2 size={15} aria-hidden="true" /></span>
        </a>
        : <Package size={36} strokeWidth={1.45} aria-hidden="true" />}
    </div>
  )
}
