import React, { useState } from 'react';
import { CreditCard, FlaskConical, RefreshCw } from 'lucide-react';
import { Modal } from '../components/ui/Modal';
import { sandboxPay, TEST_CARD } from './api';
import './sandbox.css';

interface SandboxCheckoutProps {
  open: boolean;
  subscriptionId: string;
  planName: string;
  billingCycle: string;
  onClose: () => void;
  /** Called after the backend confirms payment + plan activation. */
  onPaid: () => void | Promise<void>;
}

function formatCardNumber(value: string): string {
  return value.replace(/\D/g, '').slice(0, 16).replace(/(.{4})/g, '$1 ').trim();
}

function formatExpiry(value: string): string {
  const digits = value.replace(/\D/g, '').slice(0, 4);
  return digits.length > 2 ? `${digits.slice(0, 2)}/${digits.slice(2)}` : digits;
}

/**
 * Test checkout. Only loaded in non-production builds and only opened
 * when the backend checkout response says the provider is the sandbox
 * mock. No real payment is taken and no card details are stored; the
 * backend runs the real billing webhook handler, so plan activation
 * behaves exactly like production.
 */
const SandboxCheckout: React.FC<SandboxCheckoutProps> = ({
  open,
  subscriptionId,
  planName,
  billingCycle,
  onClose,
  onPaid,
}) => {
  const [cardNumber, setCardNumber] = useState('');
  const [expiry, setExpiry] = useState('');
  const [cvv, setCvv] = useState('');
  const [name, setName] = useState('');
  const [paying, setPaying] = useState(false);
  const [error, setError] = useState('');

  const fillTestCard = () => {
    setCardNumber(TEST_CARD.number);
    setExpiry(TEST_CARD.expiry);
    setCvv(TEST_CARD.cvv);
    setName(TEST_CARD.name);
    setError('');
  };

  const handlePay = async (event: React.FormEvent) => {
    event.preventDefault();
    if (paying) return;
    if (cardNumber.replace(/\D/g, '').length < 16 || expiry.length < 5 || cvv.length < 3) {
      setError('Fill in the full card number, expiry and CVV — or use “Fill test card” above.');
      return;
    }
    setPaying(true);
    setError('');
    try {
      await sandboxPay({
        subscription_id: subscriptionId || undefined,
        card_number: cardNumber,
        expiry,
        cvv,
        cardholder_name: name || undefined,
      });
      await onPaid();
    } catch (err) {
      const status = (err as { status?: number })?.status;
      setError(
        status === 402
          ? 'That card was declined. In this test environment only the test card works — use “Fill test card”, then pay again. Your plan has not changed.'
          : err instanceof Error
            ? `${err.message} Your plan has not changed — check the backend is in sandbox mode, then try again.`
            : 'Test payment failed. Your plan has not changed — please try again.',
      );
    } finally {
      setPaying(false);
    }
  };

  return (
    <Modal open={open} onClose={paying ? () => {} : onClose} title="Test checkout">
      <form onSubmit={handlePay} noValidate>
        <div className="pg-sandbox-card" style={{ marginTop: 0 }}>
          <h3>
            <FlaskConical size={16} aria-hidden="true" />
            No real payment
          </h3>
          <p>
            This checkout only exists in development and staging. Paying activates
            the plan through the real billing flow, but no money moves and no
            card details are stored.
          </p>
          <dl className="pg-sandbox-summary">
            <div><dt>Plan</dt><dd>{planName}</dd></div>
            <div><dt>Billing cycle</dt><dd>{billingCycle}</dd></div>
            <div><dt>Amount charged</dt><dd>None — test only</dd></div>
          </dl>
          <div className="pg-sandbox-actions">
            <button type="button" className="ghost-btn" onClick={fillTestCard} disabled={paying}>
              <CreditCard size={16} aria-hidden="true" /> Fill test card
            </button>
          </div>
          <p style={{ marginTop: 10 }}>
            Test card <strong>{TEST_CARD.number}</strong> · expiry{' '}
            <strong>{TEST_CARD.expiry}</strong> · CVV <strong>{TEST_CARD.cvv}</strong>.
            Any other card declines, which is also worth testing.
          </p>
        </div>

        <div className="pg-sandbox-field">
          <label htmlFor="sandbox-card-number" className="label-text">Card number</label>
          <input
            id="sandbox-card-number"
            className="input-glass"
            inputMode="numeric"
            autoComplete="off"
            placeholder="1234 5678 9012 3456"
            value={cardNumber}
            onChange={(e) => setCardNumber(formatCardNumber(e.target.value))}
            required
          />
        </div>
        <div className="pg-sandbox-row">
          <div className="pg-sandbox-field">
            <label htmlFor="sandbox-card-expiry" className="label-text">Expiry (MM/YY)</label>
            <input
              id="sandbox-card-expiry"
              className="input-glass"
              inputMode="numeric"
              autoComplete="off"
              placeholder="MM/YY"
              value={expiry}
              onChange={(e) => setExpiry(formatExpiry(e.target.value))}
              required
            />
          </div>
          <div className="pg-sandbox-field">
            <label htmlFor="sandbox-card-cvv" className="label-text">CVV</label>
            <input
              id="sandbox-card-cvv"
              className="input-glass"
              inputMode="numeric"
              autoComplete="off"
              placeholder="123"
              value={cvv}
              onChange={(e) => setCvv(e.target.value.replace(/\D/g, '').slice(0, 4))}
              required
            />
          </div>
        </div>
        <div className="pg-sandbox-field">
          <label htmlFor="sandbox-card-name" className="label-text">Name on card</label>
          <input
            id="sandbox-card-name"
            className="input-glass"
            autoComplete="off"
            placeholder="Sandbox Tester"
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
        </div>

        {error && (
          <div className="pg-sandbox-result is-error" role="alert">
            <span className="pg-sandbox-result-title">Payment did not go through</span>
            <p className="pg-sandbox-result-next">{error}</p>
          </div>
        )}

        <div className="pg-sandbox-checkout-actions">
          <button type="button" className="ghost-btn" onClick={onClose} disabled={paying}>
            Cancel
          </button>
          <button type="submit" className="neon-btn" disabled={paying}>
            {paying
              ? <RefreshCw size={16} className="animate-spin" aria-hidden="true" />
              : <CreditCard size={16} aria-hidden="true" />}
            {paying ? 'Paying…' : `Pay with test card and activate ${planName}`}
          </button>
        </div>
      </form>
    </Modal>
  );
};

export default SandboxCheckout;
