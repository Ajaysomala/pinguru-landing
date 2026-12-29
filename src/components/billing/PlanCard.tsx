import React from 'react';
import { Check, MessageSquare, RefreshCw, Users, Zap } from 'lucide-react';

export interface BillingPlan {
  id: 'free' | 'starter' | 'pro';
  name: string;
  priceInr: number;
  description: string;
  dmLimit: string;
  ruleLimit: string;
  features: string[];
  popular?: boolean;
}

interface PlanCardProps {
  plan: BillingPlan;
  isCurrent: boolean;
  isUpgrade: boolean;
  upgrading?: boolean;
  /** Price for the selected billing cycle (defaults to monthly price). */
  cyclePrice?: number;
  periodLabel?: string;
  billedEvery?: string;
  savingsNote?: string;
  /** A checkout for this plan is waiting on payment confirmation. */
  pending?: boolean;
  /** Checkout pending somewhere — upgrades are paused. */
  checkoutPending?: boolean;
  /** Current plan not known yet (still loading / failed to load). */
  planUnknown?: boolean;
  unknownLabel?: string;
  contactsLimit?: string;
  onUpgrade: () => void;
  onManage: () => void;
}

export const PlanCard: React.FC<PlanCardProps> = ({
  plan,
  isCurrent,
  isUpgrade,
  upgrading = false,
  cyclePrice,
  periodLabel = '/mo',
  billedEvery,
  savingsNote,
  pending = false,
  checkoutPending = false,
  planUnknown = false,
  unknownLabel = 'Loading your plan…',
  contactsLimit,
  onUpgrade,
  onManage,
}) => {
  const price = cyclePrice ?? plan.priceInr;
  return (
    <article
      className={`glass glass-hover plan-card ${plan.popular && !isCurrent ? 'popular' : ''} ${isCurrent ? 'current' : ''}`}
      aria-label={`${plan.name} plan${isCurrent ? ' (your current plan)' : ''}`}
    >
      {isCurrent && <div className="plan-badge current-badge">Your current plan</div>}
      {plan.popular && !isCurrent && <div className="plan-badge">Most popular</div>}
      {pending && <div className="plan-badge plan-badge-pending">Payment pending</div>}

      <h3 className="plan-name">{plan.name}</h3>
      <p className="plan-description">{plan.description}</p>

      <div className="plan-price">
        {plan.priceInr === 0 ? (
          <>
            <span className="plan-price-amount">₹0</span>
            <span className="plan-price-period">forever</span>
          </>
        ) : (
          <>
            <div className="plan-price-row">
              <span className="plan-price-currency">₹</span>
              <span className="plan-price-amount">{price.toLocaleString('en-IN')}</span>
              <span className="plan-price-period">{periodLabel}</span>
            </div>
            {billedEvery && <span className="plan-price-note">{billedEvery}</span>}
            {savingsNote && <span className="plan-savings-note">{savingsNote}</span>}
          </>
        )}
      </div>

      <div className="plan-highlights">
        <div className="plan-highlight primary">
          <Zap size={14} aria-hidden="true" />
          <span>{plan.ruleLimit}</span>
        </div>
        <div className="plan-highlight">
          <MessageSquare size={14} aria-hidden="true" />
          <span>{plan.dmLimit}</span>
        </div>
        {contactsLimit && (
          <div className="plan-highlight">
            <Users size={14} aria-hidden="true" />
            <span>{contactsLimit}</span>
          </div>
        )}
      </div>

      <div className="plan-divider" aria-hidden="true" />

      <ul className="plan-features">
        {plan.features.map((feature) => (
          <li key={feature} className="plan-feature">
            <span className="plan-feature-check"><Check size={11} aria-hidden="true" /></span>
            {feature}
          </li>
        ))}
      </ul>

      {planUnknown ? (
        <button type="button" disabled className="ghost-btn plan-btn" aria-disabled="true">
          {unknownLabel}
        </button>
      ) : isCurrent ? (
        <button type="button" disabled className="ghost-btn plan-btn is-current" aria-disabled="true">
          <Check size={15} aria-hidden="true" /> Current plan
        </button>
      ) : isUpgrade ? (
        <button
          type="button"
          onClick={onUpgrade}
          disabled={upgrading || checkoutPending}
          className="neon-btn plan-btn"
        >
          {upgrading ? (
            <>
              <RefreshCw size={15} className="animate-spin" aria-hidden="true" />
              Opening checkout…
            </>
          ) : checkoutPending ? (
            'Checkout pending'
          ) : (
            `Upgrade to ${plan.name}`
          )}
        </button>
      ) : (
        <button type="button" onClick={onManage} className="ghost-btn plan-btn">
          Downgrade or cancel in portal
        </button>
      )}
    </article>
  );
};

export default PlanCard;
