import { lazy, Suspense, useEffect, useState } from 'react';
import { Navigate, Route, Routes, useLocation, useParams } from 'react-router-dom';
import { TopBar } from './components/TopBar';
import { Sidebar } from './components/Sidebar';
import { BottomNav } from './components/BottomNav';
import { SearchPalette } from './components/SearchPalette';
import { Landing } from './pages/Landing';
import { Home } from './pages/Home';
import { QuizPage } from './pages/QuizPage';
const Practice = lazy(() => import('./pages/Practice').then((m) => ({ default: m.Practice })));
const Interview = lazy(() => import('./pages/Interview').then((m) => ({ default: m.Interview })));
import { Cheatsheets } from './pages/Cheatsheets';
import { GlossaryPage } from './pages/GlossaryPage';
import { lessonById, sp, subjectById, useSubjectContent, type FullLessonRef } from './content';
import { LessonPlayer } from './engine/LessonPlayer';
import { useCurrentSubject } from './engine/subject';
import { GlossarySubject } from './engine/Rich';

function LessonRoute() {
  const { subject = '', id = '', step = '1' } = useParams();
  const ref = lessonById(id);
  if (!ref) return <Navigate to={subjectById(subject) ? `/${subject}` : '/'} replace />;
  if (ref.subject.id !== subject) return <Navigate to={sp(ref.subject.id, `lesson/${id}/${step}`)} replace />;
  const chapters = useSubjectContent(ref.subject.id);
  const chapter = chapters?.find((c) => c.id === ref.chapter.id);
  const lesson = chapter?.lessons.find((l) => l.id === id);
  if (!chapter || !lesson) return <div className="card lesson-loading" role="status">Loading lesson…</div>;
  const n = Math.max(1, parseInt(step, 10) || 1);
  if (n > lesson.steps.length) return <Navigate to={sp(ref.subject.id, `lesson/${id}/${lesson.steps.length}`)} replace />;
  const full: FullLessonRef = { ...ref, lesson, chapter };
  return <LessonPlayer key={id} refd={full} step={n - 1} />;
}

/** Old links without a subject prefix (/lesson/x, /quiz/y …) still work. */
function LegacyLesson() {
  const { id = '', step = '1' } = useParams();
  const ref = lessonById(id);
  return <Navigate to={ref ? sp(ref.subject.id, `lesson/${id}/${step}`) : '/'} replace />;
}
function LegacyQuiz() {
  const { chapter = '' } = useParams();
  return <Navigate to={sp(chapter.startsWith('os-') ? 'os' : chapter.startsWith('dv-') ? 'devops' : chapter.startsWith('sq-') ? 'sql' : chapter.startsWith('ds-') ? 'dsa' : chapter.startsWith('sd-') ? 'sysdesign' : 'networking', `quiz/${chapter}`)} replace />;
}

function SubjectGate({ children }: { children: JSX.Element }) {
  const { subject = '' } = useParams();
  return subjectById(subject) ? children : <Navigate to="/" replace />;
}

export default function App() {
  const [navOpen, setNavOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const loc = useLocation();
  const { subject, inUrl } = useCurrentSubject();
  const isLanding = loc.pathname === '/' || loc.pathname === '';

  useEffect(() => {
    setNavOpen(false);
    window.scrollTo({ top: 0 });
  }, [loc.pathname.split('/').slice(0, 4).join('/')]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchOpen((o) => !o);
      } else if (e.key === '/' && !(e.target instanceof HTMLInputElement)) {
        e.preventDefault();
        setSearchOpen(true);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  useEffect(() => {
    const m = loc.pathname.match(/\/lesson\/([^/]+)/);
    const ref = m ? lessonById(m[1]) : undefined;
    document.title = ref
      ? `${ref.lesson.title} · ${ref.subject.short} · Under the Hood`
      : inUrl
        ? `${subject.title} · Under the Hood`
        : 'Under the Hood · Learn Tech Visually';
  }, [loc.pathname, inUrl, subject]);

  return (
    <GlossarySubject.Provider value={subject.id}>
    <div className="shell">
      <TopBar onMenu={() => setNavOpen((o) => !o)} onSearch={() => setSearchOpen(true)} showMenu={!isLanding} />
      <div className="body">
        {!isLanding && <Sidebar open={navOpen} subject={subject} />}
        <div className={'backdrop' + (navOpen ? ' open' : '')} onClick={() => setNavOpen(false)} />
        <main className={'main' + (isLanding ? ' wide' : '')}>
          <Routes>
            <Route path="/" element={<Landing />} />
            <Route path="/glossary" element={<GlossaryPage />} />
            <Route path="/lesson/:id/:step?" element={<LegacyLesson />} />
            <Route path="/quiz/:chapter" element={<LegacyQuiz />} />
            <Route path="/practice" element={<Navigate to="/networking/practice" replace />} />
            <Route path="/cheatsheets" element={<Navigate to="/networking/cheatsheets" replace />} />
            <Route path="/:subject" element={<SubjectGate><Home /></SubjectGate>} />
            <Route path="/:subject/lesson/:id/:step?" element={<SubjectGate><LessonRoute /></SubjectGate>} />
            <Route path="/:subject/quiz/:chapter" element={<SubjectGate><QuizPage /></SubjectGate>} />
            <Route path="/:subject/practice" element={<SubjectGate><Suspense fallback={<div className="card lesson-loading">Loading…</div>}><Practice /></Suspense></SubjectGate>} />
            <Route path="/:subject/interview" element={<SubjectGate><Suspense fallback={<div className="card lesson-loading">Loading…</div>}><Interview /></Suspense></SubjectGate>} />
            <Route path="/:subject/cheatsheets" element={<SubjectGate><Cheatsheets /></SubjectGate>} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </main>
      </div>
      <BottomNav subject={subject} onMenu={() => setNavOpen((o) => !o)} />
      {searchOpen && <SearchPalette onClose={() => setSearchOpen(false)} />}
    </div>
    </GlossarySubject.Provider>
  );
}
