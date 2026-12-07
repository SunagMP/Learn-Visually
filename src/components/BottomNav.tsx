import { NavLink, useLocation } from 'react-router-dom';
import { sp, type Subject } from '../content';

/** Thumb-friendly tab bar, fixed to the bottom of every page on phones (CSS shows it < 760px). */
export function BottomNav({ subject, onMenu }: { subject: Subject; onMenu: () => void }) {
  const loc = useLocation();
  const atHome = loc.pathname === '/' || loc.pathname === '';
  const cls = ({ isActive }: { isActive: boolean }) => 'bn-item' + (isActive ? ' on' : '');
  return (
    <nav className="bottom-nav" aria-label="Quick navigation">
      <NavLink to={sp(subject.id)} end className={cls}>
        <span aria-hidden>⌂</span>Course
      </NavLink>
      <NavLink to={sp(subject.id, 'practice')} className={cls}>
        <span aria-hidden>◎</span>Practice
      </NavLink>
      <NavLink to={sp(subject.id, 'interview')} className={cls}>
        <span aria-hidden>❓</span>Interview
      </NavLink>
      <NavLink to={sp(subject.id, 'cheatsheets')} className={cls}>
        <span aria-hidden>▤</span>Cheats
      </NavLink>
      {atHome ? (
        <NavLink to="/" end className={cls}>
          <span aria-hidden>▦</span>Subjects
        </NavLink>
      ) : (
        <button className="bn-item" onClick={onMenu} aria-label="Open lessons menu">
          <span aria-hidden>☰</span>Lessons
        </button>
      )}
    </nav>
  );
}
