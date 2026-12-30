import { Languages } from 'lucide-react';
import { useApp } from '../store';

export function LanguageToggle() {
  const { state, toggleLang } = useApp();

  return (
    <button
      type="button"
      onClick={toggleLang}
      className="inline-flex items-center justify-center gap-1.5 min-h-[44px] sm:min-h-[48px] px-3 sm:px-4 rounded border border-outline-strong bg-surface text-on-surface font-label text-label-md font-semibold hover:bg-surface-container-low whitespace-nowrap shrink-0 cursor-pointer"
      aria-label="Toggle language"
    >
      <Languages className="w-4 h-4 text-primary shrink-0" aria-hidden="true" />
      <span>{state.lang === 'en' ? 'தமிழ்' : 'English'}</span>
    </button>
  );
}
