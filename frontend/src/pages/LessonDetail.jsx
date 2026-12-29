import { useCallback, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Clock,
  ListChecks,
  Sparkles,
} from 'lucide-react';
import { useAsync, useDocumentTitle } from '../hooks';
import { learningApi } from '../services/endpoints';
import { Panel, SectionHeader } from '../components/ui/Panel';
import Button from '../components/ui/Button';
import { Badge } from '../components/ui/Badge';
import { ErrorState, PageLoader } from '../components/ui/States';

export default function LessonDetail() {
  const { slug } = useParams();
  const navigate = useNavigate();
  const [submitting, setSubmitting] = useState(false);

  const load = useCallback(
    () => Promise.all([learningApi.lesson(slug), learningApi.lessons()]),
    [slug]
  );
  const { data, loading, error, reload } = useAsync(load, [slug]);

  useDocumentTitle(data ? data[0].lesson.title : 'Lesson');

  if (loading && !data) return <PageLoader label="Loading lesson…" />;
  if (error && !data) {
    return (
      <div className="space-y-4">
        <Button variant="secondary" size="sm" onClick={() => navigate('/learning')}>
          <ArrowLeft size={14} /> Back to learning
        </Button>
        <ErrorState error={error} onRetry={reload} title="Could not load this lesson" />
      </div>
    );
  }

  const [{ lesson, completed }, lessonList] = data;
  const lessons = lessonList.lessons;
  const currentIndex = lessons.findIndex((item) => item.slug === lesson.slug);
  const previous = currentIndex > 0 ? lessons[currentIndex - 1] : null;
  const next = currentIndex >= 0 && currentIndex < lessons.length - 1 ? lessons[currentIndex + 1] : null;

  async function markCompleted() {
    setSubmitting(true);
    try {
      const result = await learningApi.completeLesson(lesson.slug);
      if (result.badgesAwarded?.length) {
        result.badgesAwarded.forEach((badge) =>
          toast.success(`Badge unlocked: ${badge.title} 🏆`)
        );
      } else {
        toast.success('Lesson marked as completed.');
      }
      reload(true);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="mx-auto max-w-4xl space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Button variant="secondary" size="sm" onClick={() => navigate('/learning')}>
          <ArrowLeft size={14} /> All lessons
        </Button>
        <div className="flex items-center gap-2">
          <Badge tone="brand">{lesson.category}</Badge>
          <Badge icon={Clock}>{lesson.readingMinutes} min read</Badge>
          {completed && (
            <Badge tone="up" icon={CheckCircle2}>
              Completed
            </Badge>
          )}
        </div>
      </div>

      <Panel>
        <p className="text-[11px] font-bold uppercase tracking-wider text-muted">
          Lesson {currentIndex + 1} of {lessons.length}
        </p>
        <h1 className="mt-1.5 text-2xl font-extrabold tracking-tight text-ink sm:text-3xl">
          {lesson.title}
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-muted">{lesson.summary}</p>

        {lesson.keyTakeaways?.length > 0 && (
          <div className="mt-5 rounded-xl border border-brand/25 bg-brand/8 p-4">
            <p className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-brand">
              <Sparkles size={13} /> Key takeaways
            </p>
            <ul className="mt-2 space-y-1.5">
              {lesson.keyTakeaways.map((item) => (
                <li key={item} className="flex items-start gap-2 text-sm text-ink">
                  <CheckCircle2
                    size={15}
                    className="mt-0.5 shrink-0 text-brand"
                    aria-hidden="true"
                  />
                  {item}
                </li>
              ))}
            </ul>
          </div>
        )}
      </Panel>

      {lesson.content.map((section, index) => (
        <Panel key={`${section.heading}-${index}`}>
          <SectionHeader title={section.heading} />
          <div className="space-y-3">
            {section.paragraphs.map((paragraph, pIndex) => (
              <p key={pIndex} className="text-sm leading-relaxed text-muted">
                {paragraph}
              </p>
            ))}

            {section.bullets?.length > 0 && (
              <ul className="space-y-2">
                {section.bullets.map((bullet) => (
                  <li key={bullet} className="flex items-start gap-2.5 text-sm text-ink">
                    <span
                      className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-brand"
                      aria-hidden="true"
                    />
                    {bullet}
                  </li>
                ))}
              </ul>
            )}

            {section.callout && (
              <div className="rounded-lg border border-warning/35 bg-warning/10 p-3.5 text-sm leading-relaxed text-ink">
                <span className="font-semibold">Remember: </span>
                {section.callout}
              </div>
            )}
          </div>
        </Panel>
      ))}

      {/* Complete */}
      <Panel className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-sm font-semibold text-ink">Finished reading?</p>
          <p className="text-xs text-muted">
            Mark this lesson complete to update your progress and unlock badges.
          </p>
        </div>
        <Button onClick={markCompleted} loading={submitting} disabled={completed}>
          {!completed && <CheckCircle2 size={16} />}
          {completed ? 'Completed' : 'Mark as completed'}
        </Button>
      </Panel>

      {/* Prev / next */}
      <div className="grid gap-3 sm:grid-cols-2">
        {previous ? (
          <Link
            to={`/learning/${previous.slug}`}
            className="panel panel-hover flex items-center gap-3 p-4"
          >
            <ArrowLeft size={16} className="text-muted" />
            <span>
              <span className="block text-[11px] uppercase tracking-wide text-muted">Previous</span>
              <span className="block text-sm font-semibold text-ink">{previous.title}</span>
            </span>
          </Link>
        ) : (
          <div className="hidden sm:block" />
        )}

        {next ? (
          <Link
            to={`/learning/${next.slug}`}
            className="panel panel-hover flex items-center justify-end gap-3 p-4 text-right"
          >
            <span>
              <span className="block text-[11px] uppercase tracking-wide text-muted">Next</span>
              <span className="block text-sm font-semibold text-ink">{next.title}</span>
            </span>
            <ArrowRight size={16} className="text-muted" />
          </Link>
        ) : (
          <Link
            to="/learning"
            className="panel panel-hover flex items-center justify-end gap-3 p-4 text-right"
          >
            <span>
              <span className="block text-[11px] uppercase tracking-wide text-muted">Done</span>
              <span className="block text-sm font-semibold text-ink">Back to the curriculum</span>
            </span>
            <ListChecks size={16} className="text-muted" />
          </Link>
        )}
      </div>

      <div className="flex justify-center">
        <Link
          to="/learning"
          className="flex items-center gap-2 text-xs font-semibold text-muted hover:text-brand"
        >
          <BookOpen size={13} /> Learning Center
        </Link>
      </div>
    </div>
  );
}
