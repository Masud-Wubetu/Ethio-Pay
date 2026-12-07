import { NextResponse } from 'next/server';
import { getPaymentsSdk } from '../../../lib/sdk';

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as {
      provider?: string;
      fallbackProviders?: string[];
      amount?: number;
      currency?: string;
      reference?: string;
      customer?: { name?: string; email?: string; phoneNumber?: string };
    };
    const provider = String(body.provider || 'chapa').toLowerCase();
    const sdk = await getPaymentsSdk();
    const origin = req.headers.get('origin') || 'http://localhost:3000';

    const session = await sdk.initialize({
      provider,
      fallbackProviders: body.fallbackProviders,
      amount: Number(body.amount) || 350,
      currency: body.currency || 'ETB',
      reference: body.reference || `ORD-${provider.toUpperCase()}-${Date.now()}`,
      customer: body.customer || {
        name: 'Abebe Bikila',
        email: 'abebe@example.com',
        phoneNumber: '0911234567',
      },
      returnUrl: `${origin}/storefront`,
      callbackUrl: `${origin}/api/webhooks/${provider}`,
    });

    return NextResponse.json({
      status: 'success',
      provider: session.provider,
      reference: session.reference,
      checkoutUrl: session.checkoutUrl,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Checkout initialization failed';
    return NextResponse.json({ status: 'failed', message }, { status: 400 });
  }
}

