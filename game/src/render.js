// render.js — canvas rendering, lighting, greenhouse glass, HUD.
// One job: draw everything the player sees. No rules, no input.
import { CANVAS_H, CANVAS_W, CROPS, MARKET, SEASONS, STAGE_NAMES, TOOLS, WEATHERS, cropById, dayInSeason, seasonOfDay } from './config.js';

export const BED_X0 = 204;
export const BED_Y0 = 64;
export const BED_W = 284;
export const BED_H = 272;
export const BED_GAP_X = 8;
export const BED_GAP_Y = 8;

export function bedRects() {
  const rects = [];
  for (let i = 0; i < 6; i++) {
    const col = i % 3;
    const row = Math.floor(i / 3);
    const x = BED_X0 + col * (BED_W + BED_GAP_X);
    const y = BED_Y0 + row * (BED_H + BED_GAP_Y);
    const plots = [];
    for (let p = 0; p < 4; p++) {
      const pc = p % 2;
      const pr = Math.floor(p / 2);
      plots.push({ x: x + 14 + pc * 132, y: y + 34 + pr * 118, w: 124, h: 110 });
    }
    rects.push({ x, y, w: BED_W, h: BED_H, plots });
  }
  return rects;
}

export const MAREN_POS = { x: 1152, y: 400 };
export const BUTT_POS = { x: 1218, y: 560 };
export const TOOL_BAR = { x: 350, y: 686, w: 92, h: 96, gap: 8 };
export const WATER_METER = { x: 208, y: 686, w: 132, h: 96 };
export const MARKET_PANEL = { x: 840, y: 686, w: 432, h: 96 };
export const SEED_PANEL = { x: 8, y: 112, w: 188, h: 318 };
export const HARVEST_PANEL = { x: 8, y: 438, w: 188, h: 354 };
export const CALENDAR_PANEL = { x: 1084, y: 8, w: 188, h: 150 };
export const MESSAGE_BAR = { x: 204, y: 622, w: 1068, h: 20 };

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function panel(ctx, x, y, w, h, alpha) {
  ctx.save();
  ctx.fillStyle = `rgba(12, 26, 18, ${alpha ?? 0.72})`;
  roundRect(ctx, x, y, w, h, 10);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255, 240, 200, 0.35)';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.restore();
}

function text(ctx, str, x, y, size, colour, align, weight) {
  ctx.save();
  ctx.font = `${weight || '600'} ${size}px Georgia, 'Times New Roman', serif`;
  ctx.fillStyle = colour || '#f5efdd';
  ctx.textAlign = align || 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(str, x, y);
  ctx.restore();
}

function leaf(ctx, x, y, len, angle, colour) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  const g = ctx.createLinearGradient(0, 0, len, 0);
  g.addColorStop(0, colour);
  g.addColorStop(1, shade(colour, -30));
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.ellipse(len / 2, 0, len / 2, len / 5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function shade(hex, amt) {
  const n = parseInt(hex.slice(1), 16);
  const r = Math.max(0, Math.min(255, (n >> 16) + amt));
  const g = Math.max(0, Math.min(255, ((n >> 8) & 255) + amt));
  const b = Math.max(0, Math.min(255, (n & 255) + amt));
  return `rgb(${r},${g},${b})`;
}

function fruit(ctx, x, y, r, colour) {
  const g = ctx.createRadialGradient(x - r * 0.35, y - r * 0.4, r * 0.1, x, y, r);
  g.addColorStop(0, '#ffffff');
  g.addColorStop(0.25, colour);
  g.addColorStop(1, shade(colour, -55));
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.beginPath();
  ctx.arc(x - r * 0.35, y - r * 0.4, r * 0.18, 0, Math.PI * 2);
  ctx.fill();
}

export function drawPlant(ctx, cx, baseY, size, crop, stage, withered, pest) {
  const s = size / 60;
  ctx.save();
  // soft shadow under the plant
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  ctx.beginPath();
  ctx.ellipse(cx, baseY + 2, 26 * s, 6 * s, 0, 0, Math.PI * 2);
  ctx.fill();
  if (withered) {
    ctx.strokeStyle = '#6b5233';
    ctx.lineWidth = 3 * s;
    ctx.beginPath();
    ctx.moveTo(cx, baseY);
    ctx.quadraticCurveTo(cx - 12 * s, baseY - 14 * s, cx - 18 * s, baseY - 6 * s);
    ctx.moveTo(cx, baseY);
    ctx.quadraticCurveTo(cx + 10 * s, baseY - 18 * s, cx + 20 * s, baseY - 4 * s);
    ctx.stroke();
    ctx.fillStyle = '#8a6d3b';
    ctx.beginPath();
    ctx.ellipse(cx - 16 * s, baseY - 8 * s, 7 * s, 3 * s, -0.5, 0, Math.PI * 2);
    ctx.ellipse(cx + 18 * s, baseY - 6 * s, 7 * s, 3 * s, 0.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    return;
  }
  if (stage === 0) {
    ctx.fillStyle = '#5a4028';
    ctx.beginPath();
    ctx.ellipse(cx, baseY - 2, 10 * s, 4 * s, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#d9c9a8';
    ctx.beginPath();
    ctx.arc(cx - 3 * s, baseY - 3, 1.8 * s, 0, Math.PI * 2);
    ctx.arc(cx + 3 * s, baseY - 3, 1.8 * s, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    return;
  }
  const leafCol = crop.leaf;
  if (stage === 1) {
    ctx.strokeStyle = shade(leafCol, 10);
    ctx.lineWidth = 2.5 * s;
    ctx.beginPath();
    ctx.moveTo(cx, baseY);
    ctx.quadraticCurveTo(cx, baseY - 12 * s, cx - 2 * s, baseY - 16 * s);
    ctx.stroke();
    leaf(ctx, cx - 2 * s, baseY - 14 * s, 14 * s, -2.4, leafCol);
    leaf(ctx, cx - 2 * s, baseY - 14 * s, 14 * s, -0.7, leafCol);
    ctx.restore();
    return;
  }
  // stages 2 and 3: full plant, stage 3 carries fruit
  const h = stage === 2 ? 26 : 34;
  ctx.strokeStyle = shade(leafCol, -10);
  ctx.lineWidth = 3 * s;
  ctx.beginPath();
  ctx.moveTo(cx, baseY);
  ctx.quadraticCurveTo(cx - 2 * s, baseY - h * 0.6 * s, cx, baseY - h * s);
  ctx.stroke();
  const nLeaves = crop.id === 'moon-melon' || crop.id === 'honey-squash' ? 7 : 6;
  for (let i = 0; i < nLeaves; i++) {
    const a = -Math.PI * (0.15 + 0.7 * (i / (nLeaves - 1)));
    const lx = cx + Math.cos(a) * 6 * s;
    const ly = baseY - (10 + (i % 3) * 8) * s;
    leaf(ctx, lx, ly, (16 + (i % 2) * 6) * s, a + 0.4, leafCol);
  }
  if (stage === 3) {
    const fs = crop.fruitSize * s;
    if (crop.id === 'moon-melon' || crop.id === 'honey-squash') {
      ctx.save();
      ctx.translate(cx + 8 * s, baseY - 6 * s);
      const g = ctx.createRadialGradient(-4, -5, 1, 0, 0, fs);
      g.addColorStop(0, '#ffffff');
      g.addColorStop(0.3, crop.fruit);
      g.addColorStop(1, shade(crop.fruit, -60));
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.ellipse(0, 0, fs, fs * 0.8, 0.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    } else if (crop.id === 'star-carrot') {
      fruit(ctx, cx - 10 * s, baseY - 4, fs * 0.7, crop.fruit);
      fruit(ctx, cx + 9 * s, baseY - 2, fs * 0.7, crop.fruit);
      ctx.fillStyle = '#f07f1f';
      ctx.beginPath();
      ctx.moveTo(cx - 12 * s, baseY - 2);
      ctx.lineTo(cx - 8 * s, baseY - 2);
      ctx.lineTo(cx - 10 * s, baseY + 6 * s);
      ctx.closePath();
      ctx.fill();
    } else if (crop.id === 'cloud-bean') {
      fruit(ctx, cx - 9 * s, baseY - 16 * s, fs * 0.7, crop.fruit);
      fruit(ctx, cx + 8 * s, baseY - 20 * s, fs * 0.7, crop.fruit);
      fruit(ctx, cx, baseY - 26 * s, fs * 0.7, crop.fruit);
    } else if (crop.id === 'frost-berry') {
      for (let i = 0; i < 5; i++) {
        fruit(ctx, cx + (-14 + i * 7) * s, baseY - (14 + (i % 2) * 8) * s, fs * 0.55, crop.fruit);
      }
    } else {
      fruit(ctx, cx - 11 * s, baseY - 14 * s, fs * 0.62, crop.fruit);
      fruit(ctx, cx + 10 * s, baseY - 18 * s, fs * 0.62, crop.fruit);
      fruit(ctx, cx + 2 * s, baseY - 26 * s, fs * 0.62, crop.fruit);
    }
  }
  if (pest === 'aphid') {
    ctx.fillStyle = '#8a6d3b';
    for (let i = 0; i < 4; i++) {
      ctx.beginPath();
      ctx.arc(cx + (-12 + i * 8) * s, baseY - (20 + (i % 2) * 6) * s, 2.2 * s, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (pest === 'snail') {
    ctx.fillStyle = '#7a5c3e';
    ctx.beginPath();
    ctx.arc(cx + 14 * s, baseY - 2, 5 * s, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#c9a86a';
    ctx.beginPath();
    ctx.arc(cx + 14 * s, baseY - 6 * s, 3.5 * s, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawSoil(ctx, r, moisture, hovered) {
  let base = '#6b4a2c';
  let dark = '#4a3018';
  let gloss = 0;
  if (moisture === 1) { base = '#54371d'; dark = '#3a2410'; gloss = 0.15; }
  if (moisture === 2) { base = '#3e2712'; dark = '#281708'; gloss = 0.45; }
  const g = ctx.createLinearGradient(r.x, r.y, r.x, r.y + r.h);
  g.addColorStop(0, base);
  g.addColorStop(1, dark);
  ctx.fillStyle = g;
  roundRect(ctx, r.x, r.y, r.w, r.h, 8);
  ctx.fill();
  // soil texture speckles
  ctx.fillStyle = 'rgba(0,0,0,0.18)';
  for (let i = 0; i < 14; i++) {
    const sx = r.x + 8 + ((i * 37) % (r.w - 16));
    const sy = r.y + 8 + ((i * 53) % (r.h - 16));
    ctx.beginPath();
    ctx.arc(sx, sy, 2, 0, Math.PI * 2);
    ctx.fill();
  }
  if (gloss > 0) {
    ctx.fillStyle = `rgba(220, 235, 255, ${gloss * 0.5})`;
    roundRect(ctx, r.x + 4, r.y + 4, r.w - 8, 14, 6);
    ctx.fill();
    // droplets
    ctx.fillStyle = 'rgba(200, 225, 255, 0.9)';
    for (let i = 0; i < 3; i++) {
      const dx = r.x + 20 + i * 36;
      const dy = r.y + r.h - 14 - (i % 2) * 10;
      ctx.beginPath();
      ctx.arc(dx, dy, 2.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  // moisture droplet icon, top-right of the plot
  const iconY = r.y + 12;
  const iconX = r.x + r.w - 14;
  ctx.fillStyle = moisture === 0 ? 'rgba(255,220,150,0.85)' : moisture === 1 ? '#8fd0ff' : '#3f9dff';
  ctx.beginPath();
  ctx.moveTo(iconX, iconY - 6);
  ctx.quadraticCurveTo(iconX + 5, iconY + 2, iconX, iconY + 6);
  ctx.quadraticCurveTo(iconX - 5, iconY + 2, iconX, iconY - 6);
  ctx.fill();
  if (moisture === 0) {
    ctx.strokeStyle = 'rgba(255,220,150,0.9)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(iconX - 6, iconY - 8);
    ctx.lineTo(iconX + 6, iconY + 8);
    ctx.stroke();
  }
  if (hovered) {
    ctx.strokeStyle = 'rgba(255, 240, 180, 0.95)';
    ctx.lineWidth = 2.5;
    roundRect(ctx, r.x - 2, r.y - 2, r.w + 4, r.h + 4, 10);
    ctx.stroke();
  }
}

function drawBackground(ctx, state, t) {
  const season = seasonOfDay(state.day);
  const w = CANVAS_W;
  const h = CANVAS_H;
  // dawn/day sky gradient through the glass
  const sky = ctx.createLinearGradient(0, 0, 0, h);
  if (state.screen === 'title') {
    sky.addColorStop(0, '#2c4a6e');
    sky.addColorStop(0.45, '#e8a56b');
    sky.addColorStop(0.7, '#f2d49a');
    sky.addColorStop(1, '#5a6b4a');
  } else if (season.name === 'WINTER' || state.weather === 'frost') {
    sky.addColorStop(0, '#8fa8bd');
    sky.addColorStop(0.55, '#c3d4de');
    sky.addColorStop(1, '#5d6b52');
  } else if (season.name === 'AUTUMN') {
    sky.addColorStop(0, '#7fa3c9');
    sky.addColorStop(0.55, '#e8c98a');
    sky.addColorStop(1, '#6b5a3a');
  } else {
    sky.addColorStop(0, '#6fa8d8');
    sky.addColorStop(0.55, '#cfe8f2');
    sky.addColorStop(1, '#7a8a5a');
  }
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, w, h);
  // flooded city skyline through the glass
  ctx.save();
  ctx.fillStyle = 'rgba(38, 52, 66, 0.55)';
  const skyline = [90, 150, 110, 190, 130, 170, 100, 160, 120, 185, 140, 105, 175, 125];
  let sx = 0;
  skyline.forEach((bh, i) => {
    const bw = 70 + (i % 3) * 30;
    ctx.fillRect(sx, 300 - bh, bw, bh);
    sx += bw + 18;
  });
  // flood water with light shimmer
  const water = ctx.createLinearGradient(0, 300, 0, 380);
  water.addColorStop(0, 'rgba(90, 140, 170, 0.75)');
  water.addColorStop(1, 'rgba(40, 70, 95, 0.85)');
  ctx.fillStyle = water;
  ctx.fillRect(0, 300, w, 80);
  ctx.fillStyle = 'rgba(255, 240, 200, 0.35)';
  for (let i = 0; i < 10; i++) {
    const lx = ((i * 173 + t * 12) % (w + 120)) - 60;
    ctx.fillRect(lx, 318 + (i % 3) * 14, 60, 2);
  }
  ctx.restore();
  // greenhouse floor
  const floor = ctx.createLinearGradient(0, 380, 0, h);
  floor.addColorStop(0, '#8a7a5c');
  floor.addColorStop(0.25, '#6b5a40');
  floor.addColorStop(1, '#3d2f1e');
  ctx.fillStyle = floor;
  ctx.fillRect(0, 380, w, h - 380);
  // sun shafts through the glass roof
  ctx.save();
  ctx.globalAlpha = 0.10;
  ctx.fillStyle = '#ffe9b0';
  for (let i = 0; i < 4; i++) {
    const bx = 180 + i * 260;
    ctx.beginPath();
    ctx.moveTo(bx, 0);
    ctx.lineTo(bx + 90, 0);
    ctx.lineTo(bx + 260, 640);
    ctx.lineTo(bx + 120, 640);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
  // glass mullions
  ctx.strokeStyle = 'rgba(30, 40, 35, 0.5)';
  ctx.lineWidth = 5;
  for (let i = 0; i <= 8; i++) {
    ctx.beginPath();
    ctx.moveTo(i * 160, 0);
    ctx.lineTo(i * 160 - 60, 380);
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.moveTo(0, 380);
  ctx.lineTo(w, 380);
  ctx.stroke();
  // rain streaks
  if (state.weather === 'rain') {
    ctx.strokeStyle = 'rgba(200, 225, 255, 0.5)';
    ctx.lineWidth = 1.5;
    for (let i = 0; i < 40; i++) {
      const rx = (i * 97 + t * 300) % w;
      const ry = (i * 61 + t * 500) % 380;
      ctx.beginPath();
      ctx.moveTo(rx, ry);
      ctx.lineTo(rx - 6, ry + 18);
      ctx.stroke();
    }
  }
  // frost tint
  if (state.weather === 'frost') {
    ctx.fillStyle = 'rgba(200, 225, 245, 0.14)';
    ctx.fillRect(0, 0, w, h);
  }
}

function drawBed(ctx, bed, rect, state, input, bedIndex) {
  ctx.save();
  // wooden frame with depth
  ctx.fillStyle = '#5a3d22';
  roundRect(ctx, rect.x - 4, rect.y - 4, rect.w + 8, rect.h + 8, 12);
  ctx.fill();
  ctx.fillStyle = '#7a5636';
  roundRect(ctx, rect.x, rect.y, rect.w, rect.h, 10);
  ctx.fill();
  ctx.fillStyle = '#4a3018';
  roundRect(ctx, rect.x + 6, rect.y + 26, rect.w - 12, rect.h - 32, 8);
  ctx.fill();
  text(ctx, `BED ${bedIndex + 1}`, rect.x + 12, rect.y + 15, 13, '#f5e6c4', 'left', '700');
  const ripeCount = bed.plots.filter((p) => p.crop && !p.withered && p.stage >= 3).length;
  if (ripeCount > 0) text(ctx, `${ripeCount} RIPE`, rect.x + rect.w - 12, rect.y + 15, 13, '#ffd94d', 'right', '700');
  bed.plots.forEach((p, pi) => {
    const r = rect.plots[pi];
    drawSoil(ctx, r, p.moisture, input.hoverBed === bedIndex && input.hoverPlot === pi);
    if (p.crop) {
      const crop = cropById(p.crop);
      drawPlant(ctx, r.x + r.w / 2, r.y + r.h - 10, 60, crop, p.stage, p.withered, p.pest);
      if (!p.withered) {
        text(ctx, crop.name.toUpperCase(), r.x + r.w / 2, r.y + 14, 10, 'rgba(245,239,221,0.9)', 'center', '700');
        if (p.stage < 3) {
          text(ctx, `${STAGE_NAMES[p.stage]} · ${crop.days}d`, r.x + r.w / 2, r.y + r.h - 4, 10, 'rgba(245,239,221,0.75)', 'center');
        } else {
          text(ctx, 'RIPE — HARVEST', r.x + r.w / 2, r.y + r.h - 4, 10, '#ffd94d', 'center', '700');
        }
      } else {
        text(ctx, 'WITHERED', r.x + r.w / 2, r.y + 14, 10, '#d9a05a', 'center', '700');
      }
    }
  });
  ctx.restore();
}

function drawMaren(ctx, state, t, watering) {
  const { x, y } = MAREN_POS;
  const s = 1.15;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  // shadow
  ctx.fillStyle = 'rgba(0,0,0,0.3)';
  ctx.beginPath();
  ctx.ellipse(0, 78, 34, 8, 0, 0, Math.PI * 2);
  ctx.fill();
  // legs
  ctx.fillStyle = '#4a3826';
  ctx.fillRect(-12, 40, 10, 38);
  ctx.fillRect(2, 40, 10, 38);
  // apron dress
  const dress = ctx.createLinearGradient(0, -10, 0, 48);
  dress.addColorStop(0, '#7a9a5a');
  dress.addColorStop(1, '#4a6b34');
  ctx.fillStyle = dress;
  ctx.beginPath();
  ctx.moveTo(-20, -8);
  ctx.quadraticCurveTo(0, -18, 20, -8);
  ctx.lineTo(16, 44);
  ctx.lineTo(-16, 44);
  ctx.closePath();
  ctx.fill();
  // arms holding the can forward (toward the beds, to the left)
  ctx.strokeStyle = '#c9a186';
  ctx.lineWidth = 7;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-14, 0);
  ctx.quadraticCurveTo(-20, 6, -26, 12);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(14, 0);
  ctx.quadraticCurveTo(-6, 8, -26, 12);
  ctx.stroke();
  // head + straw hat
  ctx.fillStyle = '#e8b98f';
  ctx.beginPath();
  ctx.arc(0, -26, 12, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#d9b45a';
  ctx.beginPath();
  ctx.ellipse(0, -32, 22, 6, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(0, -34, 12, 6, 0, Math.PI, 0);
  ctx.fill();
  ctx.fillStyle = '#5a3d22';
  ctx.beginPath();
  ctx.arc(-4, -26, 1.5, 0, Math.PI * 2);
  ctx.arc(4, -26, 1.5, 0, Math.PI * 2);
  ctx.fill();
  // the in-hand tool: the can when watering, otherwise the selected tool
  if (state.tool === 'can') {
    drawCan(ctx, watering);
  } else if (state.tool === 'shears') {
    drawShears(ctx);
  } else if (state.tool === 'trowel') {
    drawTrowel(ctx);
  } else if (state.tool === 'fork') {
    drawFork(ctx);
  } else {
    drawBasket(ctx);
  }
  // droplets from the spout while watering (falling toward the beds)
  if (watering) {
    ctx.fillStyle = 'rgba(160, 205, 255, 0.9)';
    for (let i = 0; i < 5; i++) {
      const dy = ((t * 260 + i * 26) % 90);
      const dx = -52 + dy * 0.15;
      ctx.beginPath();
      ctx.arc(dx, 30 + dy, 2.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}

function drawCan(ctx, watering) {
  // watering can in hand, spout tipped toward the beds (left)
  ctx.save();
  ctx.translate(-30, 16);
  ctx.scale(-1, 1);
  ctx.rotate(0.5);
  const canG = ctx.createLinearGradient(-14, -10, 14, 10);
  canG.addColorStop(0, '#9aa4a8');
  canG.addColorStop(0.5, '#6b7a80');
  canG.addColorStop(1, '#4a565c');
  ctx.fillStyle = canG;
  roundRect(ctx, -14, -10, 26, 20, 5);
  ctx.fill();
  ctx.strokeStyle = '#4a565c';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(12, -4);
  ctx.lineTo(26, 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(-14, -6);
  ctx.quadraticCurveTo(-22, -2, -14, 6);
  ctx.stroke();
  ctx.restore();
}

function drawShears(ctx) {
  ctx.save();
  ctx.translate(-28, 14);
  ctx.rotate(-0.5);
  ctx.strokeStyle = '#c9d2d6';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(-16, -14);
  ctx.moveTo(0, 0);
  ctx.lineTo(-16, 6);
  ctx.stroke();
  ctx.strokeStyle = '#7a3b2e';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(12, 8);
  ctx.moveTo(0, 0);
  ctx.lineTo(12, -6);
  ctx.stroke();
  ctx.restore();
}

function drawTrowel(ctx) {
  ctx.save();
  ctx.translate(-28, 14);
  ctx.rotate(-0.6);
  ctx.strokeStyle = '#8a6a42';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(12, 10);
  ctx.stroke();
  ctx.fillStyle = '#9aa4a8';
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(-14, -6);
  ctx.lineTo(-14, 6);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawFork(ctx) {
  ctx.save();
  ctx.translate(-28, 14);
  ctx.rotate(-0.6);
  ctx.strokeStyle = '#8a6a42';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(12, 10);
  ctx.stroke();
  ctx.strokeStyle = '#c9d2d6';
  ctx.lineWidth = 2.5;
  for (let i = -1; i <= 1; i++) {
    ctx.beginPath();
    ctx.moveTo(-2 + i * 4, -3 + i * 2);
    ctx.lineTo(-14 + i * 4, -12 + i * 2);
    ctx.stroke();
  }
  ctx.restore();
}

function drawBasket(ctx) {
  ctx.save();
  ctx.translate(-28, 18);
  ctx.fillStyle = '#8a6a42';
  ctx.beginPath();
  ctx.ellipse(0, 0, 14, 9, 0, 0, Math.PI);
  ctx.fill();
  ctx.fillStyle = '#c9a86a';
  ctx.fillRect(-14, -2, 28, 4);
  ctx.strokeStyle = '#8a6a42';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(0, -2, 10, Math.PI, 0);
  ctx.stroke();
  ctx.restore();
}

function drawRainButt(ctx, state) {
  const { x, y } = BUTT_POS;
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = 'rgba(0,0,0,0.3)';
  ctx.beginPath();
  ctx.ellipse(0, 52, 30, 6, 0, 0, Math.PI * 2);
  ctx.fill();
  const g = ctx.createLinearGradient(-26, 0, 26, 0);
  g.addColorStop(0, '#6b4a2c');
  g.addColorStop(0.5, '#8a6a42');
  g.addColorStop(1, '#4a3018');
  ctx.fillStyle = g;
  roundRect(ctx, -26, -46, 52, 96, 10);
  ctx.fill();
  ctx.fillStyle = '#3f6d8a';
  ctx.fillRect(-26, -46 + (1 - state.butt / 100) * 96, 52, 4);
  text(ctx, 'RAIN BUTT', 0, -56, 11, '#f5efdd', 'center', '700');
  text(ctx, `${Math.round(state.butt)}%`, 0, 62, 12, '#f5efdd', 'center', '700');
  ctx.restore();
}

function drawScarecrow(ctx, x, y) {
  ctx.save();
  ctx.translate(x, y);
  ctx.strokeStyle = '#6b4a2c';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(0, -52);
  ctx.moveTo(-20, -34);
  ctx.lineTo(20, -34);
  ctx.stroke();
  ctx.fillStyle = '#c9a86a';
  ctx.beginPath();
  ctx.arc(0, -58, 9, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#d9b45a';
  ctx.beginPath();
  ctx.ellipse(0, -62, 16, 5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#7a5c3e';
  ctx.beginPath();
  ctx.moveTo(-20, -34);
  ctx.lineTo(20, -34);
  ctx.lineTo(14, -8);
  ctx.lineTo(-14, -8);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawCrow(ctx, x, y, t) {
  ctx.save();
  ctx.translate(x, y + Math.sin(t * 2) * 2);
  ctx.fillStyle = '#23232e';
  ctx.beginPath();
  ctx.ellipse(0, 0, 14, 9, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(12, -8, 6, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#f2b234';
  ctx.beginPath();
  ctx.moveTo(17, -9);
  ctx.lineTo(24, -7);
  ctx.lineTo(17, -6);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#f5efdd';
  ctx.beginPath();
  ctx.arc(13, -10, 1.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#23232e';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(-4, 8);
  ctx.lineTo(-8, 14);
  ctx.moveTo(4, 8);
  ctx.lineTo(8, 14);
  ctx.stroke();
  ctx.restore();
}

function drawWeatherPanel(ctx, state) {
  panel(ctx, 8, 8, 188, 96, 0.72);
  const w = WEATHERS[state.weather];
  text(ctx, `WEATHER: ${w.name.toUpperCase()}`, 18, 26, 14, w.colour, 'left', '700');
  const season = seasonOfDay(state.day);
  text(ctx, `${season.name} · DAY ${state.day}/28`, 18, 48, 13, '#f5efdd', 'left');
  if (state.tomorrowWeather === 'frost') {
    text(ctx, 'FROST TOMORROW!', 18, 70, 13, '#cfe8f5', 'left', '700');
  } else if (state.pestAlert) {
    text(ctx, `PEST: ${state.pestAlert.toUpperCase()}!`, 18, 70, 13, '#f2b234', 'left', '700');
  } else {
    text(ctx, 'No pests reported', 18, 70, 12, 'rgba(245,239,221,0.7)', 'left');
  }
  if (state.crowVisiting) text(ctx, 'A crow stole a ripe crop!', 18, 88, 11, '#f2b234', 'left');
}

function drawSeedPanel(ctx, state) {
  const p = SEED_PANEL;
  panel(ctx, p.x, p.y, p.w, p.h, 0.72);
  text(ctx, 'SEED POUCH', p.x + 12, p.y + 16, 14, '#ffd94d', 'left', '700');
  CROPS.forEach((c, i) => {
    const y = p.y + 40 + i * 36;
    const selected = state.selectedSeed === c.id;
    if (selected) {
      ctx.fillStyle = 'rgba(255, 217, 77, 0.18)';
      roundRect(ctx, p.x + 6, y - 15, p.w - 12, 30, 6);
      ctx.fill();
    }
    ctx.fillStyle = c.fruit;
    ctx.beginPath();
    ctx.arc(p.x + 20, y, 6, 0, Math.PI * 2);
    ctx.fill();
    text(ctx, c.name, p.x + 32, y, 13, '#f5efdd', 'left');
    text(ctx, `x${state.seeds[c.id] || 0}`, p.x + p.w - 12, y, 13, '#ffd94d', 'right', '700');
  });
  text(ctx, 'Click a seed to select it', p.x + 12, p.y + p.h - 12, 11, 'rgba(245,239,221,0.65)', 'left');
}

function drawHarvestPanel(ctx, state) {
  const p = HARVEST_PANEL;
  panel(ctx, p.x, p.y, p.w, p.h, 0.72);
  text(ctx, 'HARVEST BASKET', p.x + 12, p.y + 16, 14, '#ffd94d', 'left', '700');
  CROPS.forEach((c, i) => {
    const y = p.y + 40 + i * 36;
    ctx.fillStyle = c.fruit;
    ctx.beginPath();
    ctx.arc(p.x + 20, y, 6, 0, Math.PI * 2);
    ctx.fill();
    text(ctx, c.name, p.x + 32, y, 13, '#f5efdd', 'left');
    text(ctx, `x${state.harvest[c.id] || 0}`, p.x + p.w - 12, y, 13, '#ffd94d', 'right', '700');
  });
  text(ctx, `Sell at the stall (M)`, p.x + 12, p.y + p.h - 12, 11, 'rgba(245,239,221,0.65)', 'left');
}

function drawTopBar(ctx, state) {
  panel(ctx, 204, 8, 872, 44, 0.72);
  const season = seasonOfDay(state.day);
  const prog = dayInSeason(state.day);
  text(ctx, `DAY ${state.day} / 28`, 224, 30, 18, '#f5efdd', 'left', '700');
  text(ctx, `${season.name} — day ${prog} of 7`, 380, 30, 15, season.colour, 'left', '700');
  text(ctx, `COINS  ${state.coins}`, 640, 30, 18, '#ffd94d', 'left', '700');
  const fav = cropById(season.favoured);
  text(ctx, `${season.name} favours ${fav.name} (x2 at stall)`, 1060, 30, 13, '#f5efdd', 'right');
}

function drawCalendar(ctx, state) {
  const p = CALENDAR_PANEL;
  panel(ctx, p.x, p.y, p.w, p.h, 0.72);
  const season = seasonOfDay(state.day);
  text(ctx, 'SEASON CALENDAR', p.x + 12, p.y + 16, 13, '#ffd94d', 'left', '700');
  text(ctx, `${season.name} — ${7 - dayInSeason(state.day) + 1} days left`, p.x + 12, p.y + 34, 11, '#f5efdd', 'left');
  const cell = 20;
  const gap = 2;
  const gx = p.x + 12;
  const gy = p.y + 46;
  for (let s = 0; s < 4; s++) {
    for (let d = 0; d < 7; d++) {
      const day = s * 7 + d + 1;
      const cx = gx + d * (cell + gap);
      const cy = gy + s * (cell + gap);
      ctx.fillStyle = day === state.day ? '#ffd94d' : day < state.day ? 'rgba(255,255,255,0.22)' : 'rgba(255,255,255,0.08)';
      roundRect(ctx, cx, cy, cell, cell, 4);
      ctx.fill();
      ctx.fillStyle = day === state.day ? '#2b2118' : '#f5efdd';
      ctx.font = '700 11px Georgia, serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(String(day), cx + cell / 2, cy + cell / 2 + 0.5);
    }
  }
  const next = SEASONS[(Math.floor((state.day - 1) / 7) + 1) % 4];
  text(ctx, `Next: ${next.name} favours ${cropById(next.favoured).name}`, p.x + 12, p.y + p.h - 10, 10, 'rgba(245,239,221,0.8)', 'left');
}

function drawBottomBar(ctx, state, t) {
  // message line (hidden while the frost banner occupies the strip)
  const frostBanner = state.tomorrowWeather === 'frost' && state.screen === 'playing';
  if (!frostBanner) {
    const m = MESSAGE_BAR;
    ctx.fillStyle = 'rgba(12, 26, 18, 0.6)';
    roundRect(ctx, m.x, m.y, m.w, m.h, 8);
    ctx.fill();
    text(ctx, state.message, m.x + 12, m.y + 11, 12, '#f5efdd', 'left');
  }
  // water meter
  const wm = WATER_METER;
  panel(ctx, wm.x, wm.y, wm.w, wm.h, 0.72);
  text(ctx, 'WATER CAN', wm.x + 10, wm.y + 16, 12, '#8fd0ff', 'left', '700');
  const frac = state.water / state.canCapacity;
  ctx.fillStyle = 'rgba(255,255,255,0.15)';
  roundRect(ctx, wm.x + 10, wm.y + 30, wm.w - 20, 18, 6);
  ctx.fill();
  const wg = ctx.createLinearGradient(wm.x + 10, 0, wm.x + wm.w - 10, 0);
  wg.addColorStop(0, '#3f9dff');
  wg.addColorStop(1, '#8fd0ff');
  ctx.fillStyle = wg;
  if (frac > 0) {
    roundRect(ctx, wm.x + 10, wm.y + 30, (wm.w - 20) * frac, 18, 6);
    ctx.fill();
  }
  text(ctx, `${Math.round(state.water)} / ${state.canCapacity}`, wm.x + 10, wm.y + 62, 12, '#f5efdd', 'left');
  text(ctx, `Butt ${Math.round(state.butt)}%`, wm.x + 10, wm.y + 80, 10, 'rgba(245,239,221,0.7)', 'left');
  text(ctx, 'click butt to refill', wm.x + 10, wm.y + 92, 10, 'rgba(245,239,221,0.7)', 'left');
  // tool bar
  TOOLS.forEach((tool, i) => {
    const bx = TOOL_BAR.x + i * (TOOL_BAR.w + TOOL_BAR.gap);
    const by = TOOL_BAR.y;
    const active = state.tool === tool.id;
    ctx.fillStyle = active ? 'rgba(255, 217, 77, 0.25)' : 'rgba(12, 26, 18, 0.72)';
    roundRect(ctx, bx, by, TOOL_BAR.w, TOOL_BAR.h, 10);
    ctx.fill();
    ctx.strokeStyle = active ? '#ffd94d' : 'rgba(255, 240, 200, 0.35)';
    ctx.lineWidth = active ? 2.5 : 1.5;
    ctx.stroke();
    text(ctx, tool.key, bx + 8, by + 14, 12, '#ffd94d', 'left', '700');
    text(ctx, tool.name, bx + TOOL_BAR.w / 2, by + 38, 13, '#f5efdd', 'center', '700');
    text(ctx, tool.hint, bx + TOOL_BAR.w / 2, by + 62, 9.5, 'rgba(245,239,221,0.7)', 'center');
    if (active) text(ctx, 'IN HAND', bx + TOOL_BAR.w / 2, by + 82, 10, '#ffd94d', 'center', '700');
  });
  // market prices — fixed 4 x 2 grid so nothing overlaps
  const mp = MARKET_PANEL;
  panel(ctx, mp.x, mp.y, mp.w, mp.h, 0.72);
  text(ctx, 'MARKET STALL  (M)', mp.x + 12, mp.y + 16, 13, '#ffd94d', 'left', '700');
  const season = seasonOfDay(state.day);
  CROPS.forEach((c, i) => {
    const fav = season.favoured === c.id;
    const col = i % 4;
    const row = Math.floor(i / 4);
    const cx = mp.x + 12 + col * 108;
    const cy = mp.y + 42 + row * 22;
    text(ctx, `${c.name} ${c.price * (fav ? 2 : 1)}c${fav ? ' x2' : ''}`, cx, cy, 11, fav ? '#ffd94d' : '#f5efdd', 'left', fav ? '700' : '400');
  });
  text(ctx, 'Click the stall to sell harvest & buy seeds', mp.x + 12, mp.y + 84, 11, 'rgba(245,239,221,0.7)', 'left');
}

function drawFrostBanner(ctx, state) {
  // Slim strip in the gap between the beds and the bottom bar, so it never
  // covers a bed label.
  ctx.save();
  ctx.fillStyle = 'rgba(20, 40, 60, 0.92)';
  roundRect(ctx, 204, 618, 1068, 30, 8);
  ctx.fill();
  ctx.strokeStyle = '#cfe8f5';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  text(ctx, 'FROST TONIGHT — ONLY FROST-BERRY SURVIVES', 738, 633, 17, '#cfe8f5', 'center', '700');
  ctx.restore();
}

function drawTitleScreen(ctx, state) {
  ctx.save();
  ctx.fillStyle = 'rgba(10, 20, 16, 0.45)';
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
  ctx.fillStyle = 'rgba(12, 26, 18, 0.82)';
  roundRect(ctx, 240, 150, 800, 420, 16);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255, 217, 77, 0.6)';
  ctx.lineWidth = 2;
  ctx.stroke();
  text(ctx, 'THE LAST GREENHOUSE', 640, 220, 52, '#ffd94d', 'center', '700');
  text(ctx, "MAREN'S FOUR-SEASON GARDEN", 640, 268, 24, '#f5efdd', 'center', '700');
  text(ctx, 'The last greenhouse on a rooftop above a flooded city.', 640, 312, 16, 'rgba(245,239,221,0.85)', 'center');
  text(ctx, 'Plant, water, harvest — before the season turns.', 640, 338, 16, 'rgba(245,239,221,0.85)', 'center');
  text(ctx, '1-5 tools · Click a plot to use it · Space waters · Enter sleeps · M market · R restart', 640, 392, 14, '#8fd0ff', 'center');
  text(ctx, `Best year so far: ${state.bestYear} coins`, 640, 428, 14, '#f5efdd', 'center');
  text(ctx, 'PRESS ENTER TO BEGIN', 640, 500, 22, '#ffd94d', 'center', '700');
  ctx.restore();
}

function drawNightSummary(ctx, state) {
  const n = state.lastNight;
  if (!n) return;
  ctx.save();
  ctx.fillStyle = 'rgba(8, 16, 28, 0.72)';
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
  panel(ctx, 340, 180, 600, 380, 0.95);
  text(ctx, `NIGHT ${state.day - 1} — ${n.weather.toUpperCase()}`, 640, 220, 24, '#ffd94d', 'center', '700');
  let y = 268;
  n.grown.slice(0, 5).forEach((g) => { text(ctx, g, 640, y, 15, '#f5efdd', 'center'); y += 26; });
  if (n.withered.length) {
    text(ctx, `Frost withered: ${n.withered.join(', ')}`, 640, y, 15, '#f2a05a', 'center');
    y += 26;
  }
  if (!n.grown.length && !n.withered.length) { text(ctx, 'A quiet night. The soil rests.', 640, y, 15, '#f5efdd', 'center'); y += 26; }
  text(ctx, `Water carried: ${Math.round(n.waterCarried)} in the can`, 640, y + 10, 15, '#8fd0ff', 'center');
  text(ctx, `Coins: ${n.coins}  ·  Day ${state.day} of 28 begins`, 640, y + 40, 15, '#f5efdd', 'center');
  text(ctx, 'PRESS ENTER TO START THE DAY', 640, y + 92, 18, '#ffd94d', 'center', '700');
  ctx.restore();
}

function drawSeasonSummary(ctx, state) {
  const s = state.seasonSummary;
  if (!s) return;
  ctx.save();
  ctx.fillStyle = 'rgba(8, 16, 28, 0.72)';
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
  panel(ctx, 340, 180, 600, 380, 0.95);
  text(ctx, `${s.season} ENDS`, 640, 220, 28, '#ffd94d', 'center', '700');
  text(ctx, `Harvested so far: ${s.harvested} crops`, 640, 290, 17, '#f5efdd', 'center');
  text(ctx, `Coins earned: ${s.earned}  ·  Coins held: ${s.coins}`, 640, 326, 17, '#f5efdd', 'center');
  text(ctx, `Season grade: ${s.grade}`, 640, 366, 22, '#ffd94d', 'center', '700');
  text(ctx, 'PRESS ENTER FOR THE NEXT SEASON', 640, 470, 18, '#ffd94d', 'center', '700');
  ctx.restore();
}

function drawYearEnd(ctx, state) {
  const y = state.yearSummary;
  if (!y) return;
  ctx.save();
  ctx.fillStyle = 'rgba(8, 16, 28, 0.78)';
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
  panel(ctx, 280, 110, 720, 560, 0.96);
  text(ctx, "THE YEAR'S HARVEST", 640, 160, 34, '#ffd94d', 'center', '700');
  text(ctx, 'Maren kept the rooftop fed through all four seasons.', 640, 196, 15, '#f5efdd', 'center');
  let yy = 240;
  CROPS.forEach((c) => {
    const count = state.harvest[c.id] || 0;
    text(ctx, `${c.name}`, 340, yy, 15, '#f5efdd', 'left');
    text(ctx, `${count} in the basket`, 940, yy, 15, '#ffd94d', 'right');
    yy += 28;
  });
  text(ctx, `Total harvested: ${y.harvested} crops`, 640, yy + 8, 17, '#f5efdd', 'center', '700');
  text(ctx, `Coins earned this year: ${y.earned}`, 640, yy + 38, 17, '#ffd94d', 'center', '700');
  text(ctx, `Year grade: ${y.grade}`, 640, yy + 76, 26, '#ffd94d', 'center', '700');
  text(ctx, `Best year: ${y.bestYear} coins`, 640, yy + 112, 15, '#f5efdd', 'center');
  text(ctx, 'N — NEXT YEAR', 640, yy + 152, 20, '#ffd94d', 'center', '700');
  ctx.restore();
}

function drawMarket(ctx, state) {
  ctx.save();
  ctx.fillStyle = 'rgba(8, 16, 28, 0.72)';
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
  panel(ctx, 260, 90, 760, 600, 0.96);
  text(ctx, 'MARKET STALL', 640, 130, 28, '#ffd94d', 'center', '700');
  text(ctx, `Coins: ${state.coins}`, 640, 162, 16, '#f5efdd', 'center');
  const season = seasonOfDay(state.day);
  text(ctx, 'SELL HARVEST — click a crop to sell all of it', 300, 200, 14, '#f5efdd', 'left', '700');
  let y = 226;
  CROPS.forEach((c) => {
    const fav = season.favoured === c.id;
    const price = c.price * (fav ? 2 : 1);
    text(ctx, `${c.name}`, 300, y, 14, '#f5efdd', 'left');
    text(ctx, `have ${state.harvest[c.id] || 0}  ·  ${price}c each${fav ? '  (favourite x2)' : ''}`, 700, y, 14, fav ? '#ffd94d' : '#f5efdd', 'center');
    y += 24;
  });
  y += 8;
  text(ctx, 'BUY — click to buy', 300, y, 14, '#f5efdd', 'left', '700');
  y += 24;
  CROPS.forEach((c) => {
    text(ctx, `${c.name} seed — ${c.seedPrice}c`, 300, y, 13, '#f5efdd', 'left');
    y += 20;
  });
  text(ctx, `Stick ${MARKET.stickPrice}c  ·  Straw ${MARKET.strawPrice}c  ·  Scarecrow: 3 sticks + 1 straw (have ${state.sticks}/${MARKET.scarecrowSticks} sticks, ${state.straw}/${MARKET.scarecrowStraw} straw)`, 300, y + 6, 13, '#f5efdd', 'left');
  text(ctx, `Big watering can ${MARKET.bigCanPrice}c ${state.bigCan ? '(owned)' : ''}`, 300, y + 30, 13, '#f5efdd', 'left');
  text(ctx, 'ESC / M — close the stall', 640, 672, 14, '#8fd0ff', 'center');
  ctx.restore();
}

export function render(ctx, state, input, t) {
  drawBackground(ctx, state, t);
  const rects = bedRects();
  state.beds.forEach((bed, i) => drawBed(ctx, bed, rects[i], state, input, i));
  if (state.scarecrowBuilt) drawScarecrow(ctx, 1060, 300);
  if (state.crowVisiting) drawCrow(ctx, 1010, 250, t);
  drawMaren(ctx, state, t, state.wateringAnim > 0);
  drawRainButt(ctx, state);
  drawWeatherPanel(ctx, state);
  drawSeedPanel(ctx, state);
  drawHarvestPanel(ctx, state);
  drawTopBar(ctx, state);
  drawCalendar(ctx, state);
  drawBottomBar(ctx, state, t);
  if (state.tomorrowWeather === 'frost' && state.screen === 'playing') drawFrostBanner(ctx, state);
  if (state.screen === 'title') drawTitleScreen(ctx, state);
  if (state.screen === 'night') drawNightSummary(ctx, state);
  if (state.screen === 'season') drawSeasonSummary(ctx, state);
  if (state.screen === 'market') drawMarket(ctx, state);
  if (state.screen === 'end') drawYearEnd(ctx, state);
  if (state.paused) {
    ctx.save();
    ctx.fillStyle = 'rgba(8,16,28,0.6)';
    ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
    text(ctx, 'PAUSED — P to resume', 640, 400, 28, '#ffd94d', 'center', '700');
    ctx.restore();
  }
}
