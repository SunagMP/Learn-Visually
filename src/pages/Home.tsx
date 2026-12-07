import { Link, useParams } from 'react-router-dom';
import { lessonById, lessonsOf, sp, subjectById, subjects } from '../content';
import { useProgress, resetProgress, markChapter } from '../engine/storage';
import { Topology } from '../viz/Topology';
import { ClockProvider } from '../engine/clock';
import { heroVisuals } from './heroVisuals';

/** A subject's course map: hero, learning path and chapter cards. */
export function Home() {
  const { subject: sid = '' } = useParams();
  const subject = subjectById(sid) ?? subjects[0];
  const chapters = subject.chapters;
  const p = useProgress();
  const lessons = lessonsOf(subject.id);
  const doneCount = lessons.filter((r) => p.done[r.lesson.id]).length;
  const last = p.last ? lessonById(p.last.lesson) : undefined;
  const resume = last && last.subject.id === subject.id ? last : undefined;
  const firstUndone = lessons.find((r) => !p.done[r.lesson.id]) ?? lessons[0];
  const qCount = chapters.reduce((a, c) => a + c.quizCount, 0);
  const hv = heroVisuals[subject.id];
  const other = subjects.find((s) => s.id !== subject.id)!;

  return (
    <div className="page">
      <section className="card hero">
        <div>
          <div className="crumb">
            {subject.icon} AN INTERACTIVE COURSE · {subject.title.toUpperCase()}
          </div>
          <h1>
            Learn <b>{subject.heroWord}</b>, one step at a time.
          </h1>
          <p>{subject.blurb}</p>
          <div className="hero-stats">
            <span>
              <b>{chapters.length}</b>chapters
            </span>
            <span>
              <b>{lessons.length}</b>lessons
            </span>
            <span>
              <b>{qCount}</b>quiz questions
            </span>
          </div>
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
            {resume && doneCount < lessons.length ? (
              <Link className="btn primary" to={sp(subject.id, `lesson/${resume.lesson.id}/${p.last!.step + 1}`)}>
                Continue: {resume.lesson.title} →
              </Link>
            ) : firstUndone ? (
              <Link className="btn primary" to={sp(subject.id, `lesson/${firstUndone.lesson.id}/1`)}>
                {doneCount ? 'Keep going →' : 'Start lesson 1 →'}
              </Link>
            ) : null}
            <Link className="btn" to={sp(subject.id, 'cheatsheets')}>
              Cheatsheets
            </Link>
            <Link className="btn ghost" to={sp(other.id)}>
              {other.icon} Switch to {other.short}
            </Link>
          </div>
          {doneCount > 0 && (
            <div className="side-progress" style={{ padding: '14px 0 0' }}>
              <span>
                {doneCount}/{lessons.length} done
              </span>
              <div className="bar">
                <span style={{ width: `${(doneCount / lessons.length) * 100}%` }} />
              </div>
              <button
                className="btn ghost"
                style={{ padding: '2px 8px', fontSize: 12 }}
                onClick={() => confirm('Reset all lesson progress and quiz scores (both subjects)?') && resetProgress()}
              >
                reset
              </button>
            </div>
          )}
        </div>
        <div className="stage-canvas" style={{ borderRadius: 12, border: '1px solid var(--border)' }}>
          <ClockProvider playing speed={1} resetKey={subject.id}>
            <Topology visual={hv.visual} replayKey={0} scene={hv.scene} />
          </ClockProvider>
        </div>
      </section>

      <div className="section-title">The learning path</div>
      <div className="path-strip">
        {chapters.map((c, i) => (
          <span key={c.id} style={{ display: 'contents' }}>
            <span>
              {c.num}. {c.title}
            </span>
            {i < chapters.length - 1 && <i>→</i>}
          </span>
        ))}
      </div>

      <div className="section-title">Chapters</div>
      <div className="chap-grid">
        {chapters.map((c) => {
          const d = c.lessons.filter((l) => p.done[l.id]).length;
          return (
            <div className="card chap-card" key={c.id}>
              <span className="n">
                CHAPTER {String(c.num).padStart(2, '0')} · {d}/{c.lessons.length} done
                {p.quiz[c.id] !== undefined ? ` · quiz ${Math.round(p.quiz[c.id] * 100)}%` : ''}
              </span>
              <h3>{c.title}</h3>
              <p>{c.blurb}</p>
              <div className="bar">
                <span style={{ width: `${(d / Math.max(1, c.lessons.length)) * 100}%` }} />
              </div>
              <ol>
                {c.lessons.map((l) => (
                  <li key={l.id}>
                    <Link to={sp(subject.id, `lesson/${l.id}/1`)}>
                      {p.done[l.id] ? '✓ ' : ''}
                      {l.title}
                    </Link>{' '}
                    <span className="muted" style={{ fontSize: 12 }}>
                      · {l.minutes} min
                    </span>
                  </li>
                ))}
              </ol>
              <button
                className={'btn chap-finish-btn' + (d === c.lessons.length && d > 0 ? ' on' : '')}
                onClick={() => markChapter(c.lessons.map((l) => l.id), d !== c.lessons.length)}
              >
                {d === c.lessons.length && d > 0 ? '✓ Finished · undo' : '✓ Mark chapter as finished'}
              </button>
              {c.quizCount > 0 && (
                <Link to={sp(subject.id, `quiz/${c.id}`)} style={{ fontSize: 13, fontWeight: 600, color: 'var(--ctrl)' }}>
                  ✎ Take the {c.quizCount}-question quiz
                </Link>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
