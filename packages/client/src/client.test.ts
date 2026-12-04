import { describe, it, expect, vi } from 'vitest';
import {
  EthioPayClient,
  EthioPayClientError,
  ETHIO_PAY_PROVIDERS,
  getProviderMetadata,
} from './index.js';

describe('@ethio-pay/client', () => {
  it('initializes checkout session via backend API and emits lifecycle events', async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify({
          status: 'success',
          provider: 'telebirr',
          reference: 'ORD-123',
          checkoutUrl: 'https://checkout.example.com/ORD-123',
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } }
      )
    );

    const client = new EthioPayClient({
      baseUrl: 'https://merchant.example.com/api/',
      headers: { Authorization: 'Bearer user_jwt' },
      fetchImpl: fetchMock as unknown as typeof fetch,
    });

    const events: string[] = [];
    client.on('checkout:start', (p) => events.push(`start:${p.provider}`));
    client.on('checkout:ready', (s) => events.push(`ready:${s.reference}`));

    const session = await client.checkout({
      provider: 'telebirr',
      amount: 350,
      customer: { name: 'Abebe Bikila', phoneNumber: '0911234567' },
    });

    expect(session.checkoutUrl).toBe('https://checkout.example.com/ORD-123');
    expect(events).toEqual(['start:telebirr', 'ready:ORD-123']);
    expect(fetchMock).toHaveBeenCalledWith(
      'https://merchant.example.com/api/checkout',
      expect.objectContaining({
        method: 'POST',
        headers: expect.objectContaining({
          'Content-Type': 'application/json',
          Authorization: 'Bearer user_jwt',
        }),
      })
    );
  });

  it('retries transient 5xx failures and throws typed EthioPayClientError', async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ message: 'Temporary outage' }), { status: 503 })
      )
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ message: 'Gateway unavailable' }), { status: 503 })
      );

    const client = new EthioPayClient({
      baseUrl: '/api',
      maxRetries: 1,
      fetchImpl: fetchMock as unknown as typeof fetch,
    });

    await expect(client.checkout({ provider: 'chapa', amount: 0 })).rejects.toMatchObject({
      name: 'EthioPayClientError',
      code: 'VALIDATION_ERROR',
      message: 'Amount must be a positive number',
    });

    await expect(client.checkout({ provider: 'chapa', amount: 100 })).rejects.toMatchObject({
      name: 'EthioPayClientError',
      code: 'SERVER_ERROR',
      message: 'Gateway unavailable',
      status: 503,
    });
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it('polls payment verification until a terminal state is reached', async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            reference: 'ORD-999',
            provider: 'chapa',
            status: 'PENDING',
            amount: 500,
            currency: 'ETB',
          }),
          { status: 200 }
        )
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            reference: 'ORD-999',
            provider: 'chapa',
            status: 'SUCCEEDED',
            amount: 500,
            currency: 'ETB',
          }),
          { status: 200 }
        )
      );

    const client = new EthioPayClient({
      baseUrl: '/api',
      fetchImpl: fetchMock as unknown as typeof fetch,
    });

    const ticks: string[] = [];
    const result = await client.pollStatus('chapa', 'ORD-999', {
      intervalMs: 1,
      timeoutMs: 1000,
      onTick: (s) => ticks.push(s.status),
    });

    expect(result.status).toBe('SUCCEEDED');
    expect(ticks).toEqual(['PENDING', 'SUCCEEDED']);
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it('dispatches and verifies OTP via backend endpoints', async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({ success: true, phone: '0911234567', provider: 'afromessage' }),
          { status: 200 }
        )
      )
      .mockResolvedValueOnce(new Response(JSON.stringify({ verified: true }), { status: 200 }));

    const client = new EthioPayClient({
      baseUrl: '/api',
      fetchImpl: fetchMock as unknown as typeof fetch,
    });

    const sent = await client.sendOtp('0911234567');
    expect(sent.success).toBe(true);

    const verified = await client.verifyOtp('0911234567', '123456');
    expect(verified.verified).toBe(true);
    expect(EthioPayClientError).toBeDefined();
  });

  it('exposes metadata for all 6 Ethiopian payment providers', () => {
    expect(ETHIO_PAY_PROVIDERS.map((p) => p.id)).toEqual([
      'chapa',
      'telebirr',
      'cbebirr',
      'arifpay',
      'santimpay',
      'awashbirr',
    ]);
    expect(getProviderMetadata('TELEBIRR')?.name).toBe('Telebirr');
    expect(getProviderMetadata('unknown')).toBeUndefined();
  });
});
