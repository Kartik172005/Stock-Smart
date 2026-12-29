import { useCallback, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import {
  ArrowLeft,
  ArrowRight,
  Award,
  CheckCircle2,
  Flag,
  ListChecks,
  RotateCcw,
  Trophy,
  XCircle,
} from 'lucide-react';
import { useAsync, useDocumentTitle } from '../hooks';
import { learningApi } from '../services/endpoints';
import { Panel, SectionHeader } from '../components/ui/Panel';
import Button from '../components/ui/Button';
import { Badge } from '../components/ui/Badge';
import { ErrorState, PageLoader, Spinner } from '../components/ui/States';
import { cn } from '../utils/format';

export default function Quiz() {
  const { slug } = useParams();
  const navigate = useNavigate();

  const load = useCallback(() => learningApi.quiz(slug), [slug]);
  const { data, loading, error, reload } = useAsync(load, [slug]);

  const [started, setStarted] = useState(false);
  const [index, setIndex] = useState(0);
  const [answers, setAnswers] = useState([]);
  const [result, setResult] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  useDocumentTitle(data ? data.quiz.title : 'Quiz');

  if (loading && !data) return <PageLoader label="Loading quiz…" />;
  if (error && !data) {
    return (
      <div className="space-y-4">
        <Button variant="secondary" size="sm" onClick={() => navigate('/learning')}>
          <ArrowLeft size={14} /> Back to learning
        </Button>
        <ErrorState error={error} onRetry={reload} title="Could not load this quiz" />
      </div>
    );
  }

  const { quiz, attempts, bestScore } = data;
  const questions = quiz.questions;
  const total = questions.length;
  const current = questions[index];
  const answeredCount = answers.filter((a) => a !== null && a !== undefined).length;

  function choose(optionIndex) {
    setAnswers((prev) => {
      const next = [...prev];
      next[index] = optionIndex;
      return next;
    });
  }

  async function submitQuiz() {
    if (answers.some((a) => a === null || a === undefined)) {
      toast.error('Answer every question before submitting.');
      return;
    }
    setSubmitting(true);
    try {
      const res = await learningApi.submit(quiz.slug, answers);
      setResult(res);
      if (res.badgesAwarded?.length) {
        res.badgesAwarded.forEach((badge) => toast.success(`Badge unlocked: ${badge.title} 🏆`));
      }
      toast.success(res.passed ? 'Quiz passed! 🎉' : 'Quiz submitted — review your answers below.');
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  function restart() {
    setAnswers(Array(total).fill(null));
    setIndex(0);
    setResult(null);
    setStarted(false);
  }

  /* ----------------------------- Result view ----------------------------- */
  if (result) {
    return (
      <div className="mx-auto max-w-3xl space-y-5">
        <Panel className="text-center">
          <span
            className={cn(
              'mx-auto grid h-16 w-16 place-items-center rounded-full',
              result.passed ? 'bg-up-soft text-up' : 'bg-down-soft text-down'
            )}
          >
            {result.passed ? <Trophy size={30} /> : <XCircle size={30} />}
          </span>

          <h1 className="mt-4 text-2xl font-extrabold text-ink">{quiz.title}</h1>
          <p className="mt-1 text-sm text-muted">
            {result.passed ? 'Excellent work — you passed this quiz.' : 'Keep practising — you can retake this quiz any time.'}
          </p>

          <div className="mt-5 grid grid-cols-3 gap-3">
            <div className="rounded-lg border border-line bg-base p-3">
              <p className="text-2xl font-extrabold text-ink tabular">{result.score}%</p>
              <p className="text-[11px] uppercase tracking-wide text-muted">Score</p>
            </div>
            <div className="rounded-lg border border-line bg-base p-3">
              <p className="text-2xl font-extrabold text-ink tabular">
                {result.correct}/{result.total}
              </p>
              <p className="text-[11px] uppercase tracking-wide text-muted">Correct</p>
            </div>
            <div className="rounded-lg border border-line bg-base p-3">
              <p className="text-2xl font-extrabold text-ink tabular">{result.passScore}%</p>
              <p className="text-[11px] uppercase tracking-wide text-muted">Pass mark</p>
            </div>
          </div>

          <div className="mt-4 flex flex-wrap justify-center gap-2">
            <Badge tone={result.passed ? 'up' : 'warning'}>
              {result.passed ? 'Passed' : 'Not passed yet'}
            </Badge>
            <Badge tone="brand">Best score: {result.bestScore}%</Badge>
            {result.badges?.length > 0 && (
              <Badge tone="warning" icon={Award}>
                {result.badges.length} badge{result.badges.length === 1 ? '' : 's'} earned
              </Badge>
            )}
          </div>

          <div className="mt-5 flex flex-wrap justify-center gap-2">
            <Button variant="secondary" onClick={restart}>
              <RotateCcw size={15} /> Retake quiz
            </Button>
            <Button onClick={() => navigate('/learning')}>
              <ListChecks size={15} /> Back to learning
            </Button>
          </div>
        </Panel>

        {/* Answer review */}
        <Panel>
          <SectionHeader title="Answer review" subtitle="Why each answer is correct" />
          <ol className="space-y-4">
            {result.results.map((item, i) => (
              <li key={item.index} className="rounded-lg border border-line bg-base p-4">
                <div className="flex items-start gap-3">
                  <span
                    className={cn(
                      'mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-full text-[11px] font-bold',
                      item.isCorrect ? 'bg-up text-white' : 'bg-down text-white'
                    )}
                  >
                    {i + 1}
                  </span>
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-ink">{item.question}</p>

                    <p className="mt-2 text-xs">
                      <span className="text-muted">Your answer: </span>
                      <span
                        className={cn(
                          'font-semibold',
                          item.isCorrect ? 'text-up' : 'text-down'
                        )}
                      >
                        {item.yourAnswer === null || item.yourAnswer === undefined
                          ? 'Not answered'
                          : item.options[item.yourAnswer]}
                      </span>
                    </p>

                    {!item.isCorrect && (
                      <p className="mt-1 text-xs">
                        <span className="text-muted">Correct answer: </span>
                        <span className="font-semibold text-up">
                          {item.options[item.correctAnswer]}
                        </span>
                      </p>
                    )}

                    {item.explanation && (
                      <p className="mt-2 rounded-md bg-brand/8 p-2.5 text-xs leading-relaxed text-muted">
                        {item.explanation}
                      </p>
                    )}
                  </div>
                </div>
              </li>
            ))}
          </ol>
        </Panel>
      </div>
    );
  }

  /* ----------------------------- Intro view ----------------------------- */
  if (!started) {
    return (
      <div className="mx-auto max-w-2xl space-y-5">
        <Button variant="secondary" size="sm" onClick={() => navigate('/learning')}>
          <ArrowLeft size={14} /> Back to learning
        </Button>

        <Panel>
          <SectionHeader
            title={quiz.title}
            subtitle={quiz.description}
            action={<Badge tone="brand">{total} questions</Badge>}
          />

          <div className="grid grid-cols-3 gap-3">
            <div className="rounded-lg border border-line bg-base p-3 text-center">
              <p className="text-xl font-extrabold text-ink tabular">{total}</p>
              <p className="text-[11px] uppercase tracking-wide text-muted">Questions</p>
            </div>
            <div className="rounded-lg border border-line bg-base p-3 text-center">
              <p className="text-xl font-extrabold text-ink tabular">{quiz.passScore}%</p>
              <p className="text-[11px] uppercase tracking-wide text-muted">Pass mark</p>
            </div>
            <div className="rounded-lg border border-line bg-base p-3 text-center">
              <p className="text-xl font-extrabold text-ink tabular">
                {bestScore === null ? '—' : `${bestScore}%`}
              </p>
              <p className="text-[11px] uppercase tracking-wide text-muted">Your best</p>
            </div>
          </div>

          <div className="mt-4 rounded-lg border border-line bg-base p-3.5 text-xs leading-relaxed text-muted">
            Answers are graded on the server — explanations are revealed only after you submit.
            {attempts > 0 && ` You have attempted this quiz ${attempts} time${attempts === 1 ? '' : 's'}.`}
          </div>

          <div className="mt-5 flex flex-wrap gap-2">
            <Button
              onClick={() => {
                setAnswers(Array(total).fill(null));
                setIndex(0);
                setStarted(true);
              }}
            >
              <Flag size={15} /> {attempts > 0 ? 'Attempt again' : 'Start quiz'}
            </Button>
            <Button variant="secondary" onClick={() => navigate('/learning')}>
              Not now
            </Button>
          </div>
        </Panel>
      </div>
    );
  }

  /* --------------------------- Question view --------------------------- */
  const progress = ((index + 1) / total) * 100;
  const selected = answers[index];

  return (
    <div className="mx-auto max-w-2xl space-y-5">
      {/* Progress */}
      <div>
        <div className="flex items-center justify-between text-xs text-muted">
          <span className="font-semibold">
            Question {index + 1} of {total}
          </span>
          <span className="tabular">{answeredCount}/{total} answered</span>
        </div>
        <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-line">
          <div
            className="h-full rounded-full bg-brand transition-all duration-300"
            style={{ width: `${progress}%` }}
          />
        </div>
      </div>

      <Panel>
        <h2 className="text-base font-bold leading-relaxed text-ink sm:text-lg">{current.question}</h2>

        <div className="mt-4 space-y-2.5">
          {current.options.map((option, optionIndex) => {
            const isSelected = selected === optionIndex;
            return (
              <button
                key={optionIndex}
                type="button"
                onClick={() => choose(optionIndex)}
                className={cn(
                  'flex w-full items-start gap-3 rounded-lg border p-3.5 text-left text-sm transition-all',
                  isSelected
                    ? 'border-brand bg-brand/10 text-ink shadow-sm'
                    : 'border-line bg-base text-muted hover:border-brand/40 hover:text-ink'
                )}
              >
                <span
                  className={cn(
                    'grid h-6 w-6 shrink-0 place-items-center rounded-full text-[11px] font-bold',
                    isSelected ? 'bg-brand text-white' : 'bg-line/70 text-muted'
                  )}
                >
                  {String.fromCharCode(65 + optionIndex)}
                </span>
                <span className="font-medium">{option}</span>
              </button>
            );
          })}
        </div>
      </Panel>

      <div className="flex items-center justify-between gap-3">
        <Button
          variant="secondary"
          onClick={() => setIndex((i) => Math.max(0, i - 1))}
          disabled={index === 0}
        >
          <ArrowLeft size={15} /> Previous
        </Button>

        {index < total - 1 ? (
          <Button onClick={() => setIndex((i) => Math.min(total - 1, i + 1))} disabled={selected === undefined || selected === null}>
            Next <ArrowRight size={15} />
          </Button>
        ) : (
          <Button onClick={submitQuiz} loading={submitting}>
            {submitting ? (
              <Spinner size={15} />
            ) : (
              <>
                <CheckCircle2 size={15} /> Submit answers
              </>
            )}
          </Button>
        )}
      </div>

      <div className="flex flex-wrap gap-1.5">
        {questions.map((question, i) => (
          <button
            key={question.id || i}
            type="button"
            onClick={() => setIndex(i)}
            aria-label={`Go to question ${i + 1}`}
            className={cn(
              'h-7 w-7 rounded-md text-[11px] font-bold transition-colors',
              i === index
                ? 'bg-brand text-white'
                : answers[i] !== null && answers[i] !== undefined
                  ? 'bg-up-soft text-up'
                  : 'bg-line/70 text-muted hover:text-ink'
            )}
          >
            {i + 1}
          </button>
        ))}
      </div>

      <Link
        to="/learning"
        className="block text-center text-xs font-semibold text-muted hover:text-brand"
      >
        Leave quiz (answers will be discarded)
      </Link>
    </div>
  );
}
