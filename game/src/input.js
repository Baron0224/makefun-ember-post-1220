// One button, three ways to press it: Space, mouse, touch. `held` is the state the
// model reads; `pressed`/`released` are the edges the flow reads — a release is the
// throw, so the edge matters as much as the state.
export function makeInput(canvas) {
  const input = { held: false, pressed: new Set(), released: false };
  const down = (key) => {
    if (!input.held) input.pressed.add(key);
    input.held = true;
  };
  const up = () => {
    if (input.held) input.released = true;
    input.held = false;
  };
  window.addEventListener('keydown', (e) => {
    if (e.code === 'Space') { e.preventDefault(); down('space'); }
    else input.pressed.add(e.key);
  });
  window.addEventListener('keyup', (e) => {
    if (e.code === 'Space') up();
  });
  canvas.addEventListener('pointerdown', (e) => { e.preventDefault(); down('space'); });
  window.addEventListener('pointerup', up);
  input.clearEdges = () => { input.pressed.clear(); input.released = false; };
  return input;
}
