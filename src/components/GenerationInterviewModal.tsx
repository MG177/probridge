'use client';

import {
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
  type ChangeEvent,
} from 'react';
import type {
  ExperienceDraftContext,
  InterviewProfileContext,
  InterviewQAPair,
  InterviewType,
} from '@/lib/interview';
import { getInitialQuestions } from '@/lib/interview';

type GenerationInterviewModalProps = {
  open: boolean;
  onClose: () => void;
  type: InterviewType;
  profileContext: InterviewProfileContext;
  experienceDraft?: ExperienceDraftContext | null;
  onComplete: (qa: InterviewQAPair[]) => void;
};

const TITLES: Record<InterviewType, { title: string; subtitle: string }> = {
  bio: {
    title: 'Quick questions for your bio',
    subtitle: 'Short answers help the AI sound like you—not generic.',
  },
  experience: {
    title: 'Quick questions for this role',
    subtitle: 'We will use your answers only for this description.',
  },
  post: {
    title: 'Quick questions for your post',
    subtitle: 'Sharpen the angle before we polish your draft.',
  },
};

function emptyAnswers(n: number): string[] {
  return Array.from({ length: n }, () => '');
}

export default function GenerationInterviewModal({
  open,
  onClose,
  type,
  profileContext,
  experienceDraft,
  onComplete,
}: GenerationInterviewModalProps) {
  const titleId = useId();
  const baseId = useId();
  const closeRef = useRef<HTMLButtonElement>(null);

  const [displayRound, setDisplayRound] = useState(1);
  const [accumulated, setAccumulated] = useState<InterviewQAPair[]>([]);
  const [currentQuestions, setCurrentQuestions] = useState<string[]>(() =>
    getInitialQuestions(type),
  );
  const [answers, setAnswers] = useState<string[]>(() =>
    emptyAnswers(getInitialQuestions(type).length),
  );
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const resetState = useCallback(() => {
    const initial = getInitialQuestions(type);
    setDisplayRound(1);
    setAccumulated([]);
    setCurrentQuestions(initial);
    setAnswers(emptyAnswers(initial.length));
    setLoading(false);
    setError(null);
  }, [type]);

  useEffect(() => {
    if (!open) return;
    resetState();
  }, [open, type, resetState]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !loading) onClose();
    };
    document.addEventListener('keydown', onKey);
    closeRef.current?.focus();
    return () => document.removeEventListener('keydown', onKey);
  }, [open, loading, onClose]);

  if (!open) return null;

  const labels = TITLES[type];

  const updateAnswer = (index: number, value: string) => {
    setAnswers((prev) => {
      const next = [...prev];
      next[index] = value;
      return next;
    });
  };

  const buildRoundPairs = (): InterviewQAPair[] => {
    return currentQuestions.map((question, i) => ({
      question,
      answer: (answers[i] ?? '').trim(),
    }));
  };

  const finish = (qa: InterviewQAPair[]) => {
    onComplete(qa);
    onClose();
  };

  const handleSkip = () => {
    if (loading) return;
    const roundPairs = buildRoundPairs().filter(
      (p) => p.answer.length > 0 || p.question.length > 0,
    );
    const merged = [...accumulated];
    for (const p of roundPairs) {
      if (p.answer.length > 0) merged.push(p);
    }
    finish(merged);
  };

  const handleContinue = async () => {
    if (loading) return;
    setError(null);
    const roundPairs = buildRoundPairs();
    const hasAny = roundPairs.some((p) => p.answer.length > 0);
    if (!hasAny) {
      setError('Add at least one answer, or use Skip & Generate.');
      return;
    }

    const fullQA = [...accumulated, ...roundPairs];

    if (displayRound >= 3) {
      finish(fullQA);
      return;
    }

    setLoading(true);
    try {
      const res = await fetch('/api/interview/evaluate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({
          type,
          round: displayRound,
          questionsAndAnswers: fullQA,
          profileContext,
          experienceDraft:
            type === 'experience' ? (experienceDraft ?? undefined) : undefined,
        }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        sufficient?: boolean;
        followUpQuestions?: string[];
        error?: string;
      };
      if (!res.ok) {
        setError(data.error || 'Could not analyze answers.');
        return;
      }
      const sufficient = data.sufficient === true;
      const followUps = Array.isArray(data.followUpQuestions)
        ? data.followUpQuestions.filter(
            (q): q is string => typeof q === 'string' && q.trim().length > 0,
          )
        : [];

      if (sufficient) {
        finish(fullQA);
        return;
      }

      setAccumulated(fullQA);
      const nextQs =
        followUps.length > 0
          ? followUps.slice(0, 3)
          : [
              'What is one more concrete detail—tool, outcome, or example—you can share?',
            ];
      setDisplayRound((r) => r + 1);
      setCurrentQuestions(nextQs);
      setAnswers(emptyAnswers(nextQs.length));
    } catch {
      setError('Network error. Try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-60 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/50 backdrop-blur-sm"
      role="presentation"
      onClick={() => !loading && onClose()}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-busy={loading}
        className="bg-surface-container-lowest rounded-t-3xl sm:rounded-3xl shadow-2xl w-full max-w-2xl max-h-[min(90dvh,calc(100dvh-env(safe-area-inset-bottom)))] flex flex-col min-h-0 border border-outline-variant/20 sm:max-h-[90dvh] overflow-hidden isolate"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="shrink-0 bg-surface-container-lowest z-10 px-4 sm:px-8 py-4 sm:py-6 border-b border-outline-variant/10 flex items-center justify-between gap-4">
          <div className="min-w-0">
            <p className="text-xs font-bold text-primary uppercase tracking-wider">
              Step {displayRound} of 3
            </p>
            <h2
              id={titleId}
              className="font-headline text-xl sm:text-2xl font-extrabold text-on-surface mt-1"
            >
              {labels.title}
            </h2>
            <p className="text-on-surface-variant text-sm mt-1">
              {labels.subtitle}
            </p>
            <div
              className="mt-3 h-1.5 rounded-full bg-outline-variant/20 overflow-hidden"
              aria-hidden
            >
              <div
                className="h-full bg-primary transition-[width] duration-300"
                style={{ width: `${(displayRound / 3) * 100}%` }}
              />
            </div>
          </div>
          <button
            ref={closeRef}
            type="button"
            disabled={loading}
            onClick={onClose}
            className="p-2 min-h-[44px] min-w-[44px] shrink-0 rounded-full hover:bg-surface-container transition-colors text-on-surface-variant inline-flex items-center justify-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-surface-container-lowest disabled:opacity-50"
            aria-label="Close dialog"
          >
            <span className="material-symbols-outlined">close</span>
          </button>
        </div>

        <div className="flex-1 overflow-y-auto min-h-0 overscroll-contain px-4 sm:px-8 py-6 sm:py-8 pb-[max(1.5rem,env(safe-area-inset-bottom))] space-y-6">
          <div aria-live="polite" className="sr-only">
            {loading ? 'Analyzing your answers.' : ''}
          </div>

          {currentQuestions.map((question, index) => (
            <div key={`${displayRound}-${index}`} className="space-y-2">
              <label
                htmlFor={`${baseId}-q-${index}`}
                className="block text-sm font-bold text-on-surface"
              >
                {question}
              </label>
              <textarea
                id={`${baseId}-q-${index}`}
                value={answers[index] ?? ''}
                onChange={(e: ChangeEvent<HTMLTextAreaElement>) =>
                  updateAnswer(index, e.target.value)
                }
                rows={4}
                disabled={loading}
                className="w-full bg-surface-container-low border border-outline-variant/30 rounded-xl focus:border-primary focus:ring-1 focus:ring-primary px-4 py-3 text-on-surface outline-none transition-all resize-y min-h-[100px] disabled:opacity-60"
                placeholder="Write freely — specifics help."
              />
            </div>
          ))}

          {error && (
            <p className="text-error text-sm" role="alert">
              {error}
            </p>
          )}
        </div>

        <div className="shrink-0 border-t border-outline-variant/10 px-4 sm:px-8 py-4 flex flex-col-reverse sm:flex-row gap-3 sm:justify-end bg-surface-container-lowest">
          <button
            type="button"
            disabled={loading}
            onClick={handleSkip}
            className="min-h-[44px] px-5 rounded-xl border border-outline-variant/40 font-bold text-sm text-on-surface hover:bg-surface-container transition-colors disabled:opacity-50"
          >
            Skip &amp; Generate
          </button>
          <button
            type="button"
            disabled={loading}
            onClick={() => void handleContinue()}
            className="min-h-[44px] px-6 rounded-xl ai-gradient font-headline font-bold text-sm text-white shadow-md flex items-center justify-center gap-2 disabled:opacity-70"
          >
            {loading ? (
              <>
                <span
                  className="material-symbols-outlined text-lg animate-spin motion-reduce:animate-none"
                  aria-hidden
                >
                  progress_activity
                </span>
                Analyzing…
              </>
            ) : displayRound >= 3 ? (
              'Generate'
            ) : (
              'Continue'
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
