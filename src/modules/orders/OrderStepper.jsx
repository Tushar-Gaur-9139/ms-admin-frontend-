import { Check } from 'lucide-react'

const steps = [
  { id: 'company', label: 'Company' },
  { id: 'product', label: 'Product' },
  { id: 'model', label: 'Model' },
  { id: 'checkout', label: 'Checkout' },
]

export default function OrderStepper({ current, onNavigate }) {
  const activeIndex = steps.findIndex(step => step.id === current)
  return (
    <nav aria-label="Order progress" className="order-stepper">
      <ol>{steps.map(({ id, label }, index) => (
        <li key={id} aria-current={current === id ? 'step' : undefined}>
          <button type="button" disabled={index >= activeIndex} onClick={() => onNavigate(id)}>
            <span className="order-step-number" aria-hidden="true">{index < activeIndex ? <Check size={14} /> : index + 1}</span>
            {label}
          </button>
        </li>
      ))}</ol>
    </nav>
  )
}
