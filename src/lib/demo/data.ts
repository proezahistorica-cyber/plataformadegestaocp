import type { Order } from "@/types/orders";
import { formatOrderDate } from "@/lib/orders/filter-sort";
import { getOrderStatusLabel } from "@/lib/orders/status-labels";
import {
  extractPersonalizationDisplayText,
  orderHasPersonalizationContent,
} from "@/lib/orders/woocommerce-order-files";

const paymentDefaults: Pick<
  Order,
  | "paymentMethodId"
  | "paymentMethodTitle"
  | "multibancoExpiresAt"
  | "multibancoExpirationDisplay"
  | "paymentReferenceDisplay"
> = {
  paymentMethodId: "",
  paymentMethodTitle: "—",
  multibancoExpiresAt: null,
  multibancoExpirationDisplay: null,
  paymentReferenceDisplay: null,
};

type DemoOrderInput = Omit<
  Order,
  "statusLabel" | "hasPersonalization" | keyof typeof paymentDefaults
> & {
  status: Order["status"];
} & Partial<typeof paymentDefaults>;

function order(partial: DemoOrderInput): Order {
  const lineItems = partial.lineItems;
  const meta = partial.meta ?? [];
  return {
    ...paymentDefaults,
    ...partial,
    hasPersonalization: orderHasPersonalizationContent(
      meta,
      lineItems.flatMap((li) => li.meta),
    ),
    personalizationDisplayText:
      extractPersonalizationDisplayText(lineItems) ?? undefined,
    statusLabel: getOrderStatusLabel(partial.status),
  };
}

const now = new Date();
const daysAgo = (d: number) =>
  new Date(now.getTime() - d * 24 * 60 * 60 * 1000).toISOString();

export const DEMO_ORDERS: Order[] = [
  order({
    id: 9841,
    number: "15347",
    status: "processing",
    dateCreated: daysAgo(0),
    dateModified: daysAgo(0),
    customer: {
      firstName: "Mauro",
      lastName: "Teste",
      email: "mauro.demo@example.com",
      phone: "910000001",
      shippingAddress: "Rua das Flores 10, 1200-001 Lisboa, PT",
    },
    currency: "EUR",
    total: "89.90",
    hasDriveFolder: true,
    lineItems: [
      {
        id: 1,
        name: "Camisola personalizada",
        productId: 101,
        quantity: 1,
        personalizationSummary: "Nome nas costas + número 7",
        meta: [
          { key: "Nome", value: "MAURO" },
          { key: "Número", value: "7" },
          {
            key: "Upload design",
            value:
              "https://loja.example.com/wp-content/uploads/2026/maquete-15347.png",
          },
        ],
        imageUrl: "/demo/personalizacao-1.svg",
      },
    ],
    customerNote: "Entregar antes do Natal se possível.",
    meta: [],
  }),
  order({
    id: 9840,
    number: "15346",
    status: "pending",
    dateCreated: daysAgo(0),
    dateModified: daysAgo(0),
    customer: {
      firstName: "Ana",
      lastName: "Silva",
      email: "ana.silva@example.com",
      phone: "910000002",
      shippingAddress: "Avenida Central 25, 4000-001 Porto, PT",
    },
    currency: "EUR",
    total: "45.00",
    paymentMethodId: "multibanco_ifthen_for_woocommerce",
    paymentMethodTitle: "Multibanco",
    multibancoExpiresAt: new Date(
      now.getTime() + 2 * 24 * 60 * 60 * 1000,
    ).toISOString(),
    multibancoExpirationDisplay: formatOrderDate(
      new Date(now.getTime() + 2 * 24 * 60 * 60 * 1000).toISOString(),
    ),
    paymentReferenceDisplay: "Ent. 12345 · Ref. 987654321",
    hasDriveFolder: false,
    lineItems: [
      {
        id: 2,
        name: "Cachecol oficial",
        productId: 102,
        quantity: 2,
        meta: [],
      },
    ],
    meta: [],
  }),
  order({
    id: 9835,
    number: "15340",
    status: "completed",
    dateCreated: daysAgo(2),
    dateModified: daysAgo(1),
    customer: {
      firstName: "João",
      lastName: "Costa",
      email: "joao.costa@example.com",
      phone: "910000003",
      shippingAddress: "Rua do Mercado 8, 3000-001 Coimbra, PT",
    },
    currency: "EUR",
    total: "120.00",
    hasDriveFolder: true,
    lineItems: [
      {
        id: 3,
        name: "Casaco personalizado",
        productId: 103,
        quantity: 1,
        personalizationSummary: "Bordado peito",
        meta: [
          { key: "Texto", value: "CP 2026" },
          {
            key: "Ficheiro cliente",
            value:
              "https://loja.example.com/wp-content/uploads/2026/arte-15340.pdf",
          },
        ],
        imageUrl: "/demo/personalizacao-2.svg",
      },
    ],
    meta: [],
  }),
  order({
    id: 9820,
    number: "15325",
    status: "on-hold",
    dateCreated: daysAgo(5),
    dateModified: daysAgo(4),
    customer: {
      firstName: "Maria",
      lastName: "Santos",
      email: "maria.santos@example.com",
      phone: "910000004",
      shippingAddress: "Travessa Nova 3, 4700-001 Braga, PT",
    },
    currency: "EUR",
    total: "67.50",
    paymentMethodId: "multibanco_ifthen_for_woocommerce",
    paymentMethodTitle: "Multibanco",
    multibancoExpiresAt: daysAgo(2),
    multibancoExpirationDisplay: formatOrderDate(daysAgo(2)),
    paymentReferenceDisplay: "Ent. 99999 · Ref. 111222333",
    hasDriveFolder: null,
    lineItems: [
      {
        id: 4,
        name: "Boné personalizado",
        productId: 104,
        quantity: 3,
        personalizationSummary: "Logo à frente",
        meta: [],
      },
    ],
    meta: [],
  }),
  order({
    id: 9800,
    number: "15310",
    status: "cancelled",
    dateCreated: daysAgo(8),
    dateModified: daysAgo(7),
    customer: { firstName: "Pedro", lastName: "Alves" },
    currency: "EUR",
    total: "29.90",
    hasDriveFolder: false,
    lineItems: [
      {
        id: 5,
        name: "Pin metálico",
        productId: 105,
        quantity: 1,
        meta: [],
      },
    ],
    meta: [],
  }),
  order({
    id: 9788,
    number: "15298",
    status: "processing",
    dateCreated: daysAgo(10),
    dateModified: daysAgo(9),
    customer: { firstName: "Sofia", lastName: "Ribeiro" },
    currency: "EUR",
    total: "199.00",
    hasDriveFolder: true,
    lineItems: [
      {
        id: 6,
        name: "Conjunto infantil",
        productId: 106,
        quantity: 2,
        personalizationSummary: "Nome + idade",
        meta: [
          { key: "Nome", value: "Tomás" },
          { key: "Idade", value: "8" },
        ],
      },
    ],
    meta: [],
  }),
  order({
    id: 9770,
    number: "15280",
    status: "em-bordado",
    dateCreated: daysAgo(12),
    dateModified: daysAgo(11),
    customer: { firstName: "Carlos", lastName: "Mendes" },
    currency: "EUR",
    total: "75.00",
    hasDriveFolder: false,
    lineItems: [
      {
        id: 7,
        name: "Toalha bordada",
        productId: 107,
        quantity: 1,
        personalizationSummary: "Monograma",
        meta: [],
      },
    ],
    meta: [],
  }),
  order({
    id: 9755,
    number: "15265",
    status: "completed",
    dateCreated: daysAgo(15),
    dateModified: daysAgo(14),
    customer: { firstName: "Inês", lastName: "Lopes" },
    currency: "EUR",
    total: "54.00",
    hasDriveFolder: false,
    lineItems: [
      {
        id: 8,
        name: "Mug cerâmica",
        productId: 108,
        quantity: 4,
        meta: [],
      },
    ],
    meta: [],
  }),
];

export const DEMO_DRIVE_FOLDER_15347 = {
  folderId: "demo-folder-15347",
  name: "15347 -- MAUROTESTE -- 2026-12-22T12 21 16.000Z",
  orderNumber: "15347",
  createdTime: "2026-12-22T12:21:16.000Z",
  modifiedTime: daysAgo(0),
};