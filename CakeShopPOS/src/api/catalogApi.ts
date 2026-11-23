import { productsApi } from './productsApi'
import { categoriesApi } from './categoriesApi'
import { normalizeProduct, normalizeCategory } from '../types/product'

export async function loadProductCatalog(shopId: string) {
  const [rawProducts,rawCategories]=await Promise.all([
    productsApi.getAll(false,shopId),categoriesApi.getAll(shopId)
  ])
  const categories=rawCategories.map(row=>normalizeCategory(row,shopId))
  const byCategory=new Map(categories.map(category=>[category.id,category]))
  const products=rawProducts.map(row=>{
    const product=normalizeProduct(row,shopId)
    const category=product.category_id ? byCategory.get(product.category_id) : undefined
    return category ? {...product,category_name:category.name,category_color:category.color} : product
  })
  return {shopId,products,categories}
}
