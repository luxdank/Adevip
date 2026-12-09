import { X } from 'lucide-react';
import React, { useEffect } from 'react';

interface BioSheetModalProps {
  open: boolean;
  title: string;
  subtitle?: string;
  onClose: () => void;
  children: React.ReactNode;
}

export function BioSheetModal({
  open,
  title,
  subtitle,
  onClose,
  children,
}: BioSheetModalProps) {
  useEffect(() => {
    if (!open) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', handleKey);
      document.body.style.overflow = '';
    };
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50 backdrop-blur-xs p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="bio-modal-title"
      onClick={onClose}
    >
      <div
        className="w-full sm:max-w-xl max-h-[90vh] bg-[#FAF9F6] border border-[#E5E2DC] rounded-t-3xl sm:rounded-2xl flex flex-col overflow-hidden shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="sm:hidden pt-3 pb-1 flex justify-center shrink-0">
          <div className="w-10 h-1.5 rounded-full bg-[#D6D1C7]" aria-hidden="true" />
        </div>

        <div className="px-5 sm:px-6 py-4 bg-white border-b border-[#E6E2DA] flex items-start justify-between gap-4 shrink-0">
          <div className="min-w-0">
            {subtitle && (
              <p className="text-xs text-[#6B675E] font-medium truncate">{subtitle}</p>
            )}
            <h2
              id="bio-modal-title"
              className="font-display text-xl font-semibold text-[#181816] leading-snug"
            >
              {title}
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar janela"
            className="min-h-[44px] min-w-[44px] -mr-2 flex items-center justify-center rounded-xl text-[#575550] hover:bg-[#F4F1EA] hover:text-[#181816] transition-colors shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 sm:p-6 overflow-y-auto flex-1">{children}</div>
      </div>
    </div>
  );
}
