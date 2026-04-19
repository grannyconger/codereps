import { useEffect, useRef } from 'react';
import type { ClaudeEvalResponse } from '../lib/types';

interface FeedbackScreenProps {
  result: ClaudeEvalResponse;
  exerciseTitle: string;
  hasNextExercise: boolean;
  onTryAgain: () => void;
  onContinue: () => void;
  onBackToList: () => void;
}

/** Play a pleasant ascending arpeggio (C-E-G) for an acceptable result. */
function playAcceptableTone(): void {
  try {
    const ctx = new (window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext })
        .webkitAudioContext)();
    const notes = [523.25, 659.25, 783.99]; // C5, E5, G5

    notes.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.type = 'sine';
      osc.frequency.value = freq;
      const t = ctx.currentTime + i * 0.18;
      gain.gain.setValueAtTime(0, t);
      gain.gain.linearRampToValueAtTime(0.28, t + 0.04);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.45);
      osc.start(t);
      osc.stop(t + 0.45);
    });
  } catch {
    // Browser may block AudioContext without a user gesture — silently ignore
  }
}

/** Play a gentle descending tone for an unacceptable result. */
function playUnacceptableTone(): void {
  try {
    const ctx = new (window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext })
        .webkitAudioContext)();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.type = 'sine';
    osc.frequency.setValueAtTime(330, ctx.currentTime);
    osc.frequency.linearRampToValueAtTime(220, ctx.currentTime + 0.6);
    gain.gain.setValueAtTime(0.18, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.9);
    osc.start();
    osc.stop(ctx.currentTime + 0.9);
  } catch {
    // Silently ignore
  }
}

export default function FeedbackScreen({
  result,
  exerciseTitle,
  hasNextExercise,
  onTryAgain,
  onContinue,
  onBackToList,
}: FeedbackScreenProps) {
  const isAcceptable = result.status === 'acceptable';
  const audioFiredRef = useRef(false);

  useEffect(() => {
    if (audioFiredRef.current) return;
    audioFiredRef.current = true;

    if (isAcceptable) {
      playAcceptableTone();

      // Fire confetti — dynamic import keeps it out of the SSR bundle
      import('canvas-confetti').then(({ default: confetti }) => {
        confetti({
          particleCount: 160,
          spread: 80,
          origin: { y: 0.55 },
          colors: ['#00C853', '#ffffff', '#69F0AE', '#00E676', '#B9F6CA'],
        });
        setTimeout(() => {
          confetti({
            particleCount: 80,
            angle: 60,
            spread: 55,
            origin: { x: 0, y: 0.65 },
          });
          confetti({
            particleCount: 80,
            angle: 120,
            spread: 55,
            origin: { x: 1, y: 0.65 },
          });
        }, 300);
      });
    } else {
      playUnacceptableTone();
    }
  }, [isAcceptable]);

  return (
    <div
      className="min-h-screen flex flex-col items-center justify-center p-6 feedback-screen-enter"
      style={{
        backgroundColor: isAcceptable ? '#00C853' : '#FFD600',
      }}
    >
      <div className="max-w-xl w-full text-center">
        {/* Main status heading */}
        <div className="mb-6">
          {isAcceptable ? (
            <>
              <div className="text-7xl mb-4" aria-hidden="true">
                ✓
              </div>
              <h1
                className="text-4xl font-bold text-black leading-tight"
                style={{ textShadow: '0 1px 2px rgba(0,0,0,0.15)' }}
              >
                Acceptable!
              </h1>
              <p className="mt-2 text-xl font-semibold text-black opacity-80">
                Nice work.
              </p>
            </>
          ) : (
            <>
              <div className="text-7xl mb-4" aria-hidden="true">
                ◑
              </div>
              <h1
                className="text-4xl font-bold text-black leading-tight"
                style={{ textShadow: '0 1px 2px rgba(0,0,0,0.10)' }}
              >
                Not yet —
              </h1>
              <p className="mt-2 text-xl font-semibold text-black opacity-80">
                Here&apos;s a hint:
              </p>
            </>
          )}
        </div>

        {/* Claude feedback */}
        <div
          className="rounded-xl p-5 mb-6 text-left"
          style={{
            backgroundColor: 'rgba(0,0,0,0.10)',
          }}
        >
          <p className="text-base text-black font-medium leading-relaxed">
            {result.feedback}
          </p>
          {result.encouragement && (
            <p className="mt-3 text-sm text-black opacity-75 italic">
              {result.encouragement}
            </p>
          )}
          {!isAcceptable && result.misconception && (
            <p className="mt-3 text-xs text-black opacity-60 font-mono bg-black/10 rounded px-2 py-1 inline-block">
              Hint: {result.misconception}
            </p>
          )}
        </div>

        {/* Override notice */}
        {result.overrideApplied && (
          <p className="mb-4 text-xs text-black opacity-50">
            (Teacher override applied)
          </p>
        )}

        {/* Action buttons */}
        <div className="flex flex-col sm:flex-row gap-3 justify-center">
          {isAcceptable ? (
            <>
              <button
                onClick={onContinue}
                className="px-8 py-3 bg-black text-white font-semibold rounded-xl text-base hover:bg-gray-900 transition-colors focus:outline-none focus:ring-4 focus:ring-black/30"
              >
                {hasNextExercise ? 'Next Exercise →' : 'Back to Exercise List'}
              </button>
              <button
                onClick={onBackToList}
                className="px-6 py-3 bg-black/10 text-black font-medium rounded-xl text-base hover:bg-black/20 transition-colors focus:outline-none focus:ring-4 focus:ring-black/20"
              >
                Back to List
              </button>
            </>
          ) : (
            <>
              <button
                onClick={onTryAgain}
                className="px-8 py-3 bg-black text-white font-semibold rounded-xl text-base hover:bg-gray-900 transition-colors focus:outline-none focus:ring-4 focus:ring-black/30"
              >
                Try Again
              </button>
              <button
                onClick={onContinue}
                className="px-6 py-3 bg-black/10 text-black font-medium rounded-xl text-base hover:bg-black/20 transition-colors focus:outline-none focus:ring-4 focus:ring-black/20"
              >
                Back to List
              </button>
            </>
          )}
        </div>

        {/* Exercise title reminder */}
        <p className="mt-8 text-sm text-black opacity-40">
          Exercise: {exerciseTitle}
        </p>
      </div>
    </div>
  );
}
