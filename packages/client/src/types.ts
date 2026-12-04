export type EthiopianProviderId =
  | 'chapa'
  | 'telebirr'
  | 'cbebirr'
  | 'arifpay'
  | 'santimpay'
  | 'awashbirr';

export type PaymentState = 'PENDING' | 'SUCCEEDED' | 'FAILED' | 'EXPIRED' | 'CANCELLED';

export interface ProviderMetadata {
  id: EthiopianProviderId;
  name: string;
  subtitle: string;
  accentColor: string;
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
   * When true and running in a browser, automatically navigates to `checkoutUrl`.
   */
  redirect?: boolean;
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
  fetchImpl?: typeof fetch;
}

export interface RenderPaymentWidgetOptions {
  client: {
    checkout: (req: ClientCheckoutRequest) => Promise<ClientCheckoutSession>;
  };
  amount: number;
  currency?: string;
  reference?: string;
  description?: string;
  customer?: ClientCustomerInfo;
  providers?: EthiopianProviderId[];
  defaultProvider?: EthiopianProviderId;
  fallbackProviders?: string[];
  redirect?: boolean;
  buttonLabel?: string;
  onSuccess?: (session: ClientCheckoutSession) => void;
  onError?: (error: Error) => void;
}

