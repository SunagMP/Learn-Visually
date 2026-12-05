import type { Chapter, Lesson } from '../types';

/* ───────────────────────── Lesson: Git basics (topology) ───────────────────────── */
const gitBasics: Lesson = {
  id: 'dv-git-basics',
  title: 'Git Basics: Saving Your Work',
  minutes: 11,
  level: 'Beginner',
  summary: 'Git keeps a full, numbered history of every change to TaskBoard, on your laptop and on GitHub, so nothing is ever lost.',
  bigIdea: 'Git is like a photo album for your code: every commit is a labelled snapshot you can always flip back to, and GitHub is the shared copy of the album for the whole team.',
  learn: [
    'What version control is and why teams need it',
    'What a repo, a commit and the history are',
    'The everyday commands: `git add`, `git commit`, `git push`, `git pull`',
    'The difference between your local copy and the remote on GitHub',
    'Why each commit’s ID (the SHA) later becomes the image tag',
  ],
  visual: {
    type: 'topology',
    nodes: [
      { id: 'work', kind: 'code', x: 110, y: 130, label: 'Working folder', sub: 'taskboard/api', info: 'The files you edit in your code editor. Git watches them for changes.' },
      { id: 'stage', kind: 'file', x: 110, y: 310, label: 'Staging area', sub: 'git add', info: 'A waiting room for the changes that will go into your next commit.' },
      { id: 'local', kind: 'git', x: 270, y: 220, label: 'Local repo', sub: '.git folder', info: 'The full history of the project, stored in the hidden .git folder on your laptop.' },
      { id: 'gh', kind: 'git', x: 480, y: 220, label: 'GitHub', sub: 'origin · taskboard', info: 'The shared “remote” copy of the repo that the whole team pushes to and pulls from.' },
      { id: 'mate', kind: 'laptop', x: 690, y: 100, label: 'Teammate', sub: 'own clone', info: 'Another developer with their own full copy of the repo.' },
      { id: 'ci', kind: 'pipeline', x: 560, y: 350, label: 'CI pipeline', sub: 'ci.yml', info: 'GitHub Actions runs on every push and builds the app from that exact commit.' },
      { id: 'img', kind: 'image', x: 700, y: 350, label: 'Image', sub: 'taskboard-api:3f2a1c9', info: 'The container image built from commit 3f2a1c9 and named after it.' },
    ],
    links: [
      { from: 'work', to: 'stage', label: 'git add' },
      { from: 'stage', to: 'local', label: 'git commit' },
      { from: 'local', to: 'gh', label: 'push / pull' },
      { from: 'gh', to: 'mate', label: 'clone / pull' },
      { from: 'gh', to: 'ci', dashed: true, label: 'trigger' },
      { from: 'ci', to: 'img', dashed: true, label: 'build' },
    ],
  },
  steps: [
    {
      label: 'The mess',
      tag: 'problem',
      title: 'final_v2_REALLY_final.js',
      body:
        'You are building **TaskBoard**, a to-do list app. You change a file, it breaks, and you can’t remember what it looked like yesterday. Your friend emails you their copy, and now there are two different versions. Which one is right? Without help, code gets lost and friends overwrite each other’s work.',
      analogy: 'Imagine writing a school project with three friends by passing paper copies around. Soon nobody knows which copy is newest, and someone’s best page gets thrown away.',
      deeper:
        'Without **version control**, teams fall back to copying folders (`api-old`, `api-backup-friday`) or emailing zip files. There is no record of *who* changed *what* and *why*, no safe way to undo, and merging two people’s edits is manual and error-prone. Every later DevOps step (CI builds, image tags, rollbacks) depends on having one trustworthy, versioned source of truth.',
      scene: {
        active: ['work'],
        hide: ['stage', 'local', 'gh', 'mate', 'ci', 'img'],
        notes: [{ at: 'work', text: 'Which copy is\nthe right one? 😵', pos: 'right', tone: 'bad' }],
      },
    },
    {
      label: 'Repo',
      tag: 'concept',
      title: 'A repo remembers everything',
      body:
        '**Version control** is a tool that remembers every change to your files. The most popular one is **Git**. You tell Git to watch the TaskBoard folder, and it becomes a **repo** (short for repository: a project folder with a memory). Git stores that memory in a hidden folder called `.git`.',
      analogy: 'Think of a photo album that sits next to your project. Every time you want, you can take a photo of the whole project and stick it in the album.',
      deeper:
        'Start a repo with `git init` in an existing folder, or copy an existing one with `git clone https://github.com/<org>/taskboard.git`. Git keeps every version as compressed objects inside `.git/`. TaskBoard is a **monorepo**: one repo holding `/web`, `/api`, `/db/migrations`, `/helm/taskboard` and `/.github/workflows`. Check the state any time with `git status`.',
      callout: { kind: 'key', text: 'A repo is just a normal folder plus a hidden `.git` folder that holds the whole history.' },
      scene: {
        active: ['work', 'local'],
        hide: ['stage', 'gh', 'mate', 'ci', 'img'],
        notes: [{ at: 'local', text: 'git init', pos: 'bottom' }],
      },
    },
    {
      label: 'git add',
      tag: 'technique',
      title: 'Pick what goes in the photo',
      body:
        'You add a new feature to TaskBoard: tasks can now have a due date. You changed two files. First you run `git add`. This puts the changes in the **staging area** (a waiting room for your next save). You choose exactly which changes belong together.',
      analogy: 'It’s like lining people up before a group photo. You decide who stands in the picture before you press the button.',
      deeper:
        '`git add api/routes/tasks.js api/db.js` copies the current version of those files into the **index** (staging area). `git add -p` lets you stage only some lines. `git diff` shows unstaged changes; `git diff --staged` shows what will be committed. Keep a commit focused on one idea so it is easy to review and revert.',
      scene: {
        active: ['work', 'stage'],
        hide: ['gh', 'mate', 'ci', 'img'],
        hot: ['work-stage'],
        packets: [{ path: ['work', 'stage'], label: 'tasks.js', tone: 'data' }],
      },
    },
    {
      label: 'Commit',
      tag: 'technique',
      title: 'A commit is a saved snapshot',
      body:
        'Now you run `git commit` with a short message, like “Add due dates to tasks”. Git saves a **commit** (a snapshot of the whole project at this moment). Each commit gets a unique ID called a **SHA**, a long code like `3f2a1c9…`. No two commits ever share one.',
      analogy: 'It’s like pressing the camera button and writing a caption under the photo, with a serial number stamped on the back.',
      deeper:
        '`git commit -m "Add due dates to tasks"` writes a commit object: a pointer to the full file tree, the parent commit, the author, a timestamp and the message. Its ID is a **SHA** hash of that content (SHA-1 today, SHA-256 supported), 40 hex characters, usually shortened to 7: `git rev-parse --short HEAD` prints `3f2a1c9`. Change anything and the hash changes, so history can’t be quietly edited.',
      callout: { kind: 'tip', text: 'Write messages that say *why*, not just *what*. Future you will thank you.' },
      scene: {
        active: ['local'],
        hide: ['gh', 'mate', 'ci', 'img'],
        hot: ['stage-local'],
        packets: [{ path: ['stage', 'local'], label: 'commit 3f2a1c9', tone: 'ok' }],
      },
    },
    {
      label: 'History',
      tag: 'concept',
      title: 'History: a chain of snapshots',
      body:
        'Every commit points back to the one before it. Together they form the **history**, a chain from the very first commit to now. You can look back at any TaskBoard version, see who changed what, and even undo a bad change. Nothing is lost.',
      analogy: 'Flip back through the photo album and you can see exactly how the project looked on any day, with captions telling you what changed.',
      deeper:
        '`git log --oneline` lists the chain, newest first. `git show 3f2a1c9` displays one commit’s changes. `git checkout a91c0de -- api/db.js` restores an old file version, and `git revert <sha>` creates a new commit that undoes an old one safely (prefer it over `git reset` on shared branches). `git blame` shows which commit last touched each line.',
      scene: {
        active: ['local'],
        hide: ['gh', 'mate', 'ci', 'img'],
        tables: [
          {
            title: 'git log --oneline',
            cols: ['SHA', 'Message'],
            rows: [
              ['3f2a1c9', 'Add due dates to tasks'],
              ['a91c0de', 'Fix PATCH /api/tasks/:id'],
              ['77be410', 'Add GET /healthz'],
              ['1c0ffee', 'First commit'],
            ],
            hi: [0],
            corner: 'tr',
          },
        ],
      },
    },
    {
      label: 'Push',
      tag: 'concept',
      title: 'Local vs remote: share it on GitHub',
      body:
        'So far your commits live only on your laptop. That is your **local** repo. To share them, you `git push` them to a **remote**, a copy of the repo on a website. TaskBoard’s remote is on **GitHub**. Now your work is backed up, and the team can see it.',
      analogy: 'Your photo album is at home. GitHub is the big shared album at school. Pushing means sticking copies of your new photos into the shared one.',
      deeper:
        'A remote is just a named URL; `git clone` creates one called `origin`. `git remote -v` lists them. `git push origin main` uploads the commits GitHub does not have yet. Git is **distributed**: every clone holds the full history, so you can commit, branch and browse history offline. Use SSH keys or the GitHub CLI (`gh auth login`) to authenticate; never paste tokens into scripts.',
      callout: { kind: 'key', text: 'Committing saves on your laptop. Pushing shares with the team. They are two separate steps.' },
      scene: {
        active: ['local', 'gh'],
        hide: ['mate', 'ci', 'img'],
        hot: ['local-gh'],
        packets: [{ path: ['local', 'gh'], label: 'git push', tone: 'req' }],
      },
    },
    {
      label: 'Pull',
      tag: 'technique',
      title: 'Pull to get your team’s changes',
      body:
        'Your teammate also works on TaskBoard. They push a fix to GitHub. Your laptop doesn’t know about it yet. You run `git pull` to download their new commits. Git **merges** (blends) their changes with yours. Now you both have the same up-to-date history.',
      analogy: 'It’s like checking the shared album at school and copying your friend’s new photos into your album at home.',
      deeper:
        '`git pull` = `git fetch` (download new commits) + `git merge` (or `git pull --rebase` to replay your local commits on top). If you both edited the same lines, Git stops with a **merge conflict**: it marks the file with `<<<<<<<` / `>>>>>>>` and you choose the right result, then `git add` and `git commit`. Pull often to keep conflicts small.',
      scene: {
        active: ['mate', 'local'],
        hide: ['ci', 'img'],
        hot: ['gh-mate', 'local-gh'],
        packets: [
          { path: ['mate', 'gh'], label: 'push fix', tone: 'req' },
          { path: ['gh', 'local'], label: 'git pull', tone: 'res', delay: 1.4 },
        ],
      },
    },
    {
      label: 'SHA → tag',
      tag: 'example',
      title: 'The commit ID follows your code',
      body:
        'Here is why the SHA matters so much. When you push, a robot called a **pipeline** builds TaskBoard. It names the result after the commit: `taskboard-api:3f2a1c9`. Later, anyone can look at the running app and know exactly which code is inside it.',
      analogy: 'It’s like a factory stamping the recipe’s page number on every cake it bakes. If a cake tastes wrong, you know exactly which recipe page to check.',
      deeper:
        'In GitHub Actions the full commit ID is `${{ github.sha }}`; the CI workflow shortens it and runs `docker build -t taskboardacr.azurecr.io/taskboard-api:3f2a1c9 ./api`. This tag is **traceable** (image → commit → PR → author) and **unique**, unlike `latest`. When something breaks in production, `kubectl get deploy taskboard-api -n taskboard -o wide` shows the image tag, and `git show 3f2a1c9` shows the code.',
      callout: { kind: 'tip', text: 'Commit SHA → image tag → running pod. That chain is how you trace any bug back to its code.' },
      scene: {
        active: ['gh', 'ci', 'img'],
        hot: ['gh-ci', 'ci-img'],
        packets: [
          { path: ['local', 'gh'], label: '3f2a1c9', tone: 'req' },
          { path: ['gh', 'ci', 'img'], label: '3f2a1c9', tone: 'data', delay: 1.2 },
        ],
        notes: [{ at: 'img', text: 'taskboard-api:3f2a1c9', pos: 'top', tone: 'ok' }],
      },
    },
    {
      label: 'Recap',
      tag: 'recap',
      title: 'Recap',
      body:
        '- **Git** remembers every change to TaskBoard.\n- `git add` picks changes. `git commit` saves a snapshot.\n- Each commit has a unique ID called a **SHA**.\n- `git push` shares with GitHub. `git pull` brings in the team’s work.\n- The SHA becomes the image name, so you can trace running code back to its commit.',
      deeper:
        '- Working tree → index (`git add`) → local repo (`git commit`) → remote (`git push`).\n- Commits form an immutable chain identified by content hashes.\n- Git is distributed: every clone has the full history.\n- `git pull` = fetch + merge (or rebase); resolve conflicts early and often.\n- Tag images with the short SHA (`git rev-parse --short HEAD`) for traceability.',
      scene: { active: ['work', 'stage', 'local', 'gh', 'mate', 'ci', 'img'] },
    },
  ],
  devNotes: [
    'Commit small, focused changes with messages that explain *why*. Many teams use Conventional Commits (`feat:`, `fix:`, `chore:`) so tools can generate release notes automatically.',
    'Add a `.gitignore` early: `node_modules/`, `dist/`, `.env`, `*.log`. Once a secret is committed, treat it as leaked: rotate it, then purge history with `git filter-repo`.',
    'Use `git revert` to undo commits on shared branches; `git reset --hard` and force-pushes rewrite history others already have.',
    'Turn on GitHub secret scanning and push protection so accidental credentials are blocked before they land on the remote.',
    'Tag build artifacts with the commit SHA; it is the single key that links code, pipeline run, image and running pod.',
  ],
  interview: [
    {
      q: 'What is the difference between `git fetch` and `git pull`?',
      a: '`git fetch` downloads new commits and updates remote-tracking branches like `origin/main`, but leaves your working branch untouched, so you can inspect first. `git pull` runs a fetch followed by a merge (or a rebase with `--rebase`) into your current branch. Fetch is safe at any time; pull changes your branch and can produce conflicts.',
    },
    {
      q: 'Why is Git called a distributed version control system?',
      a: 'Every clone contains the complete repository history, not just a working copy. You can commit, branch, diff and read the log offline; the remote (GitHub) is a convention for sharing, not a central server you depend on for every operation. Centralised systems like SVN need the server for commits and history.',
    },
    {
      q: 'Why tag container images with the git commit SHA?',
      a: 'The SHA uniquely and immutably identifies the exact source that produced the image. It gives traceability from a running pod back to the commit, PR and author, makes builds reproducible, and allows precise rollbacks. Mutable tags like `latest` can point to different images over time, so you can never be sure what is actually running.',
    },
    {
      q: 'You accidentally committed an API key and pushed it. What do you do?',
      a: 'First **revoke and rotate** the key, because it must be treated as compromised the moment it reached the remote. Then remove it from history with `git filter-repo` or BFG and force-push, ask collaborators to re-clone, and move the value into a secret store such as Key Vault. Finally enable secret scanning and push protection to prevent repeats.',
    },
  ],
  pitfalls: [
    'Thinking `git commit` backs up your work. It only saves locally; until you push, a lost laptop means lost commits.',
    'Committing `node_modules/`, build output or `.env` files: the repo bloats and secrets leak.',
    'Force-pushing to a shared branch and silently deleting teammates’ commits.',
    'Giant “WIP” commits mixing unrelated changes, which are impossible to review or revert cleanly.',
  ],
};

/* ───────────────────────── Lesson: Branches & pull requests (sequence) ───────────────────────── */
const branchesPrs: Lesson = {
  id: 'dv-branches-prs',
  title: 'Branches & Pull Requests',
  minutes: 12,
  level: 'Beginner',
  summary: 'Each change to TaskBoard is built on its own branch, checked by robots and reviewed by a teammate before it joins `main`.',
  bigIdea: 'Working on a branch is like cooking a new dish in a side kitchen: the head chef tastes it and the food inspector checks it before it goes on the restaurant’s menu.',
  learn: [
    'What a branch is and why you never work directly on `main`',
    'How a pull request asks the team to accept your change',
    'How code review and automatic checks catch problems early',
    'How branch protection rules keep `main` safe',
    'The difference between trunk-based development and GitFlow',
  ],
  visual: {
    type: 'sequence',
    actors: [
      { id: 'dev', label: 'You', kind: 'laptop' },
      { id: 'gh', label: 'GitHub', kind: 'git' },
      { id: 'ci', label: 'CI checks', kind: 'pipeline' },
      { id: 'rev', label: 'Reviewer', kind: 'user' },
    ],
    messages: [
      { from: 'dev', to: 'gh', label: 'push feature/due-dates', tone: 'req', detail: 'git push -u origin feature/due-dates' },
      { from: 'dev', to: 'gh', label: 'open pull request #42', tone: 'req', detail: 'feature/due-dates → main' },
      { from: 'gh', to: 'ci', label: 'run ci.yml on the PR', tone: 'ctrl', detail: 'lint, unit tests, build image' },
      { from: 'ci', to: 'gh', label: 'checks passed ✓', tone: 'ok' },
      { from: 'gh', to: 'rev', label: 'review requested', tone: 'ctrl', detail: 'CODEOWNERS picks the reviewer' },
      { from: 'rev', to: 'gh', label: 'changes requested', tone: 'bad', detail: 'Please add a test for empty titles' },
      { from: 'dev', to: 'gh', label: 'push fix commit', tone: 'req' },
      { from: 'gh', to: 'ci', label: 're-run checks', tone: 'ctrl' },
      { from: 'ci', to: 'gh', label: 'all checks passed ✓', tone: 'ok' },
      { from: 'rev', to: 'gh', label: 'approved ✓', tone: 'ok' },
      { from: 'dev', to: 'rev', label: 'Squash-merged into main', tone: 'ok', note: true },
    ],
  },
  steps: [
    {
      label: 'Crowded main',
      tag: 'problem',
      title: 'Everyone editing the same copy',
      body:
        'TaskBoard’s main copy of the code lives on a branch called `main`. It is what users will get. If five people change `main` directly, half-finished work slips in. One broken line and the whole app stops. You need a safe place to work first.',
      analogy: 'Imagine five cooks all stirring the same pot of soup while it is being served. One wrong pinch of salt and every customer’s bowl is ruined.',
      deeper:
        'Committing straight to `main` means untested, unreviewed code reaches the branch that CD deploys from. Conflicting edits pile up, and a single bad push can break the build for everyone. The fix is a workflow: short-lived **feature branches**, merged through a **pull request** that must pass automated checks and human review.',
      scene: { upTo: 0 },
    },
    {
      label: 'Branch',
      tag: 'concept',
      title: 'A branch is your own side kitchen',
      body:
        'A **branch** is your own copy of the code where you can try things safely. You create `feature/due-dates` and add due dates to TaskBoard there. `main` stays untouched while you work. When you are done, you push your branch to GitHub.',
      analogy: 'It’s like cooking a new dish in a side kitchen. The main kitchen keeps serving customers while you experiment.',
      deeper:
        'A branch is just a lightweight, movable pointer to a commit. `git switch -c feature/due-dates` (or `git checkout -b`) creates it from your current commit. Commit as usual, then `git push -u origin feature/due-dates` publishes it and sets upstream tracking. Keep branches short-lived (hours to a couple of days) and rebase or merge `main` in often to avoid big conflicts.',
      callout: { kind: 'key', text: 'Branches are cheap. Make a new one for every feature or fix.' },
      scene: { upTo: 1 },
    },
    {
      label: 'Pull request',
      tag: 'concept',
      title: 'A pull request asks “may I join main?”',
      body:
        'Next you open a **pull request**, or **PR** (a request to pull your branch into `main`). It shows every line you changed, with a title and a note explaining why. It is where the team talks about your change before it is accepted.',
      analogy: 'It’s like bringing your new dish to the head chef and saying, “Here is the recipe. Can it go on the menu?”',
      deeper:
        'Open it in the web UI or with `gh pr create --base main --head feature/due-dates --fill`. A good PR is small (ideally under ~400 changed lines), has a clear description, links an issue (`Closes #37`) and includes tests. Draft PRs signal work in progress. GitLab calls the same thing a **merge request**; Azure Repos also uses “pull request”.',
      scene: { upTo: 2 },
    },
    {
      label: 'Checks',
      tag: 'technique',
      title: 'Robots check it first',
      body:
        'As soon as the PR opens, **CI** (continuous integration: robots that test every change) starts. It checks the code style, runs the TaskBoard tests and tries to build the app. A green tick means “all good”. A red cross means something broke.',
      analogy: 'Think of a food inspector who tastes every new dish for safety before the head chef even looks at it.',
      deeper:
        '`ci.yml` triggers with `on: pull_request: branches: [main]`. It runs `actions/checkout@v4`, `npm ci`, `npm run lint`, `npm test` and `docker build` for `taskboard-api` and `taskboard-web`. Each job reports a **status check** on the PR’s latest commit. PR builds should not push to ACR or deploy; they only prove the merge result is healthy.',
      scene: { upTo: 4, hi: [2, 3] },
    },
    {
      label: 'Review',
      tag: 'technique',
      title: 'A teammate reviews the code',
      body:
        'Now a person looks too. In **code review**, a teammate reads your changes and leaves comments. Here the reviewer says, “Please add a test for tasks with an empty title.” Review catches mistakes, shares knowledge and keeps TaskBoard’s code tidy.',
      analogy: 'The head chef tastes your dish and says, “Good, but it needs a pinch more salt.” You go back and fix it.',
      deeper:
        'Reviewers can comment, approve or **request changes**. A `CODEOWNERS` file (e.g. `/api/ @taskboard/backend`) auto-assigns the right reviewers per folder. Good reviews focus on correctness, security, readability and tests, not personal style (let the linter handle that). Use suggested changes for small fixes and keep the conversation on the PR so the reasoning is recorded.',
      callout: { kind: 'tip', text: 'Be kind in reviews. Comment on the code, not the person.' },
      scene: { upTo: 6, hi: [4, 5] },
    },
    {
      label: 'Fix',
      tag: 'example',
      title: 'Fix, push, check again',
      body:
        'You add the missing test on the same branch and push again. The PR updates by itself. The robots run all the checks again on your new commit. Everything turns green. You don’t need a new PR, just another commit.',
      analogy: 'You add the salt in the side kitchen and bring the dish back. The inspector tastes it again, because it changed.',
      deeper:
        'Every push to the PR branch triggers a new `pull_request` run (event type `synchronize`). GitHub can dismiss stale approvals when new commits arrive, so reviewers re-check what changed. Use `concurrency: { group: ${{ github.ref }}, cancel-in-progress: true }` in the workflow to cancel outdated runs and save runner minutes.',
      scene: { upTo: 9, hi: [6, 7, 8] },
    },
    {
      label: 'Protection',
      tag: 'concept',
      title: 'Rules that guard main',
      body:
        '**Branch protection rules** are locks on `main`. For TaskBoard they say: nobody may push to `main` directly, every PR needs one approval, and all checks must pass. Even the team lead must follow them. So broken code cannot sneak in, even by accident.',
      analogy: 'It’s like a kitchen rule: no dish reaches the menu without the inspector’s stamp and the head chef’s OK. No exceptions, not even for the owner.',
      deeper:
        'Configure in **Settings → Rules → Rulesets** (or classic branch protection) for `main`: require a pull request with ≥1 approval, **required status checks** (e.g. `lint`, `test`, `build`) that must pass on an up-to-date branch, dismiss stale approvals, require CODEOWNERS review, block force-pushes and deletions, and optionally require signed commits and linear history. A **merge queue** re-tests PRs in order against the latest `main`.',
      callout: { kind: 'key', text: 'Required checks + required approval = `main` is always in a working state.' },
      scene: { upTo: 10, hi: [8, 9] },
    },
    {
      label: 'Merge',
      tag: 'technique',
      title: 'Merge into main',
      body:
        'Checks are green and the reviewer approved. Now you press **Merge**. Your due-dates feature joins `main`. The branch is deleted, since its job is done. And because `main` changed, the pipeline can now build and ship the new TaskBoard.',
      analogy: 'The new dish is officially on the menu. The side kitchen is cleaned, ready for the next experiment.',
      deeper:
        'GitHub offers three merge methods: **merge commit** (keeps all commits plus a merge commit), **squash** (one tidy commit on `main`, common for feature PRs) and **rebase** (replays commits linearly). After merge, a `push` to `main` triggers CI to build images tagged with the new SHA and CD to deploy. Enable “Automatically delete head branches” to keep the repo clean.',
      scene: { upTo: 11, hi: [10] },
    },
    {
      label: 'Strategies',
      tag: 'tradeoff',
      title: 'Trunk-based vs GitFlow',
      body:
        'Teams pick a branching style. In **trunk-based development**, everyone makes tiny branches and merges into `main` (the trunk) every day. In **GitFlow**, there are long-lived branches like `develop` and `release`. TaskBoard uses trunk-based. It keeps changes small and ships often.',
      analogy: 'Trunk-based is like a kitchen that adds one small dish to the menu every day. GitFlow is like saving up a whole new menu and launching it once a season.',
      deeper:
        '**Trunk-based**: short-lived branches (< 1–2 days), frequent merges to `main`, unfinished work hidden behind **feature flags**, `main` always deployable. It fits CI/CD and is recommended by DORA research. **GitFlow**: `main`, `develop`, `feature/*`, `release/*`, `hotfix/*`; more ceremony and bigger merges, but suits versioned products with scheduled releases or several supported versions. GitHub Flow is the lightweight middle: feature branch → PR → `main`.',
      scene: { upTo: 11, hi: [0, 10] },
    },
    {
      label: 'Recap',
      tag: 'recap',
      title: 'Recap',
      body:
        '- Work on a **branch**, never directly on `main`.\n- A **PR** asks to merge your branch into `main`.\n- Robots run checks, and a teammate reviews.\n- **Branch protection** makes checks and approval required.\n- TaskBoard uses **trunk-based development**: small branches, merged often.',
      deeper:
        '- `git switch -c feature/x` → push → `gh pr create`.\n- CI status checks run on every PR commit; failures block merge.\n- CODEOWNERS + required reviews + dismiss stale approvals.\n- Rulesets: no direct pushes, no force-push, checks up to date, optional merge queue.\n- Squash merge into `main` triggers the build and deploy of a new SHA-tagged image.',
      scene: { upTo: 11 },
    },
  ],
  devNotes: [
    'Keep PRs small and single-purpose; review quality drops sharply on large diffs.',
    'Make the required status check names stable (job names in `ci.yml`); renaming a job silently breaks branch protection until you update the rule.',
    'Use `pull_request` (not `pull_request_target`) for building untrusted code from forks, and give workflows the minimum `permissions:`.',
    'Hide unfinished features behind feature flags so you can merge to `main` daily without exposing them to users.',
    'Add a PR template (`.github/pull_request_template.md`) with a checklist: tests, migration needed, screenshots, rollback plan.',
  ],
  interview: [
    {
      q: 'What are required status checks and why do they matter?',
      a: 'They are branch protection settings that block merging a PR until named CI jobs (for example `lint`, `test`, `build`) report success on the PR’s latest commit, optionally against an up-to-date base. They guarantee that everything reaching `main` compiled and passed tests, so the branch CD deploys from is always releasable.',
    },
    {
      q: 'Compare trunk-based development and GitFlow.',
      a: 'Trunk-based development uses short-lived branches merged into `main` at least daily, with feature flags hiding incomplete work; `main` is always deployable, which fits continuous delivery. GitFlow keeps long-lived `develop` and `release` branches plus hotfix branches, adding process and larger merges, but it suits products with scheduled releases or several supported versions in parallel.',
    },
    {
      q: 'Merge commit, squash or rebase: when would you use each?',
      a: '**Squash** collapses a feature branch into one commit on `main`, giving a clean history where each commit maps to a PR; great for trunk-based teams. **Rebase** keeps individual commits but linear, useful when each commit is meaningful. **Merge commits** preserve the exact branch topology, helpful for long-lived release branches. Whatever you pick, enforce it consistently.',
    },
  ],
  pitfalls: [
    'Long-lived feature branches that drift from `main` for weeks and end in a painful merge.',
    'Allowing admins to bypass branch protection “just this once”, which is exactly when broken code lands.',
    'Rubber-stamp approvals: approving without reading because CI is green.',
    'Running secrets-enabled workflows on PRs from forks, exposing credentials to untrusted code.',
  ],
};

/* ───────────────────────── Lesson: Versioning & releases (topology) ───────────────────────── */
const versioningReleases: Lesson = {
  id: 'dv-versioning-releases',
  title: 'Versions, Tags & Releases',
  minutes: 12,
  level: 'Intermediate',
  summary: 'TaskBoard releases get clear version numbers like v1.4.0, git tags, release notes and image tags that never change meaning.',
  bigIdea: 'Releasing software is like publishing a book: each edition gets a number and a list of what changed, and the printer stamps that edition number on every copy so nobody mixes them up.',
  learn: [
    'What semantic versioning (MAJOR.MINOR.PATCH) means',
    'How a git tag marks the exact commit of a release',
    'Why release notes matter to users and teammates',
    'Why images are tagged with both the SHA and the version',
    'Why `latest` must never be used in production',
  ],
  visual: {
    type: 'topology',
    nodes: [
      { id: 'main', kind: 'git', x: 90, y: 220, label: 'main', sub: 'commit 3f2a1c9', info: 'The commit on main that the team decided to release.' },
      { id: 'tag', kind: 'git', x: 240, y: 100, label: 'Git tag', sub: 'v1.4.0', info: 'A permanent name pointing at commit 3f2a1c9.' },
      { id: 'notes', kind: 'file', x: 240, y: 340, label: 'Release notes', sub: 'v1.4.0', info: 'A human-readable list of what changed in this release.' },
      { id: 'ci', kind: 'pipeline', x: 390, y: 220, label: 'Release pipeline', sub: 'cd.yml', info: 'Runs when a v* tag is pushed: builds, tags and publishes the release.' },
      { id: 'acr', kind: 'registry', x: 560, y: 220, label: 'ACR', sub: 'taskboardacr', info: 'taskboardacr.azurecr.io stores the taskboard-api and taskboard-web images.' },
      { id: 'aks', kind: 'k8s', x: 700, y: 110, label: 'AKS prod', sub: 'aks-taskboard', info: 'The production cluster, namespace taskboard.' },
      { id: 'dev', kind: 'laptop', x: 700, y: 340, label: 'Dev laptop', sub: 'docker pull', info: 'A developer pulling an image to debug locally.' },
    ],
    links: [
      { from: 'main', to: 'tag', label: 'git tag' },
      { from: 'main', to: 'notes', dashed: true },
      { from: 'tag', to: 'ci', label: 'on: push tags' },
      { from: 'ci', to: 'acr', label: 'push' },
      { from: 'acr', to: 'aks', label: 'pull' },
      { from: 'acr', to: 'dev', dashed: true, label: 'pull' },
    ],
  },
  steps: [
    {
      label: 'Which one?',
      tag: 'problem',
      title: '“Which TaskBoard is running?”',
      body:
        'A user reports a bug. Your boss asks, “Which version of TaskBoard is live right now?” Someone says, “The new one.” But which new one? There were ten changes this week. Without clear version names, nobody can say what is running or what changed.',
      analogy: 'Imagine a library where every edition of a book has the same cover and no edition number. Nobody can tell if a typo was fixed in their copy.',
      deeper:
        'Without explicit versions, you can’t answer basic operational questions: what is deployed, what changed since the last deploy, what to roll back to, and which customers are affected. A release process gives each shippable state a **name** (version), a **pointer** in git (tag), a **story** (release notes) and **immutable artifacts** (images tagged with SHA and version).',
      scene: {
        active: ['aks'],
        hide: ['tag', 'notes', 'ci', 'dev'],
        dim: ['main', 'acr'],
        notes: [{ at: 'aks', text: 'Which code is\nrunning here? 🤔', pos: 'bottom', tone: 'bad' }],
      },
    },
    {
      label: 'SemVer',
      tag: 'concept',
      title: 'Three numbers that tell a story',
      body:
        '**Semantic versioning** uses three numbers: `MAJOR.MINOR.PATCH`, like **v1.4.0**. Fix a small bug? Bump the last number. Add a feature, like due dates? Bump the middle one. Make a change that breaks old apps? Bump the first. Anyone can guess how big a change is just from the number.',
      analogy: 'Think of book editions. A typo fix is a new printing. A new chapter is a new edition. A full rewrite is a brand-new book.',
      deeper:
        '**SemVer 2.0**: increment **MAJOR** for incompatible API changes (e.g. removing `PATCH /api/tasks/:id`), **MINOR** for backwards-compatible features (due dates → v1.4.0), **PATCH** for backwards-compatible fixes (v1.4.1). Pre-releases look like `v1.5.0-rc.1`. With Conventional Commits, tools like release-please or semantic-release compute the next version from `feat:` / `fix:` / `BREAKING CHANGE:` messages.',
      callout: { kind: 'key', text: 'MAJOR = breaks things. MINOR = new feature. PATCH = bug fix.' },
      scene: {
        active: ['main'],
        hide: ['tag', 'notes', 'ci', 'dev', 'aks'],
        dim: ['acr'],
        tables: [
          {
            title: 'Semantic versioning',
            cols: ['Change', 'From', 'To'],
            rows: [
              ['Bug fix', 'v1.3.2', 'v1.3.3'],
              ['New feature', 'v1.3.2', 'v1.4.0'],
              ['Breaking change', 'v1.4.0', 'v2.0.0'],
            ],
            hi: [1],
            corner: 'tr',
          },
        ],
      },
    },
    {
      label: 'Git tag',
      tag: 'technique',
      title: 'A tag pins the version to a commit',
      body:
        'The team decides commit `3f2a1c9` is ready. You add a **git tag** called `v1.4.0` to it. A tag is a permanent name sticker on one commit. Unlike a branch, it never moves. Years later, `v1.4.0` still points to the very same code.',
      analogy: 'It’s like the printer writing “Edition 1.4” on the master copy of the book and locking it in a drawer.',
      deeper:
        'Create an **annotated** tag (stores tagger, date and message, and can be signed): `git tag -a v1.4.0 -m "Due dates for tasks" 3f2a1c9`, then `git push origin v1.4.0`. List with `git tag -l "v1.*"`, inspect with `git show v1.4.0`. Protect `v*` tags with a ruleset so they can’t be deleted or moved; re-pointing a published tag breaks everyone’s trust in it.',
      scene: {
        active: ['main', 'tag'],
        hide: ['notes', 'ci', 'dev', 'aks'],
        dim: ['acr'],
        hot: ['main-tag'],
        packets: [{ path: ['main', 'tag'], label: 'v1.4.0', tone: 'ctrl' }],
      },
    },
    {
      label: 'Notes',
      tag: 'concept',
      title: 'Release notes: what changed',
      body:
        '**Release notes** are a short list of what is new in this version. For v1.4.0: “Tasks can now have due dates. Fixed a bug when ticking off tasks.” Users read them to learn what is new. Your team reads them to know what might cause trouble.',
      analogy: 'It’s like the “What’s new in this edition” page at the front of a book.',
      deeper:
        'Generate them from merged PRs: `gh release create v1.4.0 --generate-notes`, or let release-please maintain `CHANGELOG.md` from Conventional Commits. Group by Features, Fixes and Breaking changes, link PRs, and call out operational items such as a new DB migration (`002_add_due_date.sql`) or new config keys in `taskboard-config`. A GitHub Release can also attach artifacts like the SBOM.',
      scene: {
        active: ['notes', 'tag'],
        hide: ['ci', 'dev', 'aks'],
        dim: ['acr'],
        hot: ['main-notes'],
        packets: [{ path: ['main', 'notes'], label: 'changelog', tone: 'data' }],
      },
    },
    {
      label: 'Pipeline',
      tag: 'technique',
      title: 'Pushing the tag starts the release',
      body:
        'Pushing the `v1.4.0` tag to GitHub wakes up the **release pipeline**. This robot builds the TaskBoard images from exactly that tagged commit. Nobody builds a release by hand on their laptop. So every release is made the same way, every time.',
      analogy: 'Once the master copy is stamped, the printing press starts automatically and prints that edition, and only that edition.',
      deeper:
        'In `cd.yml`: `on: push: tags: ["v*"]`. The workflow checks out the tag, derives `VERSION=${GITHUB_REF_NAME}` (`v1.4.0`) and `SHA=$(git rev-parse --short HEAD)`, logs in to Azure via OIDC (`azure/login@v2`), then builds or promotes the images. Many teams build once on merge to `main` (tag `3f2a1c9`) and on release simply **add** the `v1.4.0` tag to that same image instead of rebuilding.',
      callout: { kind: 'tip', text: 'Build once, promote everywhere. A release should reuse the image that was already tested.' },
      scene: {
        active: ['tag', 'ci'],
        hide: ['dev', 'aks'],
        hot: ['tag-ci'],
        packets: [{ path: ['main', 'tag', 'ci'], label: 'v1.4.0', tone: 'ctrl' }],
      },
    },
    {
      label: 'Two tags',
      tag: 'concept',
      title: 'One image, two name tags',
      body:
        'The pipeline pushes the image to **ACR** (Azure’s storage shelf for app images). It gives the image two tags: `3f2a1c9` (the commit) and `v1.4.0` (the version). Both point to the very same image. The SHA helps developers trace code. The version helps humans talk about releases.',
      analogy: 'It’s like a book with both a printer’s serial number inside and “Edition 1.4” on the cover. Same book, two useful labels.',
      deeper:
        '`az acr import` or `docker buildx imagetools create -t taskboardacr.azurecr.io/taskboard-api:v1.4.0 taskboardacr.azurecr.io/taskboard-api:3f2a1c9` adds a tag without rebuilding. Both tags resolve to one **digest** (`sha256:…`), the true content address. Check with `az acr repository show-tags -n taskboardacr --repository taskboard-api`. Add OCI labels like `org.opencontainers.image.revision=3f2a1c9` for extra traceability.',
      scene: {
        active: ['acr'],
        hide: ['dev', 'aks'],
        hot: ['ci-acr'],
        packets: [{ path: ['ci', 'acr'], label: ':3f2a1c9 + :v1.4.0', tone: 'data' }],
        tables: [
          {
            title: 'taskboard-api tags',
            cols: ['Tag', 'Digest'],
            rows: [
              ['v1.4.0', 'sha256:9b1e…'],
              ['3f2a1c9', 'sha256:9b1e…'],
              ['v1.3.2', 'sha256:44ac…'],
            ],
            hi: [0, 1],
            corner: 'tr',
          },
        ],
      },
    },
    {
      label: 'Not latest',
      tag: 'problem',
      title: 'Why `latest` is a trap',
      body:
        'Images can also have a tag called `latest`. It sounds handy, but it keeps moving to whatever was pushed last. If production asks for `latest`, one server might get Monday’s TaskBoard and another Friday’s. You can’t tell what is running, and you can’t go back.',
      analogy: 'Imagine ordering “the newest edition” of a book. Two friends order on different days and get different books, and nobody knows which is which.',
      deeper:
        '`latest` is just a default tag name, not “the newest stable”. With `image: taskboard-api:latest`, pods scheduled at different times can pull different digests, `kubectl rollout undo` has nothing meaningful to roll back to, and GitOps tools can’t detect drift because the manifest never changes. Kubernetes also defaults `imagePullPolicy: Always` for `:latest`, adding pull latency and a hard dependency on the registry.',
      callout: { kind: 'warn', text: 'Never use `latest` in production. Always use a fixed version or SHA.' },
      scene: {
        active: ['aks', 'dev'],
        hot: ['acr-aks', 'acr-dev'],
        packets: [
          { path: ['acr', 'aks'], label: ':latest = ?', tone: 'bad' },
          { path: ['acr', 'dev'], label: ':latest = ?', tone: 'bad', delay: 0.8 },
        ],
        notes: [{ at: 'aks', text: 'Mon or Fri code?\nNobody knows.', pos: 'left', tone: 'bad' }],
      },
    },
    {
      label: 'Pin it',
      tag: 'technique',
      title: 'Deploy a pinned version',
      body:
        'Instead, production asks for `taskboard-api:v1.4.0` by name. Every server gets the exact same image. If v1.4.0 has a bug, you go back by asking for `v1.3.2`. You know exactly what you are leaving and what you are returning to.',
      analogy: 'It’s like ordering “Edition 1.4” by number. Everyone gets the same book, and you can always reorder Edition 1.3 if 1.4 has a misprint.',
      deeper:
        'In the Helm values: `image.repository: taskboardacr.azurecr.io/taskboard-api`, `image.tag: v1.4.0` (or pin the digest: `taskboard-api@sha256:9b1e…`). Deploy with `helm upgrade --install taskboard ./helm/taskboard -n taskboard --set image.tag=v1.4.0`. To roll back, run `helm rollback taskboard` or, with GitOps, revert the commit that bumped the tag and let Argo CD sync `v1.3.2` back.',
      scene: {
        active: ['acr', 'aks'],
        dim: ['dev'],
        hot: ['acr-aks'],
        packets: [
          { path: ['acr', 'aks'], label: 'v1.4.0', tone: 'ok' },
          { path: ['acr', 'aks'], label: 'rollback v1.3.2', tone: 'ctrl', delay: 2.2 },
        ],
        notes: [{ at: 'aks', text: 'taskboard-api:v1.4.0', pos: 'left', tone: 'ok' }],
      },
    },
    {
      label: 'Recap',
      tag: 'recap',
      title: 'Recap',
      body:
        '- **Semantic versioning**: MAJOR.MINOR.PATCH, like v1.4.0.\n- A **git tag** pins a version to one commit forever.\n- **Release notes** say what changed.\n- Images get two tags: the commit SHA and the version.\n- Never use `latest` in production. Pin an exact version.',
      deeper:
        '- SemVer communicates compatibility; automate bumps from Conventional Commits.\n- Annotated, protected `v*` tags trigger the release workflow.\n- Generate notes from PRs; flag migrations and config changes.\n- Build once (SHA tag), promote by adding the version tag; both share one digest.\n- Pin tags or digests in Helm values; roll back by redeploying the previous version.',
      scene: { active: ['main', 'tag', 'notes', 'ci', 'acr', 'aks'], dim: ['dev'] },
    },
  ],
  devNotes: [
    'Automate versioning: release-please or semantic-release derives the next SemVer from commit messages and opens a release PR with the changelog.',
    'Build once per commit and promote the same digest through environments by adding tags; rebuilding at release time can produce a different image.',
    'Enable tag immutability where possible (ACR `az acr repository update --write-enabled false` on release tags, or ACR tag locking) so `v1.4.0` can never be overwritten.',
    'Expose the version at runtime, e.g. `GET /healthz` returns `{ version: "v1.4.0", commit: "3f2a1c9" }`, so anyone can check what is running.',
  ],
  interview: [
    {
      q: 'Why should you never deploy `:latest` to production?',
      a: '`latest` is a mutable tag that points to whatever was pushed last. Different pods can pull different digests, you lose a reliable record of what is running, rollbacks have no fixed target, and GitOps cannot detect a change because the manifest text is identical. Use immutable version or SHA tags, or pin by digest.',
    },
    {
      q: 'What is the difference between a lightweight and an annotated git tag?',
      a: 'A lightweight tag is just a name pointing at a commit. An annotated tag is a full git object with the tagger, date, message and an optional GPG/SSH signature. Releases should use annotated (ideally signed) tags because they record who released what and when, and `git describe` uses them by default.',
    },
    {
      q: 'How do you decide between bumping MINOR and MAJOR?',
      a: 'Ask whether existing consumers must change. Adding an optional `dueDate` field to `POST /api/tasks` is backwards compatible, so it is MINOR. Renaming `title` to `name`, removing an endpoint or changing response shapes breaks clients, so it is MAJOR. For APIs, many teams also version the URL (`/api/v2`) to run both side by side.',
    },
  ],
  pitfalls: [
    'Moving or re-pushing an existing release tag, so `v1.4.0` means different code to different people.',
    'Rebuilding the image at release time instead of promoting the tested one, shipping untested bits.',
    'Bumping versions by hand and forgetting, leaving two different releases both called v1.3.2.',
    'Using `latest` or `stable` tags in Kubernetes manifests.',
  ],
};

/* ───────────────────────── Chapter ───────────────────────── */
const chapter: Chapter = {
  id: 'dv-git',
  num: 3,
  title: 'Git & Teamwork',
  blurb: 'How the TaskBoard team saves every change with Git, reviews it in pull requests, and names each release so it can be traced and rolled back.',
  lessons: [gitBasics, branchesPrs, versioningReleases],
  quiz: [
    {
      q: 'You ran `git commit` but your teammate can’t see your change on GitHub. Why?',
      options: [
        'Commits are only visible after a code review',
        'You still need to `git push` the commit to the remote',
        'GitHub takes about an hour to sync',
        'You forgot to run `git add` after committing',
      ],
      answer: 1,
      explain: 'A commit is saved only in your local repo. `git push` uploads it to the remote on GitHub.',
    },
    {
      q: 'What does a commit SHA identify?',
      options: [
        'The developer who wrote the code',
        'The branch the code lives on',
        'One exact snapshot of the project, by a hash of its content',
        'The version number shown to users',
      ],
      answer: 2,
      explain: 'The SHA is a content hash of the commit (tree, parent, author, message), so it uniquely and immutably names that snapshot.',
    },
    {
      q: 'A developer pushed directly to `main` and broke the build. Which setting would have prevented it?',
      options: [
        'A `.gitignore` file',
        'Enabling GitHub Pages',
        'Using annotated tags',
        'A branch protection rule requiring a PR with passing status checks',
      ],
      answer: 3,
      explain: 'Branch protection (or rulesets) can block direct pushes and require PRs whose CI checks pass before merging.',
    },
    {
      q: 'Your team merges small branches into `main` several times a day and hides unfinished work behind feature flags. What is this called?',
      options: [
        'Trunk-based development',
        'GitFlow',
        'Release branching',
        'Forking workflow',
      ],
      answer: 0,
      explain: 'Trunk-based development keeps branches short-lived and `main` always deployable, using flags for incomplete features.',
    },
    {
      q: 'TaskBoard v1.4.0 adds an optional due date to tasks without breaking existing clients. A later release fixes a typo in an error message. What is its version?',
      options: ['v2.0.0', 'v1.5.0', 'v1.4.1', 'v1.4.0-fix'],
      answer: 2,
      explain: 'A backwards-compatible bug fix bumps only the PATCH number: v1.4.0 → v1.4.1.',
    },
    {
      q: 'Two pods of `taskboard-api` behave differently, although both use `image: taskboard-api:latest`. What is the most likely cause?',
      options: [
        'Kubernetes always runs two versions for safety',
        '`latest` was re-pushed between the pods’ pulls, so they run different images',
        'The pods use different git branches at runtime',
        'The HPA changed the image',
      ],
      answer: 1,
      explain: '`latest` is a moving tag. Pods pulled at different times can get different digests, which is why production should pin a version or digest.',
    },
    {
      q: 'Why does the TaskBoard pipeline tag the same image with both `3f2a1c9` and `v1.4.0`?',
      options: [
        'Registries require at least two tags per image',
        'The SHA makes the image smaller',
        'Kubernetes only accepts version tags',
        'The SHA traces the image to its exact commit; the version is a friendly release name',
      ],
      answer: 3,
      explain: 'Both tags point to the same digest. The SHA gives code traceability, and the SemVer tag is what humans and release notes refer to.',
    },
  ],
  terms: {
    SHA: { full: 'Secure Hash Algorithm', desc: 'The hash Git uses to give every commit a unique ID, often shortened to 7 characters like 3f2a1c9.' },
    PR: { full: 'Pull Request', desc: 'A request to merge one branch into another, with a diff, discussion, review and automated checks.' },
    CI: { full: 'Continuous Integration', desc: 'Automatically building and testing every change as soon as it is pushed.' },
    CD: { full: 'Continuous Delivery / Deployment', desc: 'Automatically releasing every change that passes CI to an environment, up to production.' },
    SemVer: { full: 'Semantic Versioning', desc: 'Version numbers of the form MAJOR.MINOR.PATCH that signal breaking changes, features and fixes.' },
    ACR: { full: 'Azure Container Registry', desc: 'Azure’s private registry for container images, e.g. taskboardacr.azurecr.io.' },
    AKS: { full: 'Azure Kubernetes Service', desc: 'Azure’s managed Kubernetes: Azure runs the control plane, you run the worker nodes and workloads.' },
    OIDC: { full: 'OpenID Connect', desc: 'An identity protocol; pipelines use it to get short-lived Azure tokens without stored secrets.' },
    SBOM: { full: 'Software Bill of Materials', desc: 'A list of every package and version inside a piece of software or an image.' },
    OCI: { full: 'Open Container Initiative', desc: 'The open standard for container image formats, registries and runtimes.' },
    DORA: { full: 'DevOps Research and Assessment', desc: 'Research group behind the four key metrics: deployment frequency, lead time, change failure rate and time to restore.' },
    GPG: { full: 'GNU Privacy Guard', desc: 'An encryption tool often used to sign git commits and tags.' },
    CLI: { full: 'Command-Line Interface', desc: 'A program you drive by typing commands, like `git`, `gh`, `az` or `kubectl`.' },
    UI: { full: 'User Interface', desc: 'The screens and buttons people use to work with an app or website.' },
    SVN: { full: 'Subversion', desc: 'An older, centralised version control system that needs a server for commits and history.' },
    WIP: { full: 'Work In Progress', desc: 'Unfinished work; a “WIP” commit or draft PR is not ready to merge.' },
    DB: { full: 'Database', desc: 'Where an app stores its data; TaskBoard uses PostgreSQL 16.' },
  },
};

export default chapter;
