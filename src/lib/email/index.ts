export {
  isSmtpConfigured,
  sendMail,
  type SendEmailInput,
  type SendEmailResult,
} from "./transport";
export {
  sendOrderStatusEmail,
  type OrderEmailDispatchResult,
} from "./send";
export {
  buildOrderStatusEmail,
  escapeHtml,
  type EmailTemplatePayload,
} from "./templates";
export {
  EMAILABLE_ORDER_STATUSES,
  isEmailableOrderStatus,
  resolveLastEmailableStatus,
  type EmailableOrderStatus,
} from "./status";
