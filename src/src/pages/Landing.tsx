import { Link } from 'react-router-dom';
import { lessonById, lessonsOf, sp, subjects } from '../content';
import { useProgress } from '../engine/storage';
import { ClockProvider } from '../engine/clock';
import { Topology } from '../viz/Topology';
import { heroVisuals } from './heroVisuals';

const HOW = [
  ['👀', 'See it move', 'Every idea is an animated diagram you can pause, replay and slow down.'],
  ['🧒', 'Plain words first', 'Simple explanations with everyday analogies. The tech details are one click away.'],
  ['✅', 'Test yourself', 'Quizzes with instant explanations after every chapter.'],
  ['💼', 'Think like a dev', 'Developer notes, interview Q&A and common pitfalls on every lesson.'],
];

export function Landing() {
  const p = useProgress();
  return (
    <div className="page landing">
      <div className="landing-head">
        <div className="crumb">INTERACTIVE, VISUAL, BEGINNER-FRIENDLY</div>
        <h1>
          What do you want to learn <b>today?</b>
        </h1>
        <p>Pick a subject. Each one is a full course, from the very basics to interview-level topics, in the order you should learn them.</p>
      </div>

      <div className="subject-grid">
        {subjects.map((s) => {
          const lessons = lessonsOf(s.id);
          const done = lessons.filter((r) => p.done[r.lesson.id]).length;
          const last = p.last ? lessonById(p.last.lesson) : undefined;
          const resume = last && last.subject.id === s.id ? last : undefined;
          const qs = s.chapters.reduce((a, c) => a + c.quiz.length, 0);
          const hv = heroVisuals[s.id];
          const first = lessons.find((r) => !p.done[r.lesson.id]) ?? lessons[0];
          return (
            <article className="card subject-card" key={s.id}>
              <Link to={sp(s.id)} className="subject-visual stage-canvas" aria-label={`Open ${s.title}`}>
                <ClockProvider playing speed={1} resetKey={s.id}>
                  <Topology visual={hv.visual} scene={hv.scene} replayKey={0} />
                </ClockProvider>
              </Link>
              <div className="subject-body">
                <div className="subject-title">
                  <span className="subject-ico" aria-hidden>
                    {s.icon}
                  </span>
                  <div>
                    <h2>{s.title}</h2>
                    <p className="muted">{s.tagline}</p>
                  </div>
                </div>
                <p>{s.blurb}</p>
                <div className="hero-stats">
                  <span>
                    <b>{s.chapters.length}</b>chapters
                  </span>
                  <span>
                    <b>{lessons.length}</b>lessons
                  </span>
                  <span>
                    <b>{qs}</b>quiz questions
                  </span>
                </div>
                {done > 0 && (
                  <div className="side-progress" style={{ padding: '0 0 12px' }}>
                    <span>
                      {done}/{lessons.length} done
                    </span>
                    <div className="bar">
                      <span style={{ width: `${(done / Math.max(1, lessons.length)) * 100}%` }} />
                    </div>
                  </div>
                )}
                <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                  {resume ? (
                    <Link className="btn primary" to={sp(s.id, `lesson/${resume.lesson.id}/${p.last!.step + 1}`)}>
                      Continue: {resume.lesson.title} →
                    </Link>
                  ) : first ? (
                    <Link className="btn primary" to={sp(s.id, `lesson/${first.lesson.id}/1`)}>
                      {done ? 'Keep going →' : `Start ${s.short} →`}
                    </Link>
                  ) : (
                    <span className="btn" aria-disabled>
                      Lessons coming soon
                    </span>
                  )}
                  <Link className="btn" to={sp(s.id)}>
                    See all chapters
                  </Link>
                </div>
                <ol className="subject-chapters">
                  {s.chapters.map((c) => (
                    <li key={c.id}>{c.title}</li>
                  ))}
                </ol>
              </div>
            </article>
          );
        })}
      </div>

      <div className="chap-grid" style={{ marginTop: 22, gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))' }}>
        {HOW.map(([i, t, d]) => (
          <div className="card chap-card" key={t}>
            <span style={{ fontSize: 22 }}>{i}</span>
            <h3>{t}</h3>
            <p>{d}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
