export const CLIENT_SDK_VERSION = '1.0.0';

export { EthioPayClient, EthioPayClientError } from './client.js';
export { ETHIO_PAY_PROVIDERS, getProviderMetadata } from './providers.js';
export { openCheckoutModal } from './modal.js';
export { renderPaymentWidget } from './widget.js';

export type {
  EthiopianProviderId,
  PaymentState,
  CheckoutMode,
  EthioPayClientErrorCode,
  ProviderMetadata,
  ClientCustomerInfo,
  ClientCheckoutRequest,
  ClientCheckoutSession,
  ClientPaymentStatus,
  PollStatusOptions,
  SendOtpResponse,
  VerifyOtpResponse,
  EthioPayClientEventMap,
  EthioPayClientOptions,
  CheckoutModalOptions,
  RenderPaymentWidgetOptions,
} from './types.js';
