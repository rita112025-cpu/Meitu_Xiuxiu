// 共用的畫布與取消工具（不依賴 DOM 結構，可被 core / ai / video 共用）
export function mk(w, h) { const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return c; }
export const abortCheck = (s) => { if (s?.aborted) throw new DOMException('Aborted', 'AbortError'); };

// One pool per export. Slots are reset before reuse, including canvas state.
export function createCanvasPool() {
  const slots = new Map();
  return {
    get(key, w, h) {
      let canvas = slots.get(key);
      if (!canvas) { canvas = mk(w, h); slots.set(key, canvas); }
      w = Math.max(1, Math.round(w)); h = Math.max(1, Math.round(h));
      if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
      else if (canvas.getContext('2d').reset) canvas.getContext('2d').reset();
      else canvas.width = w;
      return canvas;
    },
  };
}
