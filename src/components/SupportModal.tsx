import React, { useState } from 'react';
import { createPortal } from 'react-dom';
import { Check, Copy, LifeBuoy, Mail, X } from 'lucide-react';
import { useLanguage } from '../i18n/LanguageContext';
import { AppButton, AppIconButton } from './ui/app-button';

export const SUPPORT_EMAIL = 'maloxieforge@gmail.com';

interface SupportModalProps {
  isOpen: boolean;
  userEmail?: string | null;
  onClose: () => void;
}

export const SupportModal: React.FC<SupportModalProps> = ({
  isOpen,
  userEmail,
  onClose,
}) => {
  const { t, language } = useLanguage();
  const [note, setNote] = useState('');
  const [copied, setCopied] = useState(false);

  if (!isOpen || typeof document === 'undefined') return null;

  const subject = encodeURIComponent('Maloxie Tracker — Support / Issue Report');
  const bodyLines = [
    note.trim() || '[Describe the issue here]',
    '',
    '---',
    `Account: ${userEmail || 'Not signed in'}`,
    `Language: ${language}`,
    `Viewport: ${window.innerWidth}x${window.innerHeight}`,
  ];
  const mailtoHref = `mailto:${SUPPORT_EMAIL}?subject=${subject}&body=${encodeURIComponent(
    bodyLines.join('\n')
  )}`;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(SUPPORT_EMAIL);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2200);
    } catch {
      // Fallback ignored if clipboard is restricted
    }
  };

  return createPortal(
    <div
      data-theme="dark"
      className="fixed inset-0 z-[75] bg-slate-950/75 backdrop-blur-sm flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="glass-board-hero rounded-2xl max-w-md w-full p-5 sm:p-6 space-y-4"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-3 pb-3 border-b border-white/10">
          <div className="flex items-center gap-2.5 min-w-0">
            <LifeBuoy className="w-5 h-5 text-sky-300 shrink-0" />
            <h3 className="font-display font-semibold text-lg text-white truncate">
              {t.supportTitle}
            </h3>
          </div>
          <AppIconButton
            iconSize="sm"
            aria-label={t.close}
            onClick={onClose}
          >
            <X className="w-4 h-4" />
          </AppIconButton>
        </div>

        <p className="text-sm text-blue-100/80 leading-relaxed">{t.supportSubtitle}</p>

        <div className="glass-subcard rounded-xl p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
          <div className="min-w-0">
            <span className="text-[11px] text-blue-200/65 block">{t.supportEmailLabel}</span>
            <span className="font-mono-num text-sm font-medium text-sky-200 break-all block">
              {SUPPORT_EMAIL}
            </span>
          </div>
          <AppButton
            variant="ghost"
            size="xs"
            onClick={() => void handleCopy()}
            className="shrink-0 self-start sm:self-center"
          >
            {copied ? (
              <>
                <Check className="w-3.5 h-3.5 text-emerald-300" />
                <span>{t.emailCopied}</span>
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5" />
                <span>{t.copyEmail}</span>
              </>
            )}
          </AppButton>
        </div>

        <div>
          <label
            htmlFor="support-issue-note"
            className="block text-xs font-medium text-blue-100/80 mb-1.5"
          >
            {t.supportNoteLabel}
          </label>
          <textarea
            id="support-issue-note"
            rows={3}
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder={t.supportNotePlaceholder}
            className="w-full px-3 py-2 text-sm bg-white/8 border border-white/15 text-white placeholder:text-blue-200/40 rounded-xl focus:outline-none focus:border-sky-400 resize-none"
          />
        </div>

        <div className="flex flex-col sm:flex-row gap-2.5 pt-1">
          <a
            href={mailtoHref}
            className="flex-1 inline-flex items-center justify-center gap-2 rounded-xl bg-sky-400/22 hover:bg-sky-400/32 border border-sky-300/40 px-4 py-2.5 text-sm font-medium text-white transition-colors text-center"
          >
            <Mail className="w-4 h-4 shrink-0" />
            <span>{t.openEmailApp}</span>
          </a>
          <AppButton variant="ghost" size="sm" onClick={onClose}>
            {t.close}
          </AppButton>
        </div>
      </div>
    </div>,
    document.body
  );
};
