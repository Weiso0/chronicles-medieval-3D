export function createKeyboardControls(canvas, onCameraDrag) {
  const keys = new Set();
  const input = {
    moveX: 0,
    moveZ: 0,
    actions: { attack: false, block: false, dodge: false }
  };

  function recompute() {
    let x = 0;
    let z = 0;
    if (keys.has('KeyA') || keys.has('ArrowLeft')) x -= 1;
    if (keys.has('KeyD') || keys.has('ArrowRight')) x += 1;
    if (keys.has('KeyW') || keys.has('ArrowUp')) z -= 1;
    if (keys.has('KeyS') || keys.has('ArrowDown')) z += 1;
    const len = Math.hypot(x, z);
    input.moveX = len > 0 ? x / len : 0;
    input.moveZ = len > 0 ? z / len : 0;
    input.actions.attack = keys.has('KeyJ');
    input.actions.block = keys.has('KeyK');
    input.actions.dodge = keys.has('Space');
  }

  window.addEventListener('keydown', (e) => {
    keys.add(e.code);
    recompute();
  });

  window.addEventListener('keyup', (e) => {
    keys.delete(e.code);
    recompute();
  });

  let isDragging = false;
  let lastX = 0;
  let lastY = 0;

  canvas.addEventListener('mousedown', (e) => {
    isDragging = true;
    lastX = e.clientX;
    lastY = e.clientY;
  });

  window.addEventListener('mousemove', (e) => {
    if (!isDragging) return;
    onCameraDrag(e.clientX - lastX, e.clientY - lastY);
    lastX = e.clientX;
    lastY = e.clientY;
  });

  window.addEventListener('mouseup', () => {
    isDragging = false;
  });

  return input;
}
