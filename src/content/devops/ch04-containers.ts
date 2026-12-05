import type { Chapter, Lesson } from '../types';

/* ───────────────────────── Lesson: Why containers (stack + compare) ───────────────────────── */
const whyContainers: Lesson = {
  id: 'dv-why-containers',
  title: 'Why Containers?',
  minutes: 11,
  level: 'Beginner',
  summary: 'A container packs TaskBoard together with everything it needs, so it runs the same on your laptop, in CI and on AKS.',
  bigIdea: 'A container is like a shipping container: whatever is packed inside, every ship, crane and truck in the world knows how to carry it the same way.',
  learn: [
    'Why “it works on my machine” happens',
    'What a container packs: code, runtime and libraries',
    'The difference between an image and a container',
    'How containers differ from virtual machines',
    'Why the same image can run on a laptop, in CI and on AKS',
  ],
  visual: {
    type: 'stack',
    layers: [
      { name: 'TaskBoard API code', sub: 'server.js, routes/, db/', tone: 'data', info: 'The code your team wrote for taskboard-api.' },
      { name: 'npm libraries', sub: 'express, pg', tone: 'res', info: 'The exact package versions from package-lock.json, installed with npm ci.' },
      { name: 'Node.js 20 runtime', sub: 'node binary', tone: 'res', info: 'The program that runs JavaScript on a server.' },
      { name: 'OS files (Alpine Linux)', sub: 'libc, shell, CA certificates', tone: 'ok', info: 'A tiny set of operating-system files, but no kernel.' },
      { name: 'Container runtime', sub: 'containerd · namespaces + cgroups', tone: 'ctrl', info: 'Starts containers from images and keeps them isolated.' },
      { name: 'Host OS kernel', sub: 'Linux, shared by all containers', tone: 'req', info: 'One kernel on the machine; every container on it shares it.' },
      { name: 'Machine', sub: 'laptop, CI runner or AKS node VM', tone: 'bad', info: 'The real or virtual computer underneath.' },
    ],
    compare: {
      title: 'Virtual machine',
      leftTitle: 'Container',
      layers: [
        { name: 'App code', spans: 1, tone: 'data' },
        { name: 'Runtime + libraries', spans: 2, tone: 'res' },
        { name: 'Full guest OS + own kernel', spans: 1, tone: 'ok' },
        { name: 'Hypervisor', spans: 1, tone: 'ctrl' },
        { name: 'Host OS', spans: 1, tone: 'req' },
        { name: 'Hardware', spans: 1, tone: 'bad' },
      ],
    },
  },
  steps: [
    {
      label: 'My machine',
      tag: 'problem',
      title: '“But it works on my machine!”',
      body:
        'TaskBoard’s API runs perfectly on your laptop. On the test server, it crashes. Why? The server has an older Node.js and a different library version. Your laptop had the right pieces by luck. Code alone is not enough. It needs its whole **environment** (everything around it) to match.',
      analogy: 'It’s like sending a cake recipe to a friend whose oven runs hotter and who uses different flour. Same recipe, burnt cake.',
      deeper:
        'Typical drift: Node 18 vs 20, a global `npm install` that pulled newer minor versions, a missing system library (`libc` vs `musl`), different env vars, or a timezone difference. Configuration management tools reduce drift on servers, but each machine still evolves separately. Containers fix this by shipping the app **with** its user-space dependencies as one immutable artifact.',
      scene: { active: [0] },
    },
    {
      label: 'Pack it',
      tag: 'concept',
      title: 'Pack everything into one box',
      body:
        'A **container** packs TaskBoard’s code together with everything it needs. That means the Node.js **runtime** (the program that runs JavaScript), the exact **libraries** (ready-made code like Express) and a few basic system files. Wherever the box goes, everything inside is exactly the same.',
      analogy: 'Think of a shipping container. You pack the goods once at the factory, seal it, and it arrives exactly as packed, whatever ship carries it.',
      deeper:
        'A container image holds the **user space**: your code, `node_modules` installed by `npm ci` from `package-lock.json`, the Node.js binary and a minimal distro filesystem (here Alpine, using musl libc). It does **not** include a kernel. Everything is pinned at build time, so `taskboard-api:3f2a1c9` behaves identically on a MacBook, a GitHub runner and an AKS node.',
      callout: { kind: 'key', text: 'A container = your code + runtime + libraries + basic OS files, sealed together.' },
      scene: {
        active: [0, 1, 2, 3],
        packet: [
          { label: 'Container image', tone: 'ctrl' },
          { label: 'Alpine OS files', tone: 'ok' },
          { label: 'Node.js 20', tone: 'res' },
          { label: 'express, pg', tone: 'res' },
          { label: 'TaskBoard code', tone: 'data' },
        ],
      },
    },
    {
      label: 'Image',
      tag: 'concept',
      title: 'Image vs container',
      body:
        'Two words get mixed up. An **image** is the sealed package, saved as a file. It never changes. A **container** is an image that is running. From one TaskBoard image, you can start one, three or fifty containers. Each one is a fresh copy.',
      analogy: 'The image is like the packing list and sealed goods in the warehouse. A container is that box actually loaded on a ship and moving.',
      deeper:
        'An **image** is a read-only stack of layers plus metadata (entrypoint, env, exposed ports), identified by a digest. A **container** is a running process started from an image, with a thin writable layer on top. `docker build -t taskboard-api:3f2a1c9 ./api` makes the image; `docker run -p 3000:3000 taskboard-api:3f2a1c9` starts a container. `docker images` lists images, `docker ps` lists containers.',
      callout: { kind: 'tip', text: 'Image = recipe card frozen in time. Container = the dish being cooked right now.' },
      scene: {
        active: [4],
        packet: [
          { label: 'Container (running)', tone: 'ok' },
          { label: 'Image taskboard-api:3f2a1c9', tone: 'data' },
        ],
      },
    },
    {
      label: 'Kernel',
      tag: 'concept',
      title: 'Containers share the kernel',
      body:
        'Every computer has a **kernel**: the boss program at the heart of the operating system. It talks to the hardware. Containers don’t bring their own kernel. They all share the one already on the machine. That is why a container starts in under a second and is so small.',
      analogy: 'Many shipping containers ride on one ship. They don’t each bring their own engine. They all share the ship’s engine.',
      deeper:
        'A container is an ordinary Linux process that the shared kernel isolates. There is no boot sequence, so start-up is milliseconds and memory overhead is tiny. Consequence: a Linux image needs a Linux kernel. Docker Desktop on Windows or macOS runs a small Linux VM (WSL 2 on Windows) to provide one. Windows containers exist but need a Windows kernel.',
      scene: { active: [5], flow: 'up' },
    },
    {
      label: 'vs VMs',
      tag: 'tradeoff',
      title: 'Containers vs virtual machines',
      body:
        'Remember **virtual machines** from the operating systems course? A VM pretends to be a whole computer, with its own full operating system and kernel. That makes it big and slow to start. A container shares the kernel, so it is light. VMs give stronger walls. Containers give speed.',
      analogy: 'A VM is like renting a whole house with its own kitchen and boiler. A container is like a flat in a building: your own space, but shared pipes and power.',
      deeper:
        'A VM virtualises **hardware** through a hypervisor; each guest boots a full OS (GBs, tens of seconds). A container virtualises the **OS**: isolated processes on a shared kernel (MBs, sub-second). VMs give stronger isolation (separate kernels), containers give density and speed. In AKS you get both: your containers run on node **VMs** in a VM Scale Set. Kata or confidential containers add VM-level isolation per pod when needed.',
      callout: { kind: 'key', text: 'VM = a whole pretend computer. Container = an isolated app on a shared kernel.' },
      scene: { active: [3, 5], showCompare: true },
    },
    {
      label: 'Isolation',
      tag: 'concept',
      title: 'Invisible walls between boxes',
      body:
        'If containers share the kernel, how do they stay apart? The kernel gives each container its own private view. It sees only its own files, its own programs and its own network. It also gets a fair share of CPU and memory. TaskBoard’s API can’t peek into the database container.',
      analogy: 'Each shipping container has steel walls. The goods in one box can’t spill into the next, even though they share the same ship.',
      deeper:
        'Linux **namespaces** isolate what a process can see: `pid`, `mnt`, `net`, `uts`, `ipc`, `user`. **cgroups** limit what it can use: `docker run --memory 512m --cpus 0.5`, or in Kubernetes `resources.requests/limits`. Extra layers: seccomp profiles, dropped Linux capabilities, read-only root filesystems and running as a non-root user. Because the kernel is shared, a kernel exploit can break out, so keep nodes patched.',
      scene: { active: [4, 5], flow: 'down' },
    },
    {
      label: 'Everywhere',
      tag: 'example',
      title: 'One image, every stop',
      body:
        'Here is the magic for TaskBoard. The pipeline builds the image **once**. That exact image is tested in CI, run on your laptop to debug, and finally started on **AKS** (Azure’s managed Kubernetes) in production. Nothing is rebuilt along the way, so nothing can drift.',
      analogy: 'The same sealed shipping container goes from truck to train to ship to port. Nobody unpacks and repacks it at each stop.',
      deeper:
        'CI runs `docker build -t taskboardacr.azurecr.io/taskboard-api:3f2a1c9 ./api`, runs tests against it, and pushes it to ACR. AKS pulls the identical digest. Configuration that **differs** per environment (DB host, log level) is injected at runtime via env vars, a ConfigMap (`taskboard-config`) and Key Vault secrets, never baked into the image. This is the twelve-factor “build, release, run” separation.',
      callout: { kind: 'tip', text: 'Build once, run anywhere. Change settings, not the image, between environments.' },
      scene: {
        active: [0, 1, 2, 3],
        flow: 'down',
        packet: [
          { label: 'Laptop → CI → AKS', tone: 'req' },
          { label: 'Same image 3f2a1c9', tone: 'ok' },
        ],
      },
    },
    {
      label: 'On AKS',
      tag: 'concept',
      title: 'Where TaskBoard’s boxes will live',
      body:
        'In production, TaskBoard’s containers run on **AKS**. Each worker computer (a **node**) is a virtual machine in Azure. Kubernetes, the container manager, places containers onto those nodes. It restarts them if they crash. Later chapters show exactly how. For now, remember: containers sit on top of VMs.',
      analogy: 'It’s like a big port. The ships (VMs) carry many containers, and the harbour master (Kubernetes) decides which box goes on which ship.',
      deeper:
        'On `aks-taskboard`, each node is an Azure VM (Ubuntu or Azure Linux) in a VM Scale Set, running `containerd` as the runtime (dockershim was removed in Kubernetes 1.24). The kubelet on each node pulls images from ACR and starts containers inside **pods**. Check with `kubectl get nodes -o wide` (shows the container runtime) and `kubectl get pods -n taskboard -o wide`.',
      scene: { active: [4, 5, 6], flow: 'up' },
    },
    {
      label: 'Recap',
      tag: 'recap',
      title: 'Recap',
      body:
        '- “Works on my machine” happens because environments differ.\n- A **container** packs code, runtime and libraries together.\n- An **image** is the sealed package; a container is it running.\n- Containers share the kernel, so they are lighter than **VMs**.\n- TaskBoard’s one image runs on your laptop, in CI and on AKS.',
      deeper:
        '- Images bundle user space, not a kernel; they are immutable and content-addressed.\n- Containers are isolated processes: namespaces for visibility, cgroups for resources.\n- VMs virtualise hardware; containers virtualise the OS. AKS runs containers on VMs.\n- Build once, promote the same digest; inject config at runtime.\n- Runtime on AKS nodes is containerd.',
      scene: { showCompare: true },
    },
  ],
  devNotes: [
    'Keep images environment-agnostic: no `.env` files, URLs or secrets baked in. Inject them at runtime via env vars, ConfigMaps and Key Vault.',
    'Use `docker run --rm -it taskboard-api:3f2a1c9 sh` to poke inside an image when debugging; `docker exec -it <container> sh` for a running one.',
    'Set CPU and memory limits from day one; an unbounded container can starve everything else on the node.',
    'Treat containers as cattle: anything written inside (except volumes) is lost on restart, so keep them stateless.',
  ],
  interview: [
    {
      q: 'What is the difference between a container and a virtual machine?',
      a: 'A VM virtualises hardware: a hypervisor runs full guest operating systems, each with its own kernel, so VMs are large and boot in seconds to minutes but are strongly isolated. A container virtualises the OS: it is an isolated process sharing the host kernel, using namespaces and cgroups, so it is small and starts in milliseconds but has a weaker isolation boundary.',
    },
    {
      q: 'What is the difference between an image and a container?',
      a: 'An image is an immutable, read-only template made of layers plus config such as the entrypoint and env vars, identified by a digest. A container is a running instance of an image with its own writable layer, process namespace and network. One image can back many containers; deleting a container does not touch the image.',
    },
    {
      q: 'Can you run a Linux container on Windows?',
      a: 'Not directly on the Windows kernel, because containers share the host kernel. Docker Desktop runs a lightweight Linux VM (via WSL 2 or Hyper-V) and the containers run inside it. Windows containers do exist, but they need a Windows kernel and Windows base images, and in AKS they run on dedicated Windows node pools.',
    },
  ],
  pitfalls: [
    'Thinking a container is a tiny VM with its own kernel. It is a process on a shared kernel.',
    'Storing data inside the container filesystem and losing it on every restart or redeploy.',
    'Baking environment-specific config or secrets into the image, forcing a rebuild per environment and leaking secrets.',
  ],
};

/* ───────────────────────── Lesson: The Dockerfile (DockerLayers widget) ───────────────────────── */
const dockerfile: Lesson = {
  id: 'dv-dockerfile',
  title: 'The Dockerfile, Line by Line',
  minutes: 14,
  level: 'Intermediate',
  summary: 'The `taskboard-api` Dockerfile is a recipe: each line makes a layer, and a smart line order makes rebuilds take seconds instead of minutes.',
  bigIdea: 'A Dockerfile is like a layered cake recipe: each step adds a layer, and if you change one layer you must rebake that layer and every layer above it, but never the ones below.',
  learn: [
    'What each line of the `taskboard-api` Dockerfile does',
    'How every line becomes a layer, and how the build cache reuses layers',
    'Why line order decides whether builds are fast or slow',
    'How multi-stage builds make the final image smaller',
    'Why to use `.dockerignore` and run as a non-root user',
  ],
  visual: { type: 'custom', widget: 'DockerLayers' },
  steps: [
    {
      label: 'Recipe',
      tag: 'problem',
      title: 'How do you build the box?',
      body:
        'You know TaskBoard should run in a container. But how do you pack it? You could type commands by hand, but you would forget a step. Instead, you write a **Dockerfile**: a short recipe file. Docker reads it from top to bottom and builds the image the same way every time.',
      analogy: 'It’s like a cake recipe card. Anyone who follows it, in any kitchen, gets the same cake.',
      deeper:
        'The Dockerfile lives at `api/Dockerfile`. Build it with `docker build -t taskboard-api:3f2a1c9 ./api`, where `./api` is the **build context** (the files Docker may copy). The full file:\n\n- `FROM node:20-alpine`\n- `WORKDIR /app`\n- `COPY package*.json ./`\n- `RUN npm ci --omit=dev`\n- `COPY . .`\n- `EXPOSE 3000`\n- `CMD ["node", "server.js"]`',
      scene: { change: 'none', order: 'good', multistage: false },
    },
    {
      label: 'FROM',
      tag: 'technique',
      title: '`FROM` and `WORKDIR`: the base',
      body:
        '`FROM node:20-alpine` picks a **base image**: a ready-made starting box that already has Node.js 20 on a tiny Linux called Alpine. `WORKDIR /app` makes a folder called `/app` and moves into it. Everything after happens there. If you change the base, everything must be rebuilt.',
      analogy: 'The base image is the cake tin and sponge you buy ready-made. Swap the sponge and every layer on top must be redone.',
      deeper:
        '`FROM` sets the parent image. `node:20-alpine` is ~45 MB versus ~400 MB for `node:20` (Debian). Pin more tightly for reproducibility, e.g. `node:20.18-alpine3.20`, or by digest `node:20-alpine@sha256:…`. Note Alpine uses musl libc, which can break some native modules; `node:20-slim` is the Debian alternative. `WORKDIR` creates the directory if missing and sets the working directory for later `RUN`, `COPY` and `CMD` instructions.',
      callout: { kind: 'warn', text: 'Changing the `FROM` line rebuilds every layer. That is the slowest kind of change.' },
      scene: { change: 'base', order: 'good', multistage: false },
    },
    {
      label: 'Deps',
      tag: 'technique',
      title: 'Install the libraries first',
      body:
        'Next, `COPY package*.json ./` copies only the shopping list of libraries. Then `RUN npm ci` installs them. Why not copy all the code first? Because the library list rarely changes. Keeping it separate lets Docker skip this slow step most of the time.',
      analogy: 'It’s like baking the heavy bottom layer of the cake first. You only rebake it when the ingredients list changes.',
      deeper:
        '`package*.json` matches `package.json` and `package-lock.json`. `npm ci` installs exactly what the lockfile says, fails if the two disagree, and is faster and more reproducible than `npm install`. `--omit=dev` skips test tools in the runtime image. This layer’s cache key is the checksum of the copied files, so it only re-runs when dependencies change. Add `--mount=type=cache,target=/root/.npm` with BuildKit to reuse the npm cache.',
      scene: { change: 'deps', order: 'good', multistage: false },
    },
    {
      label: 'Code',
      tag: 'technique',
      title: 'Copy the code, open the door, start',
      body:
        '`COPY . .` copies the rest of TaskBoard’s API code. `EXPOSE 3000` notes that the app listens on **port** 3000 (its door number). `CMD ["node", "server.js"]` says which command starts the app. When you change your code, only these last quick layers are rebuilt.',
      analogy: 'Your code is the icing on top. Change the icing and you redo just the icing, not the whole cake.',
      deeper:
        '`COPY . .` copies the build context (minus `.dockerignore` entries) into `/app`. `EXPOSE` is documentation only; it doesn’t publish the port. You still need `docker run -p 3000:3000` locally, or a Kubernetes Service (`taskboard-api`, port 80 → targetPort 3000). Use the **exec form** `CMD ["node", "server.js"]` (not shell form) so Node is PID 1 and receives `SIGTERM` for graceful shutdown.',
      scene: { change: 'code', order: 'good', multistage: false },
    },
    {
      label: 'Layers',
      tag: 'concept',
      title: 'Every line is a layer',
      body:
        'Each line in the Dockerfile makes a **layer**: a thin slice of changes stacked on the one below. Docker remembers layers it already built. This memory is called the **build cache**. If nothing changed, Docker reuses the old layer instantly. That is a **cache hit**. If something changed, it rebuilds. That is a **cache miss**.',
      analogy: 'Think of a stack of cake layers in the fridge. If the recipe for a layer hasn’t changed, you just take the ready one out of the fridge.',
      deeper:
        '`RUN`, `COPY` and `ADD` create filesystem layers; `WORKDIR`, `EXPOSE`, `CMD`, `ENV` add metadata. The cache key for a step is its instruction text plus the parent layer, and for `COPY` the checksums of the copied files. **A miss invalidates every later step.** Inspect layers with `docker history taskboard-api:3f2a1c9`. Layers are shared between images and only uploaded once to ACR, so a good order also speeds up pushes and pulls.',
      callout: { kind: 'key', text: 'Change one layer and Docker rebuilds that layer and everything after it.' },
      scene: { change: 'none', order: 'good', multistage: false },
    },
    {
      label: 'Bad order',
      tag: 'problem',
      title: 'The wrong order makes every build slow',
      body:
        'Now try the bad order: copy **all** the code first, then run `npm ci`. You change one word in TaskBoard’s code. Docker sees the code layer changed, so it must redo everything after it, including installing every library again. Each tiny change now costs minutes.',
      analogy: 'It’s like putting the icing in the middle of the cake. Every time you touch the icing, you must rebake all the layers above it.',
      deeper:
        'Bad: `COPY . .` → `RUN npm ci`. Any file change (even a README) changes the `COPY` checksum, invalidating the `npm ci` layer, so CI re-downloads hundreds of packages per build. On a typical Node API that is 30–90 s per build versus 2–3 s. The same principle applies everywhere: order instructions **from least to most frequently changing**.',
      scene: { change: 'code', order: 'bad', multistage: false },
    },
    {
      label: 'Good order',
      tag: 'technique',
      title: 'The right order: slow and stable at the bottom',
      body:
        'Switch back to the good order. Put things that rarely change near the top: the base, then the library list and install. Put your code, which changes all the time, near the bottom. Now a code change only rebuilds the last little layers. TaskBoard builds in seconds.',
      analogy: 'Bake the heavy layers first and keep them in the fridge. Only the icing, which you change daily, gets redone.',
      deeper:
        'Good: `COPY package*.json ./` → `RUN npm ci` → `COPY . .`. A code-only change gets cache hits on every step up to `COPY . .`. In CI, caches don’t survive between fresh runners, so export them: `docker buildx build --cache-from type=gha --cache-to type=gha,mode=max` in GitHub Actions, or `--cache-from type=registry,ref=taskboardacr.azurecr.io/taskboard-api:buildcache`.',
      callout: { kind: 'tip', text: 'Least-changing lines first, most-changing lines last.' },
      scene: { change: 'code', order: 'good', multistage: false },
    },
    {
      label: 'Multi-stage',
      tag: 'technique',
      title: 'Multi-stage builds: leave the mess behind',
      body:
        'Building an app often needs extra tools that the running app never uses. A **multi-stage build** uses two stages. The first stage builds TaskBoard with all the tools. The second stage starts clean and copies in only the finished app. The final image is much smaller and safer.',
      analogy: 'It’s like baking in a messy kitchen, then carrying only the finished cake to the shop window. The bowls and flour stay behind.',
      deeper:
        '- `FROM node:20-alpine AS build`\n- `WORKDIR /app` · `COPY package*.json ./` · `RUN npm ci`\n- `COPY . .` · `RUN npm run build && npm prune --omit=dev`\n- `FROM node:20-alpine`\n- `WORKDIR /app` · `COPY --from=build /app/node_modules ./node_modules` · `COPY --from=build /app/dist ./dist`\n- `CMD ["node", "dist/server.js"]`\n\nCompilers, dev dependencies and sources stay in the `build` stage. Fewer packages means a smaller image and fewer CVEs. For an even smaller runtime, use a distroless Node image.',
      callout: { kind: 'key', text: 'Smaller image = faster downloads and fewer things that can be attacked.' },
      scene: { change: 'none', order: 'good', multistage: true },
    },
    {
      label: 'Hardening',
      tag: 'technique',
      title: '`.dockerignore` and a non-root user',
      body:
        'Two last habits. A `.dockerignore` file lists things Docker must **not** copy, like `node_modules` and secret `.env` files. And `USER node` makes TaskBoard run as an ordinary user, not as **root** (the all-powerful admin). If a hacker breaks in, they get far less power.',
      analogy: 'Don’t pack your house keys in the cake box. And let the shop assistant sell the cake, not the owner with keys to every room.',
      deeper:
        '`.dockerignore`: `node_modules`, `.git`, `.env*`, `npm-debug.log`, `coverage`, `Dockerfile`. It shrinks the build context, speeds builds, avoids cache misses from irrelevant files and prevents secrets leaking into layers. Add `USER node` (UID 1000, built into the official image) before `CMD`, and use `COPY --chown=node:node`. In Kubernetes enforce it with `securityContext: { runAsNonRoot: true, allowPrivilegeEscalation: false, readOnlyRootFilesystem: true }`.',
      callout: { kind: 'warn', text: 'Anything copied into a layer stays in the image forever, even if a later line deletes it.' },
      scene: { change: 'code', order: 'good', multistage: true },
    },
    {
      label: 'Recap',
      tag: 'recap',
      title: 'Recap',
      body:
        '- A **Dockerfile** is the recipe for TaskBoard’s image.\n- Each line makes a **layer**; unchanged layers come from the **cache**.\n- A change rebuilds that layer and everything after it.\n- Put libraries before code so code changes build fast.\n- Use multi-stage builds, `.dockerignore` and a non-root user.',
      deeper:
        '- `FROM` → `WORKDIR` → `COPY package*.json` → `RUN npm ci` → `COPY . .` → `EXPOSE 3000` → `CMD` (exec form).\n- Cache keys: instruction + parent + file checksums; a miss invalidates all later steps.\n- Order by change frequency; export BuildKit cache in CI.\n- Multi-stage keeps build tools out of the runtime image.\n- `.dockerignore`, `USER node`, pinned base images, and scan the result.',
      scene: { change: 'none', order: 'good', multistage: true },
    },
  ],
  devNotes: [
    'Pin base images (`node:20.18-alpine3.20` or a digest) and let Dependabot or Renovate open PRs to bump them, so builds are reproducible but still patched.',
    'Never pass secrets with `ARG` or `ENV`; they persist in image history. Use BuildKit secrets: `RUN --mount=type=secret,id=npmrc npm ci`.',
    'Combine related `RUN` commands and clean caches in the same layer (`apk add --no-cache …`); deleting files in a later layer does not shrink the image.',
    'Add a `HEALTHCHECK` for local use, but in Kubernetes rely on readiness and liveness probes against `/healthz` instead.',
    'Lint Dockerfiles with `hadolint` in CI and scan the built image with Trivy or Microsoft Defender before pushing.',
  ],
  interview: [
    {
      q: 'How does the Docker build cache work, and how do you optimise for it?',
      a: 'Each instruction produces a layer cached by a key derived from the instruction, its parent layer and, for `COPY`/`ADD`, the checksums of the copied files. When a key changes, that step and all later steps rebuild. Optimise by ordering from least to most frequently changing: base image, dependency manifests, dependency install, then source code, and by persisting cache in CI with `--cache-from`/`--cache-to`.',
    },
    {
      q: 'What is a multi-stage build and why use it?',
      a: 'A Dockerfile with several `FROM` stages, where later stages copy only selected artifacts from earlier ones using `COPY --from=build`. Build tools, compilers, dev dependencies and source stay behind, so the final image is smaller, pulls faster and has a far smaller attack surface and CVE count. It also removes the need for separate build scripts.',
    },
    {
      q: 'What is the difference between `CMD` and `ENTRYPOINT`, and why prefer the exec form?',
      a: '`ENTRYPOINT` defines the executable; `CMD` provides default arguments (or the whole command if there is no entrypoint) and is easily overridden by `docker run image <cmd>`. The exec form `["node","server.js"]` runs the process directly as PID 1, so it receives `SIGTERM` and can shut down gracefully; the shell form wraps it in `/bin/sh -c`, which may swallow signals.',
    },
    {
      q: 'Why run containers as non-root?',
      a: 'If an attacker exploits the app, root inside the container combined with a kernel bug or a misconfigured mount can lead to node compromise. Running as an unprivileged user (`USER node`), dropping capabilities, disallowing privilege escalation and using a read-only root filesystem limits the blast radius. Kubernetes Pod Security Standards (“restricted”) and Azure Policy can enforce it.',
    },
  ],
  pitfalls: [
    'Copying all the source before `npm ci`, so every code change reinstalls all dependencies.',
    'Forgetting `.dockerignore` and baking `node_modules` from your laptop (wrong OS binaries) or `.env` secrets into the image.',
    'Deleting files in a later `RUN` and assuming the image got smaller; the data still lives in the earlier layer.',
    'Thinking `EXPOSE` publishes the port. It only documents it.',
  ],
};

/* ───────────────────────── Lesson: Docker Compose (topology with zones) ───────────────────────── */
const dockerCompose: Lesson = {
  id: 'dv-docker-compose',
  title: 'Docker Compose: TaskBoard on Your Laptop',
  minutes: 12,
  level: 'Beginner',
  summary: 'One `docker-compose.yml` file and one command start the whole TaskBoard app, web, API and database, on your laptop.',
  bigIdea: 'Docker Compose is like a restaurant’s opening checklist: one sheet says which stations to open, how they connect and what supplies each needs, and one shout of “open up!” starts the whole kitchen.',
  learn: [
    'Why running several containers by hand gets messy',
    'How `docker-compose.yml` describes the `web`, `api` and `db` services',
    'How containers find each other by name on a shared network',
    'How env vars and a volume configure the app and keep its data',
    'Why this local setup mirrors production on AKS',
  ],
  visual: {
    type: 'topology',
    nodes: [
      { id: 'yml', kind: 'file', x: 430, y: 85, label: 'docker-compose.yml', sub: 'web · api · db', info: 'One file that describes all three TaskBoard services.' },
      { id: 'browser', kind: 'browser', x: 100, y: 220, label: 'Browser', sub: 'localhost:8080', info: 'You open TaskBoard at http://localhost:8080.' },
      { id: 'web', kind: 'container', x: 260, y: 220, label: 'web', sub: 'nginx :80', info: 'taskboard-web: React files served by nginx; forwards /api to the api service.' },
      { id: 'api', kind: 'container', x: 430, y: 220, label: 'api', sub: 'node :3000', info: 'taskboard-api: Node.js + Express on port 3000.' },
      { id: 'db', kind: 'db', x: 600, y: 220, label: 'db', sub: 'postgres:16 :5432', info: 'PostgreSQL 16 with the taskboard database.' },
      { id: 'vol', kind: 'disk', x: 600, y: 350, label: 'pgdata volume', sub: '/var/lib/postgresql/data', info: 'A named volume that keeps the database files when containers are removed.' },
    ],
    links: [
      { from: 'browser', to: 'web', label: ':8080 → :80' },
      { from: 'web', to: 'api', label: 'http://api:3000' },
      { from: 'api', to: 'db', label: 'db:5432' },
      { from: 'db', to: 'vol', dashed: true, label: 'mount' },
      { from: 'yml', to: 'web', dashed: true },
      { from: 'yml', to: 'api', dashed: true },
      { from: 'yml', to: 'db', dashed: true },
    ],
  },
  steps: [
    {
      label: 'Too many',
      tag: 'problem',
      title: 'Three containers, lots of typing',
      body:
        'TaskBoard has three parts: the **web** page, the **API** (the part that handles requests) and the **database**. Starting each container by hand means long commands, the right order and the right settings. Every new teammate would spend a day just getting it running.',
      analogy: 'Imagine opening a restaurant where every cook must be told, one by one, which station to open, which tools to grab and who to pass plates to. Every single morning.',
      deeper:
        'By hand you would need: `docker network create taskboard`, `docker volume create pgdata`, `docker run -d --name db --network taskboard -e POSTGRES_PASSWORD=**** -v pgdata:/var/lib/postgresql/data postgres:16`, then build and run `api` with `DATABASE_URL`, then `web` with `-p 8080:80`. That is fragile, undocumented and different on every laptop.',
      scene: {
        active: ['yml'],
        hide: ['web', 'api', 'db', 'vol'],
        notes: [{ at: 'yml', text: 'Install Node, Postgres,\nnginx by hand? 😩', pos: 'bottom', tone: 'bad' }],
      },
    },
    {
      label: 'Compose file',
      tag: 'concept',
      title: 'One file describes the whole app',
      body:
        '**Docker Compose** is a tool that starts many containers together. You describe TaskBoard in one file, `docker-compose.yml`. It lists three **services** (the parts of the app): `web`, `api` and `db`. For each one, it says which image to use, which ports to open and which settings to pass.',
      analogy: 'It’s like the restaurant’s opening checklist pinned to the wall: grill station, salad station, fridge, and what each one needs.',
      deeper:
        'A trimmed `docker-compose.yml` (YAML):\n\n- `services:`\n- `  web: { build: ./web, ports: ["8080:80"], depends_on: [api] }`\n- `  api: { build: ./api, environment: { DATABASE_URL: postgres://taskboard:****@db:5432/taskboard } }`\n- `  db: { image: postgres:16, volumes: [pgdata:/var/lib/postgresql/data] }`\n- `volumes: { pgdata: {} }`\n\nThe top-level `version:` key is obsolete in Compose v2.',
      scene: {
        active: ['yml', 'web', 'api', 'db'],
        hide: ['vol'],
        dim: ['browser'],
        hot: ['yml-web', 'yml-api', 'yml-db'],
      },
    },
    {
      label: 'compose up',
      tag: 'technique',
      title: '`docker compose up`: open the kitchen',
      body:
        'Now you type one command: `docker compose up`. Compose builds the TaskBoard images, creates a private network, starts the database first, then the API, then the web page. A minute later, you open `localhost:8080` in your browser, and TaskBoard is running.',
      analogy: 'The manager shouts “Open up!” and every station switches on in the right order, all from the one checklist.',
      deeper:
        '`docker compose up --build -d` builds images, creates the network `taskboard_default` and volume, and starts containers in dependency order. `docker compose ps` shows status, `docker compose logs -f api` tails logs, `docker compose down` stops and removes containers (add `-v` to delete volumes too). `depends_on` with `condition: service_healthy` plus a `pg_isready` healthcheck on `db` makes `api` wait until Postgres actually accepts connections.',
      callout: { kind: 'key', text: 'One file + one command = the whole TaskBoard app on any laptop.' },
      scene: {
        active: ['web', 'api', 'db', 'vol'],
        zones: [
          { label: 'Developer laptop', x: 40, y: 40, w: 720, h: 385, tone: 'req' },
          { label: 'network taskboard_default', x: 200, y: 165, w: 460, h: 115, tone: 'ok' },
        ],
        packets: [
          { path: ['yml', 'db'], label: 'start 1', tone: 'ctrl' },
          { path: ['yml', 'api'], label: 'start 2', tone: 'ctrl', delay: 0.8 },
          { path: ['yml', 'web'], label: 'start 3', tone: 'ctrl', delay: 1.6 },
        ],
      },
    },
    {
      label: 'Names',
      tag: 'concept',
      title: 'Containers call each other by name',
      body:
        'All three containers join the same private **network**. On it, each service’s name works like an address. The API doesn’t need to know the database’s number address. It just connects to `db`. The web server sends requests to `api`. Simple names, no guessing.',
      analogy: 'In the kitchen, the grill cook just shouts “Salad station!” and the right person answers. Nobody needs to know where they stand.',
      deeper:
        'Compose attaches every service to a user-defined bridge network with built-in DNS, so `db` and `api` resolve to container IPs. Inside the network, containers use **container** ports (`db:5432`, `api:3000`); only `ports:` mappings like `8080:80` are reachable from your host. Kubernetes works the same way: the Service `taskboard-api` is reached by name via cluster DNS.',
      scene: {
        active: ['api', 'db'],
        hot: ['api-db', 'web-api'],
        zones: [
          { label: 'Developer laptop', x: 40, y: 40, w: 720, h: 385, tone: 'req' },
          { label: 'network taskboard_default', x: 200, y: 165, w: 460, h: 115, tone: 'ok' },
        ],
        packets: [
          { path: ['web', 'api'], label: 'api:3000', tone: 'req' },
          { path: ['api', 'db'], label: 'db:5432', tone: 'req', delay: 1.2 },
        ],
        notes: [{ at: 'db', text: 'The service name\nis the address', pos: 'top' }],
      },
    },
    {
      label: 'Settings',
      tag: 'technique',
      title: 'Env vars: settings from outside',
      body:
        '**Environment variables** (env vars) are named settings handed to a container when it starts. TaskBoard’s API reads `DATABASE_URL` to find its database. The database reads `POSTGRES_DB` and `POSTGRES_PASSWORD`. Settings live outside the image, so the same image works anywhere.',
      analogy: 'It’s like taping a note to each station: “Your fridge is in room B.” Change the note, not the cook.',
      deeper:
        'Set them with `environment:` or `env_file: .env`. Compose also substitutes `${POSTGRES_PASSWORD}` from a local `.env` file, which must be in `.gitignore`; commit a `.env.example` with `****` placeholders instead. In the API: `new Pool({ connectionString: process.env.DATABASE_URL })`. In AKS the same variables come from the ConfigMap `taskboard-config` and Key Vault via the Secrets Store CSI driver.',
      callout: { kind: 'warn', text: 'Never commit real passwords. Keep them in a `.env` file that Git ignores.' },
      scene: {
        active: ['api', 'db'],
        zones: [
          { label: 'Developer laptop', x: 40, y: 40, w: 720, h: 385, tone: 'req' },
          { label: 'network taskboard_default', x: 200, y: 165, w: 460, h: 115, tone: 'ok' },
        ],
        tables: [
          {
            title: 'Environment variables',
            cols: ['Service', 'Variable'],
            rows: [
              ['api', 'DATABASE_URL=postgres://…@db:5432/taskboard'],
              ['api', 'PORT=3000'],
              ['db', 'POSTGRES_DB=taskboard'],
              ['db', 'POSTGRES_PASSWORD=****'],
            ],
            corner: 'bl',
          },
        ],
      },
    },
    {
      label: 'Volume',
      tag: 'concept',
      title: 'A volume keeps your tasks safe',
      body:
        'Containers forget everything when they are removed. That would wipe all your TaskBoard tasks! So the database stores its files in a **volume**: a storage box that lives outside the container. Stop and remove the containers, start them again, and your tasks are still there.',
      analogy: 'It’s like a walk-in fridge that stays cold even when the kitchen closes for the night. The food is still there in the morning.',
      deeper:
        'The named volume `pgdata` is mounted at `/var/lib/postgresql/data`. `docker compose down` keeps it; `docker compose down -v` deletes it (handy for a clean slate). Bind mounts (`./api:/app`) are the other kind, used in dev for live reload with `nodemon`. Migrations such as `db/migrations/001_create_tasks.sql` can run via a one-off service: `docker compose run --rm api npm run migrate`.',
      scene: {
        active: ['db', 'vol'],
        hot: ['db-vol'],
        zones: [
          { label: 'Developer laptop', x: 40, y: 40, w: 720, h: 385, tone: 'req' },
          { label: 'network taskboard_default', x: 200, y: 165, w: 460, h: 115, tone: 'ok' },
        ],
        packets: [{ path: ['db', 'vol'], label: 'INSERT task', tone: 'data' }],
        notes: [{ at: 'vol', text: 'Survives\ndocker compose down', pos: 'left', tone: 'ok' }],
      },
    },
    {
      label: 'Request',
      tag: 'example',
      title: 'Follow one task through the app',
      body:
        'You type “Buy milk” and press Add. The browser sends it to `web`. The web server passes it to `api` with `POST /api/tasks`. The API saves it in `db`. The answer travels back the same way, and “Buy milk” appears in your list.',
      analogy: 'A waiter takes the order to the pass, the cook makes it, the fridge supplies the milk, and the plate comes back along the same route.',
      deeper:
        'nginx in `web` serves the built React SPA and proxies `/api/` with `location /api/ { proxy_pass http://api:3000; }`, so the browser only talks to one origin (no CORS setup). The API runs `INSERT INTO tasks (title, done) VALUES ($1, false) RETURNING *` and returns `201 Created` with JSON. In AKS the ingress plays nginx’s routing role.',
      scene: {
        active: ['browser', 'web', 'api', 'db'],
        hot: ['browser-web', 'web-api', 'api-db'],
        zones: [
          { label: 'Developer laptop', x: 40, y: 40, w: 720, h: 385, tone: 'req' },
          { label: 'network taskboard_default', x: 200, y: 165, w: 460, h: 115, tone: 'ok' },
        ],
        packets: [
          { path: ['browser', 'web', 'api', 'db'], label: 'POST /api/tasks', tone: 'req' },
          { path: ['db', 'api', 'web', 'browser'], label: '201 Created', tone: 'res', delay: 3.6 },
        ],
      },
    },
    {
      label: 'Like prod',
      tag: 'tradeoff',
      title: 'A mini copy of production',
      body:
        'Your laptop now runs TaskBoard almost like the real thing. The same images, the same names and the same settings are used later on **AKS** in Azure. Bugs show up early, on your laptop. But it is still a small copy: one of each part, no backup servers.',
      analogy: 'It’s like a practice kitchen that copies the real restaurant’s layout. You can rehearse every dish, but it won’t serve a thousand customers.',
      deeper:
        'Mapping: `web` → Deployment `taskboard-web` (2 replicas); `api` → Deployment `taskboard-api` (3 replicas, probes on `/healthz`, HPA); `db` → Azure Database for PostgreSQL Flexible Server `taskboard-pg` (managed, private VNet access, backups); compose network → Kubernetes Services + cluster DNS; `environment:` → ConfigMap + Key Vault; `ports:` → Ingress at `taskboard.example.com`. Compose has no self-healing, scaling or rolling updates; that is what Kubernetes adds.',
      callout: { kind: 'tip', text: 'Same images, same names, same env vars: what works locally will very likely work in production.' },
      scene: {
        active: ['web', 'api', 'db'],
        dim: ['browser', 'vol'],
        zones: [
          { label: 'Developer laptop', x: 40, y: 40, w: 720, h: 385, tone: 'req' },
          { label: 'network taskboard_default', x: 200, y: 165, w: 460, h: 115, tone: 'ok' },
        ],
        tables: [
          {
            title: 'Local → AKS',
            cols: ['Compose', 'Production'],
            rows: [
              ['web', 'Deployment taskboard-web'],
              ['api', 'Deployment taskboard-api'],
              ['db', 'PostgreSQL Flexible Server'],
              ['environment', 'ConfigMap + Key Vault'],
            ],
            corner: 'bl',
          },
        ],
      },
    },
    {
      label: 'Recap',
      tag: 'recap',
      title: 'Recap',
      body:
        '- `docker-compose.yml` describes TaskBoard’s `web`, `api` and `db`.\n- `docker compose up` starts them all with one command.\n- Containers find each other by **service name**, like `db`.\n- **Env vars** pass settings; a **volume** keeps the data.\n- It is a small copy of production on AKS.',
      deeper:
        '- Compose v2: `docker compose up --build -d`, `ps`, `logs -f`, `down [-v]`.\n- User-defined network with DNS: services resolve by name; `ports:` exposes to the host.\n- `depends_on` + healthchecks for start order; `.env` for local secrets, never committed.\n- Named volumes for state, bind mounts for live reload.\n- Maps to Deployments, Services, ConfigMap/Key Vault and managed PostgreSQL in AKS.',
      scene: {
        active: ['browser', 'web', 'api', 'db', 'vol', 'yml'],
        zones: [
          { label: 'Developer laptop', x: 40, y: 40, w: 720, h: 385, tone: 'req' },
          { label: 'network taskboard_default', x: 200, y: 165, w: 460, h: 115, tone: 'ok' },
        ],
      },
    },
  ],
  devNotes: [
    'Use `depends_on: { db: { condition: service_healthy } }` with a `pg_isready` healthcheck; plain `depends_on` only waits for the container to start, not for Postgres to accept connections.',
    'Keep a `compose.override.yml` for dev-only extras (bind mounts, `nodemon`, debug ports); Compose merges it automatically.',
    'Pin the same major versions as production (`postgres:16`) so local behaviour matches Azure Database for PostgreSQL.',
    'Run the same Compose file in CI for integration tests: `docker compose up -d --wait` then run the test suite against `localhost`.',
  ],
  interview: [
    {
      q: 'How do services in Docker Compose discover each other?',
      a: 'Compose creates a user-defined bridge network per project and attaches every service to it. Docker’s embedded DNS resolves each service name (and aliases) to the container’s IP, so `api` connects to `db:5432`. Container ports are reachable inside the network without publishing; `ports:` only maps them to the host.',
    },
    {
      q: 'What does `depends_on` guarantee?',
      a: 'By default only start order: the dependency container is started before the dependent one. It does not wait for the app inside to be ready. Adding `condition: service_healthy` together with a `healthcheck` (for Postgres, `pg_isready`) makes Compose wait until the dependency reports healthy. Apps should still retry connections, because in Kubernetes there is no ordering at all.',
    },
    {
      q: 'Would you use Docker Compose in production?',
      a: 'For a single-host hobby app, possibly. For TaskBoard in production, no: Compose lacks multi-node scheduling, self-healing across hosts, rolling updates, autoscaling, and integrated secrets and identity. We use Compose for local dev and CI integration tests, and Kubernetes on AKS with managed PostgreSQL for production.',
    },
  ],
  pitfalls: [
    'Running `docker compose down -v` and wiping the local database volume by accident.',
    'Using `localhost` inside a container to reach another service; inside the network you must use the service name, like `db`.',
    'Committing the `.env` file with real passwords.',
    'Letting the local Postgres version drift from production and hitting SQL differences only after deploy.',
  ],
};

/* ───────────────────────── Lesson: Container registries (topology) ───────────────────────── */
const registries: Lesson = {
  id: 'dv-container-registries',
  title: 'Container Registries & ACR',
  minutes: 13,
  level: 'Intermediate',
  summary: 'TaskBoard’s images are pushed to Azure Container Registry, scanned for known holes, and pulled by AKS using a trusted identity.',
  bigIdea: 'A container registry is like a secure warehouse at the port: the factory delivers sealed boxes with labels, inspectors check them, and only approved trucks with a pass may collect them.',
  learn: [
    'What a container registry is and why AKS needs one',
    'How to log in to ACR and `docker tag` / `docker push` an image',
    'The difference between a tag and an immutable digest',
    'How image scanning finds known security holes',
    'How AKS pulls images from ACR without passwords',
  ],
  visual: {
    type: 'topology',
    nodes: [
      { id: 'img', kind: 'image', x: 100, y: 110, label: 'Local image', sub: 'taskboard-api:3f2a1c9', info: 'The image built by the pipeline, still only on the runner.' },
      { id: 'runner', kind: 'pipeline', x: 100, y: 260, label: 'CI runner', sub: 'GitHub Actions', info: 'The machine running ci.yml: builds, tags and pushes images.' },
      { id: 'entra', kind: 'cert', x: 260, y: 110, label: 'Microsoft Entra ID', sub: 'OIDC login', info: 'Azure’s identity service. Swaps the pipeline’s OIDC token for an Azure token.' },
      { id: 'acr', kind: 'registry', x: 400, y: 260, label: 'ACR', sub: 'taskboardacr.azurecr.io', info: 'The private registry holding taskboard-api and taskboard-web.' },
      { id: 'scan', kind: 'test', x: 400, y: 380, label: 'Image scan', sub: 'Defender for Containers', info: 'Checks every image for known vulnerabilities (CVEs).' },
      { id: 'kid', kind: 'vault', x: 580, y: 110, label: 'Kubelet identity', sub: 'AcrPull role', info: 'The managed identity AKS nodes use to pull from ACR.' },
      { id: 'node', kind: 'server', x: 580, y: 260, label: 'AKS node', sub: 'kubelet · VMSS', info: 'A worker VM in the user node pool of aks-taskboard.' },
      { id: 'pod', kind: 'pod', x: 715, y: 260, label: 'taskboard-api', sub: 'pod', info: 'A pod in namespace taskboard running the pulled image.' },
    ],
    links: [
      { from: 'runner', to: 'img', label: 'docker build' },
      { from: 'runner', to: 'entra', dashed: true, label: 'az acr login' },
      { from: 'runner', to: 'acr', label: 'docker push' },
      { from: 'acr', to: 'scan', dashed: true, label: 'scan' },
      { from: 'acr', to: 'node', label: 'pull' },
      { from: 'kid', to: 'node', dashed: true, label: 'AcrPull' },
      { from: 'node', to: 'pod', label: 'run' },
    ],
  },
  steps: [
    {
      label: 'Stuck',
      tag: 'problem',
      title: 'The image is stuck on the runner',
      body:
        'The pipeline just built the `taskboard-api` image. But it sits only on the **CI runner** (the computer that ran the build). In a few minutes that runner is thrown away. And the AKS servers in Azure can’t reach into it. The image needs a shared, safe place to live.',
      analogy: 'It’s like a factory that made a sealed shipping container but has nowhere to send it. Trucks can’t collect it from inside the factory.',
      deeper:
        'GitHub-hosted runners are ephemeral VMs; the local Docker image cache vanishes when the job ends. Kubernetes nodes need to fetch images over the network from a registry that speaks the **OCI distribution** API. Options include Docker Hub, GitHub Container Registry (`ghcr.io`) and Azure Container Registry. For AKS, ACR gives private networking, Entra ID auth and geo-replication.',
      scene: {
        active: ['img', 'runner'],
        hide: ['entra', 'acr', 'scan', 'kid', 'node', 'pod'],
        notes: [{ at: 'img', text: 'Gone when the\njob finishes!', pos: 'right', tone: 'bad' }],
      },
    },
    {
      label: 'Registry',
      tag: 'concept',
      title: 'A registry is a warehouse for images',
      body:
        'A **container registry** is a storage warehouse for images. You **push** (upload) images into it, and servers **pull** (download) them out. TaskBoard uses **ACR**, Azure Container Registry, at `taskboardacr.azurecr.io`. It is private, so only TaskBoard’s pipeline and cluster can use it.',
      analogy: 'Think of a locked warehouse at the port. Factories drop off labelled containers, and approved trucks pick them up.',
      deeper:
        'Create it with Terraform (`azurerm_container_registry`, SKU Standard or Premium) or `az acr create -n taskboardacr -g rg-taskboard-prod --sku Premium`. Inside, images are grouped into **repositories** (`taskboard-api`, `taskboard-web`), each holding many tags. Premium adds private endpoints (keep ACR off the public internet inside `vnet-taskboard`), geo-replication and content trust. Disable the admin user; use Entra ID identities instead.',
      callout: { kind: 'key', text: 'Push = upload an image to the registry. Pull = download it from the registry.' },
      scene: {
        active: ['acr'],
        hide: ['entra', 'scan', 'kid', 'node', 'pod'],
        zones: [{ label: 'Azure · rg-taskboard-prod', x: 330, y: 190, w: 140, h: 125, tone: 'req' }],
      },
    },
    {
      label: 'Login',
      tag: 'technique',
      title: 'Show your pass: `az acr login`',
      body:
        'Before pushing, the pipeline must prove who it is. It logs in to Azure with a short-lived pass, so no password is stored anywhere. Then `az acr login` gets a token (a temporary entry ticket) for the registry. Now the warehouse door opens for TaskBoard’s pipeline.',
      analogy: 'The truck driver shows an ID badge at the gate and gets a one-day visitor pass. Tomorrow the pass is useless.',
      deeper:
        'In GitHub Actions: `permissions: { id-token: write }`, then `azure/login@v2` with `client-id`, `tenant-id`, `subscription-id`. Entra ID trusts GitHub’s OIDC token through a **federated credential** on an app registration or managed identity. Then `az acr login --name taskboardacr` writes a short-lived token into Docker’s credential store. Grant that identity only the **AcrPush** role on the registry.',
      scene: {
        active: ['runner', 'entra'],
        hide: ['scan', 'kid', 'node', 'pod'],
        hot: ['runner-entra'],
        packets: [
          { path: ['runner', 'entra'], label: 'OIDC token', tone: 'ctrl' },
          { path: ['entra', 'runner'], label: 'Azure token', tone: 'ok', delay: 1.4 },
        ],
      },
    },
    {
      label: 'Tag',
      tag: 'technique',
      title: '`docker tag`: write the full address',
      body:
        'An image’s name works like a shipping label. To push to ACR, the label must include the warehouse address. `docker tag` adds it: `taskboardacr.azurecr.io/taskboard-api:3f2a1c9`. The first part says which registry, the middle says which app, and the end says which version.',
      analogy: 'It’s like writing the full delivery address on the box: warehouse, shelf and item number. Without it, the box can’t be delivered.',
      deeper:
        '`docker tag taskboard-api:3f2a1c9 taskboardacr.azurecr.io/taskboard-api:3f2a1c9`. A full reference is `registry/repository:tag`; without a registry host Docker assumes Docker Hub (`docker.io/library/…`). Tagging just adds another name to the same local image ID, so it is instant. In CI you usually tag at build time: `docker build -t taskboardacr.azurecr.io/taskboard-api:3f2a1c9 -t …:v1.4.0 ./api`.',
      scene: {
        active: ['img'],
        hide: ['scan', 'kid', 'node', 'pod'],
        dim: ['entra'],
        tables: [
          {
            title: 'Image reference',
            cols: ['Part', 'Value'],
            rows: [
              ['Registry', 'taskboardacr.azurecr.io'],
              ['Repository', 'taskboard-api'],
              ['Tag', '3f2a1c9'],
            ],
            hi: [0],
            corner: 'br',
          },
        ],
      },
    },
    {
      label: 'Push',
      tag: 'technique',
      title: '`docker push`: deliver the box',
      body:
        'Now `docker push` uploads the image to ACR. Remember layers from the Dockerfile lesson? Docker only uploads the layers ACR doesn’t already have. If you only changed TaskBoard’s code, just one small layer travels. The push takes seconds.',
      analogy: 'If the warehouse already has the heavy bottom crates from yesterday, the truck only brings today’s small new box.',
      deeper:
        '`docker push taskboardacr.azurecr.io/taskboard-api:3f2a1c9`. Each layer is a content-addressed blob; the client asks the registry whether it already has each blob and uploads only the missing ones, then uploads the **manifest** that lists them. Multi-arch images (`docker buildx build --platform linux/amd64,linux/arm64 --push`) push an index pointing to one manifest per CPU architecture.',
      callout: { kind: 'tip', text: 'Only new layers are uploaded, so good Dockerfile order also makes pushes fast.' },
      scene: {
        active: ['runner', 'acr'],
        hide: ['scan', 'kid', 'node', 'pod'],
        dim: ['entra'],
        hot: ['runner-acr'],
        zones: [{ label: 'Azure · rg-taskboard-prod', x: 330, y: 190, w: 140, h: 125, tone: 'req' }],
        packets: [{ path: ['img', 'runner', 'acr'], label: 'new layer only', tone: 'data' }],
        notes: [{ at: 'acr', text: '3 layers exist,\n1 uploaded', pos: 'right' }],
      },
    },
    {
      label: 'Digest',
      tag: 'concept',
      title: 'Tags can move; digests can’t',
      body:
        'A **tag** like `v1.4.0` is a sticky label. Someone could peel it off and put it on a different image. A **digest** is a fingerprint worked out from the image’s exact contents, like `sha256:9b1e…`. Change one byte and the fingerprint changes. So a digest always means the exact same image.',
      analogy: 'A tag is the paper label on the box. The digest is the box’s unique serial number stamped into the steel.',
      deeper:
        'The digest is the SHA-256 of the image manifest. Pull by digest: `taskboardacr.azurecr.io/taskboard-api@sha256:9b1e…`. `az acr repository show-manifests -n taskboardacr --repository taskboard-api` lists digests and their tags. To stop tags moving, lock them: `az acr repository update -n taskboardacr --image taskboard-api:v1.4.0 --write-enabled false`. GitOps tools and admission policies can require digests for production.',
      callout: { kind: 'key', text: 'Tag = friendly name that could change. Digest = exact fingerprint that never changes.' },
      scene: {
        active: ['acr'],
        hide: ['scan', 'kid', 'node', 'pod'],
        dim: ['entra', 'img'],
        zones: [{ label: 'Azure · rg-taskboard-prod', x: 330, y: 190, w: 140, h: 125, tone: 'req' }],
        tables: [
          {
            title: 'taskboard-api in ACR',
            cols: ['Tag', 'Digest'],
            rows: [
              ['v1.4.0', 'sha256:9b1e…'],
              ['3f2a1c9', 'sha256:9b1e…'],
              ['a91c0de', 'sha256:44ac…'],
            ],
            hi: [0, 1],
            corner: 'tr',
          },
        ],
      },
    },
    {
      label: 'Scan',
      tag: 'concept',
      title: 'Inspectors check every box',
      body:
        'Libraries sometimes have known security holes. Each one gets an ID called a **CVE**. **Image scanning** checks every package inside the TaskBoard image against a list of known holes. If it finds a serious one, the team gets a warning, or the pipeline stops the release.',
      analogy: 'Port inspectors open the manifest of every container and check it against a list of banned or faulty goods.',
      deeper:
        'Scan in two places: **in CI before push**, e.g. `aquasecurity/trivy-action` failing the job on `CRITICAL,HIGH` with a fix available; and **in the registry**, where Microsoft Defender for Containers continuously reassesses stored and running images as new CVEs are published. Generate an SBOM (`syft` or `docker buildx build --sbom=true`) and sign images (Notation with Azure Key Vault) so AKS can verify them.',
      callout: { kind: 'warn', text: 'A clean scan today can fail tomorrow, because new holes are found every day.' },
      scene: {
        active: ['acr', 'scan'],
        hide: ['kid', 'node', 'pod'],
        dim: ['entra', 'img', 'runner'],
        hot: ['acr-scan'],
        zones: [{ label: 'Azure · rg-taskboard-prod', x: 330, y: 190, w: 160, h: 235, tone: 'req' }],
        packets: [
          { path: ['acr', 'scan'], label: 'scan 3f2a1c9', tone: 'ctrl' },
          { path: ['scan', 'acr'], label: '0 critical ✓', tone: 'ok', delay: 1.4 },
        ],
      },
    },
    {
      label: 'AKS pulls',
      tag: 'technique',
      title: 'AKS collects the image',
      body:
        'Now TaskBoard is deployed. A worker computer in **AKS** (a **node**) needs the image. It has its own identity, like a truck with an approved pass. That pass has the **AcrPull** permission: it may collect images, but not change them. The node pulls the image and starts the TaskBoard pod.',
      analogy: 'The approved truck shows its pass at the warehouse gate, loads the exact box on its order, and drives it to the shop.',
      deeper:
        'Link them once: `az aks update -n aks-taskboard -g rg-taskboard-prod --attach-acr taskboardacr`. This grants the cluster’s **kubelet managed identity** the AcrPull role, so no `imagePullSecrets` or passwords are needed. The kubelet pulls `taskboardacr.azurecr.io/taskboard-api:v1.4.0` over the private endpoint, caches its layers on the node and starts the container. Verify with `az aks check-acr -n aks-taskboard -g rg-taskboard-prod --acr taskboardacr.azurecr.io`.',
      scene: {
        active: ['kid', 'node', 'pod'],
        dim: ['entra', 'img', 'runner', 'scan'],
        hot: ['acr-node', 'node-pod', 'kid-node'],
        zones: [
          { label: 'Azure · rg-taskboard-prod', x: 330, y: 40, w: 455, h: 390, tone: 'req' },
          { label: 'AKS cluster', x: 510, y: 60, w: 265, h: 260, tone: 'ok' },
        ],
        packets: [{ path: ['acr', 'node', 'pod'], label: 'v1.4.0', tone: 'data' }],
      },
    },
    {
      label: 'Pull fails',
      tag: 'example',
      title: 'When the pull fails: `ImagePullBackOff`',
      body:
        'One day a new TaskBoard pod won’t start. Its status says **ImagePullBackOff**: the node tried to get the image, failed, and keeps retrying more slowly. Usually it is a typo in the tag, an image that was never pushed, or a missing AcrPull pass.',
      analogy: 'The truck arrives at the warehouse but the box number on its order doesn’t exist, or the guard rejects its pass. It waits and tries again later.',
      deeper:
        'Run `kubectl describe pod <pod> -n taskboard` and read the Events: `manifest unknown` → wrong tag or not pushed (check `az acr repository show-tags`); `401 Unauthorized` → missing AcrPull role (re-run `--attach-acr` or `az aks check-acr`); `i/o timeout` → networking, e.g. private endpoint or DNS zone `privatelink.azurecr.io` not linked to the VNet. `ErrImagePull` is the first failure; `ImagePullBackOff` is the retry state.',
      scene: {
        active: ['node'],
        dim: ['entra', 'img', 'runner', 'scan'],
        zones: [
          { label: 'Azure · rg-taskboard-prod', x: 330, y: 40, w: 455, h: 390, tone: 'req' },
          { label: 'AKS cluster', x: 510, y: 60, w: 265, h: 260, tone: 'ok' },
        ],
        packets: [{ path: ['acr', 'node'], label: ':v1.4.1 ?', tone: 'bad', lost: true }],
        notes: [{ at: 'pod', text: 'ImagePullBackOff', pos: 'bottom', tone: 'bad' }],
      },
    },
    {
      label: 'Recap',
      tag: 'recap',
      title: 'Recap',
      body:
        '- A **registry** stores images; TaskBoard uses **ACR**.\n- The pipeline logs in, tags the image with the full address, and pushes it.\n- A **tag** can move; a **digest** never changes.\n- **Scanning** checks images for known security holes.\n- AKS pulls with the **AcrPull** permission, no passwords needed.',
      deeper:
        '- OIDC federated login → `az acr login` → `docker push` (only missing layers).\n- Reference format `registry/repo:tag` or `registry/repo@sha256:…`.\n- Lock release tags; pin digests for production.\n- Trivy in CI plus Defender for Containers in the registry; SBOM and signing.\n- `--attach-acr` grants AcrPull to the kubelet identity; debug pulls with `kubectl describe pod`.',
      scene: {
        active: ['runner', 'acr', 'scan', 'node', 'pod'],
        zones: [
          { label: 'Azure · rg-taskboard-prod', x: 330, y: 40, w: 455, h: 390, tone: 'req' },
          { label: 'AKS cluster', x: 510, y: 60, w: 265, h: 260, tone: 'ok' },
        ],
      },
    },
  ],
  devNotes: [
    'Disable the ACR admin user and use Entra ID identities: AcrPush for the pipeline, AcrPull for the kubelet. Nothing should hold a registry password.',
    'Use ACR Premium with a private endpoint and `publicNetworkAccess: Disabled` for production; remember the build runner then needs network access too (self-hosted runner in the VNet or ACR Tasks).',
    'Add a retention or purge job (`az acr run --cmd "acr purge --filter taskboard-api:.* --ago 30d --untagged"`) so the registry doesn’t grow forever, but never purge tags still deployed.',
    'Fail the pipeline on critical CVEs with an available fix, and track the rest; blocking on every low-severity finding just trains people to ignore the scanner.',
    'Avoid pulling public base images straight from Docker Hub in CI (rate limits); cache them in ACR with artifact cache rules.',
  ],
  interview: [
    {
      q: 'How does AKS authenticate to ACR?',
      a: 'The recommended way is `az aks update --attach-acr`, which assigns the AcrPull role on the registry to the cluster’s kubelet managed identity. The kubelet then gets Entra ID tokens automatically when pulling, so no `imagePullSecrets` or stored passwords are needed. For cross-tenant registries you might still use a service principal or pull secret, but managed identity is the default.',
    },
    {
      q: 'What is the difference between an image tag and a digest?',
      a: 'A tag is a mutable, human-friendly pointer in a repository, like `v1.4.0` or `3f2a1c9`; it can be re-pointed to another image. A digest is the SHA-256 hash of the image manifest, so it is content-addressed and immutable. Pinning by digest guarantees every node runs byte-identical images; locking tags in ACR gets you close while keeping readable names.',
    },
    {
      q: 'A pod is stuck in `ImagePullBackOff`. How do you troubleshoot it?',
      a: 'Run `kubectl describe pod` and read the Events. “manifest unknown” or “not found” means a wrong image name or tag, or it was never pushed: check `az acr repository show-tags`. “401/403” means auth: check the AcrPull assignment with `az aks check-acr`. Timeouts point to networking: private endpoint, private DNS zone links or firewall egress rules.',
    },
    {
      q: 'Where should image vulnerability scanning happen?',
      a: 'In several places. Scan in CI before pushing (for example Trivy) to give fast feedback and block critical fixable CVEs. Scan continuously in the registry and at runtime (Microsoft Defender for Containers), because new CVEs are disclosed after an image was built. Combine with SBOMs, signed images and admission policies so only scanned, signed images from ACR can run.',
    },
  ],
  pitfalls: [
    'Enabling the ACR admin user and pasting its password into pipelines or Kubernetes secrets.',
    'Forgetting the registry prefix when tagging, so `docker push` tries Docker Hub instead of ACR.',
    'Overwriting a release tag such as `v1.4.0` with a new build, so nodes that cached the old one run different code.',
    'Locking ACR behind a private endpoint and then wondering why hosted CI runners can no longer push.',
  ],
};

/* ───────────────────────── Chapter ───────────────────────── */
const chapter: Chapter = {
  id: 'dv-containers',
  num: 4,
  title: 'Containers & Docker',
  blurb: 'How TaskBoard is packed into containers with a Dockerfile, run locally with Docker Compose, and stored in Azure Container Registry for AKS.',
  lessons: [whyContainers, dockerfile, dockerCompose, registries],
  quiz: [
    {
      q: 'What does a container image include that makes “it works on my machine” go away?',
      options: [
        'Its own Linux kernel',
        'The app code plus its runtime, libraries and basic OS files',
        'A full copy of the developer’s laptop',
        'Only the compiled app code',
      ],
      answer: 1,
      explain: 'The image bundles the user space the app needs. It shares the host kernel, so it does not carry its own.',
    },
    {
      q: 'Why do containers start much faster than virtual machines?',
      options: [
        'They share the host kernel, so there is no operating system to boot',
        'They use faster disks',
        'They are always smaller than 10 MB',
        'They skip the network setup',
      ],
      answer: 0,
      explain: 'A container is an isolated process on an already-running kernel, while a VM must boot a whole guest OS.',
    },
    {
      q: 'In the `taskboard-api` Dockerfile, someone moved `COPY . .` above `RUN npm ci`. What happens?',
      options: [
        'The image no longer starts',
        'Port 3000 is no longer exposed',
        'Every code change now invalidates the cache and reinstalls all dependencies',
        'Nothing changes; Docker reorders lines automatically',
      ],
      answer: 2,
      explain: 'A change in the copied code changes that layer’s cache key, so every later step, including `npm ci`, must rebuild.',
    },
    {
      q: 'What is the main benefit of a multi-stage Docker build?',
      options: [
        'It runs the app in several containers at once',
        'It builds images for several registries',
        'It encrypts the image layers',
        'Build tools stay in an earlier stage, so the final image is smaller with fewer vulnerabilities',
      ],
      answer: 3,
      explain: 'Only selected artifacts are copied with `COPY --from=build`, leaving compilers and dev dependencies behind.',
    },
    {
      q: 'In Docker Compose, the API’s `DATABASE_URL` uses host `localhost:5432` and can’t connect to Postgres. What is the fix?',
      options: [
        'Use the service name: `db:5432`',
        'Add `EXPOSE 5432` to the API Dockerfile',
        'Publish port 5432 to the internet',
        'Run the API as root',
      ],
      answer: 0,
      explain: 'Inside a container, `localhost` is the container itself. Compose’s network DNS resolves the service name `db` to the database container.',
    },
    {
      q: 'A new `taskboard-api` pod shows `ImagePullBackOff` and the events say `401 Unauthorized`. What is the most likely cause?',
      options: [
        'The readiness probe on `/healthz` is failing',
        'The image tag does not exist',
        'The cluster’s kubelet identity lacks the AcrPull role on `taskboardacr`',
        'The HPA has reached its maximum of 10 pods',
      ],
      answer: 2,
      explain: '401 is an authentication failure. Re-attach ACR (`az aks update --attach-acr taskboardacr`) and verify with `az aks check-acr`.',
    },
    {
      q: 'Why might a team deploy `taskboard-api@sha256:9b1e…` instead of `taskboard-api:v1.4.0`?',
      options: [
        'Digests download faster than tags',
        'A digest is immutable, so every node is guaranteed to run byte-identical images',
        'Tags are not supported by AKS',
        'Digests skip image scanning',
      ],
      answer: 1,
      explain: 'Tags can be re-pointed; a digest is a hash of the image manifest and always refers to the same content.',
    },
  ],
  terms: {
    ACR: { full: 'Azure Container Registry', desc: 'Azure’s private registry for container images, e.g. taskboardacr.azurecr.io.' },
    AKS: { full: 'Azure Kubernetes Service', desc: 'Azure’s managed Kubernetes: Azure runs the control plane, you run the worker nodes and workloads.' },
    CI: { full: 'Continuous Integration', desc: 'Automatically building and testing every change as soon as it is pushed.' },
    CD: { full: 'Continuous Delivery / Deployment', desc: 'Automatically releasing every change that passes CI to an environment, up to production.' },
    SHA: { full: 'Secure Hash Algorithm', desc: 'A family of hash functions; SHA-256 digests identify image contents and git uses SHA hashes for commits.' },
    CVE: { full: 'Common Vulnerabilities and Exposures', desc: 'A public ID for a known security hole, like CVE-2024-12345.' },
    OCI: { full: 'Open Container Initiative', desc: 'The open standard for container image formats, registries and runtimes.' },
    OIDC: { full: 'OpenID Connect', desc: 'An identity protocol; pipelines use it to get short-lived Azure tokens without stored secrets.' },
    SBOM: { full: 'Software Bill of Materials', desc: 'A list of every package and version inside a piece of software or an image.' },
    VMSS: { full: 'Virtual Machine Scale Set', desc: 'A group of identical Azure VMs that can grow or shrink; AKS node pools are built on them.' },
    YAML: { full: 'YAML Ain’t Markup Language', desc: 'An indentation-based text format for config files like docker-compose.yml and Kubernetes manifests.' },
    SPA: { full: 'Single-Page Application', desc: 'A web app (like taskboard-web, built with React) that loads once and updates the page with JavaScript.' },
    PID: { full: 'Process ID', desc: 'The number the OS gives each running process; PID 1 is the first process in a container.' },
    UID: { full: 'User ID', desc: 'The number Linux uses to identify a user; the `node` user in official Node images is UID 1000.' },
    WSL: { full: 'Windows Subsystem for Linux', desc: 'Runs a real Linux kernel on Windows; Docker Desktop uses WSL 2 to run Linux containers.' },
    HPA: { full: 'Horizontal Pod Autoscaler', desc: 'Kubernetes object that adds or removes pods based on load, e.g. 2–10 pods at 70% CPU.' },
    SQL: { full: 'Structured Query Language', desc: 'The language used to read and change data in relational databases like PostgreSQL.' },
    PR: { full: 'Pull Request', desc: 'A request to merge one branch into another, with a diff, discussion, review and automated checks.' },
    DB: { full: 'Database', desc: 'Where an app stores its data; TaskBoard uses PostgreSQL 16.' },
    CLI: { full: 'Command-Line Interface', desc: 'A program you drive by typing commands, like `git`, `gh`, `az` or `kubectl`.' },
  },
};

export default chapter;
