import type { Order } from "@/types/orders";
import { formatOrderDate } from "@/lib/orders/filter-sort";
import {
  isPaymentReferenceExpired,
  usesPaymentReferenceExpiry,
} from "@/lib/orders/payment-info";

const EXPIRED_CLASS = "text-red-600 dark:text-red-400";
const NORMAL_TITLE_CLASS = "font-medium text-slate-900 dark:text-white";
const NORMAL_META_CLASS = "text-slate-500 dark:text-slate-400";

export function PaymentDetails({ order }: { order: Order }) {
  const showReferenceExpiry = usesPaymentReferenceExpiry(order);
  const expired = isPaymentReferenceExpired(order);
  const titleClass = expired ? `font-medium ${EXPIRED_CLASS}` : NORMAL_TITLE_CLASS;
  const metaClass = `mt-1 text-xs leading-snug ${expired ? EXPIRED_CLASS : NORMAL_META_CLASS}`;

  return (
    <div className="min-w-[10rem]">
      <p className={titleClass}>{order.paymentMethodTitle || "—"}</p>
      {showReferenceExpiry && order.paymentReferenceDisplay ? (
        <p className={metaClass}>{order.paymentReferenceDisplay}</p>
      ) : null}
      {showReferenceExpiry ? (
        <p className={metaClass}>
          {order.multibancoExpiresAt ? (
            <>
              Expira: {formatOrderDate(order.multibancoExpiresAt)}
              {expired ? " (expirado)" : ""}
            </>
          ) : (
            order.multibancoExpirationDisplay ?? "Expira: sem data na encomenda"
          )}
        </p>
      ) : null}
    </div>
  );
}