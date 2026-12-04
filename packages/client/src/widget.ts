import { ETHIO_PAY_PROVIDERS } from './providers.js';
import type { EthiopianProviderId, RenderPaymentWidgetOptions } from './types.js';

/**
 * Mounts a zero-dependency Ethiopian payment rail selector and checkout button into a DOM element.
 * Returns a cleanup function to unmount the widget.
 */
export function renderPaymentWidget(
  target: string | HTMLElement,
  options: RenderPaymentWidgetOptions
): () => void {
  if (typeof document === 'undefined') {
    throw new Error('renderPaymentWidget requires a browser DOM environment');
  }

  const container =
    typeof target === 'string' ? document.querySelector<HTMLElement>(target) : target;
  if (!container) {
    throw new Error(`Ethio-Pay widget target "${String(target)}" not found`);
  }

  const allowedIds = options.providers?.map((p) => p.toLowerCase());
  const providers = allowedIds
    ? ETHIO_PAY_PROVIDERS.filter((p) => allowedIds.includes(p.id))
    : [...ETHIO_PAY_PROVIDERS];

  if (providers.length === 0) {
    throw new Error('At least one valid Ethiopian payment provider is required');
  }

  let selectedProvider: EthiopianProviderId =
    options.defaultProvider && providers.some((p) => p.id === options.defaultProvider)
      ? options.defaultProvider
      : providers[0].id;

  const currency = options.currency ?? 'ETB';
  const root = document.createElement('div');
  root.style.cssText =
    'font-family:system-ui,-apple-system,sans-serif;border:1px solid #e2e8f0;border-radius:14px;padding:16px;background:#ffffff;color:#0f172a;max-width:440px;';

  const grid = document.createElement('div');
  grid.style.cssText =
    'display:grid;grid-template-columns:repeat(auto-fit,minmax(120px,1fr));gap:10px;margin-bottom:14px;';

  const statusEl = document.createElement('div');
  statusEl.style.cssText = 'font-size:13px;color:#dc2626;margin-bottom:10px;display:none;';

  const payButton = document.createElement('button');
  payButton.type = 'button';
  payButton.style.cssText =
    'width:100%;padding:12px 16px;border:none;border-radius:10px;background:#0f172a;color:#ffffff;font-size:15px;font-weight:600;cursor:pointer;';

  const cards = new Map<EthiopianProviderId, HTMLButtonElement>();

  const syncSelection = () => {
    for (const provider of providers) {
      const card = cards.get(provider.id);
      if (!card) continue;
      const isSelected = provider.id === selectedProvider;
      card.style.borderColor = isSelected ? provider.accentColor : '#cbd5e1';
      card.style.background = isSelected ? '#f8fafc' : '#ffffff';
      card.setAttribute('aria-pressed', String(isSelected));
    }
    const active = providers.find((p) => p.id === selectedProvider) ?? providers[0];
    payButton.textContent =
      options.buttonLabel ?? `Pay ${options.amount} ${currency} with ${active.name}`;
  };

  for (const provider of providers) {
    const card = document.createElement('button');
    card.type = 'button';
    card.style.cssText =
      'padding:10px;border:2px solid #cbd5e1;border-radius:10px;background:#ffffff;cursor:pointer;text-align:left;transition:border-color .15s;';

    const title = document.createElement('div');
    title.textContent = provider.name;
    title.style.cssText = `font-weight:700;font-size:14px;color:${provider.accentColor};`;

    const sub = document.createElement('div');
    sub.textContent = provider.subtitle;
    sub.style.cssText = 'font-size:11px;color:#64748b;margin-top:2px;';

    card.append(title, sub);
    card.addEventListener('click', () => {
      selectedProvider = provider.id;
      syncSelection();
    });
    cards.set(provider.id, card);
    grid.appendChild(card);
  }

  const handleCheckout = async () => {
    payButton.disabled = true;
    statusEl.style.display = 'none';
    payButton.textContent = 'Initializing checkout...';

    try {
      const session = await options.client.checkout({
        provider: selectedProvider,
        fallbackProviders: options.fallbackProviders,
        amount: options.amount,
        currency,
        reference: options.reference,
        description: options.description,
        customer: options.customer,
        redirect: options.redirect ?? true,
      });
      options.onSuccess?.(session);
    } catch (err) {
      const error = err instanceof Error ? err : new Error(String(err));
      statusEl.textContent = error.message;
      statusEl.style.display = 'block';
      options.onError?.(error);
    } finally {
      payButton.disabled = false;
      syncSelection();
    }
  };

  payButton.addEventListener('click', handleCheckout);
  syncSelection();
  root.append(grid, statusEl, payButton);
  container.appendChild(root);

  return () => {
    payButton.removeEventListener('click', handleCheckout);
    root.remove();
  };
}

