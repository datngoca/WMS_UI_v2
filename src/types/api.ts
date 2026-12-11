export type Meta = {
  page: number;
  size: number;
  total: number;
};

export type ApiResponse<T> = {
  message: string;
  data: T;
  meta?: Meta;
  code: string;
  timestamp?: string;
};

export type BaseEntity = {
  id: number;
  createdAt?: string;
  updatedAt?: string;
};

export type Entity<T> = {
  [K in keyof T]: T[K];
} & BaseEntity;

export type Role = Entity<{
  name: string;
  description?: string;
}>;

export type User = Entity<{
  username: string;
  email: string;
  fullName: string;
  active: boolean;
  roles: Role[];
}>;

export type LoginResponse = {
  jwt: string;
  refreshToken?: string;
  username: string;
};

export type RegisterResponse = {
  username: string;
  email: string;
  fullName: string;
};

export type CategoryRef = {
  id: number;
  name: string;
};

export type Category = Entity<{
  name: string;
  slug: string;
  description?: string;
  parent?: CategoryRef | null;
  depth?: number;
  isOpen?: boolean;
  children: Category[];
}>;

export type Unit = Entity<{
  name: string;
  code: string;
  description?: string;
}>;

export type UnitRef = {
  id: number;
  name: string;
  code: string;
};

export type ProductSpec = {
  label: string;
  value: string;
};

export type ProductDetailedSpec = {
  groupName: string;
  items: ProductSpec[];
};

export type ProductOptionValue = {
  label: string;
  value: string;
};

export type ProductOption = {
  name: string;
  type: string;
  values: ProductOptionValue[];
};

export type ProductUnit = {
  id?: number;
  unit: UnitRef;
  sku?: string;
  barcode?: string;
  imageUrl?: string;
  exchangeValue: number;
  price: number;
  isBaseUnit: boolean;
};

export type Product = Entity<{
  sku: string;
  name: string;
  variantGroup?: string | null;
  variantLabel?: string | null;
  categories: CategoryRef[];
  description?: string;
  imageUrl?: string;
  specs?: ProductSpec[];
  detailedSpecs?: ProductDetailedSpec[];
  options?: ProductOption[];
  productUnits?: ProductUnit[];
}>;

export type Inventory = {
  id: number;
  productId: number;
  productName: string;
  productSku: string;
  productImageUrl?: string;
  quantity: number;
  updatedAt?: string;
};

export type OrderStatus = "PENDING" | "CONFIRMED" | "CANCELLED";

export type OrderItem = {
  id: number;
  productId: number;
  productName: string;
  productSku: string;
  quantity: number;
  unitPrice: number;
  subtotal: number;
};

export type Order = Entity<{
  orderCode: string;
  customerId?: number | null;
  customerName?: string;
  customerPhone?: string;
  note?: string;
  status: OrderStatus;
  totalAmount: number;
  items: OrderItem[];
}>;

export type Customer = Entity<{
  code: string;
  name: string;
  phone?: string | null;
  email?: string | null;
  address?: string | null;
  note?: string | null;
  active: boolean;
  totalOrders?: number;
  totalSpent?: number;
}>;
