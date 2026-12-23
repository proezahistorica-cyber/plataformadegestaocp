export type WooOrderStatus =
  | "pending"
  | "processing"
  | "on-hold"
  | "completed"
  | "cancelled"
  | "refunded"
  | "failed"
  | "trash"
  | string;

export interface OrderLineItem {
  id: number;
  name: string;
  productId: number;
  quantity: number;
  sku?: string;
  variation?: string;
  imageUrl?: string;
  meta: { key: string; value: string }[];
  personalizationSummary?: string;
}

export interface OrderCustomer {
  id?: number;
  firstName: string;
  lastName: string;
  email?: string;
  phone?: string;
  shippingAddress?: string;
}

export interface Order {
  id: number;
  number: string;
  status: WooOrderStatus;
  statusLabel: string;
  dateCreated: string;
  dateModified: string;
  customer: OrderCustomer;
  lineItems: OrderLineItem[];
  billingNote?: string;
  customerNote?: string;
  currency: string;
  total: string;
  paymentMethodId: string;
  paymentMethodTitle: string;
  multibancoExpiresAt: string | null;
  multibancoExpirationDisplay: string | null;
  paymentReferenceDisplay: string | null;
  hasPersonalization: boolean;
  /** Texto de campos de personalização (ex. Booster), para vista na maquete. */
  personalizationDisplayText?: string;
  hasDriveFolder?: boolean | null;
  maqueteImageId?: string | null;
  maqueteStatus?: MaqueteStatus;
  internalOrderStatus?: InternalOrderStatus;
  meta: { key: string; value: string }[];
}

export type BuiltInInternalOrderStatus =
  | "em-producao"
  | "em-preparacao"
  | "em-transporte"
  | "concluida";

export type InternalOrderStatus = BuiltInInternalOrderStatus | `final-${string}`;

export interface CustomFinalInternalOrderStatus {
  id: `final-${string}`;
  label: string;
}

export interface InternalOrderStatusOption {
  value: InternalOrderStatus;
  label: string;
  group: "fluxo" | "final";
}

export type MaqueteStatus =
  | "nao-feita"
  | "em-aprovacao"
  | "alterada"
  | "feita"
  | "em-producao";

export interface OrderListMeta {
  page: number;
  perPage: number;
  total: number;
  totalPages: number;
  isPartialTotals?: boolean;
  lastUpdatedAt: string;
  source: "demo" | "woocommerce";
}

export interface OrderFilters {
  search?: string;
  dateFrom?: string;
  dateTo?: string;
  status?: string;
  product?: string;
  customer?: string;
  orderNumber?: string;
  minQuantity?: number;
  hasPersonalization?: boolean;
  hasDriveFolder?: boolean;
}

export type OrderSortField =
  | "number"
  | "dateCreated"
  | "customer"
  | "status"
  | "quantity";

export interface OrderSort {
  field: OrderSortField;
  direction: "asc" | "desc";
}