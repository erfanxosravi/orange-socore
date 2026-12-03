import React from 'react';
import { Globe, Trophy } from 'lucide-react';
import type { AppLanguage } from '../engine/types';

interface LanguagePickerModalProps {
  onSelectLanguage: (lang: AppLanguage) => void;
}

export const LanguagePickerModal: React.FC<LanguagePickerModalProps> = ({ onSelectLanguage }) => {
  return (
    <div className="min-h-dvh w-full max-w-lg mx-auto bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100 flex flex-col items-center justify-center px-5 py-8">
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Language selection"
        className="w-full border border-slate-200 dark:border-slate-800 rounded-3xl bg-white dark:bg-slate-900 p-6 space-y-6 shadow-xl"
      >
        <div className="flex flex-col items-center text-center space-y-2.5">
          <div className="w-14 h-14 rounded-2xl bg-emerald-600 text-white flex items-center justify-center shadow-sm">
            <Trophy className="w-7 h-7" aria-hidden="true" />
          </div>
          <div className="space-y-1">
            <h1 className="font-display text-2xl font-bold tracking-tight">
              Touchline 26 · تاچ‌لاین ۲۶
            </h1>
            <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
              Choose your language · زبان خود را انتخاب کنید
            </p>
          </div>
        </div>

        <div className="space-y-3">
          <button
            type="button"
            onClick={() => onSelectLanguage('en')}
            dir="ltr"
            className="w-full min-h-[72px] p-4 rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/70 hover:border-emerald-500 hover:bg-emerald-50/50 dark:hover:bg-emerald-950/30 active:scale-[0.98] flex items-center justify-between gap-3 text-left transition-all cursor-pointer"
          >
            <div className="min-w-0">
              <div className="font-semibold text-base text-slate-900 dark:text-slate-100">
                English
              </div>
              <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                LTR layout · English match events &amp; menus
              </div>
            </div>
            <span className="px-2.5 py-1 rounded-xl bg-emerald-600/15 text-emerald-700 dark:text-emerald-300 font-mono-num text-xs font-bold shrink-0">
              EN
            </span>
          </button>

          <button
            type="button"
            onClick={() => onSelectLanguage('fa')}
            dir="rtl"
            style={{ fontFamily: "'Vazirmatn', sans-serif" }}
            className="w-full min-h-[72px] p-4 rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/70 hover:border-emerald-500 hover:bg-emerald-50/50 dark:hover:bg-emerald-950/30 active:scale-[0.98] flex items-center justify-between gap-3 text-right transition-all cursor-pointer"
          >
            <div className="min-w-0">
              <div className="font-bold text-base text-slate-900 dark:text-slate-100">
                فارسی (Persian)
              </div>
              <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                چیدمان راست‌به‌چپ · رویدادهای زنده و منوهای فارسی
              </div>
            </div>
            <span className="px-2.5 py-1 rounded-xl bg-emerald-600/15 text-emerald-700 dark:text-emerald-300 text-xs font-bold shrink-0">
              FA
            </span>
          </button>
        </div>

        <div className="flex items-center justify-center gap-1.5 text-[11px] text-slate-400 dark:text-slate-500">
          <Globe className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Switch anytime in Club Preferences · قابل تغییر در تنظیمات</span>
        </div>
      </div>
    </div>
  );
};
