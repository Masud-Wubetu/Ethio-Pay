import { NextResponse } from 'next/server';
import { getPaymentsSdk } from '../../../lib/sdk';

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const provider = String(searchParams.get('provider') || 'chapa').toLowerCase();
    const reference = String(searchParams.get('reference') || '');
    const sdk = await getPaymentsSdk();
    const status = await sdk.verify(provider, reference);
    return NextResponse.json(status);
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Verification failed';
    return NextResponse.json({ status: 'failed', message }, { status: 400 });
  }
}

