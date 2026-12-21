import { useEffect, useId, useState } from 'react';
import { Square, Volume2 } from 'lucide-react';

interface SpeakButtonProps {
  text: string;
  label?: string;
  compact?: boolean;
}

// Coordinate all SpeakButton instances so starting one cancels and resets any other.
let activeSpeakerId: string | null = null;
const listeners = new Set<(id: string | null) => void>();

function notifySpeakerChange(nextId: string | null) {
  activeSpeakerId = nextId;
  for (const listener of listeners) {
    listener(nextId);
  }
}

export function SpeakButton({ text, label = 'Listen', compact = false }: SpeakButtonProps) {
  const instanceId = useId();
  const [speaking, setSpeaking] = useState(false);
  const supported =
    typeof window !== 'undefined' &&
    'speechSynthesis' in window &&
    typeof SpeechSynthesisUtterance !== 'undefined';

  useEffect(() => {
    const onActiveChange = (nextId: string | null) => {
      if (nextId !== instanceId) {
        setSpeaking(false);
      }
    };
    listeners.add(onActiveChange);
    return () => {
      listeners.delete(onActiveChange);
      if (supported && activeSpeakerId === instanceId) {
        window.speechSynthesis.cancel();
        notifySpeakerChange(null);
      }
    };
  }, [instanceId, supported]);

  useEffect(() => {
    if (activeSpeakerId === instanceId && supported) {
      window.speechSynthesis.cancel();
      notifySpeakerChange(null);
    }
    setSpeaking(false);
  }, [text, instanceId, supported]);

  if (!supported || !text.trim()) return null;

  const handleToggle = () => {
    const synth = window.speechSynthesis;
    if (speaking) {
      synth.cancel();
      setSpeaking(false);
      if (activeSpeakerId === instanceId) {
        notifySpeakerChange(null);
      }
      return;
    }
    synth.cancel();
    notifySpeakerChange(instanceId);
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.rate = 0.98;
    utterance.pitch = 1;
    utterance.onend = () => {
      setSpeaking(false);
      if (activeSpeakerId === instanceId) {
        notifySpeakerChange(null);
      }
    };
    utterance.onerror = () => {
      setSpeaking(false);
      if (activeSpeakerId === instanceId) {
        notifySpeakerChange(null);
      }
    };
    setSpeaking(true);
    synth.speak(utterance);
  };

  return (
    <button
      type="button"
      onClick={handleToggle}
      aria-label={speaking ? 'Stop reading aloud' : `${label} aloud`}
      title={speaking ? 'Stop reading aloud' : `${label} aloud`}
      className={`inline-flex shrink-0 items-center justify-center gap-1 whitespace-nowrap rounded-md border font-medium transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-indigo-700 ${
        compact ? 'px-2 py-0.5 text-[11px]' : 'px-2.5 py-1 text-xs'
      } ${
        speaking
          ? 'border-indigo-700 bg-indigo-50 text-indigo-900'
          : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300 hover:text-slate-900'
      }`}
    >
      {speaking ? (
        <>
          <Square className={compact ? 'h-2.5 w-2.5 fill-current' : 'h-3 w-3 fill-current'} aria-hidden="true" />
          Stop
        </>
      ) : (
        <>
          <Volume2 className={compact ? 'h-3 w-3' : 'h-3.5 w-3.5'} aria-hidden="true" />
          {!compact && label}
        </>
      )}
    </button>
  );
}
