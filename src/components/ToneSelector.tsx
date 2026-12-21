import type { AdaptiveTone } from '../types';
import { TONE_OPTIONS } from '../data/demos';

interface ToneSelectorProps {
  tone: AdaptiveTone;
  onChange: (tone: AdaptiveTone) => void;
  compact?: boolean;
}

export function ToneSelector({ tone, onChange, compact = false }: ToneSelectorProps) {
  return (
    <div
      role="radiogroup"
      aria-label="Adaptive coaching tone"
      className={`inline-flex max-w-full items-center gap-1 overflow-x-auto rounded-lg bg-slate-100 p-1 ${
        compact ? 'w-full sm:w-auto' : ''
      }`}
    >
      {TONE_OPTIONS.map((option) => {
        const active = tone === option.id;
        return (
          <button
            key={option.id}
            type="button"
            role="radio"
            aria-checked={active}
            title={option.description}
            onClick={() => onChange(option.id)}
            className={`flex-1 whitespace-nowrap shrink-0 rounded-md px-2.5 py-1.5 text-[11px] font-medium transition-all duration-150 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-indigo-700 sm:flex-initial sm:px-3 sm:text-xs ${
              active
                ? 'bg-white text-indigo-900 shadow-xs ring-1 ring-slate-200/80'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            {option.label}
          </button>
        );
      })}
    </div>
  );
}
