import { Package } from 'lucide-react'
import EmptyState from '../../components/feedback/EmptyState'
import PageDataLoading from '../../components/feedback/PageDataLoading'

export default function CatalogLoadState({ loading, error, retry, label, children }) {
  if (loading) return <PageDataLoading label={label} />
  if (error) return <EmptyState icon={Package} title={error}>
    <button type="button" className="admin-button" onClick={retry}>Retry</button>
  </EmptyState>
  return children
}
