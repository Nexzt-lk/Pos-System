import { Form,message } from 'antd'
import { useMemo,useRef,useState } from 'react'
import { productsApi } from '../../api/productsApi'
import { useAppStore } from '../../store/appStore'
import { canManageCatalog } from '../../lib/permissions'
import { Product } from '../../types/product'
import { productFormRequest,type ProductFormValues } from './productForm'
import { useProductCatalog } from './useProductCatalog'

export function useProductsPage() {
  const currentShop = useAppStore((state) => state.currentShop)
  const {products,categories,isLoading,error,loadData} = useProductCatalog(currentShop?.id)
  const operationId=useRef('')
  const saving = useRef(false)
  const [isSaving,setIsSaving] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')
  const [selectedCategory, setSelectedCategory] = useState<string>('all')
  const [stockFilter, setStockFilter] = useState<'all' | 'in_stock' | 'low_stock' | 'out_of_stock'>('all')
  const [sortBy, setSortBy] = useState<'name_asc' | 'name_desc' | 'price_asc' | 'price_desc' | 'stock_asc' | 'stock_desc'>('name_asc')
  const [viewMode] = useState<'cards' | 'table'>('table')

  const [isModalOpen, setIsModalOpen] = useState(false)
  const [editingProduct, setEditingProduct] = useState<Product | null>(null)
  const [prodStockWeightMode, setProdStockWeightMode] = useState<'kg' | 'g'>('kg')


  const [form] = Form.useForm()

  const handleOpenModal = (product?: Product) => {
    if (saving.current) return
    form.resetFields()
    operationId.current=crypto.randomUUID()
    if (product) {
      setEditingProduct(product)
      setProdStockWeightMode(product.unit?.toLowerCase() === 'g' ? 'g' : 'kg')

      form.setFieldsValue({
        name: product.name,
        category_id: product.category_id,
        barcode: product.barcode,
        price: product.price,
        cost_price: product.cost_price || 0,
        discount_percent: product.discount_percent || 0,
        unit: product.unit || 'pcs',
        track_inventory: Boolean(product.track_inventory),
        description: product.description || '',
        image_path: product.image_path || product.imagePath || undefined
      })
    } else {
      setEditingProduct(null)
      setProdStockWeightMode('kg')
      form.resetFields()

      const initialCat = categories[0]

      form.setFieldsValue({
        category_id: initialCat?.id || undefined,
        barcode: undefined,
        track_inventory: true,
        unit: 'pcs',
        price: 0,
        cost_price: 0,
        discount_percent: 0,
        initial_stock: 10,
        initial_stock_kg: 1,
        initial_stock_g: 0,
        image_path: undefined
      })
    }
    setIsModalOpen(true)
  }

  const handleClearBarcode = () => {
    form.setFieldsValue({barcode:undefined})
    message.info(editingProduct ? 'The existing item code will be kept' : 'SKU is assigned when saved')
  }

  const handleSaveProduct = async (values: ProductFormValues) => {
    if (!currentShop || saving.current) return
    saving.current=true
    setIsSaving(true)
    try {
      const data=productFormRequest(values,currentShop.id,prodStockWeightMode,categories,editingProduct)
      if (editingProduct) {
        await productsApi.update(editingProduct.id,{...data,isActive:editingProduct.is_active})
        message.success('Product details saved')
      } else {
        const saved=await productsApi.create({...data,operationId:operationId.current})
        message.success('Product created: '+(saved.itemCode || saved.name))
      }
      setIsModalOpen(false)
      await loadData()
    } catch (failure) {
      message.error(failure instanceof Error ? failure.message : 'Failed to save product')
    } finally {
      saving.current=false
      setIsSaving(false)
    }
  }

  const handleDeleteProduct = async (product: Product) => {
    if (!currentShop) return
    try {
      await productsApi.delete(product.id)
      message.success(`Product "${product.name}" removed from catalog`)
      await loadData()
    } catch (err: unknown) {
      message.error(err instanceof Error ? err.message : 'Failed to remove product')
    }
  }

  // Summary Metrics
  const totalCount = products.length
  const inStockCount = products.filter(p => !p.track_inventory || (p.current_stock ?? 0) > 5).length
  const lowStockProducts = products.filter(p => p.track_inventory && (p.current_stock ?? 0) <= 5 && (p.current_stock ?? 0) > 0)
  const lowStockCount = lowStockProducts.length
  const outOfStockCount = products.filter(p => p.track_inventory && (p.current_stock ?? 0) <= 0).length

  // Filtering & Sorting
  const filteredProducts = useMemo(() => {
    return products
      .filter((p) => {
        // Search query
        const matchSearch =
          searchQuery === '' ||
          p.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
          (p.barcode && p.barcode.toLowerCase().includes(searchQuery.toLowerCase())) ||
          (p.item_code && p.item_code.toLowerCase().includes(searchQuery.toLowerCase())) ||
          (p.category_name && p.category_name.toLowerCase().includes(searchQuery.toLowerCase()))

        // Category filter
        const matchCat = selectedCategory === 'all' || p.category_id === selectedCategory

        // Stock status filter
        let matchStock = true
        if (stockFilter === 'in_stock') {
          matchStock = !p.track_inventory || (p.current_stock ?? 0) > 5
        } else if (stockFilter === 'low_stock') {
          matchStock = Boolean(p.track_inventory && (p.current_stock ?? 0) <= 5 && (p.current_stock ?? 0) > 0)
        } else if (stockFilter === 'out_of_stock') {
          matchStock = Boolean(p.track_inventory && (p.current_stock ?? 0) <= 0)
        }

        return matchSearch && matchCat && matchStock
      })
      .sort((a, b) => {
        if (sortBy === 'name_asc') return a.name.localeCompare(b.name)
        if (sortBy === 'name_desc') return b.name.localeCompare(a.name)
        if (sortBy === 'price_asc') return a.price - b.price
        if (sortBy === 'price_desc') return b.price - a.price
        if (sortBy === 'stock_asc') return (a.current_stock ?? 0) - (b.current_stock ?? 0)
        if (sortBy === 'stock_desc') return (b.current_stock ?? 0) - (a.current_stock ?? 0)
        return 0
      })
  }, [products, searchQuery, selectedCategory, stockFilter, sortBy])

  // Category counts for pills
  const categoryCounts = useMemo(() => {
    const counts: Record<string, number> = {}
    products.forEach(p => {
      const catId = p.category_id || 'uncategorized'
      counts[catId] = (counts[catId] || 0) + 1
    })
    return counts
  }, [products])

  // Margin calculation for modal

  const canEdit = canManageCatalog(useAppStore((state) => state.currentUser?.role))
  return { canEdit, currentShop, products, categories, isLoading, error, loadData, saving, isSaving, searchQuery, setSearchQuery, selectedCategory, setSelectedCategory, stockFilter, setStockFilter, sortBy, setSortBy, viewMode, isModalOpen, setIsModalOpen, editingProduct, form, handleOpenModal, handleClearBarcode, handleSaveProduct, handleDeleteProduct, totalCount, inStockCount, lowStockProducts, lowStockCount, outOfStockCount, filteredProducts, categoryCounts }
}
