import { getProviderMetadata } from './providers.js';
import type { CheckoutModalOptions } from './types.js';

/**
 * Opens an embedded, Stripe-Checkout-style modal overlay with an iframe for the provider checkoutUrl
 * and live status polling so the customer stays inside the merchant's app.
 * Returns a cleanup/close function.
 */
export function openCheckoutModal(options: CheckoutModalOptions): () => void {
  if (typeof document === 'undefined') {
    throw new Error('openCheckoutModal requires a browser DOM environment');
  }

  const isDark = (options.theme ?? 'dark') === 'dark';
  const meta = getProviderMetadata(options.session.provider);
  const accent = meta?.accentColor ?? '#38bdf8';
  const abortController = new AbortController();

  const overlay = document.createElement('div');
  overlay.setAttribute('role', 'dialog');
  overlay.setAttribute('aria-modal', 'true');
  overlay.style.cssText =
    'position:fixed;inset:0;z-index:99999;background:rgba(2,6,23,0.78);backdrop-filter:blur(8px);display:flex;align-items:center;justify-content:center;padding:16px;font-family:system-ui,-apple-system,sans-serif;';

  const dialog = document.createElement('div');
  dialog.style.cssText = `width:100%;max-width:500px;height:660px;max-height:92vh;border-radius:20px;overflow:hidden;display:flex;flex-direction:column;background:${
    isDark ? '#0f172a' : '#ffffff'
  };border:1px solid ${isDark ? 'rgba(255,255,255,0.12)' : '#e2e8f0'};box-shadow:0 25px 50px -12px rgba(0,0,0,0.65);`;

  const header = document.createElement('div');
  header.style.cssText = `display:flex;align-items:center;justify-content:space-between;padding:14px 18px;border-bottom:1px solid ${
    isDark ? 'rgba(255,255,255,0.08)' : '#e2e8f0'
  };background:${isDark ? '#111827' : '#f8fafc'};`;

  const titleWrap = document.createElement('div');
  titleWrap.style.cssText = 'display:flex;align-items:center;gap:10px;';

  const dot = document.createElement('span');
  dot.style.cssText = `width:10px;height:10px;border-radius:999px;background:${accent};display:inline-block;`;

  const title = document.createElement('span');
  title.textContent = `${meta?.name ?? options.session.provider.toUpperCase()} Secure Checkout`;
  title.style.cssText = `font-weight:700;font-size:14px;color:${isDark ? '#f8fafc' : '#0f172a'};`;

  const actions = document.createElement('div');
  actions.style.cssText = 'display:flex;align-items:center;gap:8px;';

  const popoutLink = document.createElement('a');
  popoutLink.href = options.session.checkoutUrl;
  popoutLink.target = '_blank';
  popoutLink.rel = 'noopener noreferrer';
  popoutLink.textContent = 'Open tab ↗';
  popoutLink.style.cssText = `font-size:12px;font-weight:600;color:${accent};text-decoration:none;padding:5px 8px;border-radius:6px;`;

  const closeBtn = document.createElement('button');
  closeBtn.type = 'button';
  closeBtn.textContent = '✕';
  closeBtn.setAttribute('aria-label', 'Close checkout modal');
  closeBtn.style.cssText = `border:none;background:transparent;color:${
    isDark ? '#94a3b8' : '#64748b'
  };font-size:16px;cursor:pointer;padding:4px 8px;border-radius:6px;`;

  titleWrap.append(dot, title);
  actions.append(popoutLink, closeBtn);
  header.append(titleWrap, actions);

  const body = document.createElement('div');
  body.style.cssText = 'position:relative;flex:1;background:#0b0f19;';

  const iframe = document.createElement('iframe');
  iframe.src = options.session.checkoutUrl;
  iframe.title = 'Ethio-Pay Checkout';
  iframe.style.cssText = 'width:100%;height:100%;border:0;display:block;';

  const footer = document.createElement('div');
  footer.style.cssText = `padding:10px 18px;font-size:12px;display:flex;align-items:center;justify-content:space-between;background:${
    isDark ? '#111827' : '#f8fafc'
  };border-top:1px solid ${isDark ? 'rgba(255,255,255,0.08)' : '#e2e8f0'};color:${
    isDark ? '#94a3b8' : '#64748b'
  };`;
  footer.innerHTML = `<span>🔒 Encrypted by Ethio-Pay</span><span style="font-family:monospace;">Ref: ${options.session.reference}</span>`;

  body.appendChild(iframe);
  dialog.append(header, body, footer);
  overlay.appendChild(dialog);
  document.body.appendChild(overlay);

  let closed = false;
  const close = () => {
    if (closed) return;
    closed = true;
    abortController.abort();
    overlay.remove();
    options.onClose?.();
  };

  closeBtn.addEventListener('click', close);
  overlay.addEventListener('click', (event) => {
    if (event.target === overlay) close();
  });

  // Poll backend verification so the modal automatically shows completion when webhook arrives
  options.client
    .pollStatus(options.session.provider, options.session.reference, {
      intervalMs: 1500,
      timeoutMs: 180000,
      signal: abortController.signal,
    })
    .then((status) => {
      if (closed) return;
      if (status.status === 'SUCCEEDED') {
        body.innerHTML = `<div style="height:100%;display:flex;flex-direction:column;align-items:center;justify-content:center;padding:32px;text-align:center;color:#f8fafc;">
          <div style="width:64px;height:64px;border-radius:999px;background:rgba(16,185,129,0.15);color:#10b981;display:flex;align-items:center;justify-content:center;font-size:32px;margin-bottom:16px;">✓</div>
          <h3 style="margin:0 0 8px 0;font-size:20px;">Payment Confirmed</h3>
          <p style="margin:0 0 20px 0;color:#94a3b8;font-size:14px;">${status.amount} ${status.currency} paid via ${status.provider.toUpperCase()}</p>
          <button type="button" id="ep-done-btn" style="padding:12px 24px;border:none;border-radius:10px;background:${accent};color:#fff;font-weight:700;cursor:pointer;">Continue</button>
        </div>`;
        body.querySelector('#ep-done-btn')?.addEventListener('click', () => {
          options.onSuccess?.(status);
          closed = true;
          abortController.abort();
          overlay.remove();
        });
        options.onSuccess?.(status);
      } else {
        options.onError?.(new Error(`Payment ${status.status.toLowerCase()}`));
      }
    })
    .catch((err) => {
      if (!closed && err instanceof Error && err.message !== 'Status polling cancelled') {
        options.onError?.(err);
      }
    });

  return close;
}

