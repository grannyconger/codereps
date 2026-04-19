import type { Exercise } from '../lib/types';

export type ExerciseStatus = 'locked' | 'unlocked' | 'completed';

interface ExerciseCardProps {
  exercise: Exercise;
  status: ExerciseStatus;
  attemptCount: number;
  onClick: () => void;
}

export default function ExerciseCard({
  exercise,
  status,
  attemptCount,
  onClick,
}: ExerciseCardProps) {
  const isClickable = status !== 'locked';

  return (
    <button
      onClick={isClickable ? onClick : undefined}
      disabled={!isClickable}
      aria-disabled={!isClickable}
      className={[
        'w-full text-left rounded-xl border p-5 transition-all duration-150',
        status === 'completed'
          ? 'border-green-300 bg-green-50 hover:bg-green-100 cursor-pointer'
          : status === 'unlocked'
          ? 'border-gray-200 bg-white hover:border-blue-300 hover:shadow-sm cursor-pointer'
          : 'border-gray-100 bg-gray-50 cursor-not-allowed opacity-60',
      ].join(' ')}
    >
      <div className="flex items-start gap-4">
        {/* Order number / status icon */}
        <div
          className={[
            'flex-shrink-0 w-10 h-10 rounded-full flex items-center justify-center text-sm font-semibold',
            status === 'completed'
              ? 'bg-green-500 text-white'
              : status === 'unlocked'
              ? 'bg-blue-100 text-blue-700'
              : 'bg-gray-200 text-gray-400',
          ].join(' ')}
        >
          {status === 'completed' ? (
            <svg
              xmlns="http://www.w3.org/2000/svg"
              className="h-5 w-5"
              viewBox="0 0 20 20"
              fill="currentColor"
              aria-hidden="true"
            >
              <path
                fillRule="evenodd"
                d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z"
                clipRule="evenodd"
              />
            </svg>
          ) : status === 'locked' ? (
            <svg
              xmlns="http://www.w3.org/2000/svg"
              className="h-4 w-4"
              viewBox="0 0 20 20"
              fill="currentColor"
              aria-hidden="true"
            >
              <path
                fillRule="evenodd"
                d="M5 9V7a5 5 0 0110 0v2a2 2 0 012 2v5a2 2 0 01-2 2H5a2 2 0 01-2-2v-5a2 2 0 012-2zm8-2v2H7V7a3 3 0 016 0z"
                clipRule="evenodd"
              />
            </svg>
          ) : (
            <span>{exercise.order}</span>
          )}
        </div>

        {/* Content */}
        <div className="flex-1 min-w-0">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-base font-semibold text-gray-900 truncate">
              {exercise.title}
            </h2>
            <span
              className={[
                'flex-shrink-0 text-xs font-medium px-2 py-0.5 rounded-full',
                status === 'completed'
                  ? 'bg-green-100 text-green-700'
                  : status === 'unlocked'
                  ? 'bg-blue-100 text-blue-600'
                  : 'bg-gray-100 text-gray-400',
              ].join(' ')}
            >
              {status === 'completed'
                ? 'Done'
                : status === 'unlocked'
                ? 'Ready'
                : 'Locked'}
            </span>
          </div>

          <p className="mt-1 text-sm text-gray-500 line-clamp-2">
            Skill: <span className="capitalize">{exercise.skillTag}</span>
          </p>

          {attemptCount > 0 && (
            <p className="mt-1.5 text-xs text-gray-400">
              {attemptCount} attempt{attemptCount !== 1 ? 's' : ''}
            </p>
          )}
        </div>
      </div>
    </button>
  );
}
