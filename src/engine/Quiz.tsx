import { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import type { MCQ } from '../content/types';
import { Inline, Rich } from './Rich';

export function Quiz({
  title,
  questions,
  onFinish,
  footer,
}: {
  title: string;
  questions: MCQ[];
  onFinish?: (score: number) => void;
  footer?: React.ReactNode;
}) {
  const [i, setI] = useState(0);
  const [picked, setPicked] = useState<(number | null)[]>(() => questions.map(() => null));
  const [done, setDone] = useState(false);
  const q = questions[i];
  const answer = picked[i];
  const correct = useMemo(() => picked.filter((p, j) => p === questions[j].answer).length, [picked, questions]);

  const restart = () => {
    setPicked(questions.map(() => null));
    setI(0);
    setDone(false);
  };

  if (!questions.length) return <div className="card quiz">No questions yet.</div>;

  if (done) {
    const pct = correct / questions.length;
    return (
      <div className="card quiz">
        <div className="section-title">{title} — results</div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 18, margin: '6px 0 14px' }}>
          <div className="score-ring">{Math.round(pct * 100)}%</div>
          <div>
            <b>
              {correct} of {questions.length} correct
            </b>
            <div className="muted">
              {pct === 1 ? 'Perfect — you own this chapter.' : pct >= 0.7 ? 'Solid! Review the misses below.' : 'Worth another pass through the lessons.'}
            </div>
          </div>
        </div>
        {questions.map((qq, j) => (
          <details className="qa" key={j} open={picked[j] !== qq.answer}>
            <summary>
              <span style={{ color: picked[j] === qq.answer ? 'var(--res)' : 'var(--bad)' }}>{picked[j] === qq.answer ? '✓' : '✕'}</span>
              <Inline text={qq.q} />
            </summary>
            <div className="ans">
              <p style={{ margin: '0 0 6px' }}>
                <b>Answer:</b> <Inline text={qq.options[qq.answer]} />
              </p>
              <Rich text={qq.explain} />
            </div>
          </details>
        ))}
        <div className="next-row" style={{ marginTop: 14 }}>
          <button className="btn" onClick={restart}>
            ↻ Retry
          </button>
          {footer}
        </div>
      </div>
    );
  }

  return (
    <div className="card quiz">
      <div className="stepcard-top">
        <span>
          {title.toUpperCase()} · QUESTION {i + 1} / {questions.length}
        </span>
        <span className="chip t-res">
          {correct} correct
        </span>
      </div>
      <div className="bar" style={{ marginTop: 10 }}>
        <span style={{ width: `${(i / questions.length) * 100}%` }} />
      </div>
      <motion.div key={i} initial={{ opacity: 0, x: 12 }} animate={{ opacity: 1, x: 0 }}>
        <div className="quiz-q">
          <Inline text={q.q} />
        </div>
        {q.options.map((o, j) => {
          const state = answer === null ? '' : j === q.answer ? ' correct' : j === answer ? ' wrong' : '';
          return (
            <button
              key={j}
              className={'opt' + state}
              disabled={answer !== null}
              onClick={() => setPicked((p) => p.map((x, k) => (k === i ? j : x)))}
            >
              <span className="letter">{String.fromCharCode(65 + j)}</span>
              <span>
                <Inline text={o} />
              </span>
            </button>
          );
        })}
        {answer !== null && (
          <motion.div className="explain" initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }}>
            <b style={{ color: answer === q.answer ? 'var(--res)' : 'var(--bad)' }}>{answer === q.answer ? 'Correct! ' : 'Not quite. '}</b>
            <Rich text={q.explain} className="" />
          </motion.div>
        )}
      </motion.div>
      <div className="next-row" style={{ marginTop: 12 }}>
        <button className="btn ghost" onClick={() => setI((x) => Math.max(0, x - 1))} disabled={i === 0}>
          ← Previous
        </button>
        <button
          className="btn primary"
          disabled={answer === null}
          onClick={() => {
            if (i < questions.length - 1) setI(i + 1);
            else {
              setDone(true);
              onFinish?.(correct / questions.length);
            }
          }}
        >
          {i < questions.length - 1 ? 'Next question →' : 'See results'}
        </button>
      </div>
    </div>
  );
}
