import { NavLink, useLocation } from 'react-router-dom';
import { sp, type Subject } from '../content';

/** Thumb-friendly tab bar, shown on phones only (CSS) outside lessons. */
export function BottomNav({ subject, onMenu }: { subject: Subject; onMenu: () => void }) {
  const loc = useLocation();
  if (/\/lesson\//.test(loc.pathname)) return null; // lessons have their own pinned Back/Next
  const cls = ({ isActive }: { isActive: boolean }) => 'bn-item' + (isActive ? ' on' : '');
  return (
    <nav className="bottom-nav" aria-label="Quick navigation">
      <NavLink to={sp(subject.id)} end className={cls}>
        <span aria-hidden>⌂</span>Course
      </NavLink>
      <NavLink to={sp(subject.id, 'practice')} className={cls}>
        <span aria-hidden>◎</span>Practice
      </NavLink>
      <NavLink to={sp(subject.id, 'cheatsheets')} className={cls}>
        <span aria-hidden>▤</span>Cheats
      </NavLink>
      <NavLink to="/glossary" className={cls}>
        <span aria-hidden>Aa</span>Glossary
      </NavLink>
      <button className="bn-item" onClick={onMenu}>
        <span aria-hidden>☰</span>Lessons
      </button>
    </nav>
  );
}
