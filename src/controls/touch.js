export function createTouchControls(zoneElement, cameraZoneElement, actionButtons) {
  const input = {
    moveX: 0,
    moveZ: 0,
    actions: { attack: false, block: false, dodge: false }
  };

  if (window.nipplejs && zoneElement) {
    const manager = window.nipplejs.create({
      zone: zoneElement,
      mode: 'static',
      position: { left: '72px', bottom: '72px' },
      color: '#e2e8f0',
      size: 100
    });

    manager.on('move', (_evt, data) => {
      if (!data.vector) return;
      input.moveX = data.vector.x;
      input.moveZ = -data.vector.y;
    });

    manager.on('end', () => {
      input.moveX = 0;
      input.moveZ = 0;
    });
  }

  let lastTouchX = 0;
  let lastTouchY = 0;
  let camTouchId = null;

  if (cameraZoneElement) {
    cameraZoneElement.addEventListener('touchstart', (e) => {
      if (camTouchId !== null) return;
      const touch = e.changedTouches[0];
      camTouchId = touch.identifier;
      lastTouchX = touch.clientX;
      lastTouchY = touch.clientY;
    }, { passive: true });

    cameraZoneElement.addEventListener('touchmove', (e) => {
      for (const touch of e.changedTouches) {
        if (touch.identifier === camTouchId) {
          const dx = touch.clientX - lastTouchX;
          const dy = touch.clientY - lastTouchY;
          lastTouchX = touch.clientX;
          lastTouchY = touch.clientY;
          if (typeof cameraZoneElement.onCameraDrag === 'function') {
            cameraZoneElement.onCameraDrag(dx, dy);
          }
        }
      }
    }, { passive: true });

    const endTouch = (e) => {
      for (const touch of e.changedTouches) {
        if (touch.identifier === camTouchId) camTouchId = null;
      }
    };
    cameraZoneElement.addEventListener('touchend', endTouch, { passive: true });
    cameraZoneElement.addEventListener('touchcancel', endTouch, { passive: true });
  }

  Object.entries(actionButtons).forEach(([actionName, btn]) => {
    if (!btn) return;
    btn.addEventListener('touchstart', (e) => {
      e.preventDefault();
      input.actions[actionName] = true;
    }, { passive: false });
    btn.addEventListener('touchend', () => {
      input.actions[actionName] = false;
    }, { passive: true });
  });

  return input;
}
