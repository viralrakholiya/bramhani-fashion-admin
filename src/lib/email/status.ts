import { OrderStatus } from "@prisma/client";

export type EmailableOrderStatus =
  | typeof OrderStatus.CONFIRMED
  | typeof OrderStatus.SHIPPED
  | typeof OrderStatus.DELIVERED
  | typeof OrderStatus.CANCELLED;

export const EMAILABLE_ORDER_STATUSES = new Set<OrderStatus>([
  OrderStatus.CONFIRMED,
  OrderStatus.SHIPPED,
  OrderStatus.DELIVERED,
  OrderStatus.CANCELLED,
]);

/**
 * Checks whether an order status triggers a customer status email.
 */
export function isEmailableOrderStatus(
  status: OrderStatus
): status is EmailableOrderStatus {
  return EMAILABLE_ORDER_STATUSES.has(status);
}

/**
 * Resolves the most recent emailable status corresponding to an order's current state.
 */
export function resolveLastEmailableStatus(
  status: OrderStatus
): EmailableOrderStatus | null {
  switch (status) {
    case OrderStatus.CONFIRMED:
    case OrderStatus.PACKED:
      return OrderStatus.CONFIRMED;
    case OrderStatus.SHIPPED:
      return OrderStatus.SHIPPED;
    case OrderStatus.DELIVERED:
    case OrderStatus.RETURNED:
      return OrderStatus.DELIVERED;
    case OrderStatus.CANCELLED:
      return OrderStatus.CANCELLED;
    case OrderStatus.PENDING:
    default:
      return null;
  }
}
