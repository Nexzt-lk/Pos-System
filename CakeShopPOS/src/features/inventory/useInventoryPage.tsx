import { Form,message } from 'antd'
import { useEffect,useMemo,useRef,useState } from 'react'
import { inventoryApi } from '../../api/inventoryApi'
import { useAppStore } from '../../store/appStore'
import { useStockAlertStore } from '../../store/stockAlertStore'
import { Product } from '../../types/product'
import { inventoryFormRequest,type InventoryFormValues } from './inventoryForm'
import { useInventoryData } from './useInventoryData'

export function useInventoryPage() {
  const currentShop = useAppStore((state) => state.currentShop)

  const {products, categories, suppliers, stockPurchases, isLoading, error, loadData, setSuppliers} = useInventoryData(currentShop?.id)
  const [searchQuery, setSearchQuery] = useState('')
  const [selectedCategory, setSelectedCategory] = useState<string>('all')
  const [stockFilter, setStockFilter] = useState<'all' | 'in_stock' | 'low_stock' | 'out_of_stock'>('all')
  const [sortBy, setSortBy] = useState<'name_asc' | 'name_desc' | 'stock_asc' | 'stock_desc' | 'price_desc' | 'price_asc'>('stock_asc')

  const operationId = useRef('')
  const pendingRequest = useRef<{formKey:string;request:ReturnType<typeof inventoryFormRequest>} | null>(null)
  const saving = useRef(false)
  const [isSaving, setIsSaving] = useState(false)
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [entryMode, setEntryMode] = useState<'EXISTING' | 'NEW'>('EXISTING')
  const [movementWeightMode, setMovementWeightMode] = useState<'kg' | 'g'>('kg')
  const [newProductWeightMode, setNewProductWeightMode] = useState<'kg' | 'g'>('kg')
  const [movementEntryMode, setMovementEntryMode] = useState<'weight' | 'amount'>('weight')
  const [priceBasis, setPriceBasis] = useState<'selling' | 'cost'>('selling')
  const [newProductEntryMode, setNewProductEntryMode] = useState<'weight' | 'amount'>('weight')

  // Suppliers & Stock Purchases State
  const [activeInventoryTab, setActiveInventoryTab] = useState<'inventory' | 'purchases'>('inventory')
  const [modalStep, setModalStep] = useState<0 | 1>(0)
  const [isAddSupplierModalOpen, setIsAddSupplierModalOpen] = useState(false)

  const [form] = Form.useForm()

  useEffect(() => {
    if (error) message.error(error)
  }, [error])

  const handleOpenMovementModal = (product?: Product) => {
    if (saving.current) return
    operationId.current = crypto.randomUUID()
    pendingRequest.current = null
    form.resetFields()
    setModalStep(0)
    setMovementEntryMode('weight')
    setPriceBasis('selling')
    if (product) {
      setEntryMode('EXISTING')
      const isBaseGram = product.unit?.toLowerCase() === 'g'

      const defaultMode = isBaseGram ? 'g' : 'kg'
      setMovementWeightMode(defaultMode)

      const defKg = isBaseGram ? 0 : 1
      const defG = isBaseGram ? 500 : 0
      const initialQty = isBaseGram ? 500 : 1
      const p = product.price || 0
      const initialStockVal = Math.round(initialQty * p * 100) / 100

      form.setFieldsValue({
        product_id: product.id,
        type: 'IN',
        weight_kg: defKg,
        weight_g: defG,
        quantity: initialQty,
        stock_value: initialStockVal > 0 ? initialStockVal : undefined,
        note: '',
        price: product.price,
        cost_price: product.cost_price || 0
      })
    } else {
      setEntryMode('EXISTING')
      const firstTracked = products.find(p => p.track_inventory)
      const isBaseGram = firstTracked?.unit?.toLowerCase() === 'g'
      setMovementWeightMode(isBaseGram ? 'g' : 'kg')

      const defKg = isBaseGram ? 0 : 1
      const defG = isBaseGram ? 500 : 0
      const initialQty = isBaseGram ? 500 : 1
      const p = firstTracked?.price || 0
      const initialStockVal = Math.round(initialQty * p * 100) / 100

      form.setFieldsValue({
        product_id: firstTracked?.id || undefined,
        type: 'IN',
        weight_kg: defKg,
        weight_g: defG,
        quantity: initialQty,
        stock_value: initialStockVal > 0 ? initialStockVal : undefined,
        note: '',
        price: firstTracked?.price || 0,
        cost_price: firstTracked?.cost_price || 0
      })
    }
    setIsModalOpen(true)
  }

  const handleProductSelectInMovementModal = (productId: string) => {
    const selectedProd = products.find((p) => p.id === productId)
    if (selectedProd) {
      const isBaseGram = selectedProd.unit?.toLowerCase() === 'g'
      setMovementWeightMode(isBaseGram ? 'g' : 'kg')
      form.setFieldsValue({
        price: selectedProd.price,
        cost_price: selectedProd.cost_price || 0
      })

      const isWeight = selectedProd.unit?.toLowerCase() === 'kg' || selectedProd.unit?.toLowerCase() === 'g'
      const curVal = Number(form.getFieldValue('stock_value')) || 0
      const effectivePrice = (priceBasis === 'cost' && selectedProd.cost_price) ? selectedProd.cost_price : (selectedProd.price || 0)

      if (movementEntryMode === 'amount' && curVal > 0 && effectivePrice > 0) {
        if (isWeight) {
          if (isBaseGram) {
            const totalG = Math.round(curVal / effectivePrice)
            form.setFieldsValue({ weight_kg: Math.floor(totalG / 1000), weight_g: Math.round(totalG % 1000), quantity: totalG })
          } else {
            const totalKg = curVal / effectivePrice
            const totalG = Math.round(totalKg * 1000)
            form.setFieldsValue({ weight_kg: Math.floor(totalG / 1000), weight_g: Math.round(totalG % 1000), quantity: Math.round(totalKg * 1000) / 1000 })
          }
        } else {
          form.setFieldsValue({ quantity: Math.round((curVal / effectivePrice) * 100) / 100 })
        }
      } else {
        const curKg = Number(form.getFieldValue('weight_kg')) || 0
        const curG = Number(form.getFieldValue('weight_g')) || 0
        const curQty = isWeight ? (isBaseGram ? curKg * 1000 + curG : curKg + curG / 1000) : (Number(form.getFieldValue('quantity')) || 1)
        const calcVal = Math.round(curQty * effectivePrice * 100) / 100
        form.setFieldsValue({ stock_value: calcVal > 0 ? calcVal : undefined })
      }
    }
  }

  const handleMoneyAmountChange = (val: number | null, overrideBasis?: 'selling' | 'cost') => {
    const amount = Number(val) || 0
    const pId = form.getFieldValue('product_id')
    const selectedProd = tracked.find((p) => p.id === pId)
    if (!selectedProd) return

    const isWeight = selectedProd.unit?.toLowerCase() === 'kg' || selectedProd.unit?.toLowerCase() === 'g'
    const isBaseGram = selectedProd.unit?.toLowerCase() === 'g'

    const activeBasis = overrideBasis || priceBasis
    const curSellingPrice = Number(form.getFieldValue('price')) || selectedProd.price || 0
    const curCostPrice = Number(form.getFieldValue('cost_price')) || selectedProd.cost_price || 0
    const unitPrice = activeBasis === 'cost' && curCostPrice > 0 ? curCostPrice : curSellingPrice

    if (unitPrice <= 0 || amount <= 0) {
      if (isWeight) {
        form.setFieldsValue({ weight_kg: 0, weight_g: 0, quantity: 0 })
      } else {
        form.setFieldsValue({ quantity: 0 })
      }
      return
    }

    if (isWeight) {
      if (isBaseGram) {
        const totalG = Math.round(amount / unitPrice)
        const k = Math.floor(totalG / 1000)
        const g = Math.round(totalG % 1000)
        form.setFieldsValue({ weight_kg: k, weight_g: g, quantity: totalG })
      } else {
        const totalKg = amount / unitPrice
        const totalG = Math.round(totalKg * 1000)
        const k = Math.floor(totalG / 1000)
        const g = Math.round(totalG % 1000)
        const cleanKg = Math.round(totalKg * 1000) / 1000
        form.setFieldsValue({ weight_kg: k, weight_g: g, quantity: cleanKg })
      }
    } else {
      const pcs = Math.round((amount / unitPrice) * 100) / 100
      form.setFieldsValue({ quantity: pcs })
    }
  }

  const updateStockValueFromWeights = (kg: number, g: number) => {
    const pId = form.getFieldValue('product_id')
    const selectedProd = tracked.find((p) => p.id === pId)
    if (!selectedProd) return
    const isBaseGram = selectedProd.unit?.toLowerCase() === 'g'
    const curSellingPrice = Number(form.getFieldValue('price')) || selectedProd.price || 0
    const curCostPrice = Number(form.getFieldValue('cost_price')) || selectedProd.cost_price || 0
    const unitPrice = priceBasis === 'cost' && curCostPrice > 0 ? curCostPrice : curSellingPrice
    const totalQty = isBaseGram ? (kg * 1000 + g) : (kg + g / 1000)
    const val = Math.round(totalQty * unitPrice * 100) / 100
    form.setFieldsValue({ stock_value: val > 0 ? val : undefined })
  }

  const updateStockValueFromQty = (qty: number) => {
    const pId = form.getFieldValue('product_id')
    const selectedProd = tracked.find((p) => p.id === pId)
    if (!selectedProd) return
    const curSellingPrice = Number(form.getFieldValue('price')) || selectedProd.price || 0
    const curCostPrice = Number(form.getFieldValue('cost_price')) || selectedProd.cost_price || 0
    const unitPrice = priceBasis === 'cost' && curCostPrice > 0 ? curCostPrice : curSellingPrice
    const val = Math.round(qty * unitPrice * 100) / 100
    form.setFieldsValue({ stock_value: val > 0 ? val : undefined })
  }

  const handleNewProductMoneyAmountChange = (val: number | null) => {
    const amount = Number(val) || 0
    const chosenUnit = form.getFieldValue('new_unit') || 'pcs'
    const isNewWeight = chosenUnit === 'kg' || chosenUnit === 'g'
    const isBaseGram = chosenUnit === 'g'
    const curSellingPrice = Number(form.getFieldValue('new_price')) || 0
    const curCostPrice = Number(form.getFieldValue('new_cost_price')) || 0
    const unitPrice = curSellingPrice > 0 ? curSellingPrice : (curCostPrice > 0 ? curCostPrice : 0)

    if (unitPrice <= 0 || amount <= 0) {
      if (isNewWeight) {
        form.setFieldsValue({ new_weight_kg: 0, new_weight_g: 0, new_quantity: 0 })
      } else {
        form.setFieldsValue({ new_quantity: 0 })
      }
      return
    }

    if (isNewWeight) {
      if (isBaseGram) {
        const totalG = Math.round(amount / unitPrice)
        form.setFieldsValue({
          new_weight_kg: Math.floor(totalG / 1000),
          new_weight_g: Math.round(totalG % 1000),
          new_quantity: totalG
        })
      } else {
        const totalKg = amount / unitPrice
        const totalG = Math.round(totalKg * 1000)
        form.setFieldsValue({
          new_weight_kg: Math.floor(totalG / 1000),
          new_weight_g: Math.round(totalG % 1000),
          new_quantity: Math.round(totalKg * 1000) / 1000
        })
      }
    } else {
      form.setFieldsValue({ new_quantity: Math.round((amount / unitPrice) * 100) / 100 })
    }
  }

  const handleClearNewBarcode = () => {
    form.setFieldsValue({ new_barcode: undefined })
    message.info('SKU is assigned when saved')
  }

  const handleNextStep = async () => {
    try {
      if (entryMode === 'EXISTING') {
        await form.validateFields(['product_id', 'type', 'price'])
        const values = form.getFieldsValue()
        const selectedProd = tracked.find((p) => p.id === values.product_id)
        if (!selectedProd) {
          message.error('Please select a valid product')
          return
        }

        const isWeight = selectedProd.unit?.toLowerCase() === 'kg' || selectedProd.unit?.toLowerCase() === 'g'
        const isBaseGram = selectedProd.unit?.toLowerCase() === 'g'

        let qty = Number(values.quantity) || 0
        if (isWeight) {
          const kg = Number(values.weight_kg) || 0
          const g = Number(values.weight_g) || 0
          qty = isBaseGram ? (kg * 1000 + g) : (kg + g / 1000)
        }

        if (qty <= 0) {
          message.error('Please enter a valid stock quantity greater than 0')
          return
        }

        const costP = Number(values.cost_price) || selectedProd?.cost_price || 0
        const autoCost = Math.round(qty * costP * 100) / 100

        const curTotalCost = form.getFieldValue('total_stock_cost')
        if (curTotalCost === undefined || curTotalCost === null) {
          form.setFieldsValue({ total_stock_cost: autoCost > 0 ? autoCost : undefined })
        }

        if (!form.getFieldValue('supplier_id') && suppliers.length > 0) {
          form.setFieldsValue({
            supplier_id: suppliers[0].id,
            supplier_name: suppliers[0].name
          })
        }

        if (form.getFieldValue('record_expense') === undefined) {
          form.setFieldsValue({ record_expense: true })
        }
        if (!form.getFieldValue('payment_method')) {
          form.setFieldsValue({ payment_method: 'CASH' })
        }

        setModalStep(1)
      } else {
        await form.validateFields(['new_name', 'new_category_id', 'new_price'])
        const values = form.getFieldsValue()
        const chosenUnit = values.new_unit || 'pcs'
        const isNewWeight = chosenUnit === 'kg' || chosenUnit === 'g'
        const isNewBaseGram = chosenUnit === 'g'

        let qty = Number(values.new_quantity) || 0
        if (isNewWeight) {
          const kg = Number(values.new_weight_kg) || 0
          const g = Number(values.new_weight_g) || 0
          qty = isNewBaseGram ? (kg * 1000 + g) : (kg + g / 1000)
        }

        const costP = Number(values.new_cost_price) || 0
        const autoCost = Math.round(qty * costP * 100) / 100

        const curTotalCost = form.getFieldValue('total_stock_cost')
        if (curTotalCost === undefined || curTotalCost === null) {
          form.setFieldsValue({ total_stock_cost: autoCost > 0 ? autoCost : undefined })
        }

        if (!form.getFieldValue('supplier_id') && suppliers.length > 0) {
          form.setFieldsValue({
            supplier_id: suppliers[0].id,
            supplier_name: suppliers[0].name
          })
        }
        if (form.getFieldValue('record_expense') === undefined) {
          form.setFieldsValue({ record_expense: true })
        }
        if (!form.getFieldValue('payment_method')) {
          form.setFieldsValue({ payment_method: 'CASH' })
        }

        setModalStep(1)
      }
    } catch (err) {
      // validation error in form
    }
  }

  const handleSaveMovement = async (values: InventoryFormValues) => {
    if (!currentShop || saving.current) return
    saving.current = true
    setIsSaving(true)
    operationId.current ||= crypto.randomUUID()
    try {
      const formKey = JSON.stringify({values,shopId:currentShop.id,entryMode,movementWeightMode,newProductWeightMode,movementEntryMode,priceBasis})
      const request = pendingRequest.current?.formKey === formKey ? pendingRequest.current.request : inventoryFormRequest(values, {
        shopId:currentShop.id,operationId:operationId.current,entryMode,movementWeightMode,newProductWeightMode,
        movementEntryMode,priceBasis,products,categories,suppliers
      })
      pendingRequest.current = {formKey,request}
      await inventoryApi.saveOperation(request)
      message.success(entryMode === 'NEW' ? 'New item and opening stock saved' : 'Stock movement and prices saved')
      setIsModalOpen(false)
      setModalStep(0)
      await loadData()
      void useStockAlertStore.getState().fetchStockAlerts(currentShop.id, false)
    } catch (error) {
      message.error(error instanceof Error ? error.message : 'Unable to confirm stock entry. Retry this entry before creating another.')
    } finally {
      saving.current = false
      setIsSaving(false)
    }
  }

  const tracked = useMemo(() => products.filter((p) => p.track_inventory), [products])
  const inStockCount = useMemo(() => tracked.filter((p) => (p.current_stock ?? 0) > 5).length, [tracked])
  const lowStockCount = useMemo(() => tracked.filter((p) => (p.current_stock ?? 0) <= 5 && (p.current_stock ?? 0) > 0).length, [tracked])
  const outOfStockCount = useMemo(() => tracked.filter((p) => (p.current_stock ?? 0) <= 0).length, [tracked])

  // Category counts for tracked inventory
  const categoryCounts = useMemo(() => {
    const counts: Record<string, number> = {}
    tracked.forEach((p) => {
      const catId = p.category_id || 'uncategorized'
      counts[catId] = (counts[catId] || 0) + 1
    })
    return counts
  }, [tracked])

  // Filtered and sorted products
  const filteredProducts = useMemo(() => {
    return tracked
      .filter((p) => {
        const matchSearch =
          searchQuery === '' ||
          p.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
          (p.barcode && p.barcode.toLowerCase().includes(searchQuery.toLowerCase())) ||
          (p.item_code && p.item_code.toLowerCase().includes(searchQuery.toLowerCase())) ||
          (p.category_name && p.category_name.toLowerCase().includes(searchQuery.toLowerCase()))

        const matchCat = selectedCategory === 'all' || p.category_id === selectedCategory

        let matchStock = true
        if (stockFilter === 'in_stock') {
          matchStock = (p.current_stock ?? 0) > 5
        } else if (stockFilter === 'low_stock') {
          matchStock = (p.current_stock ?? 0) <= 5 && (p.current_stock ?? 0) > 0
        } else if (stockFilter === 'out_of_stock') {
          matchStock = (p.current_stock ?? 0) <= 0
        }

        return matchSearch && matchCat && matchStock
      })
      .sort((a, b) => {
        if (sortBy === 'name_asc') return a.name.localeCompare(b.name)
        if (sortBy === 'name_desc') return b.name.localeCompare(a.name)
        if (sortBy === 'stock_asc') return (a.current_stock ?? 0) - (b.current_stock ?? 0)
        if (sortBy === 'stock_desc') return (b.current_stock ?? 0) - (a.current_stock ?? 0)
        if (sortBy === 'price_desc') return b.price - a.price
        if (sortBy === 'price_asc') return a.price - b.price
        return 0
      })
  }, [tracked, searchQuery, selectedCategory, stockFilter, sortBy])

  const [currentPage, setCurrentPage] = useState(1)
  const ITEMS_PER_PAGE = 50

  useEffect(() => {
    setCurrentPage(1)
  }, [searchQuery, selectedCategory, stockFilter, sortBy])

  const paginatedProducts = useMemo(() => {
    const start = (currentPage - 1) * ITEMS_PER_PAGE
    return filteredProducts.slice(start, start + ITEMS_PER_PAGE)
  }, [filteredProducts, currentPage])
  
  const totalPages = Math.ceil(filteredProducts.length / ITEMS_PER_PAGE)

  return { currentShop, categories, suppliers, stockPurchases, isLoading, loadData, setSuppliers, searchQuery, setSearchQuery, selectedCategory, setSelectedCategory, stockFilter, setStockFilter, sortBy, setSortBy, saving, isSaving, isModalOpen, setIsModalOpen, entryMode, setEntryMode, setNewProductWeightMode, movementEntryMode, setMovementEntryMode, priceBasis, setPriceBasis, newProductEntryMode, setNewProductEntryMode, activeInventoryTab, setActiveInventoryTab, modalStep, setModalStep, isAddSupplierModalOpen, setIsAddSupplierModalOpen, form, handleOpenMovementModal, handleProductSelectInMovementModal, handleMoneyAmountChange, updateStockValueFromWeights, updateStockValueFromQty, handleNewProductMoneyAmountChange, handleClearNewBarcode, handleNextStep, handleSaveMovement, tracked, inStockCount, lowStockCount, outOfStockCount, categoryCounts, filteredProducts, currentPage, setCurrentPage, ITEMS_PER_PAGE, paginatedProducts, totalPages }
}
