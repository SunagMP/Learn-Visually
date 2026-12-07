import type { SubjectId } from '../content';
import type { TopologyVisual, TopoScene } from '../content/types';

export const heroVisuals: Record<SubjectId, { visual: TopologyVisual; scene: TopoScene }> = {
  networking: {
    visual: {
      type: 'topology',
      nodes: [
        { id: 'pc', kind: 'laptop', x: 90, y: 300, label: 'You' },
        { id: 'r', kind: 'router', x: 260, y: 300, label: 'Router' },
        { id: 'dns', kind: 'dns', x: 300, y: 110, label: 'DNS' },
        { id: 'net', kind: 'cloud', x: 450, y: 220, label: 'Internet' },
        { id: 'lb', kind: 'lb', x: 590, y: 300, label: 'Load bal.' },
        { id: 'srv', kind: 'server', x: 720, y: 180, label: 'Server' },
      ],
      links: [
        { from: 'pc', to: 'r' },
        { from: 'r', to: 'dns', dashed: true },
        { from: 'r', to: 'net' },
        { from: 'net', to: 'lb' },
        { from: 'lb', to: 'srv' },
      ],
    },
    scene: {
      active: ['pc', 'srv'],
      packets: [
        { path: ['pc', 'r', 'dns'], label: 'DNS?', tone: 'ctrl' },
        { path: ['dns', 'r', 'pc'], label: 'IP', tone: 'ctrl', delay: 2.2 },
        { path: ['pc', 'r', 'net', 'lb', 'srv'], label: 'GET /', tone: 'req', delay: 4.4 },
        { path: ['srv', 'lb', 'net', 'r', 'pc'], label: '200 OK', tone: 'res', delay: 9 },
      ],
    },
  },
  os: {
    visual: {
      type: 'topology',
      nodes: [
        { id: 'app1', kind: 'app', x: 130, y: 90, label: 'Browser' },
        { id: 'app2', kind: 'app', x: 400, y: 90, label: 'Music' },
        { id: 'app3', kind: 'app', x: 670, y: 90, label: 'Editor' },
        { id: 'k', kind: 'kernel', x: 400, y: 230, label: 'Kernel' },
        { id: 'cpu', kind: 'cpu', x: 160, y: 360, label: 'CPU' },
        { id: 'ram', kind: 'ram', x: 400, y: 360, label: 'RAM' },
        { id: 'disk', kind: 'disk', x: 640, y: 360, label: 'Disk' },
      ],
      links: [
        { from: 'app1', to: 'k' },
        { from: 'app2', to: 'k' },
        { from: 'app3', to: 'k' },
        { from: 'k', to: 'cpu' },
        { from: 'k', to: 'ram' },
        { from: 'k', to: 'disk' },
      ],
    },
    scene: {
      active: ['k'],
      zones: [
        { label: 'User space', x: 60, y: 40, w: 680, h: 110, tone: 'req' },
        { label: 'Hardware', x: 60, y: 305, w: 680, h: 125, tone: 'data' },
      ],
      packets: [
        { path: ['app1', 'k', 'cpu'], label: 'run me', tone: 'req' },
        { path: ['app2', 'k', 'ram'], label: 'need 2 MB', tone: 'ctrl', delay: 1.6 },
        { path: ['app3', 'k', 'disk'], label: 'save file', tone: 'data', delay: 3.2 },
        { path: ['disk', 'k', 'app3'], label: 'saved ✓', tone: 'res', delay: 5.6 },
      ],
    },
  },
  devops: {
    visual: {
      type: 'topology',
      nodes: [
        { id: 'dev', kind: 'laptop', x: 80, y: 120, label: 'Developer' },
        { id: 'git', kind: 'git', x: 230, y: 120, label: 'GitHub' },
        { id: 'ci', kind: 'pipeline', x: 380, y: 120, label: 'CI/CD' },
        { id: 'acr', kind: 'registry', x: 530, y: 120, label: 'ACR' },
        { id: 'aks', kind: 'k8s', x: 680, y: 220, label: 'AKS' },
        { id: 'db', kind: 'db', x: 530, y: 330, label: 'PostgreSQL' },
        { id: 'users', kind: 'browser', x: 680, y: 370, label: 'Users' },
      ],
      links: [
        { from: 'dev', to: 'git' },
        { from: 'git', to: 'ci' },
        { from: 'ci', to: 'acr' },
        { from: 'acr', to: 'aks' },
        { from: 'aks', to: 'db' },
        { from: 'aks', to: 'users' },
      ],
    },
    scene: {
      active: ['aks'],
      zones: [{ label: 'Azure', x: 470, y: 60, w: 300, h: 360, tone: 'req' }],
      packets: [
        { path: ['dev', 'git'], label: 'git push', tone: 'data' },
        { path: ['git', 'ci'], label: 'build+test', tone: 'ctrl', delay: 1.1 },
        { path: ['ci', 'acr'], label: 'image', tone: 'ctrl', delay: 2.2 },
        { path: ['acr', 'aks'], label: 'deploy', tone: 'ok', delay: 3.3 },
        { path: ['users', 'aks', 'db'], label: 'GET /api/tasks', tone: 'req', delay: 4.6 },
        { path: ['db', 'aks', 'users'], label: 'tasks ✓', tone: 'res', delay: 7 },
      ],
    },
  },
  sql: {
    visual: {
      type: 'topology',
      nodes: [
        { id: 'you', kind: 'user', x: 90, y: 220, label: 'You' },
        { id: 'q', kind: 'query', x: 250, y: 220, label: 'SQL query' },
        { id: 'pl', kind: 'idea', x: 410, y: 220, label: 'Planner' },
        { id: 'ix', kind: 'index', x: 570, y: 110, label: 'Index' },
        { id: 'emp', kind: 'table', x: 570, y: 330, label: 'employees' },
        { id: 'res', kind: 'table', x: 720, y: 220, label: 'Result' },
      ],
      links: [
        { from: 'you', to: 'q' },
        { from: 'q', to: 'pl' },
        { from: 'pl', to: 'ix' },
        { from: 'pl', to: 'emp' },
        { from: 'ix', to: 'res' },
        { from: 'emp', to: 'res' },
      ],
    },
    scene: {
      active: ['res'],
      packets: [
        { path: ['you', 'q', 'pl'], label: 'SELECT …', tone: 'req' },
        { path: ['pl', 'ix', 'res'], label: 'index scan', tone: 'ctrl', delay: 2.4 },
        { path: ['pl', 'emp', 'res'], label: 'rows', tone: 'data', delay: 3 },
        { path: ['res', 'emp', 'pl', 'q', 'you'], label: '3 rows ✓', tone: 'res', delay: 5.6 },
      ],
    },
  },
  sysdesign: {
    visual: {
      type: 'topology',
      nodes: [
        { id: 'u', kind: 'phone', x: 80, y: 220, label: 'Users' },
        { id: 'cdn', kind: 'cdn', x: 220, y: 100, label: 'CDN' },
        { id: 'lb', kind: 'lb', x: 250, y: 300, label: 'Load bal.' },
        { id: 'app', kind: 'server', x: 420, y: 300, label: 'App servers' },
        { id: 'c', kind: 'cache', x: 420, y: 130, label: 'Cache' },
        { id: 'db', kind: 'db', x: 610, y: 300, label: 'Database' },
        { id: 'q', kind: 'queue', x: 620, y: 130, label: 'Queue' },
      ],
      links: [
        { from: 'u', to: 'cdn' },
        { from: 'u', to: 'lb' },
        { from: 'lb', to: 'app' },
        { from: 'app', to: 'c' },
        { from: 'app', to: 'db' },
        { from: 'app', to: 'q', dashed: true },
      ],
    },
    scene: {
      active: ['app'],
      packets: [
        { path: ['u', 'lb', 'app'], label: 'GET /feed', tone: 'req' },
        { path: ['app', 'c', 'app'], label: 'cache hit', tone: 'ok', delay: 2.4 },
        { path: ['app', 'db'], label: 'miss → read', tone: 'data', delay: 4.4 },
        { path: ['app', 'lb', 'u'], label: '200 OK', tone: 'res', delay: 6.4 },
      ],
    },
  },
  dsa: {
    visual: {
      type: 'topology',
      nodes: [
        { id: 'p', kind: 'code', x: 90, y: 220, label: 'Problem' },
        { id: 'c', kind: 'query', x: 240, y: 220, label: 'Spot clues' },
        { id: 'tp', kind: 'idea', x: 420, y: 90, label: 'Two pointers' },
        { id: 'sw', kind: 'idea', x: 420, y: 220, label: 'Sliding window' },
        { id: 'dp', kind: 'idea', x: 420, y: 350, label: 'DP' },
        { id: 'sol', kind: 'test', x: 640, y: 220, label: 'O(n) solution' },
      ],
      links: [
        { from: 'p', to: 'c' },
        { from: 'c', to: 'tp' },
        { from: 'c', to: 'sw' },
        { from: 'c', to: 'dp' },
        { from: 'tp', to: 'sol', dashed: true },
        { from: 'sw', to: 'sol' },
        { from: 'dp', to: 'sol', dashed: true },
      ],
    },
    scene: {
      active: ['sw', 'sol'],
      packets: [
        { path: ['p', 'c'], label: '“longest substring…”', tone: 'req' },
        { path: ['c', 'sw'], label: 'contiguous + max', tone: 'ctrl', delay: 1.2 },
        { path: ['sw', 'sol'], label: 'template', tone: 'res', delay: 2.4 },
      ],
      notes: [{ at: 'sol', text: 'O(n²) → O(n)', tone: 'ok', pos: 'bottom' }],
    },
  },
};
