// Builds src/content/outline.generated.json: the small, always-loaded course outline
// (titles, counts, glossary terms). Full lesson bodies live in lazy per-subject chunks.
import { build } from 'esbuild';
import { writeFileSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const ids = ['networking', 'os', 'devops', 'sql', 'dsa', 'sysdesign'];
const dir = mkdtempSync(join(tmpdir(), 'outline-'));
const entry = join(dir, 'entry.ts');
const root = resolve('src/content/subjects').split(String.fromCharCode(92)).join('/');
writeFileSync(entry, ids.map((i) => `import ${i} from '${root}/${i}';`).join('\n') + `\nexport default { ${ids.join(', ')} };`);
const out = join(dir, 'out.mjs');
await build({ entryPoints: [entry], bundle: true, format: 'esm', platform: 'node', outfile: out, logLevel: 'error', loader: { '.tsx': 'tsx' }, jsx: 'automatic' });
const all = (await import(pathToFileURL(out).href)).default;
const outline = {};
for (const id of ids) {
  outline[id] = {
    chapters: all[id].map((c) => ({
      id: c.id, num: c.num, title: c.title, blurb: c.blurb, quizCount: c.quiz.length,
      lessons: c.lessons.map((l) => ({ id: l.id, title: l.title, minutes: l.minutes, level: l.level, summary: l.summary })),
    })),
    terms: all[id].reduce((a, c) => ({ ...a, ...(c.terms ?? {}) }), {}),
  };
}
writeFileSync('src/content/outline.generated.json', JSON.stringify(outline));
rmSync(dir, { recursive: true, force: true });
console.log('outline written:', ids.map((i) => `${i}:${outline[i].chapters.length}ch`).join(' '));
