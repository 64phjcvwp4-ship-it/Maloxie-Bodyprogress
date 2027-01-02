import React, { useEffect } from 'react';
import { ExternalLink, KeyRound, Mail, X } from 'lucide-react';
import {
  LICENSE_SUPPORT_EMAIL,
  SUBSCRIPTION_PLANS,
  StoredLicense,
} from '../utils/license';
import { AppButton, AppIconButton } from './ui/app-button';

interface SubscriptionModalProps {
  isOpen: boolean;
  license: StoredLicense | null;
  isDemo: boolean;
  onClose: () => void;
  onSwitchLicenseKey: () => void;
}

export const SubscriptionModal: React.FC<SubscriptionModalProps> = ({
  isOpen,
  license,
  isDemo,
  onClose,
  onSwitchLicenseKey,
}) => {
  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const lastCheckedLabel = license
    ? new Date(license.lastChecked).toLocaleString(undefined, {
        month: 'short',
        day: 'numeric',
        hour: 'numeric',
        minute: '2-digit',
      })
    : null;

  return (
    <div
      className="fixed inset-0 z-[72] flex items-center justify-center p-4 sm:p-6 bg-slate-950/75 backdrop-blur-md overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="subscription-modal-title"
    >
      <div className="glass-board-hero rounded-2xl w-full max-w-lg p-6 space-y-5 my-auto">
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-xs text-sky-300 font-medium">Monthly Subscription</p>
            <h2
              id="subscription-modal-title"
              className="font-display font-bold text-xl text-white mt-0.5"
            >
              Manage Subscription
            </h2>
          </div>
          <AppIconButton aria-label="Close" iconSize="sm" onClick={onClose}>
            <X className="w-4 h-4" />
          </AppIconButton>
        </div>

        {/* Current Plan Status */}
        <div className="glass-subcard rounded-xl p-4 space-y-1.5">
          <div className="flex items-baseline justify-between gap-3">
            <span className="text-xs text-blue-200/70">Current access</span>
            <span className="text-sm font-semibold text-white">
              {isDemo
                ? 'Free Demo · Sample Data'
                : license
                  ? `${license.planName}${license.priceLabel ? ` · ${license.priceLabel}` : ''}`
                  : 'Not unlocked'}
            </span>
          </div>
          {license?.cancelled && (
            <p className="text-xs text-amber-200/90">
              Cancelled — access stays active through the end of your current paid period.
            </p>
          )}
          {lastCheckedLabel && (
            <p className="text-[11px] text-blue-200/60 font-mono-num">
              Last verified: {lastCheckedLabel}
            </p>
          )}
        </div>

        {/* Monthly Plans Checkout Links */}
        <div className="space-y-2.5">
          <span className="text-xs font-medium text-blue-100/85 block">
            {isDemo ? 'Subscribe to unlock saved data' : 'Switch or upgrade monthly plan'}
          </span>
          {SUBSCRIPTION_PLANS.map((plan) => (
            <a
              key={plan.id}
              href={plan.checkoutUrl}
              target="_blank"
              rel="noopener noreferrer"
              className={`flex items-center justify-between gap-3 rounded-xl px-4 py-3 border transition-colors min-h-[52px] ${
                plan.highlight
                  ? 'bg-sky-500/12 border-sky-300/40 hover:bg-sky-500/20'
                  : 'bg-white/5 border-white/12 hover:bg-white/10'
              }`}
            >
              <div className="min-w-0">
                <span className="text-sm font-semibold text-white block truncate">
                  {plan.name}
                </span>
                <span className="text-xs text-blue-200/70 block truncate">
                  {plan.description}
                </span>
              </div>
              <span className="inline-flex items-center gap-1.5 text-xs font-mono-num font-semibold text-sky-200 whitespace-nowrap shrink-0">
                <span>{plan.price}</span>
                <ExternalLink className="w-3.5 h-3.5 shrink-0" />
              </span>
            </a>
          ))}
        </div>

        {/* Switch License Key Action */}
        <div className="pt-3 border-t border-white/10 flex flex-col gap-2.5">
          <AppButton
            variant="secondary"
            size="md"
            fullWidth
            onClick={() => {
              onClose();
              onSwitchLicenseKey();
            }}
          >
            <KeyRound className="w-4 h-4 shrink-0" />
            <span>{isDemo ? 'Enter License Key' : 'Switch License Key'}</span>
          </AppButton>

          <div className="flex items-center justify-between gap-2 text-xs text-blue-200/65 pt-1">
            <span>Billing support</span>
            <a
              href={`mailto:${LICENSE_SUPPORT_EMAIL}?subject=${encodeURIComponent('Maloxie Body Subscription Help')}`}
              className="inline-flex items-center gap-1.5 text-sky-300 hover:text-sky-200 transition-colors"
            >
              <Mail className="w-3.5 h-3.5 shrink-0" />
              <span>{LICENSE_SUPPORT_EMAIL}</span>
            </a>
          </div>
        </div>
      </div>
    </div>
  );
};
