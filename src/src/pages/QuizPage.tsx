import { Link, Navigate, useParams } from 'react-router-dom';
import { sp, subjectById } from '../content';
import { Quiz } from '../engine/Quiz';
import { saveQuiz } from '../engine/storage';

export function QuizPage() {
  const { subject: sid = '', chapter: id } = useParams();
  const subject = subjectById(sid);
  const chapters = subject?.chapters ?? [];
  const idx = chapters.findIndex((c) => c.id === id);
  if (!subject || idx < 0) return <Navigate to={subject ? sp(subject.id) : '/'} replace />;
  const c = chapters[idx];
  const next = chapters.slice(idx + 1).find((x) => x.lessons.length);
  return (
    <div className="page">
      <div className="page-head">
        <div className="crumb">
          {subject.icon} {subject.short} · {String(c.num).padStart(2, '0')}. {c.title} / Chapter quiz
        </div>
        <h1>Test yourself: {c.title}</h1>
        <p>Answer each question to see an instant explanation. Your best score is saved in this browser.</p>
      </div>
      <Quiz
        key={c.id}
        title={`Chapter ${c.num} quiz`}
        questions={c.quiz}
        onFinish={(s) => saveQuiz(c.id, s)}
        footer={
          next ? (
            <Link className="btn primary" to={sp(subject.id, `lesson/${next.lessons[0].id}/1`)}>
              Start chapter {next.num}: {next.title} →
            </Link>
          ) : (
            <Link className="btn primary" to={sp(subject.id, 'practice')}>
              Go to Practice →
            </Link>
          )
        }
      />
    </div>
  );
}
