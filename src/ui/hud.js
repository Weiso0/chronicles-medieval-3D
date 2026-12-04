import { MOBILE_BUDGET } from '../config/budget.config.js';

export function createHUD() {
  const fpsEl = document.getElementById('hud-fps');
  const callsEl = document.getElementById('hud-calls');
  const trisEl = document.getElementById('hud-tris');
  const actionEl = document.getElementById('hud-action');

  let frames = 0;
  let lastTime = performance.now();
  let currentFps = 60;

  function update(renderer, activeAction) {
    frames++;
    const now = performance.now();
    if (now - lastTime >= 500) {
      currentFps = Math.round((frames * 1000) / (now - lastTime));
      frames = 0;
      lastTime = now;

      const calls = renderer.info.render.calls;
      const tris = renderer.info.render.triangles;

      fpsEl.textContent = `${currentFps} FPS`;
      fpsEl.className = currentFps >= 30 ? 'text-emerald-400 font-bold' : 'text-rose-400 font-bold';

      callsEl.textContent = `Draw: ${calls}/${MOBILE_BUDGET.maxDrawCalls}`;
      callsEl.className = calls <= MOBILE_BUDGET.maxDrawCalls ? 'text-slate-200' : 'text-amber-400';

      trisEl.textContent = `Tris: ${tris.toLocaleString()}`;
    }

    if (actionEl) {
      actionEl.textContent = activeAction || 'Listo';
    }
  }

  return { update };
}
