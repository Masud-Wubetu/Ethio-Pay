import { openCheckoutModal } from './modal.js';
import type {
  ClientCheckoutRequest,
  ClientCheckoutSession,
  ClientPaymentStatus,
  EthioPayClientErrorCode,
  EthioPayClientEventMap,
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
 * Typed error thrown by EthioPayClient when validation, network, timeout, or backend calls fail.
 */
export class EthioPayClientError extends Error {
  public readonly code: EthioPayClientErrorCode;
  public readonly status?: number;
  public readonly details?: unknown;

  constructor(
    message: string,
    code: EthioPayClientErrorCode = 'SERVER_ERROR',
    status?: number,
    details?: unknown
  ) {
    super(message);
    this.name = 'EthioPayClientError';
    this.code = code;
    this.status = status;
    this.details = details;
  }
}

/**
 * Resilient, event-driven browser SDK for Ethio-Pay (comparable to @stripe/stripe-js).
 */
export class EthioPayClient {
  private readonly baseUrl: string;
  private readonly checkoutPath: string;
  private readonly verifyPath: string;
  private readonly otpSendPath: string;
  private readonly otpVerifyPath: string;
  private readonly headers: Record<string, string>;
  private readonly timeoutMs: number;
  private readonly maxRetries: number;
  private readonly fetchImpl: typeof fetch;
  private readonly listeners = new Map<keyof EthioPayClientEventMap, Set<(payload: any) => void>>();

  constructor(options: EthioPayClientOptions = {}) {
    this.baseUrl = (options.baseUrl ?? '/api').replace(/\/+$/, '');
    this.checkoutPath = options.checkoutPath ?? '/checkout';
    this.verifyPath = options.verifyPath ?? '/verify';
    this.otpSendPath = options.otpSendPath ?? '/otp/send';
    this.otpVerifyPath = options.otpVerifyPath ?? '/otp/verify';
    this.headers = options.headers ?? {};
    this.timeoutMs = options.timeoutMs ?? 15000;
    this.maxRetries = options.maxRetries ?? 1;
    this.fetchImpl = options.fetchImpl ?? globalThis.fetch.bind(globalThis);
  }

  public on<K extends keyof EthioPayClientEventMap>(
    event: K,
    listener: (payload: EthioPayClientEventMap[K]) => void
  ): () => void {
    const set = this.listeners.get(event) ?? new Set();
    set.add(listener as (payload: any) => void);
    this.listeners.set(event, set);
    return () => this.off(event, listener);
  }

  public off<K extends keyof EthioPayClientEventMap>(
    event: K,
    listener: (payload: EthioPayClientEventMap[K]) => void
  ): void {
    this.listeners.get(event)?.delete(listener as (payload: any) => void);
  }

  private emit<K extends keyof EthioPayClientEventMap>(
    event: K,
    payload: EthioPayClientEventMap[K]
  ): void {
    this.listeners.get(event)?.forEach((fn) => {
      try {
        fn(payload);
      } catch {
        // Isolate listener errors from SDK execution
      }
    });
  }

  private async requestJson<T>(
    path: string,
    init: RequestInit,
    externalSignal?: AbortSignal
  ): Promise<T> {
    const url = `${this.baseUrl}${path.startsWith('/') ? path : `/${path}`}`;
    let lastError: EthioPayClientError | undefined;

    for (let attempt = 0; attempt <= this.maxRetries; attempt++) {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(new Error('Request timed out')), this.timeoutMs);
      const onExternalAbort = () => controller.abort(externalSignal?.reason);
      externalSignal?.addEventListener('abort', onExternalAbort, { once: true });

      try {
        const response = await this.fetchImpl(url, {
          ...init,
          signal: controller.signal,
          headers: {
            'Content-Type': 'application/json',
            ...this.headers,
            ...(init.headers as Record<string, string> | undefined),
          },
        });

        const data = (await response.json().catch(() => ({}))) as Record<string, unknown>;
        if (!response.ok) {
          const msg =
            typeof data.message === 'string' ? data.message : `Request failed (${response.status})`;
          const err = new EthioPayClientError(msg, 'SERVER_ERROR', response.status, data);
          if (response.status >= 500 && attempt < this.maxRetries) {
            lastError = err;
            continue;
          }
          throw err;
        }

        return data as T;
      } catch (err) {
        if (err instanceof EthioPayClientError) {
          throw err;
        }
        if (externalSignal?.aborted) {
          throw new EthioPayClientError('Request cancelled', 'CANCELLED');
        }
        if (err instanceof Error && err.name === 'AbortError') {
          lastError = new EthioPayClientError(
            `Request timed out after ${this.timeoutMs}ms`,
            'TIMEOUT'
          );
        } else {
          lastError = new EthioPayClientError(
            err instanceof Error ? err.message : 'Network error',
            'NETWORK_ERROR'
          );
        }
        if (attempt >= this.maxRetries) {
          throw lastError;
        }
      } finally {
        clearTimeout(timeoutId);
        externalSignal?.removeEventListener('abort', onExternalAbort);
      }
    }

    throw lastError ?? new EthioPayClientError('Unknown client error', 'NETWORK_ERROR');
  }

  /**
   * Initializes a checkout session through your backend and presents it via modal, popup, or redirect.
   */
  public async checkout(request: ClientCheckoutRequest): Promise<ClientCheckoutSession> {
    if (!request.provider) {
      const err = new EthioPayClientError('Payment provider is required', 'VALIDATION_ERROR');
      this.emit('checkout:error', { message: err.message, code: err.code });
      throw err;
    }
    if (!Number.isFinite(request.amount) || request.amount <= 0) {
      const err = new EthioPayClientError('Amount must be a positive number', 'VALIDATION_ERROR');
      this.emit('checkout:error', { message: err.message, code: err.code });
      throw err;
    }

    this.emit('checkout:start', {
      provider: request.provider,
      amount: request.amount,
      reference: request.reference,
    });

    try {
      const { signal, mode: requestedMode, redirect, ...payload } = request;
      const session = await this.requestJson<ClientCheckoutSession>(
        this.checkoutPath,
        {
          method: 'POST',
          body: JSON.stringify(payload),
        },
        signal
      );

      this.emit('checkout:ready', session);

      const mode = requestedMode ?? (redirect ? 'redirect' : undefined);
      if (typeof window !== 'undefined' && session.checkoutUrl) {
        if (mode === 'redirect') {
          window.location.assign(session.checkoutUrl);
        } else if (mode === 'popup') {
          window.open(
            session.checkoutUrl,
            'ethio_pay_checkout',
            'width=480,height=720,scrollbars=yes,resizable=yes'
          );
        } else if (mode === 'modal') {
          openCheckoutModal({
            session,
            client: this,
            onSuccess: (status) => this.emit('checkout:success', status),
            onClose: () => this.emit('checkout:cancel', { reference: session.reference }),
          });
        }
      }

      return session;
    } catch (err) {
      const clientErr =
        err instanceof EthioPayClientError
          ? err
          : new EthioPayClientError(
              err instanceof Error ? err.message : 'Checkout initialization failed',
              'NETWORK_ERROR'
            );
      this.emit('checkout:error', { message: clientErr.message, code: clientErr.code });
      throw clientErr;
    }
  }

  /**
   * Verifies a payment status through your backend.
   */
  public async verify(
    provider: string,
    reference: string,
    signal?: AbortSignal
  ): Promise<ClientPaymentStatus> {
    if (!provider || !reference) {
      throw new EthioPayClientError(
        'Both provider and reference are required',
        'VALIDATION_ERROR'
      );
    }

    const query = `provider=${encodeURIComponent(provider)}&reference=${encodeURIComponent(reference)}`;
    return this.requestJson<ClientPaymentStatus>(
      `${this.verifyPath}?${query}`,
      { method: 'GET' },
      signal
    );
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
      if (options.signal?.aborted) {
        throw new EthioPayClientError('Status polling cancelled', 'CANCELLED');
      }

      const status = await this.verify(provider, reference, options.signal);
      options.onTick?.(status);

      if (TERMINAL_STATES.has(status.status)) {
        if (status.status === 'SUCCEEDED') {
          this.emit('checkout:success', status);
        }
        return status;
      }

      if (Date.now() >= deadline) {
        throw new EthioPayClientError(
          `Payment status polling timed out after ${timeoutMs}ms`,
          'TIMEOUT'
        );
      }

      await new Promise((resolve) => setTimeout(resolve, intervalMs));
    }
  }

  /**
   * Requests an OTP SMS dispatch through your backend.
   */
  public async sendOtp(phoneNumber: string, signal?: AbortSignal): Promise<SendOtpResponse> {
    if (!phoneNumber.trim()) {
      throw new EthioPayClientError('Phone number is required', 'VALIDATION_ERROR');
    }

    const res = await this.requestJson<SendOtpResponse>(
      this.otpSendPath,
      {
        method: 'POST',
        body: JSON.stringify({ phoneNumber: phoneNumber.trim() }),
      },
      signal
    );
    this.emit('otp:sent', res);
    return res;
  }

  /**
   * Verifies a user-submitted OTP code through your backend.
   */
  public async verifyOtp(
    phoneNumber: string,
    code: string,
    signal?: AbortSignal
  ): Promise<VerifyOtpResponse> {
    if (!phoneNumber.trim() || !code.trim()) {
      throw new EthioPayClientError('Phone number and OTP code are required', 'VALIDATION_ERROR');
    }

    const res = await this.requestJson<VerifyOtpResponse>(
      this.otpVerifyPath,
      {
        method: 'POST',
        body: JSON.stringify({ phoneNumber: phoneNumber.trim(), code: code.trim() }),
      },
      signal
    );
    this.emit('otp:verified', res);
    return res;
  }
}
