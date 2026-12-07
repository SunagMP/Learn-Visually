import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import type { CustomScene, SequenceScene, StackScene, TopoScene } from '../content/types';
import { siblingLesson, sp, type FullLessonRef } from '../content';
import { Rich, Inline } from './Rich';
import { markStep, useProgress } from './storage';
import { useScenarios } from '../content/interview';
import { ScenarioCard } from '../components/ScenarioCard';
import { usePracticed } from './practiced';
import { SqlLadder } from '../components/SqlLadder';
import { useSqlGoals } from '../content/sql/useGoals';
import { ClockProvider } from './clock';
import { Topology } from '../viz/Topology';
import { Sequence } from '../viz/Sequence';
import { Stack } from '../viz/Stack';
import { CanvasFrame } from '../viz/CanvasFrame';
const Widget = lazy(() => import('../viz/Widgets').then((m) => ({ default: m.Widget })));

const TAG_LABEL: Record<string, string> = {
  problem: 'Problem',
  concept: 'Concept',
  technique: 'How it works',
  example: 'Example',
  tradeoff: 'Trade-off',
  recap: 'Recap',
};
const CALLOUT: Record<string, { title: string; ico: string }> = {
  key: { title: 'Key idea', ico: '◆' },
  tip: { title: 'Good to know', ico: '✓' },
  warn: { title: 'Watch out', ico: '!' },
};

export const SPEEDS = [0.25, 0.5, 0.75, 1, 1.25, 1.5, 1.75, 2];
const SPEED_KEY = 'pp:speed';
function loadSpeed() {
  try {
    const v = parseFloat(localStorage.getItem(SPEED_KEY) ?? '1');
    return SPEEDS.includes(v) ? v : 1;
  } catch {
    return 1;
  }
}

export function LessonPlayer({ refd, step }: { refd: FullLessonRef; step: number }) {
  const { lesson, chapter, index, subject } = refd;
  const nav = useNavigate();
  const total = lesson.steps.length;
  const cur = Math.max(0, Math.min(step, total - 1));
  const s = lesson.steps[cur];
  const [replay, setReplay] = useState(0);
  const [playing, setPlaying] = useState(true);
  const [speed, setSpeedState] = useState(loadSpeed);
  const [autoNext, setAutoNext] = useState(false);
  const [tab, setTab] = useState<'dev' | 'interview' | 'scenarios' | 'pitfalls'>('dev');
  const allScenarios = useScenarios(subject.id);
  const chapterScenarios = useMemo(() => (allScenarios ?? []).filter((x) => x.chapter === chapter.id), [allScenarios, chapter.id]);
  const [practiced, togglePracticed] = usePracticed();
  const progress = useProgress();
  const trackerRef = useRef<HTMLDivElement>(null);
  const goals = useSqlGoals(lesson.visual.type === 'custom' && lesson.visual.widget === 'SqlPlayground');
  const maxSeen = Math.max(progress.steps[lesson.id] ?? -1, cur);

  const setSpeed = useCallback((v: number) => {
    setSpeedState(v);
    try {
      localStorage.setItem(SPEED_KEY, String(v));
    } catch {
      /* ignore */
    }
  }, []);
  const doReplay = useCallback(() => {
    setReplay((n) => n + 1);
    setPlaying(true);
  }, []);

  const go = useCallback(
    (i: number) => {
      if (i < 0 || i >= total) return;
      nav(sp(subject.id, `lesson/${lesson.id}/${i + 1}`), { replace: true });
    },
    [nav, lesson.id, total, subject.id],
  );

  // keep the current step centred in the step tracker (matters when it scrolls sideways on phones)
  useEffect(() => {
    const row = trackerRef.current;
    const el = row?.children[cur] as HTMLElement | undefined;
    if (row && el) row.scrollTo({ left: el.offsetLeft - row.clientWidth / 2 + el.clientWidth / 2, behavior: 'smooth' });
  }, [cur]);

  useEffect(() => {
    markStep(lesson.id, cur, total);
  }, [lesson.id, cur, total]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement;
      if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT' || t.isContentEditable)) return;
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const i = SPEEDS.indexOf(speed);
      if (e.key === 'ArrowRight') go(cur + 1);
      else if (e.key === 'ArrowLeft') go(cur - 1);
      else if (e.key === 'r' || e.key === 'R') doReplay();
      else if (e.key === 'a' || e.key === 'A') setAutoNext((a) => !a);
      else if (e.key === '-' || e.key === '_') setSpeed(SPEEDS[Math.max(0, i - 1)]);
      else if (e.key === '=' || e.key === '+') setSpeed(SPEEDS[Math.min(SPEEDS.length - 1, i + 1)]);
      else if (e.key === ' ' && t.tagName !== 'BUTTON' && t.tagName !== 'SUMMARY') {
        e.preventDefault();
        setPlaying((p) => !p);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [cur, go, speed, setSpeed, doReplay]);

  // Auto-next: move on after a pause long enough to read, scaled by speed; waits while paused.
  useEffect(() => {
    if (!autoNext || !playing) return;
    if (cur >= total - 1) {
      setAutoNext(false);
      return;
    }
    const id = setTimeout(() => go(cur + 1), 10000 / speed);
    return () => clearTimeout(id);
  }, [autoNext, playing, cur, total, go, speed]);

  const metricVals = useMemo(() => {
    const vals: Record<string, string> = {};
    lesson.steps.slice(0, cur + 1).forEach((st) => Object.assign(vals, st.metrics ?? {}));
    return vals;
  }, [lesson, cur]);

  // The SQL playground also gets the lesson's earlier step queries, so a step that builds on an earlier
  // one still works when the learner jumps straight to it.
  const widgetScene = useMemo<CustomScene>(() => {
    const sc = (s.scene as CustomScene) ?? {};
    if (lesson.visual.type !== 'custom' || lesson.visual.widget !== 'SqlPlayground') return sc;
    const history = lesson.steps
      .slice(0, cur)
      .map((st) => (st.scene as CustomScene | undefined)?.sql)
      .filter((q): q is string => typeof q === 'string');
    const goal = goals[`${lesson.id}#${cur + 1}`] ?? (typeof sc.sql === 'string' ? `Run this query and see what it returns: ${s.title.replace(/[*`]/g, '')}.` : '');
    return { ...sc, history, goal };
  }, [lesson, cur, s.scene, s.title, goals]);

  // checklist ticks follow where you are in the lesson right now
  const learnTicked = (i: number) => cur >= Math.floor(((i + 1) / lesson.learn.length) * (total - 1));

  const next = siblingLesson(refd, 1);
  const prev = siblingLesson(refd, -1);
  const lastInChapter = index === chapter.lessons.length - 1;
  const v = lesson.visual;
  const hasPackets = v.type === 'topology' || v.type === 'sequence';

  const nextBtn =
    cur < total - 1 ? (
      <button className="btn primary" onClick={() => go(cur + 1)}>
        <span className="nav-txt">
          Next<span className="nav-step-lbl">: {lesson.steps[cur + 1].label}</span>
          <span className="nav-step-num"> · step {cur + 2}</span>
        </span>
        <span>→</span>
      </button>
    ) : lastInChapter && chapter.quiz.length ? (
      <Link className="btn primary" to={sp(subject.id, `quiz/${chapter.id}`)}>
        <span className="nav-txt">Take the chapter quiz</span>
        <span>→</span>
      </Link>
    ) : next ? (
      <Link className="btn primary" to={sp(subject.id, `lesson/${next.lesson.id}/1`)}>
        <span className="nav-txt">Next lesson</span>
        <span>→</span>
      </Link>
    ) : (
      <Link className="btn primary" to={sp(subject.id, 'practice')}>
        <span className="nav-txt">Go practice</span>
        <span>→</span>
      </Link>
    );

  return (
    <div className="lesson-grid has-stepnav">
      <div className="lesson-left">
        <div className="card lesson-head">
          <div className="crumb">
            {subject.icon} {subject.short} · {String(chapter.num).padStart(2, '0')}. {chapter.title} / Lesson {index + 1} of {chapter.lessons.length}
          </div>
          <div className="title-row">
            <h1>{lesson.title}</h1>
            <span className="chip t-data">⏱ {lesson.minutes} min</span>
            <span className={'chip ' + (lesson.level === 'Beginner' ? 't-res' : lesson.level === 'Intermediate' ? 't-req' : 't-ctrl')}>
              {lesson.level}
            </span>
            <span className="chip t-ctrl">{total} steps</span>
          </div>
          <p className="summary">
            <Inline text={lesson.summary} />
          </p>
          {lesson.bigIdea && (
            <div className="bigidea">
              <span aria-hidden>💡</span>
              <div>
                <b>The big idea</b>
                <Inline text={lesson.bigIdea} />
              </div>
            </div>
          )}
          {lesson.metrics && (
            <div className="metrics">
              {lesson.metrics.map((m) => (
                <div key={m} className={'metric' + (s.metrics && m in s.metrics ? ' fresh' : '')}>
                  <small>{m}</small>
                  <b>{metricVals[m] ?? '—'}</b>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="card stage">
          <div className="anim-bar" role="toolbar" aria-label="Animation controls">
            <button className={'ctl' + (playing ? '' : ' on')} onClick={() => setPlaying((p) => !p)} title="Pause / play animation (Space)">
              {playing ? '❚❚ Pause' : '▶ Play'}
            </button>
            <button className="ctl" onClick={doReplay} title="Replay animation from the start (R)">
              ↻ Replay
            </button>
            <label className="ctl speed" title="Animation speed (− / +)">
              <span>Speed</span>
              <select value={speed} onChange={(e) => setSpeed(parseFloat(e.target.value))} aria-label="Animation speed">
                {SPEEDS.map((x) => (
                  <option key={x} value={x}>
                    {x}×
                  </option>
                ))}
              </select>
            </label>
            <button
              className={'ctl' + (autoNext ? ' on' : '')}
              onClick={() => setAutoNext((a) => !a)}
              title="Automatically go to the next step (A)"
              aria-pressed={autoNext}
            >
              ⏭ Auto<span className="hide-sm">-next</span> {autoNext ? 'on' : 'off'}
            </button>
            {!playing && <span className="paused-pill">Paused</span>}
          </div>
          <div className={'stage-canvas' + (v.type !== 'custom' ? ' has-cv' : '')}>
            <ClockProvider playing={playing} speed={speed} resetKey={`${lesson.id}:${cur}:${replay}`} onRestart={() => setPlaying(true)}>
              {v.type === 'custom' ? (
                <Suspense fallback={<div className="lesson-loading">Loading interactive…</div>}><Widget key={replay} widget={v.widget} scene={widgetScene} /></Suspense>
              ) : (
                <CanvasFrame
                  hasLabels={v.type === 'topology'}
                  stepNav={{ index: cur, total, title: s.title.replace(/[*`]/g, ''), onPrev: () => go(cur - 1), onNext: () => go(cur + 1) }}
                >
                  {v.type === 'topology' && <Topology visual={v} scene={s.scene as TopoScene} replayKey={replay + cur * 1000} />}
                  {v.type === 'sequence' && <Sequence visual={v} scene={s.scene as SequenceScene} replayKey={replay} />}
                  {v.type === 'stack' && <Stack visual={v} scene={s.scene as StackScene} />}
                </CanvasFrame>
              )}
            </ClockProvider>
          </div>
          <div className="stage-foot">
            {hasPackets ? (
              <>
                <span className="legend">
                  <i style={{ background: 'var(--req)' }} /> request
                </span>
                <span className="legend">
                  <i style={{ background: 'var(--res)' }} /> response
                </span>
                <span className="legend">
                  <i style={{ background: 'var(--ctrl)' }} /> control
                </span>
                <span className="legend">
                  <i style={{ background: 'var(--data)' }} /> data
                </span>
                <span className="legend">
                  <i style={{ background: 'var(--bad)' }} /> error / loss
                </span>
                <span className="muted hide-sm">· tap a device for details</span>
              </>
            ) : (
              <span>{v.type === 'custom' ? 'Interactive: try the sliders and buttons' : 'Tap a layer for details'}</span>
            )}
          </div>
        </div>

        {subject.id === 'sql' && <SqlLadder chapterId={chapter.id} />}

        <div className="card tracker">
          <div className="tracker-top">
            <span>IN THIS LESSON</span>
            <span>
              Step {cur + 1} of {total}
            </span>
          </div>
          <div className="tracker-row" ref={trackerRef}>
            {lesson.steps.map((st, i) => (
              <button
                key={i}
                className={'tstep' + (i <= maxSeen ? ' seen' : '') + (i === cur ? ' current' : '')}
                onClick={() => go(i)}
                aria-label={`Step ${i + 1}: ${st.label}`}
              >
                <span className="num">{i + 1}</span>
                <span className="lbl">{st.label}</span>
              </button>
            ))}
          </div>
        </div>

        <div className="card learn">
          <h4>You’ll learn</h4>
          <ul>
            {lesson.learn.map((l, i) => (
              <li key={i} className={learnTicked(i) ? 'ticked' : ''}>
                <span className="check">{learnTicked(i) ? '✓' : ''}</span>
                <span>
                  <Inline text={l} />
                </span>
              </li>
            ))}
          </ul>
        </div>

        <div className="card after">
          <h3 style={{ fontSize: 18 }}>Developer corner</h3>
          <p className="muted" style={{ margin: '4px 0 0', fontSize: 14 }}>
            What to remember when you build with this, and how it comes up in interviews.
          </p>
          <div className="tabs" role="tablist">
            <button className={'tab' + (tab === 'dev' ? ' active' : '')} onClick={() => setTab('dev')} role="tab">
              As a developer
            </button>
            <button className={'tab' + (tab === 'interview' ? ' active' : '')} onClick={() => setTab('interview')} role="tab">
              Interview Q&amp;A
            </button>
            {chapterScenarios.length > 0 && (
              <button className={'tab' + (tab === 'scenarios' ? ' active' : '')} onClick={() => setTab('scenarios')} role="tab">
                Scenarios ({chapterScenarios.length})
              </button>
            )}
            <button className={'tab' + (tab === 'pitfalls' ? ' active' : '')} onClick={() => setTab('pitfalls')} role="tab">
              Pitfalls
            </button>
          </div>
          {tab === 'dev' && (
            <ul className="bul">
              {lesson.devNotes.map((d, i) => (
                <li key={i}>
                  <span style={{ color: 'var(--accent)' }}>→</span>
                  <div>
                    <Rich text={d} className="" />
                  </div>
                </li>
              ))}
            </ul>
          )}
          {tab === 'interview' &&
            lesson.interview.map((qa, i) => (
              <details className="qa" key={i}>
                <summary>
                  <Inline text={qa.q} />
                </summary>
                <div className="ans">
                  <Rich text={qa.a} />
                </div>
              </details>
            ))}
          {tab === 'scenarios' && (
            <div className="iv-in-lesson">
              <p className="muted" style={{ fontSize: 13, margin: '10px 0' }}>
                Interview-style situations for this chapter. <Link to={sp(subject.id, 'interview')}>See all interview prep →</Link>
              </p>
              {chapterScenarios.map((x) => (
                <ScenarioCard key={x.id} s={x} practiced={!!practiced[x.id]} onToggle={() => togglePracticed(x.id)} />
              ))}
            </div>
          )}
          {tab === 'pitfalls' && (
            <ul className="bul">
              {lesson.pitfalls.map((d, i) => (
                <li key={i}>
                  <span style={{ color: 'var(--bad)' }}>✕</span>
                  <div>
                    <Rich text={d} className="" />
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="next-row">
          {prev ? (
            <Link className="btn ghost" to={sp(subject.id, `lesson/${prev.lesson.id}/1`)}>
              <span className="nr-dir">← Previous</span><span className="nr-title">{prev.lesson.title}</span>
            </Link>
          ) : (
            <span />
          )}
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            {lastInChapter && chapter.quiz.length > 0 && (
              <Link className="btn" to={sp(subject.id, `quiz/${chapter.id}`)} style={{ color: 'var(--ctrl)', borderColor: 'var(--ctrl)' }}>
                ✎ Chapter {chapter.num} quiz
              </Link>
            )}
            {next && (
              <Link className="btn primary" to={sp(subject.id, `lesson/${next.lesson.id}/1`)}>
                <span className="nr-dir">Next lesson →</span><span className="nr-title">{next.lesson.title}</span>
              </Link>
            )}
          </div>
        </div>
      </div>

      <div className="lesson-right">
        <div className="card stepcard">
          <div className="stepcard-top">
            <span>
              STEP {cur + 1} / {total}
            </span>
            <span className={'tag tag-' + s.tag}>{TAG_LABEL[s.tag]}</span>
          </div>
          <div className="stepbody">
            <AnimatePresence mode="wait">
              <motion.div key={cur} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} transition={{ duration: 0.18 }}>
                <h2>
                  <Inline text={s.title} />
                </h2>
                <Rich text={s.body} className="prose big" />
                {s.analogy && (
                  <div className="analogy">
                    <div className="analogy-h">
                      <span aria-hidden>🏠</span> Think of it like…
                    </div>
                    <Rich text={s.analogy} className="" />
                  </div>
                )}
                {s.callout && (
                  <div className={'callout callout-' + s.callout.kind}>
                    <span className="ico">{CALLOUT[s.callout.kind].ico}</span>
                    <div>
                      <h5>{CALLOUT[s.callout.kind].title}</h5>
                      <Rich text={s.callout.text} className="" />
                    </div>
                  </div>
                )}
                {s.deeper && (
                  <details className="deeper">
                    <summary>🔍 Go deeper: the technical details</summary>
                    <Rich text={s.deeper} />
                  </details>
                )}
              </motion.div>
            </AnimatePresence>
          </div>
          {/* Pinned navigation: same place on every step (bottom of the card, or bottom of the screen on small displays) */}
          <div className="step-nav">
            <button className="btn" onClick={() => go(cur - 1)} disabled={cur === 0}>
              ← Back
            </button>
            <span className="step-count mono">
              {cur + 1}/{total}
            </span>
            {nextBtn}
          </div>
          <div className="keys">
            <span>
              <span className="kbd">←</span> <span className="kbd">→</span> step
            </span>
            <span>
              <span className="kbd">Space</span> pause
            </span>
            <span>
              <span className="kbd">R</span> replay
            </span>
            <span>
              <span className="kbd">−</span> <span className="kbd">+</span> speed
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
