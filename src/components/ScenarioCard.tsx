import { useState } from 'react';
import type { Scenario } from '../content/types';
import { Inline, Rich } from '../engine/Rich';

const KIND: Record<Scenario['kind'], { label: string; tone: string }> = {
  conceptual: { label: 'Concept', tone: 't-req' },
  scenario: { label: 'Scenario', tone: 't-data' },
  design: { label: 'Design', tone: 't-ctrl' },
  debug: { label: 'Debug', tone: 't-bad' },
  coding: { label: 'Coding', tone: 't-res' },
};
const LEVEL: Record<Scenario['difficulty'], string> = { Beginner: 't-res', Intermediate: 't-req', Advanced: 't-ctrl' };

function Section({ title, icon, children }: { title: string; icon: string; children: React.ReactNode }) {
  return (
    <details className="iv-sec">
      <summary>
        <span aria-hidden>{icon}</span> {title}
      </summary>
      <div className="iv-sec-body">{children}</div>
    </details>
  );
}

function Bullets({ items, mark, color }: { items: string[]; mark: string; color: string }) {
  return (
    <ul className="bul">
      {items.map((t, i) => (
        <li key={i}>
          <span style={{ color }}>{mark}</span>
          <div>
            <Inline text={t} />
          </div>
        </li>
      ))}
    </ul>
  );
}

/** One interview scenario: the prompt is always visible; hints, approach and the model answer are revealed on demand. */
export function ScenarioCard({ s, practiced, onToggle }: { s: Scenario; practiced: boolean; onToggle: () => void }) {
  const [hints, setHints] = useState(0);
  const k = KIND[s.kind];
  return (
    <article className={'card iv-card' + (practiced ? ' practiced' : '')} id={s.id}>
      <header className="iv-head">
        <div className="iv-chips">
          <span className={'chip ' + k.tone}>{k.label}</span>
          <span className={'chip ' + LEVEL[s.difficulty]}>{s.difficulty}</span>
          <span className="chip t-data">⏱ {s.minutes} min</span>
        </div>
        <h3>{s.title}</h3>
      </header>
      <div className="iv-prompt">
        <div className="iv-label">The interviewer asks</div>
        <Rich text={s.prompt} className="" />
      </div>
      <p className="iv-think muted">Say your answer out loud first (or sketch it), then compare with the guide below.</p>

      {s.clarify && s.clarify.length > 0 && (
        <Section title="1 · Questions to ask first" icon="🔎">
          <Bullets items={s.clarify} mark="?" color="var(--accent)" />
        </Section>
      )}

      <div className="iv-hints">
        <div className="iv-hint-row">
          <span>
            <span aria-hidden>💡</span> Hints {hints}/{s.hints.length}
          </span>
          <button className="btn ghost" disabled={hints >= s.hints.length} onClick={() => setHints((h) => h + 1)}>
            {hints === 0 ? 'Give me a hint' : hints >= s.hints.length ? 'No more hints' : 'Another hint'}
          </button>
          {hints > 0 && (
            <button className="btn ghost" onClick={() => setHints(0)}>
              Hide
            </button>
          )}
        </div>
        {s.hints.slice(0, hints).map((h, i) => (
          <div className="iv-hint" key={i}>
            <b>{i + 1}.</b> <Inline text={h} />
          </div>
        ))}
      </div>

      <Section title="2 · Expected approach" icon="🧭">
        <ol className="iv-steps">
          {s.approach.map((a, i) => (
            <li key={i}>
              <Inline text={a} />
            </li>
          ))}
        </ol>
      </Section>

      {s.tradeoffs && s.tradeoffs.length > 0 && (
        <Section title="3 · Trade-offs to discuss" icon="⚖️">
          <Bullets items={s.tradeoffs} mark="⇄" color="var(--data)" />
        </Section>
      )}

      <details className="iv-sec iv-answer">
        <summary>
          <span aria-hidden>✅</span> 4 · Model answer
        </summary>
        <div className="iv-sec-body">
          <Rich text={s.answer} />
        </div>
      </details>

      {s.followUps && s.followUps.length > 0 && (
        <Section title="Likely follow-ups" icon="↪">
          <Bullets items={s.followUps} mark="→" color="var(--ctrl)" />
        </Section>
      )}
      {s.mistakes && s.mistakes.length > 0 && (
        <Section title="Red flags to avoid" icon="🚩">
          <Bullets items={s.mistakes} mark="✕" color="var(--bad)" />
        </Section>
      )}
      <label className="iv-done">
        <input type="checkbox" checked={practiced} onChange={onToggle} /> I practised this one
      </label>
    </article>
  );
}
