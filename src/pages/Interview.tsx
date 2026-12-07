import { useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { sp, subjectById, subjects, useSubjectContent } from '../content';
import { useScenarios } from '../content/interview';
import type { Scenario } from '../content/types';
import { ScenarioCard } from '../components/ScenarioCard';
import { usePracticed } from '../engine/practiced';
import { Inline, Rich } from '../engine/Rich';

const KINDS: [Scenario['kind'] | 'all', string][] = [
  ['all', 'All'],
  ['scenario', 'Scenarios'],
  ['design', 'Design'],
  ['debug', 'Debug'],
  ['coding', 'Coding'],
  ['conceptual', 'Concepts'],
];

const PLAYBOOK: [string, string, string][] = [
  ['1', 'Clarify', 'Restate the problem. Ask about scale, users, constraints and what “done” looks like before you answer.'],
  ['2', 'Plan out loud', 'Name the approach and why, before the details. Interviewers grade your reasoning more than the final answer.'],
  ['3', 'Go deep on one thing', 'Pick the riskiest or most interesting part and work it through with real numbers.'],
  ['4', 'Weigh trade-offs', 'Every choice costs something. Say what you give up, and when you would choose differently.'],
  ['5', 'Check & summarise', 'Test with an edge case or a failure. Finish with a 20-second recap.'],
];

/** Interview preparation for one subject: scenario bank + every lesson's Q&A in one place. */
export function Interview() {
  const { subject: sid = '' } = useParams();
  const subject = subjectById(sid) ?? subjects[0];
  const scenarios = useScenarios(subject.id);
  const full = useSubjectContent(subject.id);
  const [practiced, toggle] = usePracticed();
  const [tab, setTab] = useState<'scenarios' | 'qa'>('scenarios');
  const [kind, setKind] = useState<(typeof KINDS)[number][0]>('all');
  const [chap, setChap] = useState('all');
  const [q, setQ] = useState('');

  const filtered = useMemo(() => {
    const t = q.trim().toLowerCase();
    return (scenarios ?? []).filter(
      (s) => (kind === 'all' || s.kind === kind) && (chap === 'all' || s.chapter === chap) && (!t || (s.title + ' ' + s.prompt).toLowerCase().includes(t)),
    );
  }, [scenarios, kind, chap, q]);

  const byChapter = subject.chapters.map((c) => ({ c, items: filtered.filter((s) => s.chapter === c.id) })).filter((g) => g.items.length > 0);
  const total = scenarios?.length ?? 0;
  const doneN = (scenarios ?? []).filter((s) => practiced[s.id]).length;
  const qaCount = full?.reduce((a, c) => a + c.lessons.reduce((b, l) => b + l.interview.length, 0), 0) ?? 0;

  return (
    <div className="page">
      <div className="page-head">
        <div className="crumb">
          {subject.icon} {subject.title.toUpperCase()}
        </div>
        <h1>Interview preparation</h1>
        <p>
          Real situations, not trivia. Read the prompt, answer out loud, then use the hints, the expected approach, the trade-offs and the model answer to see how a strong candidate would handle it.
        </p>
      </div>

      <section className="card iv-playbook">
        <h3>How to answer any interview question</h3>
        <ol>
          {PLAYBOOK.map(([n, t, d]) => (
            <li key={n}>
              <b>
                {n}. {t}
              </b>
              <span>{d}</span>
            </li>
          ))}
        </ol>
      </section>

      <div className="tabs" role="tablist">
        <button className={'tab' + (tab === 'scenarios' ? ' active' : '')} onClick={() => setTab('scenarios')} role="tab">
          Scenarios {total > 0 && <span className="muted">({doneN}/{total})</span>}
        </button>
        <button className={'tab' + (tab === 'qa' ? ' active' : '')} onClick={() => setTab('qa')} role="tab">
          Lesson Q&amp;A {qaCount > 0 && <span className="muted">({qaCount})</span>}
        </button>
      </div>

      {tab === 'scenarios' && (
        <>
          <div className="iv-filters">
            <input className="iv-search" type="search" placeholder="Search scenarios…" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search scenarios" />
            <select value={chap} onChange={(e) => setChap(e.target.value)} aria-label="Filter by chapter">
              <option value="all">All chapters</option>
              {subject.chapters.map((c) => (
                <option key={c.id} value={c.id}>
                  {String(c.num).padStart(2, '0')}. {c.title}
                </option>
              ))}
            </select>
            <div className="iv-kinds">
              {KINDS.map(([k, l]) => (
                <button key={k} className={'chip iv-kind' + (kind === k ? ' on' : '')} onClick={() => setKind(k)}>
                  {l}
                </button>
              ))}
            </div>
          </div>
          {total > 0 && (
            <div className="side-progress" style={{ padding: '4px 0 12px' }}>
              <span>
                {doneN}/{total} practised
              </span>
              <div className="bar">
                <span style={{ width: `${(doneN / total) * 100}%` }} />
              </div>
            </div>
          )}
          {!scenarios && <div className="card lesson-loading">Loading scenarios…</div>}
          {scenarios && byChapter.length === 0 && <div className="card lesson-loading">No scenarios match these filters.</div>}
          {byChapter.map(({ c, items }) => (
            <section key={c.id} className="iv-group">
              <h2 className="iv-group-h">
                <span className="chap-num">{String(c.num).padStart(2, '0')}</span> {c.title}
                {c.lessons[0] && (
                  <Link className="iv-lessons-link" to={sp(subject.id, `lesson/${c.lessons[0].id}/1`)}>
                    Study this chapter →
                  </Link>
                )}
              </h2>
              {items.map((s) => (
                <ScenarioCard key={s.id} s={s} practiced={!!practiced[s.id]} onToggle={() => toggle(s.id)} />
              ))}
            </section>
          ))}
        </>
      )}

      {tab === 'qa' && (
        <>
          {!full && <div className="card lesson-loading">Loading…</div>}
          {full?.map((c) => (
            <section key={c.id} className="iv-group">
              <h2 className="iv-group-h">
                <span className="chap-num">{String(c.num).padStart(2, '0')}</span> {c.title}
              </h2>
              {c.lessons.map((l) => (
                <div className="card" key={l.id} style={{ padding: '12px 16px', marginBottom: 10 }}>
                  <Link to={sp(subject.id, `lesson/${l.id}/1`)} style={{ fontWeight: 700, fontSize: 14 }}>
                    {l.title}
                  </Link>
                  {l.interview.map((qa, i) => (
                    <details className="qa" key={i}>
                      <summary>
                        <Inline text={qa.q} />
                      </summary>
                      <div className="ans">
                        <Rich text={qa.a} />
                      </div>
                    </details>
                  ))}
                </div>
              ))}
            </section>
          ))}
        </>
      )}
    </div>
  );
}
