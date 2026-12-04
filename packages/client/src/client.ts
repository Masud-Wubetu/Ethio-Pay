import type {
  ClientCheckoutRequest,
  ClientCheckoutSession,
  ClientPaymentStatus,
  EthioPayClientOptions,
  PaymentState,
  PollStatusOptions,
  SendOtpResponse,
  VerifyOtpResponse,
} from './types.js';

const TERMINAL_STATES: ReadonlySet<PaymentState> = new Set([
  'SUCCEEDED',
  'FAILED',
  'EXPIRED',
  'CANCELLED',
]);

/**
 * Error thrown by EthioPayClient when a backend request fails.
 */
export class EthioPayClientError extends Error {
  public readonly status?: number;
  public readonly details?: unknown;

  constructor(message: string, status?: number, details?: unknown) {
    super(message);
    this.name = 'EthioPayClientError';
    this.status = status;
    this.details = details;
  }
}

/**
 * Browser-safe frontend SDK for interacting with an Ethio-Pay backend.
 */
export class EthioPayClient {
  private readonly baseUrl: string;
  private readonly checkoutPath: string;
  private readonly verifyPath: string;
  private readonly otpSendPath: string;
  private readonly otpVerifyPath: string;
  private readonly headers: Record<string, string>;
  private readonly fetchImpl: typeof fetch;

  constructor(options: EthioPayClientOptions = {}) {
    this.baseUrl = (options.baseUrl ?? '/api').replace(/\/+$/, '');
    this.checkoutPath = options.checkoutPath ?? '/checkout';
    this.verifyPath = options.verifyPath ?? '/verify';
    this.otpSendPath = options.otpSendPath ?? '/otp/send';
    this.otpVerifyPath = options.otpVerifyPath ?? '/otp/verify';
    this.headers = options.headers ?? {};
    this.fetchImpl = options.fetchImpl ?? globalThis.fetch.bind(globalThis);
  }

  private async requestJson<T>(path: string, init: RequestInit): Promise<T> {
    const url = `${this.baseUrl}${path.startsWith('/') ? path : `/${path}`}`;
    const response = await this.fetchImpl(url, {
      ...init,
      headers: {
        'Content-Type': 'application/json',
        ...this.headers,
        ...(init.headers as Record<string, string> | undefined),
      },
    });

    const data = (await response.json().catch(() => ({}))) as Record<string, unknown>;
    if (!response.ok) {
      const msg = typeof data.message === 'string' ? data.message : `Request failed (${response.status})`;
      throw new EthioPayClientError(msg, response.status, data);
    }

    return data as T;
  }

  /**
   * Initializes a checkout session through your backend and optionally redirects to checkoutUrl.
   */
  public async checkout(request: ClientCheckoutRequest): Promise<ClientCheckoutSession> {
    if (!request.provider) {
      throw new EthioPayClientError('Payment provider is required');
    }
    if (!Number.isFinite(request.amount) || request.amount <= 0) {
      throw new EthioPayClientError('Amount must be a positive number');
    }

    const session = await this.requestJson<ClientCheckoutSession>(this.checkoutPath, {
      method: 'POST',
      body: JSON.stringify(request),
    });

    if (request.redirect && session.checkoutUrl && typeof window !== 'undefined') {
      window.location.assign(session.checkoutUrl);
    }

    return session;
  }

  /**
   * Verifies a payment status through your backend.
   */
  public async verify(provider: string, reference: string): Promise<ClientPaymentStatus> {
    if (!provider || !reference) {
      throw new EthioPayClientError('Both provider and reference are required');
    }

    const query = `provider=${encodeURIComponent(provider)}&reference=${encodeURIComponent(reference)}`;
    return this.requestJson<ClientPaymentStatus>(`${this.verifyPath}?${query}`, {
      method: 'GET',
    });
  }

  /**
   * Polls payment verification until a terminal state (SUCCEEDED, FAILED, EXPIRED, CANCELLED) or timeout.
   */
  public async pollStatus(
    provider: string,
    reference: string,
    options: PollStatusOptions = {}
  ): Promise<ClientPaymentStatus> {
    const intervalMs = options.intervalMs ?? 2000;
    const timeoutMs = options.timeoutMs ?? 60000;
    const deadline = Date.now() + timeoutMs;

    while (true) {
      const status = await this.verify(provider, reference);
      options.onTick?.(status);

      if (TERMINAL_STATES.has(status.status)) {
        return status;
      }

      if (Date.now() >= deadline) {
        throw new EthioPayClientError(`Payment status polling timed out after ${timeoutMs}ms`);
      }

      await new Promise((resolve) => setTimeout(resolve, intervalMs));
    }
  }

  /**
   * Requests an OTP SMS dispatch through your backend.
   */
  public async sendOtp(phoneNumber: string): Promise<SendOtpResponse> {
    if (!phoneNumber.trim()) {
      throw new EthioPayClientError('Phone number is required');
    }

    return this.requestJson<SendOtpResponse>(this.otpSendPath, {
      method: 'POST',
      body: JSON.stringify({ phoneNumber: phoneNumber.trim() }),
    });
  }

  /**
   * Verifies a user-submitted OTP code through your backend.
   */
  public async verifyOtp(phoneNumber: string, code: string): Promise<VerifyOtpResponse> {
    if (!phoneNumber.trim() || !code.trim()) {
      throw new EthioPayClientError('Phone number and OTP code are required');
    }

    return this.requestJson<VerifyOtpResponse>(this.otpVerifyPath, {
      method: 'POST',
      body: JSON.stringify({ phoneNumber: phoneNumber.trim(), code: code.trim() }),
    });
  }
}

