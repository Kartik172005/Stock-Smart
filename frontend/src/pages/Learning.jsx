import { useCallback, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Award,
  BookOpen,
  CheckCircle2,
  Flame,
  GraduationCap,
  HelpCircle,
  Lock,
  PlayCircle,
  RefreshCw,
} from 'lucide-react';
import { useAsync, useDocumentTitle } from '../hooks';
import { learningApi } from '../services/endpoints';
import { Panel, SectionHeader } from '../components/ui/Panel';
import Button from '../components/ui/Button';
import Tabs from '../components/ui/Tabs';
import { Badge } from '../components/ui/Badge';
import { CardSkeleton, EmptyState, ErrorState } from '../components/ui/States';

const TABS = [
  { value: 'lessons', label: 'Lessons' },
  { value: 'quizzes', label: 'Quizzes' },
  { value: 'badges', label: 'Badges' },
];

export default function Learning() {
  useDocumentTitle('Learning Center');
  const navigate = useNavigate();
  const [tab, setTab] = useState('lessons');

  const load = useCallback(
    () => Promise.all([learningApi.lessons(), learningApi.quizzes()]),
    []
  );
  const { data, loading, error, reload } = useAsync(load, []);

  if (loading && !data) return <CardSkeleton count={6} />;
  if (error && !data) {
    return <ErrorState error={error} onRetry={reload} title="Could not load the learning center" />;
  }

  const [lessonData, quizData] = data;
  const progress = lessonData.progress;
  const badges = quizData.progress.badges || [];
  const lessons = lessonData.lessons;
  const quizzes = quizData.quizzes;

  return (
    <div className="space-y-5">
      {/* Progress header */}
      <div className="grid gap-4 lg:grid-cols-3">
        <Panel className="lg:col-span-2">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <h2 className="text-base font-bold text-ink sm:text-lg">Your learning progress</h2>
              <p className="mt-0.5 text-sm text-muted">
                {progress.completedCount} of {progress.totalCount} lessons completed ·{' '}
                {quizzes.filter((q) => q.passed).length} of {quizzes.length} quizzes passed
              </p>
            </div>
            <div className="flex items-center gap-2">
              <Badge tone="warning" icon={Flame}>
                {progress.streak} day streak
              </Badge>
              <Button variant="ghost" size="sm" onClick={() => reload(true)} title="Refresh">
                <RefreshCw size={14} />
              </Button>
            </div>
          </div>

          <div className="mt-4">
            <div className="mb-1.5 flex items-center justify-between text-xs">
              <span className="font-semibold text-muted">Overall completion</span>
              <span className="font-bold text-ink tabular">{progress.percent}%</span>
            </div>
            <div className="h-2.5 w-full overflow-hidden rounded-full bg-line">
              <div
                className="h-full rounded-full bg-brand transition-all duration-700"
                style={{ width: `${progress.percent}%` }}
              />
            </div>
          </div>

          <div className="mt-4 flex flex-wrap gap-2">
            {badges.length === 0 ? (
              <span className="text-xs text-muted">
                Complete lessons and pass quizzes to earn your first badge.
              </span>
            ) : (
              badges.map((badge) => (
                <span
                  key={badge.key}
                  className="chip bg-warning/15 text-warning"
                  title={badge.description}
                >
                  <Award size={12} /> {badge.title}
                </span>
              ))
            )}
          </div>
        </Panel>

        <Panel className="flex flex-col items-center justify-center text-center">
          <span className="rounded-full bg-brand/12 p-4 text-brand">
            <GraduationCap size={30} aria-hidden="true" />
          </span>
          <p className="mt-3 text-sm font-semibold text-ink">SDG 4 · Quality Education</p>
          <p className="mt-1 text-xs leading-relaxed text-muted">
            Financial literacy for everyone, practised with zero financial risk.
          </p>
        </Panel>
      </div>

      <Panel>
        <SectionHeader
          title="Curriculum"
          subtitle="10 beginner lessons + MCQ quizzes with instant scoring"
          action={<Tabs value={tab} onChange={setTab} options={TABS} />}
        />

        {tab === 'lessons' && (
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {lessons.map((lesson, index) => (
              <Link
                key={lesson.slug}
                to={`/learning/${lesson.slug}`}
                className="panel panel-hover group flex flex-col p-4"
              >
                <div className="flex items-start justify-between gap-3">
                  <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-brand/12 text-xs font-bold text-brand">
                    {String(index + 1).padStart(2, '0')}
                  </span>
                  {lesson.completed ? (
                    <span className="chip bg-up-soft text-up">
                      <CheckCircle2 size={12} /> Completed
                    </span>
                  ) : (
                    <span className="chip bg-line/70 text-muted">
                      <PlayCircle size={12} /> {lesson.readingMinutes} min
                    </span>
                  )}
                </div>

                <h3 className="mt-3 text-sm font-bold text-ink group-hover:text-brand">
                  {lesson.title}
                </h3>
                <p className="mt-1.5 flex-1 text-xs leading-relaxed text-muted">{lesson.summary}</p>

                <div className="mt-3 flex items-center justify-between border-t border-line pt-3 text-[11px] text-muted">
                  <span className="font-semibold uppercase tracking-wide">{lesson.category}</span>
                  <span>{lesson.sections} sections</span>
                </div>
              </Link>
            ))}
          </div>
        )}

        {tab === 'quizzes' &&
          (quizzes.length === 0 ? (
            <EmptyState icon={HelpCircle} title="No quizzes yet" description="Check back soon." />
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {quizzes.map((quiz) => (
                <div key={quiz.slug} className="panel flex flex-col p-4">
                  <div className="flex items-start justify-between gap-3">
                    <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-warning/12 text-warning">
                      <HelpCircle size={17} aria-hidden="true" />
                    </span>
                    <Badge tone={quiz.passed ? 'up' : quiz.bestScore !== null ? 'warning' : 'neutral'}>
                      {quiz.passed ? 'Passed' : quiz.bestScore !== null ? `${quiz.bestScore}%` : 'Not attempted'}
                    </Badge>
                  </div>

                  <h3 className="mt-3 text-sm font-bold text-ink">{quiz.title}</h3>
                  <p className="mt-1.5 flex-1 text-xs leading-relaxed text-muted">
                    {quiz.description}
                  </p>

                  <div className="mt-3 flex items-center justify-between border-t border-line pt-3">
                    <span className="text-[11px] text-muted">
                      {quiz.questionCount} questions · pass at {quiz.passScore}%
                    </span>
                    <Button
                      size="sm"
                      variant={quiz.passed ? 'secondary' : 'primary'}
                      onClick={() => navigate(`/learning/quiz/${quiz.slug}`)}
                    >
                      {quiz.attempts > 0 ? 'Retake' : 'Start'}
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          ))}

        {tab === 'badges' && (
          <>
            {badges.length === 0 ? (
              <EmptyState
                icon={Award}
                title="No badges yet"
                description="Finish your first lesson or pass a quiz to unlock an achievement badge."
                action={
                  <Button size="sm" onClick={() => setTab('lessons')}>
                    <BookOpen size={14} /> Start a lesson
                  </Button>
                }
              />
            ) : (
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {badges.map((badge) => (
                  <div
                    key={badge.key}
                    className="rounded-xl border border-warning/30 bg-warning/8 p-4 text-center"
                  >
                    <span className="mx-auto grid h-12 w-12 place-items-center rounded-full bg-warning/20 text-warning">
                      <Award size={22} aria-hidden="true" />
                    </span>
                    <p className="mt-2.5 text-sm font-bold text-ink">{badge.title}</p>
                    <p className="mt-1 text-xs text-muted">{badge.description}</p>
                  </div>
                ))}

                <div className="rounded-xl border border-dashed border-line p-4 text-center">
                  <span className="mx-auto grid h-12 w-12 place-items-center rounded-full bg-line/70 text-muted">
                    <Lock size={20} aria-hidden="true" />
                  </span>
                  <p className="mt-2.5 text-sm font-bold text-ink">Keep learning</p>
                  <p className="mt-1 text-xs text-muted">
                    More badges unlock as you complete lessons and raise your quiz scores.
                  </p>
                </div>
              </div>
            )}
          </>
        )}
      </Panel>

      <p className="text-center text-xs text-muted">
        Progress, scores and badges are stored per account and calculated by the server.{' '}
        <Link to="/leaderboard" className="font-semibold text-brand hover:underline">
          See how you rank →
        </Link>
      </p>
    </div>
  );
}
