// input.js — mouse + keyboard, tool switching, hover tracking.
// One job: turn browser events into game intents. No rules, no drawing.
import { TOOLS } from './config.js';

export function createInput(canvas, hooks) {
  const input = {
    mouseX: -1,
    mouseY: -1,
    hoverBed: -1,
    hoverPlot: -1,
    down: false,
  };

  function toGameCoords(e) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * canvas.width,
      y: ((e.clientY - rect.top) / rect.height) * canvas.height,
    };
  }

  canvas.addEventListener('mousemove', (e) => {
    const p = toGameCoords(e);
    input.mouseX = p.x;
    input.mouseY = p.y;
    const hit = hooks.hitTest(p.x, p.y);
    input.hoverBed = hit.bed;
    input.hoverPlot = hit.plot;
  });

  canvas.addEventListener('mouseleave', () => {
    input.mouseX = -1; input.mouseY = -1;
    input.hoverBed = -1; input.hoverPlot = -1;
  });

  canvas.addEventListener('mousedown', (e) => {
    const p = toGameCoords(e);
    input.down = true;
    hooks.onClick(p.x, p.y, e.button);
  });

  window.addEventListener('mouseup', () => { input.down = false; });

  window.addEventListener('keydown', (e) => {
    if (e.repeat) return;
    const tool = TOOLS.find((t) => t.key === e.key);
    if (tool) { hooks.onTool(tool.id); return; }
    if (e.key === ' ' || e.key === 'Spacebar') { e.preventDefault(); hooks.onSpace(); return; }
    if (e.key === 'Enter') { hooks.onEnter(); return; }
    if (e.key === 'p' || e.key === 'P') { hooks.onPause(); return; }
    if (e.key === 'r' || e.key === 'R') { hooks.onRestart(); return; }
    if (e.key === 'Escape') { hooks.onEscape(); return; }
    if (e.key === 'm' || e.key === 'M') { hooks.onMarket(); return; }
  });

  return input;
}
