export type EthiopianProviderId =
  | 'chapa'
  | 'telebirr'
  | 'cbebirr'
  | 'arifpay'
  | 'santimpay'
  | 'awashbirr';

export type PaymentState = 'PENDING' | 'SUCCEEDED' | 'FAILED' | 'EXPIRED' | 'CANCELLED';

export type CheckoutMode = 'modal' | 'popup' | 'redirect';

export type EthioPayClientErrorCode =
  | 'VALIDATION_ERROR'
  | 'NETWORK_ERROR'
  | 'TIMEOUT'
  | 'CANCELLED'
  | 'SERVER_ERROR';

export interface ProviderMetadata {
  id: EthiopianProviderId;
  name: string;
  subtitle: string;
  accentColor: string;
  badge: string;
}

export interface ClientCustomerInfo {
  name?: string;
  email?: string;
  phoneNumber?: string;
}

export interface ClientCheckoutRequest {
  provider: EthiopianProviderId | string;
  fallbackProviders?: string[];
  amount: number;
  currency?: string;
  reference?: string;
  description?: string;
  customer?: ClientCustomerInfo;
  metadata?: Record<string, unknown>;
  /**
   * How checkout should be presented in the browser:
   * - 'modal': Embedded Stripe-style Checkout Sheet with iframe + live status polling
   * - 'popup': Centered browser popup window + live status polling
   * - 'redirect': Full-page navigation to checkoutUrl
   */
  mode?: CheckoutMode;
  /**
   * Shorthand for mode: 'redirect' (kept for backwards compatibility).
   */
  redirect?: boolean;
  signal?: AbortSignal;
}

export interface ClientCheckoutSession {
  status: string;
  provider: string;
  reference: string;
  checkoutUrl: string;
  raw?: unknown;
}

export interface ClientPaymentStatus {
  reference: string;
  provider: string;
  status: PaymentState;
  amount: number;
  currency: string;
  paidAt?: string;
  raw?: unknown;
}

export interface PollStatusOptions {
  intervalMs?: number;
  timeoutMs?: number;
  signal?: AbortSignal;
  onTick?: (status: ClientPaymentStatus) => void;
}

export interface SendOtpResponse {
  success: boolean;
  phone: string;
  provider?: string;
  messageId?: string;
  expiresAt?: number;
}

export interface VerifyOtpResponse {
  verified: boolean;
  message?: string;
}

export type EthioPayClientEventMap = {
  'checkout:start': { provider: string; amount: number; reference?: string };
  'checkout:ready': ClientCheckoutSession;
  'checkout:success': ClientPaymentStatus;
  'checkout:error': { message: string; code: EthioPayClientErrorCode };
  'checkout:cancel': { reference?: string };
  'otp:sent': SendOtpResponse;
  'otp:verified': VerifyOtpResponse;
};

export interface EthioPayClientOptions {
  /**
   * Base URL for your backend API (e.g. '/api' or 'https://api.myapp.com/api').
   */
  baseUrl?: string;
  checkoutPath?: string;
  verifyPath?: string;
  otpSendPath?: string;
  otpVerifyPath?: string;
  headers?: Record<string, string>;
  timeoutMs?: number;
  maxRetries?: number;
  fetchImpl?: typeof fetch;
}

export interface CheckoutModalOptions {
  session: ClientCheckoutSession;
  client: {
    pollStatus: (
      provider: string,
      reference: string,
      options?: PollStatusOptions
    ) => Promise<ClientPaymentStatus>;
  };
  theme?: 'dark' | 'light';
  onSuccess?: (status: ClientPaymentStatus) => void;
  onError?: (error: Error) => void;
  onClose?: () => void;
}

export interface RenderPaymentWidgetOptions {
  client: {
    checkout: (req: ClientCheckoutRequest) => Promise<ClientCheckoutSession>;
    pollStatus?: (
      provider: string,
      reference: string,
      options?: PollStatusOptions
    ) => Promise<ClientPaymentStatus>;
  };
  amount: number;
  currency?: string;
  reference?: string;
  description?: string;
  customer?: ClientCustomerInfo;
  providers?: EthiopianProviderId[];
  defaultProvider?: EthiopianProviderId;
  fallbackProviders?: string[];
  /**
   * Checkout presentation mode. Defaults to 'modal' (embedded Stripe-style Checkout Sheet).
   */
  mode?: CheckoutMode;
  redirect?: boolean;
  theme?: 'dark' | 'light';
  collectPhone?: boolean;
  buttonLabel?: string;
  onSuccess?: (result: ClientCheckoutSession | ClientPaymentStatus) => void;
  onError?: (error: Error) => void;
  onCancel?: () => void;
}
