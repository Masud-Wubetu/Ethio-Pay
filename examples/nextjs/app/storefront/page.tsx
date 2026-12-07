'use client';

import { useEffect, useRef, useState } from 'react';
import { EthioPayClient, renderPaymentWidget } from '@ethio-pay/client';

export default function StorefrontPage() {
  const widgetRef = useRef<HTMLDivElement>(null);
  const [events, setEvents] = useState<string[]>([]);

  useEffect(() => {
    if (!widgetRef.current) return;
    widgetRef.current.innerHTML = '';

    const client = new EthioPayClient({ baseUrl: '/api' });
    const pushEvent = (label: string, payload: unknown) => {
      const line = `[${new Date().toLocaleTimeString()}] ${label} ${JSON.stringify(payload)}`;
      setEvents((prev) => [line, ...prev].slice(0, 12));
    };

    const unsubs = [
      client.on('checkout:start', (d) => pushEvent('checkout:start', d)),
      client.on('checkout:ready', (d) => pushEvent('checkout:ready', d)),
      client.on('checkout:success', (d) => pushEvent('checkout:success', d)),
      client.on('checkout:error', (d) => pushEvent('checkout:error', d)),
      client.on('checkout:cancel', (d) => pushEvent('checkout:cancel', d)),
    ];

    const unmount = renderPaymentWidget(widgetRef.current, {
      client,
      amount: 350,
      currency: 'ETB',
      theme: 'light',
      mode: 'modal',
      collectPhone: true,
      customer: {
        name: 'Abebe Bikila',
        phoneNumber: '0911234567',
        email: 'abebe@example.com',
      },
    });

    return () => {
      unmount();
      unsubs.forEach((fn) => fn());
    };
  }, []);

  return (
    <div className="mx-auto w-full max-w-[1440px] px-6 py-12 lg:px-12">
      <div className="mb-8 flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-6">
        <div>
          <span className="inline-block rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-700">
            @ethio-pay/client v1.0.0 • Embedded Checkout Modal
          </span>
          <h1 className="mt-3 text-3xl font-extrabold tracking-tight text-slate-900">
            Habesha Coffee Storefront Demo
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Powered by Next.js App Router, Tailwind CSS, and the zero-dependency{' '}
            <code className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-xs">
              @ethio-pay/client
            </code>{' '}
            browser SDK.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-2">
        {/* Left: Order Summary + Live Client SDK Widget */}
        <div className="space-y-6">
          <div className="rounded-2xl border border-slate-200 bg-slate-50 p-6">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-base font-bold text-slate-900">
                  Yirgacheffe Kochere Grade 1 (500g)
                </h2>
                <p className="text-xs text-slate-500">Addis Ababa Direct Trade Roast</p>
              </div>
              <div className="text-xl font-extrabold text-emerald-700">350.00 ETB</div>
            </div>
          </div>

          <div ref={widgetRef} />
        </div>

        {/* Right: Code & Live Event Stream */}
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <h3 className="text-base font-bold text-slate-900">
            Client SDK Code &amp; Live Event Stream
          </h3>
          <p className="mt-1 text-xs text-slate-500">
            Click Pay on the left to watch <code>EthioPayClient</code> emit lifecycle events and
            open the embedded checkout modal.
          </p>
          <pre className="mt-4 overflow-x-auto rounded-xl bg-slate-900 p-4 font-mono text-xs leading-relaxed text-slate-100">
{`import { EthioPayClient, renderPaymentWidget } from '@ethio-pay/client';

const client = new EthioPayClient({ baseUrl: '/api' });
renderPaymentWidget('#checkout', {
  client,
  amount: 350,
  currency: 'ETB',
  theme: 'light',
  mode: 'modal',
  collectPhone: true,
});`}
          </pre>

          <div className="mt-5">
            <div className="text-xs font-bold uppercase tracking-wider text-slate-400">
              Live Client Events
            </div>
            <div className="mt-2 max-h-56 space-y-1.5 overflow-y-auto rounded-xl border border-slate-200 bg-slate-50 p-3 font-mono text-xs text-slate-700">
              {events.length === 0 ? (
                <div className="text-slate-400">Waiting for checkout interaction...</div>
              ) : (
                events.map((evt, idx) => (
                  <div key={idx} className="break-all">
                    {evt}
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

