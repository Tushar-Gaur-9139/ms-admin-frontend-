import { useAuth } from '../../context/AuthContext'
import BrandManagement from '../products/BrandManagement'
import InventoryCatalog from './InventoryCatalog'
import ModelRegistry from './ModelRegistry'
import ProductsPanel from './ProductsPanel'

export default function InventoryManagement({ section }) {
  const { user } = useAuth()
  const canManage = ['admin', 'super_admin'].includes(user?.role)

  switch (section) {
    case 'companies':
      return <BrandManagement embedded />
    case 'products':
      return <ProductsPanel canManage={canManage} />
    case 'models':
      return <ModelRegistry canManage={canManage} />
    case 'stock':
      return <InventoryCatalog canManage={canManage} />
    default:
      return null
  }
}

