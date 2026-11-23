export interface UpdateShopRequest {
  name: string
  branchCode: string
  address?: string
  phone?: string
  email?: string
  currency: string
  receiptFooter: string
}
export interface ShopDto extends UpdateShopRequest { id: string; shopCode?: string }

export function validateShopUpdate(input: UpdateShopRequest): UpdateShopRequest {
  const field=(value:unknown,label:string,max:number,required=false):string => {
    if (value == null && !required) return ''
    if (typeof value !== 'string' || value.trim().length > max || required && !value.trim()) throw new Error('Invalid '+label)
    return value.trim()
  }
  const data={name:field(input.name,'shop name',200,true),branchCode:field(input.branchCode,'branch code',16,true),
    address:field(input.address,'address',1000),phone:field(input.phone,'phone',50),email:field(input.email,'email',320),
    currency:field(input.currency,'currency',3,true).toUpperCase(),receiptFooter:field(input.receiptFooter,'receipt footer',1000)}
  if (!/^[A-Za-z0-9]{1,16}$/.test(data.branchCode)) throw new Error('Branch code must contain 1 to 16 letters or digits')
  if (!/^[A-Z]{3}$/.test(data.currency)) throw new Error('Currency must be a three-letter code')
  return data
}
