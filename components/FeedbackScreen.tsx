import type { ClaudeEvalResponse } from '../lib/types';

interface FeedbackScreenProps {
  result: ClaudeEvalResponse;
  exerciseTitle: string;
  hasNextExercise: boolean;
  onTryAgain: () => void;
  onContinue: () => void;
  onBackToList: () => void;
}

// Inline feedback panel — shown in the left sidebar after submission.
// Audio and confetti are fired by the parent (exercise page) via useEffect.
export default function FeedbackScreen({
  result,
  hasNextExercise,
  onTryAgain,
  onContinue,
  onBackToList,
}: FeedbackScreenProps) {
  const isAcceptable = result.status === 'acceptable';

  return (
    <div
      className="rounded-xl p-5 flex flex-col gap-4"
      style={{ backgroundColor: isAcceptable ? '#00C853' : '#FFD600' }}
    >
      {/* Status icon + heading */}
      <div className="text-center">
        <div className="text-5xl mb-2" aria-hidden="true">
          {isAcceptable ? '✓' : '◑'}
        </div>
        <h2 className="text-2xl font-bold text-black leading-tight">
          {isAcceptable ? 'Acceptable!' : 'Not yet —'}
        </h2>
        <p className="mt-1 text-sm font-semibold text-black opacity-80">
          {isAcceptable ? 'Nice work.' : "Here's a hint:"}
        </p>
      </div>

      {/* Claude feedback */}
      <div className="rounded-lg p-4 bg-black/10">
        <p className="text-sm text-black font-medium leading-relaxed">
          {result.feedback}
        </p>
        {result.encouragement && (
          <p className="mt-2 text-xs text-black opacity-75 italic">
            {result.encouragement}
          </p>
        )}
        {!isAcceptable && result.misconception && (
          <p className="mt-2 text-xs font-mono bg-black/10 rounded px-2 py-1 inline-block text-black opacity-60">
            Hint: {result.misconception}
          </p>
        )}
      </div>

      {/* Teacher override notice */}
      {result.overrideApplied && (
        <p className="text-xs text-center text-black opacity-50">
          (Teacher override applied)
        </p>
      )}

      {/* Action buttons */}
      <div className="flex flex-col gap-2">
        {isAcceptable ? (
          <>
            <button
              onClick={onContinue}
              className="w-full py-2.5 px-4 bg-black text-white font-semibold rounded-lg text-sm hover:bg-gray-900 transition-colors focus:outline-none focus:ring-2 focus:ring-black/30"
            >
              {hasNextExercise ? 'Next Exercise →' : 'Back to Exercise List'}
            </button>
            <button
              onClick={onBackToList}
              className="w-full py-2 px-4 bg-black/10 text-black font-medium rounded-lg text-sm hover:bg-black/20 transition-colors focus:outline-none focus:ring-2 focus:ring-black/20"
            >
              Back to List
            </button>
          </>
        ) : (
          <>
            <button
              onClick={onTryAgain}
              className="w-full py-2.5 px-4 bg-black text-white font-semibold rounded-lg text-sm hover:bg-gray-900 transition-colors focus:outline-none focus:ring-2 focus:ring-black/30"
            >
              Try Again
            </button>
            <button
              onClick={onBackToList}
              className="w-full py-2 px-4 bg-black/10 text-black font-medium rounded-lg text-sm hover:bg-black/20 transition-colors focus:outline-none focus:ring-2 focus:ring-black/20"
            >
              Back to List
            </button>
          </>
        )}
      </div>
    </div>
  );
}
