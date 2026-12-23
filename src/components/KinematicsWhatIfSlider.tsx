import { useState } from 'react';
import { computeBallKinematics } from '../utils/calibration';

interface KinematicsWhatIfSliderProps {
  highlighted?: boolean;
}

export function KinematicsWhatIfSlider({ highlighted = false }: KinematicsWhatIfSliderProps) {
  const [time, setTime] = useState(1.5);
  const { velocity, acceleration, phase } = computeBallKinematics(time);

  // Map velocity [-15, +15] to bar percentage around center line (50%)
  const vClamped = Math.max(-15, Math.min(15, velocity));
  const vWidthPercent = (Math.abs(vClamped) / 15) * 50;
  const vLeftPercent = vClamped >= 0 ? 50 : 50 - vWidthPercent;

  // Acceleration stays locked at -9.8 m/s² on [-15, +15] scale
  const aWidthPercent = (Math.abs(acceleration) / 15) * 50;
  const aLeftPercent = 50 - aWidthPercent;

  const vFormatted = `${velocity > 0 ? '+' : ''}${velocity.toFixed(1)} m/s`;

  return (
    <div
      id="what-if-slider-section"
      aria-label="Interactive kinematics parameter slider"
      className={`scroll-mt-24 rounded-lg border bg-indigo-50/35 p-3.5 transition-all duration-300 ${
        highlighted
          ? 'border-indigo-500 ring-2 ring-indigo-500/35'
          : 'border-indigo-200/80'
      }`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <label
          htmlFor="what-if-time-slider"
          className="text-xs font-semibold text-indigo-950"
        >
          What If? Time (t):{' '}
          <span className="font-mono text-indigo-800 tabular-nums">{time.toFixed(1)}s</span>
        </label>
        <span
          className={`inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-semibold ${
            phase === 'At Peak'
              ? 'border border-amber-300 bg-amber-100 text-amber-950'
              : 'border border-slate-200 bg-white text-slate-700'
          }`}
        >
          {phase}
        </span>
      </div>

      <input
        id="what-if-time-slider"
        type="range"
        min={0}
        max={3}
        step={0.1}
        value={time}
        onChange={(e) => setTime(parseFloat(e.target.value))}
        className="mt-2 h-1.5 w-full cursor-pointer accent-indigo-700"
      />
      <div className="mt-1 flex justify-between font-mono text-[10px] text-slate-500 tabular-nums">
        <span>0.0s (Launch)</span>
        <span>1.5s (Peak)</span>
        <span>3.0s (Fall)</span>
      </div>

      <div className="mt-3 grid gap-2.5 sm:grid-cols-2">
        {/* Velocity Bar */}
        <div className="rounded-md border border-slate-200 bg-white p-2.5">
          <div className="flex items-center justify-between gap-1 text-[11px]">
            <span className="font-semibold text-slate-700">Velocity (v)</span>
            <span
              className={`font-mono font-semibold tabular-nums ${
                Math.abs(velocity) <= 0.5 ? 'text-amber-700' : 'text-indigo-800'
              }`}
            >
              {vFormatted}
            </span>
          </div>
          <div className="relative mt-2 h-3 w-full overflow-hidden rounded-full bg-slate-100">
            <div
              aria-hidden="true"
              className="absolute inset-y-0 left-1/2 z-10 w-px bg-slate-400"
            />
            <div
              className={`absolute inset-y-0 rounded-full transition-all duration-150 ${
                velocity >= 0 ? 'bg-indigo-600' : 'bg-sky-600'
              }`}
              style={{ left: `${vLeftPercent}%`, width: `${vWidthPercent}%` }}
            />
          </div>
          <p className="mt-1 font-mono text-[10px] text-slate-400 tabular-nums">
            v = 15 − 9.8 × {time.toFixed(1)}
          </p>
        </div>

        {/* Acceleration Bar (Rock-solid locked at -9.8) */}
        <div className="rounded-md border border-emerald-200 bg-white p-2.5">
          <div className="flex items-center justify-between gap-1 text-[11px]">
            <span className="font-semibold text-slate-700">Acceleration (a)</span>
            <span className="font-mono font-semibold text-emerald-700 tabular-nums">
              {acceleration.toFixed(1)} m/s²
            </span>
          </div>
          <div className="relative mt-2 h-3 w-full overflow-hidden rounded-full bg-slate-100">
            <div
              aria-hidden="true"
              className="absolute inset-y-0 left-1/2 z-10 w-px bg-slate-400"
            />
            <div
              className="absolute inset-y-0 rounded-full bg-emerald-600 transition-all duration-150"
              style={{ left: `${aLeftPercent}%`, width: `${aWidthPercent}%` }}
            />
          </div>
          <p className="mt-1 flex items-center justify-between font-mono text-[10px] text-emerald-700">
            <span>a = -9.8 m/s²</span>
            <span className="font-sans font-semibold">Locked</span>
          </p>
        </div>
      </div>

      <p className="mt-2.5 text-[11px] leading-relaxed text-slate-700">
        Even when velocity crosses zero at the peak, gravity never switches off.
      </p>
    </div>
  );
}
