import { Link, NavLink } from 'react-router-dom';
import { useTheme } from '../engine/storage';
import { subjects, sp } from '../content';
import { useCurrentSubject } from '../engine/subject';

export function Logo() {
  return (
    <svg width="28" height="28" viewBox="0 0 32 32" aria-hidden>
      <rect width="32" height="32" rx="8" fill="var(--accent)" />
      <path d="M9 16L23 9M9 16L23 23" stroke="var(--accent-ink)" strokeWidth="2" />
      <circle cx="9" cy="16" r="4" fill="var(--accent-ink)" />
      <circle cx="23" cy="9" r="4" fill="var(--accent-ink)" />
      <circle cx="23" cy="23" r="4" fill="var(--accent-ink)" />
    </svg>
  );
}

/** Pill switcher between subjects; keeps you on the same kind of page where possible. */
export function SubjectSwitch({ compact }: { compact?: boolean }) {
  const { subject, inUrl } = useCurrentSubject();
  return (
    <div className={'subj-switch' + (compact ? ' compact' : '')} role="tablist" aria-label="Choose a subject">
      {subjects.map((s) => (
        <NavLink
          key={s.id}
          to={sp(s.id)}
          role="tab"
          aria-selected={inUrl && s.id === subject.id}
          className={'subj-pill' + (inUrl && s.id === subject.id ? ' on' : '')}
        >
          <span aria-hidden>{s.icon}</span> {s.short}
        </NavLink>
      ))}
    </div>
  );
}

export function TopBar({ onMenu, onSearch, showMenu = true }: { onMenu: () => void; onSearch: () => void; showMenu?: boolean }) {
  const [theme, setTheme] = useTheme();
  const isDark =
    theme === 'dark' || (theme === 'system' && typeof window !== 'undefined' && window.matchMedia('(prefers-color-scheme: dark)').matches);
  return (
    <header className="topbar">
      {showMenu && (
        <button className="icon-btn menu-btn" onClick={onMenu} aria-label="Toggle course menu">
          ☰
        </button>
      )}
      <Link to="/" className="brand" title="Choose a subject">
        <Logo />
        <span>
          Under <b>the</b> Hood
        </span>
      </Link>
      <SubjectSwitch compact />
      <button className="search-btn" onClick={onSearch} aria-label="Search lessons and terms">
        <span>⌕</span>
        <span className="lbl">Search lessons, terms…</span>
        <kbd>Ctrl K</kbd>
      </button>
      <button
        className="icon-btn"
        onClick={() => setTheme(isDark ? 'light' : 'dark')}
        aria-label={isDark ? 'Switch to light theme' : 'Switch to dark theme'}
        title="Toggle theme"
      >
        {isDark ? '☀' : '☾'}
      </button>
    </header>
  );
}
