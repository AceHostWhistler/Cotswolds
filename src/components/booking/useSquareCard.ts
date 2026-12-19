import { useEffect, useRef, useState } from 'react';

/** Loads Square's Web Payments SDK and mounts a card field into the element with `containerId`. */

declare global {
  interface Window {
    Square?: any;
  }
}

const APP_ID = process.env.NEXT_PUBLIC_SQUARE_APPLICATION_ID;
const LOCATION_ID = process.env.NEXT_PUBLIC_SQUARE_LOCATION_ID;
const SDK_URL =
  process.env.NEXT_PUBLIC_SQUARE_ENVIRONMENT === 'production'
    ? 'https://web.squarecdn.com/v1/square.js'
    : 'https://sandbox.web.squarecdn.com/v1/square.js';

let sdkPromise: Promise<void> | null = null;
function loadSdk(): Promise<void> {
  if (window.Square) return Promise.resolve();
  if (!sdkPromise) {
    sdkPromise = new Promise((resolve, reject) => {
      const s = document.createElement('script');
      s.src = SDK_URL;
      s.async = true;
      s.onload = () => resolve();
      s.onerror = () => {
        sdkPromise = null;
        reject(new Error('Could not load the secure card form.'));
      };
      document.head.appendChild(s);
    });
  }
  return sdkPromise;
}

export const squareKeysPresent = !!(APP_ID && LOCATION_ID);

export type CardTokenResult = { token: string; verificationToken?: string };

export function useSquareCard(containerId: string, enabled: boolean) {
  const cardRef = useRef<any>(null);
  const [ready, setReady] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!enabled || !squareKeysPresent) return;
    let cancelled = false;
    (async () => {
      try {
        await loadSdk();
        if (cancelled) return;
        const payments = window.Square.payments(APP_ID, LOCATION_ID);
        const card = await payments.card({
          style: {
            '.input-container': { borderColor: '#d1d1d1', borderRadius: '8px' },
            '.input-container.is-focus': { borderColor: '#ba9765' },
            '.message-text': { color: '#6e6e6e' },
            input: { fontSize: '16px', color: '#1f1f1f' },
          },
        });
        if (cancelled) {
          card.destroy?.();
          return;
        }
        await card.attach(`#${containerId}`);
        cardRef.current = card;
        setReady(true);
      } catch (e: any) {
        if (!cancelled) setError(e?.message || 'Could not load the secure card form.');
      }
    })();
    return () => {
      cancelled = true;
      cardRef.current?.destroy?.();
      cardRef.current = null;
      setReady(false);
    };
  }, [containerId, enabled]);

  async function tokenize(amount: number, buyer: { name: string; email: string; phone: string }): Promise<CardTokenResult> {
    if (!cardRef.current) throw new Error('The card form is still loading.');
    const [givenName, ...rest] = buyer.name.trim().split(/\s+/);
    const result = await cardRef.current.tokenize({
      amount: amount.toFixed(2),
      currencyCode: 'CAD',
      intent: 'CHARGE',
      customerInitiated: true,
      sellerKeyedIn: false,
      billingContact: { givenName, familyName: rest.join(' '), email: buyer.email, phone: buyer.phone },
    });
    if (result.status !== 'OK') {
      const msg = result.errors?.map((e: any) => e.message).join(' ') || 'Please check your card details.';
      throw new Error(msg);
    }
    return { token: result.token, verificationToken: result.verificationToken };
  }

  return { ready, error, tokenize };
}
