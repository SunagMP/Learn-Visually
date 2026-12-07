import { useEffect, useState } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import { lessonsOf, sp, type Subject } from '../content';
import { markChapter, useProgress } from '../engine/storage';
import { SubjectSwitch } from './TopBar';

export function Sidebar({ open, subject }: { open: boolean; subject: Subject }) {
  const p = useProgress();
  const loc = useLocation();
  const m = loc.pathname.match(/\/lesson\/([^/]+)/);
  const currentId = m ? m[1] : '';
  const chapters = subject.chapters;
  const currentChap = chapters.find((c) => c.lessons.some((l) => l.id === currentId))?.id;
  const [expanded, setExpanded] = useState<Record<string, boolean>>({});
  useEffect(() => {
    setExpanded((e) => ({ ...e, [currentChap ?? chapters[0].id]: true }));
  }, [currentChap, chapters]);
  const lessons = lessonsOf(subject.id);
  const doneCount = lessons.filter((r) => p.done[r.lesson.id]).length;
  const link = ({ isActive }: { isActive: boolean }) => 'side-link' + (isActive ? ' active' : '');

  return (
    <nav className={'sidebar' + (open ? ' open' : '')} aria-label="Course">
      <div className="side-mobile-subj">
        <SubjectSwitch />
      </div>
      <div className="side-subject">
        <span className="side-subject-ico" aria-hidden>
          {subject.icon}
        </span>
        <div>
          <small>Subject</small>
          <b>{subject.title}</b>
        </div>
        <NavLink to="/" className="side-change" title="Pick another subject">
          change
        </NavLink>
      </div>
      <div className="side-links">
        <NavLink to={sp(subject.id, 'practice')} className={link}>
          ◎ Practice
        </NavLink>
        <NavLink to={sp(subject.id, 'interview')} className={link}>
          ❓ Interview prep
        </NavLink>
        <NavLink to={sp(subject.id, 'cheatsheets')} className={link}>
          ▤ Cheatsheets
        </NavLink>
        <NavLink to="/glossary" className={link}>
          Aa Glossary
        </NavLink>
        <NavLink to={sp(subject.id)} end className={link}>
          ⌂ Course map
        </NavLink>
      </div>
      <div className="side-progress">
        <span>
          {doneCount}/{lessons.length}
        </span>
        <div className="bar">
          <span style={{ width: `${(doneCount / Math.max(1, lessons.length)) * 100}%` }} />
        </div>
        <span>{lessons.length} lessons</span>
      </div>
      {chapters.map((c) => {
        const d = c.lessons.filter((l) => p.done[l.id]).length;
        const isOpen = expanded[c.id];
        return (
          <div className="chap" key={c.id}>
            <button className="chap-head" onClick={() => setExpanded((e) => ({ ...e, [c.id]: !e[c.id] }))} aria-expanded={!!isOpen}>
              <span className="chap-num">{String(c.num).padStart(2, '0')}</span>
              <span>{c.title}</span>
              <span className={'chap-count' + (d === c.lessons.length && d > 0 ? ' done' : '')}>
                {d}/{c.lessons.length}
              </span>
            </button>
            {isOpen && (
              <ul className="chap-lessons">
                {c.lessons.length === 0 && <li className="muted" style={{ fontSize: 13, padding: '4px 10px' }}>Lessons coming soon</li>}
                {c.lessons.map((l) => (
                  <li key={l.id}>
                    <NavLink to={sp(subject.id, `lesson/${l.id}/1`)} className={() => (l.id === currentId ? 'active' : '')}>
                      <span className={'dot' + (p.done[l.id] ? ' done' : p.steps[l.id] !== undefined ? ' part' : '')} />
                      {l.title}
                    </NavLink>
                  </li>
                ))}
                {c.lessons.length > 0 && (
                  <li>
                    <button
                      className={'chap-finish' + (d === c.lessons.length ? ' on' : '')}
                      onClick={() => markChapter(c.lessons.map((l) => l.id), d !== c.lessons.length)}
                      title={d === c.lessons.length ? 'Mark these lessons as not done' : 'Mark every lesson in this chapter as done'}
                    >
                      {d === c.lessons.length ? '✓ Chapter finished · undo' : '✓ Mark chapter as finished'}
                    </button>
                  </li>
                )}
                {c.quizCount > 0 && (
                  <li>
                    <NavLink to={sp(subject.id, `quiz/${c.id}`)} className={({ isActive }) => 'quiz-link' + (isActive ? ' active' : '')}>
                      <span>✎</span> Chapter quiz
                      {p.quiz[c.id] !== undefined && <span style={{ marginLeft: 'auto' }}>{Math.round(p.quiz[c.id] * 100)}%</span>}
                    </NavLink>
                  </li>
                )}
              </ul>
            )}
          </div>
        );
      })}
    </nav>
  );
}
