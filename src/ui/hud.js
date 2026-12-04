import { MOBILE_BUDGET } from '../config/budget.config.js';

export function createHUD() {
  const fpsEl = document.getElementById('hud-fps');
  const callsEl = document.getElementById('hud-calls');
  const trisEl = document.getElementById('hud-tris');
  const actionEl = document.getElementById('hud-action');

  const hpText = document.getElementById('hud-hp-text');
  const hpBar = document.getElementById('hud-hp-bar');
  const stamText = document.getElementById('hud-stam-text');
  const stamBar = document.getElementById('hud-stam-bar');
  const enemyText = document.getElementById('hud-enemy-text');
  const enemyBar = document.getElementById('hud-enemy-bar');

  let frames = 0;
  let lastTime = performance.now();
  let currentFps = 60;

  function update(renderer, activeAction, player, enemy) {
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

    if (player && hpText && hpBar) {
      const hpPct = Math.max(0, Math.min(100, (player.hp / player.maxHp) * 100));
      hpText.textContent = `${Math.ceil(player.hp)}/${player.maxHp}`;
      hpBar.style.width = `${hpPct}%`;

      const stamPct = Math.max(0, Math.min(100, (player.stamina / player.maxStamina) * 100));
      stamText.textContent = `${Math.round(player.stamina)}`;
      stamBar.style.width = `${stamPct}%`;
    }

    if (enemy && enemyText && enemyBar) {
      const enemyPct = Math.max(0, Math.min(100, (enemy.hp / enemy.maxHp) * 100));
      enemyText.textContent = enemy.hp > 0 ? `${Math.ceil(enemy.hp)}/${enemy.maxHp}` : 'Derrotado';
      enemyBar.style.width = `${enemyPct}%`;
    }
  }

  return { update };
}
