const fs=require('fs');
function rep(f,a,b){let s=fs.readFileSync(f,'utf8'); if(!s.includes(a)) throw new Error('miss '+a); s=s.replace(a,b); fs.writeFileSync(f,s);}
rep('ch07-modify-design.ts',"  name   TEXT NOT NULL UNIQUE,\n  budget NUMERIC(12,2) CHECK (budget >= 0),\n  status TEXT NOT NULL DEFAULT \'planned\'\n);\nINSERT INTO projects (name, budget)\n","  name TEXT NOT NULL UNIQUE, budget NUMERIC(12,2) CHECK (budget >= 0),\n  status TEXT NOT NULL DEFAULT \'planned\'\n);\nINSERT INTO projects (name, budget)\n");
rep('ch08-indexes.ts','Run it, and the estimate becomes 99,000 rows, matching reality.','Run it, and the estimate jumps to about 99,000 rows, matching reality.');
