import { openCheckoutModal } from './modal.js';
import { ETHIO_PAY_PROVIDERS } from './providers.js';
import type { EthiopianProviderId, RenderPaymentWidgetOptions } from './types.js';

/**
 * Mounts a Stripe-Payment-Element-style Ethiopian checkout widget into a DOM element.
 * Supports dark/light themes, optional phone collection, and modal/popup/redirect checkout.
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

  const isDark = (options.theme ?? 'dark') === 'dark';
  const mode = options.mode ?? (options.redirect ? 'redirect' : 'modal');
  let selectedProvider: EthiopianProviderId =
    options.defaultProvider && providers.some((p) => p.id === options.defaultProvider)
      ? options.defaultProvider
      : providers[0].id;

  const currency = options.currency ?? 'ETB';
  const surfaceBg = isDark ? 'rgba(15, 23, 42, 0.92)' : '#ffffff';
  const cardBg = isDark ? '#090d16' : '#ffffff';
  const borderCol = isDark ? 'rgba(255,255,255,0.1)' : '#e2e8f0';
  const textCol = isDark ? '#f8fafc' : '#0f172a';
  const mutedCol = isDark ? '#94a3b8' : '#64748b';

  const root = document.createElement('div');
  root.style.cssText = `font-family:system-ui,-apple-system,sans-serif;border:1px solid ${borderCol};border-radius:18px;padding:20px;background:${surfaceBg};color:${textCol};max-width:460px;box-shadow:0 20px 35px -15px rgba(0,0,0,0.45);`;

  const topRow = document.createElement('div');
  topRow.style.cssText =
    'display:flex;align-items:center;justify-content:space-between;margin-bottom:14px;';
  topRow.innerHTML = `<span style="font-size:13px;font-weight:700;letter-spacing:0.04em;text-transform:uppercase;color:${mutedCol};">Select Payment Method</span><span style="font-size:12px;font-weight:700;color:#10b981;">${options.amount.toLocaleString()} ${currency}</span>`;

  const grid = document.createElement('div');
  grid.style.cssText =
    'display:grid;grid-template-columns:repeat(auto-fit,minmax(130px,1fr));gap:10px;margin-bottom:16px;';

  let phoneInput: HTMLInputElement | undefined;
  if (options.collectPhone) {
    const phoneWrap = document.createElement('div');
    phoneWrap.style.cssText = 'margin-bottom:14px;';
    const label = document.createElement('label');
    label.textContent = 'Mobile Phone Number';
    label.style.cssText = `display:block;font-size:12px;font-weight:600;color:${mutedCol};margin-bottom:6px;`;
    phoneInput = document.createElement('input');
    phoneInput.type = 'tel';
    phoneInput.placeholder = '0911234567';
    phoneInput.value = options.customer?.phoneNumber ?? '';
    phoneInput.style.cssText = `width:100%;box-sizing:border-box;padding:11px 12px;border-radius:10px;border:1px solid ${borderCol};background:${cardBg};color:${textCol};font-size:14px;`;
    phoneWrap.append(label, phoneInput);
    root.append(topRow, grid, phoneWrap);
  } else {
    root.append(topRow, grid);
  }

  const statusEl = document.createElement('div');
  statusEl.style.cssText =
    'font-size:13px;color:#f43f5e;margin-bottom:12px;display:none;padding:10px 12px;border-radius:10px;background:rgba(244,63,94,0.1);';

  const payButton = document.createElement('button');
  payButton.type = 'button';
  payButton.style.cssText =
    'width:100%;padding:14px 16px;border:none;border-radius:12px;color:#ffffff;font-size:15px;font-weight:700;cursor:pointer;transition:opacity .15s,transform .15s;';

  const poweredBy = document.createElement('div');
  poweredBy.style.cssText = `text-align:center;font-size:11px;color:${mutedCol};margin-top:12px;`;
  poweredBy.textContent = '🔒 Secured by Ethio-Pay Multi-Rail Checkout';

  const cards = new Map<EthiopianProviderId, HTMLButtonElement>();

  const syncSelection = () => {
    for (const provider of providers) {
      const card = cards.get(provider.id);
      if (!card) continue;
      const isSelected = provider.id === selectedProvider;
      card.style.borderColor = isSelected ? provider.accentColor : borderCol;
      card.style.background = isSelected
        ? isDark
          ? 'rgba(56,189,248,0.08)'
          : '#f8fafc'
        : cardBg;
      card.setAttribute('aria-pressed', String(isSelected));
    }
    const active = providers.find((p) => p.id === selectedProvider) ?? providers[0];
    payButton.style.background = active.accentColor;
    payButton.textContent =
      options.buttonLabel ?? `Pay ${options.amount.toLocaleString()} ${currency} with ${active.name}`;
  };

  for (const provider of providers) {
    const card = document.createElement('button');
    card.type = 'button';
    card.style.cssText = `padding:12px;border:2px solid ${borderCol};border-radius:12px;background:${cardBg};cursor:pointer;text-align:left;transition:border-color .15s,background .15s;`;

    const badge = document.createElement('div');
    badge.textContent = provider.badge;
    badge.style.cssText = `font-size:10px;font-weight:700;color:${provider.accentColor};text-transform:uppercase;letter-spacing:0.04em;margin-bottom:4px;`;

    const title = document.createElement('div');
    title.textContent = provider.name;
    title.style.cssText = `font-weight:700;font-size:14px;color:${textCol};`;

    const sub = document.createElement('div');
    sub.textContent = provider.subtitle;
    sub.style.cssText = `font-size:11px;color:${mutedCol};margin-top:2px;`;

    card.append(badge, title, sub);
    card.addEventListener('click', () => {
      selectedProvider = provider.id;
      syncSelection();
    });
    cards.set(provider.id, card);
    grid.appendChild(card);
  }

  let closeModal: (() => void) | undefined;

  const handleCheckout = async () => {
    payButton.disabled = true;
    statusEl.style.display = 'none';
    payButton.textContent = 'Initializing secure session...';

    try {
      const phoneNumber = phoneInput?.value.trim() || options.customer?.phoneNumber;
      const session = await options.client.checkout({
        provider: selectedProvider,
        fallbackProviders: options.fallbackProviders,
        amount: options.amount,
        currency,
        reference: options.reference,
        description: options.description,
        customer: {
          ...options.customer,
          ...(phoneNumber ? { phoneNumber } : {}),
        },
        mode: mode === 'modal' && options.client.pollStatus ? undefined : mode,
      });

      if (mode === 'modal' && options.client.pollStatus) {
        closeModal = openCheckoutModal({
          session,
          client: { pollStatus: options.client.pollStatus.bind(options.client) },
          theme: options.theme ?? 'dark',
          onSuccess: (status) => options.onSuccess?.(status),
          onError: (err) => options.onError?.(err),
          onClose: () => options.onCancel?.(),
        });
      } else {
        options.onSuccess?.(session);
      }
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
  root.append(statusEl, payButton, poweredBy);
  container.appendChild(root);

  return () => {
    closeModal?.();
    payButton.removeEventListener('click', handleCheckout);
    root.remove();
  };
}
