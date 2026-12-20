// Keyboard and mouse input. Keys set held state; the mouse steers pitch and bank toward the
// pointer when held down, so both control schemes feed the same {pitch, bank} the model reads.
export function makeInput(canvas) {
  const held = new Set();
  const state = { pitch: 0, bank: 0, throttleDelta: 0, drop: false, brake: false };
  let mouseDown = false;
  let mouseX = 0.5; let mouseY = 0.5;
  const pressed = new Set();

  window.addEventListener('keydown', (e) => {
    if (!held.has(e.key)) pressed.add(e.key);
    held.add(e.key);
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(e.key)) e.preventDefault();
  });
  window.addEventListener('keyup', (e) => held.delete(e.key));
  canvas.addEventListener('mousedown', (e) => { mouseDown = true; mouseX = e.clientX / window.innerWidth; mouseY = e.clientY / window.innerHeight; });
  window.addEventListener('mouseup', () => { mouseDown = false; });
  canvas.addEventListener('mousemove', (e) => { mouseX = e.clientX / window.innerWidth; mouseY = e.clientY / window.innerHeight; });

  return {
    pressed,
    read() {
      state.throttleDelta = (held.has('w') || held.has('W') || held.has('Shift') ? 1 : 0)
        - (held.has('s') || held.has('S') || held.has('Control') ? 1 : 0);
      state.pitch = (held.has('ArrowUp') ? 1 : 0) - (held.has('ArrowDown') ? 1 : 0);
      state.bank = (held.has('d') || held.has('D') || held.has('ArrowRight') ? 1 : 0)
        - (held.has('a') || held.has('A') || held.has('ArrowLeft') ? 1 : 0);
      if (mouseDown) {
        state.bank = Math.max(-1, Math.min(1, (mouseX - 0.5) * 2.4));
        state.pitch = Math.max(-1, Math.min(1, (0.5 - mouseY) * 2.2));
      }
      state.drop = pressed.has(' ');
      state.brake = held.has('b') || held.has('B');
      return state;
    },
    clearPressed() { pressed.clear(); },
  };
}
