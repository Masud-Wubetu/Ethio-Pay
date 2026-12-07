import { handleWebWebhook } from '@ethio-pay/core';
import { getPaymentsSdk } from '../../../../lib/sdk';

/**
 * Next.js 15 App Router Webhook Receiver Route.
 * Handles Chapa, Telebirr, CBE Birr, ArifPay, SantimPay, and Awash Birr webhooks dynamically.
 */
export async function POST(
  request: Request,
  { params }: { params: Promise<{ provider: string }> }
): Promise<Response> {
  const { provider: rawProvider } = await params;
  const provider = rawProvider.toLowerCase();
  const sdk = await getPaymentsSdk();

  return handleWebWebhook(request, {
    sdk,
    provider,
    onSuccess: async (event) => {
      console.log(
        `[Next.js App] Verified payment: ${event.reference} (${event.amount} ${event.currency})`
      );
    },
    onFailure: async (event) => {
      console.warn(`[Next.js App] Payment failed: ${event.reference}`);
    },
  });
}
