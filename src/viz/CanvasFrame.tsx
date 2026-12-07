import { createContext, useCallback, useContext, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';

/* ───────── label-card state shared with the diagrams ───────── */
interface LabelsState {
  collapsed: boolean;
  /** bumps whenever the global collapse/expand button is used, so individual overrides reset */
  epoch: number;
}
export const CanvasLabels = createContext<LabelsState>({ collapsed: false, epoch: 0 });
export const useCanvasLabels = () => useContext(CanvasLabels);

const LABEL_KEY = 'pp:labels-collapsed';
function initialCollapsed() {
  try {
    const v = localStorage.getItem(LABEL_KEY);
    if (v === '1') return true;
    if (v === '0') return false;
  } catch {
    /* ignore */
  }
  return typeof window !== 'undefined' && window.innerWidth < 760;
}

const MIN_Z = 0.4;
const MAX_Z = 6;
const clampN = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));

export interface FrameStepNav {
  index: number;
  total: number;
  title: string;
  onPrev: () => void;
  onNext: () => void;
}

/**
 * Wraps a diagram with zoom, pan (drag / wheel / slider), fit-to-screen, an expanded
 * full-screen view and a collapse/expand switch for the label cards drawn on the canvas.
 */
export function CanvasFrame({ children, hasLabels = true, stepNav }: { children: ReactNode; hasLabels?: boolean; stepNav?: FrameStepNav }) {
  const frameRef = useRef<HTMLDivElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  const [view, setView] = useState({ s: 1, x: 0, y: 0 });
  const viewRef = useRef(view);
  viewRef.current = view;
  const [full, setFull] = useState(false);
  const [collapsed, setCollapsed] = useState(initialCollapsed);
  const [epoch, setEpoch] = useState(0);
  const [dims, setDims] = useState({ vw: 0, vh: 0, cw: 0, ch: 0 });
  const dimsRef = useRef(dims);
  dimsRef.current = dims;

  const measure = useCallback(() => {
    const f = frameRef.current;
    const c = contentRef.current;
    if (!f || !c) return dimsRef.current;
    const d = { vw: f.clientWidth, vh: f.clientHeight, cw: c.offsetWidth, ch: c.offsetHeight };
    const o = dimsRef.current;
    if (d.vw !== o.vw || d.vh !== o.vh || d.cw !== o.cw || d.ch !== o.ch) setDims(d);
    dimsRef.current = d;
    return d;
  }, []);

  /** keep the diagram on screen: centre it on an axis where it is smaller than the view */
  const bound = useCallback((s: number, x: number, y: number) => {
    const { vw, vh, cw, ch } = dimsRef.current;
    const sw = cw * s;
    const sh = ch * s;
    return {
      s,
      x: sw <= vw ? (vw - sw) / 2 : clampN(x, vw - sw, 0),
      y: sh <= vh ? (vh - sh) / 2 : clampN(y, vh - sh, 0),
    };
  }, []);

  const fit = useCallback(() => {
    const d = measure();
    if (!d.cw || !d.ch) return;
    const s = Math.min(d.vw / d.cw, d.vh / d.ch);
    setView(bound(s, 0, 0));
  }, [measure, bound]);

  const zoomAt = useCallback(
    (factor: number, px?: number, py?: number) => {
      const d = measure();
      const v = viewRef.current;
      const cx = px ?? d.vw / 2;
      const cy = py ?? d.vh / 2;
      const s = clampN(v.s * factor, MIN_Z, MAX_Z);
      const k = s / v.s;
      setView(bound(s, cx - (cx - v.x) * k, cy - (cy - v.y) * k));
    },
    [measure, bound],
  );

  // size tracking + initial fit
  useLayoutEffect(() => {
    fit();
  }, [fit, full]);
  useEffect(() => {
    const f = frameRef.current;
    const c = contentRef.current;
    if (!f || !c || typeof ResizeObserver === 'undefined') return;
    let first = true;
    const ro = new ResizeObserver(() => {
      const before = dimsRef.current;
      const d = measure();
      if (first) {
        first = false;
        return;
      }
      // width changed (rotation, window resize): re-fit if the user had not zoomed in
      const v = viewRef.current;
      const wasFit = before.cw ? Math.abs(v.s - Math.min(before.vw / before.cw, before.vh / before.ch)) < 0.02 : true;
      if (wasFit && d.cw) setView(bound(Math.min(d.vw / d.cw, d.vh / d.ch), 0, 0));
      else setView((p) => bound(p.s, p.x, p.y));
    });
    ro.observe(f);
    ro.observe(c);
    return () => ro.disconnect();
  }, [measure, bound]);

  // full screen: Esc closes, page behind stops scrolling
  useEffect(() => {
    if (!full) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setFull(false);
    window.addEventListener('keydown', onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = prev;
    };
  }, [full]);

  // wheel: Ctrl/⌘+wheel (and trackpad pinch) zooms; Shift+wheel / sideways swipe pans; in full screen the wheel zooms
  useEffect(() => {
    const f = frameRef.current;
    if (!f) return;
    const onWheel = (e: WheelEvent) => {
      const r = f.getBoundingClientRect();
      const px = e.clientX - r.left;
      const py = e.clientY - r.top;
      const d = dimsRef.current;
      const v = viewRef.current;
      const canPanX = d.cw * v.s > d.vw + 1;
      if (e.ctrlKey || e.metaKey || (full && !e.shiftKey && Math.abs(e.deltaY) >= Math.abs(e.deltaX))) {
        e.preventDefault();
        zoomAt(Math.exp(-e.deltaY * (e.ctrlKey ? 0.01 : 0.0015)), px, py);
      } else if (canPanX && (e.shiftKey || Math.abs(e.deltaX) > Math.abs(e.deltaY))) {
        e.preventDefault();
        const dx = e.shiftKey && !e.deltaX ? e.deltaY : e.deltaX;
        setView(bound(v.s, v.x - dx, v.y));
      }
    };
    f.addEventListener('wheel', onWheel, { passive: false });
    return () => f.removeEventListener('wheel', onWheel);
  }, [zoomAt, bound, full]);

  // pointer: one finger / mouse drags, two fingers pinch
  const ptrs = useRef(new Map<number, { x: number; y: number }>());
  const gesture = useRef<{ moved: boolean; dist: number } | null>(null);
  const onPointerDown = (e: React.PointerEvent) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    ptrs.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    gesture.current = { moved: false, dist: 0 };
    if (ptrs.current.size === 2) {
      const [a, b] = [...ptrs.current.values()];
      gesture.current.dist = Math.hypot(a.x - b.x, a.y - b.y);
    }
  };
  const onPointerMove = (e: React.PointerEvent) => {
    const p = ptrs.current.get(e.pointerId);
    const g = gesture.current;
    if (!p || !g) return;
    const nx = e.clientX;
    const ny = e.clientY;
    if (ptrs.current.size === 1) {
      const dx = nx - p.x;
      const dy = ny - p.y;
      if (!g.moved && Math.hypot(dx, dy) < 4) return;
      if (!g.moved) {
        g.moved = true;
        try {
          (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
        } catch {
          /* ignore */
        }
      }
      ptrs.current.set(e.pointerId, { x: nx, y: ny });
      const v = viewRef.current;
      setView(bound(v.s, v.x + dx, v.y + dy));
    } else if (ptrs.current.size === 2) {
      ptrs.current.set(e.pointerId, { x: nx, y: ny });
      const [a, b] = [...ptrs.current.values()];
      const dist = Math.hypot(a.x - b.x, a.y - b.y);
      if (g.dist > 0 && dist > 0) {
        const r = frameRef.current!.getBoundingClientRect();
        g.moved = true;
        zoomAt(dist / g.dist, (a.x + b.x) / 2 - r.left, (a.y + b.y) / 2 - r.top);
      }
      g.dist = dist;
    }
  };
  const endPointer = (e: React.PointerEvent) => {
    ptrs.current.delete(e.pointerId);
    if (ptrs.current.size === 0) gesture.current = null;
  };
  // a drag must not be read as a tap on a device (which opens its info popup)
  const onClickCapture = (e: React.MouseEvent) => {
    if (gesture.current?.moved) {
      e.stopPropagation();
      e.preventDefault();
    }
  };
  const onDoubleClick = (e: React.MouseEvent) => {
    if ((e.target as HTMLElement).closest('.cv-pan, .node, .mtable')) return;
    const r = frameRef.current!.getBoundingClientRect();
    const d = dimsRef.current;
    const fitS = Math.min(d.vw / d.cw, d.vh / d.ch);
    if (viewRef.current.s > fitS * 1.15) fit();
    else zoomAt(2, e.clientX - r.left, e.clientY - r.top);
  };

  const toggleLabels = () => {
    setCollapsed((c) => {
      try {
        localStorage.setItem(LABEL_KEY, c ? '0' : '1');
      } catch {
        /* ignore */
      }
      return !c;
    });
    setEpoch((n) => n + 1);
  };

  const { vw, vh, cw, ch } = dims;
  const sw = cw * view.s;
  const overflowX = sw > vw + 1;
  const fitS = cw && ch ? Math.min(vw / cw, vh / ch) : 1;
  const zoomed = view.s > fitS * 1.02 || full;
  const pct = Math.round((view.s / (fitS || 1)) * 100);

  return (
    <div className={'cv' + (full ? ' full' : '')} role={full ? 'dialog' : undefined} aria-modal={full || undefined} aria-label={full ? 'Expanded diagram' : undefined}>
      <div className="cv-bar" role="toolbar" aria-label="Canvas view controls">
        <div className="cv-group">
          <button className="cv-btn" onClick={() => zoomAt(1 / 1.25)} aria-label="Zoom out" title="Zoom out">
            −
          </button>
          <button className="cv-btn cv-pct" onClick={fit} aria-label="Reset zoom" title="Reset zoom (fit to screen)">
            {pct}%
          </button>
          <button className="cv-btn" onClick={() => zoomAt(1.25)} aria-label="Zoom in" title="Zoom in">
            +
          </button>
        </div>
        <button className="cv-btn wide" onClick={fit} title="Fit the whole diagram to the screen">
          <span aria-hidden>⤢</span> <span className="cv-lbl">Fit</span>
        </button>
        {hasLabels && (
          <button
            className={'cv-btn wide' + (collapsed ? ' on' : '')}
            onClick={toggleLabels}
            aria-pressed={collapsed}
            title={collapsed ? 'Show the label cards' : 'Hide the label cards so they stop covering the diagram'}
          >
            <span aria-hidden>{collapsed ? '▣' : '▢'}</span> <span className="cv-lbl">{collapsed ? 'Show labels' : 'Hide labels'}</span>
          </button>
        )}
        <button className={'cv-btn wide cv-expand' + (full ? ' on' : '')} onClick={() => setFull((f) => !f)} aria-pressed={full} title={full ? 'Close expanded view (Esc)' : 'Expand the canvas'}>
          <span aria-hidden>{full ? '✕' : '⛶'}</span> <span className="cv-lbl">{full ? 'Close' : 'Expand'}</span>
        </button>
      </div>
      <div
        ref={frameRef}
        className={'cv-frame' + (zoomed ? ' zoomed' : '')}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={endPointer}
        onPointerCancel={endPointer}
        onClickCapture={onClickCapture}
        onDoubleClick={onDoubleClick}
      >
        <div ref={contentRef} className="cv-content" style={{ transform: `translate(${view.x}px, ${view.y}px) scale(${view.s})` }}>
          <CanvasLabels.Provider value={{ collapsed, epoch }}>{children}</CanvasLabels.Provider>
        </div>
        {overflowX && (
          <input
            className="cv-pan"
            type="range"
            min={0}
            max={1000}
            value={Math.round((-view.x / Math.max(1, sw - vw)) * 1000)}
            onChange={(e) => setView(bound(view.s, -(Number(e.target.value) / 1000) * (sw - vw), view.y))}
            aria-label="Scroll the canvas horizontally"
          />
        )}
        {!zoomed && <span className="cv-hint">Pinch or use + / − to zoom · drag to move</span>}
      </div>
      {full && stepNav && (
        <div className="cv-foot">
          <button className="btn" onClick={stepNav.onPrev} disabled={stepNav.index === 0}>
            ← Back
          </button>
          <div className="cv-foot-mid">
            <b>
              {stepNav.index + 1}/{stepNav.total}
            </b>
            <span>{stepNav.title}</span>
          </div>
          <button className="btn primary" onClick={stepNav.onNext} disabled={stepNav.index >= stepNav.total - 1}>
            Next →
          </button>
        </div>
      )}
    </div>
  );
}
