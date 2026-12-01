// main.js — game loop, days, seasons, market, summaries.
// One job: wire the pieces together and run the game.
import { CANVAS_H, CANVAS_W, CROPS, MARKET, TOOLS, cropById } from './config.js';
import {
  advanceDay, buildScarecrow, buyBigCan, buySeeds, buyStick, buyStraw,
  collectBed, forkPlot, harvestPlot, newGame, plantSeed, refillCan,
  sellHarvest, setMessage, waterPlot,
} from './garden.js';
import { createInput } from './input.js';
import { createAudio } from './audio.js';
import {
  CALENDAR_PANEL, HARVEST_PANEL, MARKET_PANEL, MAREN_POS, BUTT_POS,
  SEED_PANEL, TOOL_BAR, WATER_METER, bedRects, render,
} from './render.js';
import { parseShotQuery, stageShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = CANVAS_W;
canvas.height = CANVAS_H;

const audio = createAudio();
const query = parseShotQuery(window.location.search);
const state = newGame(query.seed);
state.screen = 'title';
state.paused = false;
state.wateringAnim = 0;
state.marketRows = null;

if (query.shot) {
  stageShot(state, query.shot);
}

let lastT = performance.now();

function pointIn(x, y, r) {
  return x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h;
}

function hitTest(x, y) {
  const rects = bedRects();
  for (let b = 0; b < 6; b++) {
    for (let p = 0; p < 4; p++) {
      if (pointIn(x, y, rects[b].plots[p])) return { bed: b, plot: p };
    }
  }
  return { bed: -1, plot: -1 };
}

function useToolOnPlot(bed, plot) {
  if (state.screen !== 'playing') return;
  audio.unlock();
  const tool = state.tool;
  if (tool === 'trowel') {
    if (plantSeed(state, bed, plot)) audio.play('plant');
  } else if (tool === 'can') {
    if (waterPlot(state, bed, plot)) {
      audio.play('water');
      state.wateringAnim = 0.9;
    }
  } else if (tool === 'shears') {
    if (harvestPlot(state, bed, plot)) audio.play('harvest');
  } else if (tool === 'fork') {
    if (forkPlot(state, bed, plot)) audio.play('plant');
  } else if (tool === 'basket') {
    if (collectBed(state, bed) > 0) audio.play('harvest');
  }
}

function sleepToNextDay() {
  if (state.screen === 'title') {
    state.screen = 'playing';
    setMessage(state, 'Day 1 — plant your first seeds.');
    return;
  }
  if (state.screen === 'night') {
    if (state.seasonSummary) { state.screen = 'season'; return; }
    if (state.gameOver) { state.screen = 'end'; return; }
    state.screen = 'playing';
    return;
  }
  if (state.screen === 'season') {
    state.seasonSummary = null;
    if (state.gameOver) { state.screen = 'end'; return; }
    state.screen = 'playing';
    return;
  }
  if (state.screen !== 'playing') return;
  const night = advanceDay(state);
  if (night.weather === 'frost') audio.play('frost');
  else if (night.withered.length) audio.play('pest');
  state.screen = 'night';
}

function restartYear() {
  const seed = state.seed;
  const best = state.bestYear;
  const fresh = newGame(seed);
  fresh.bestYear = Math.max(best, state.totalEarned);
  Object.assign(state, fresh);
  state.screen = 'title';
  state.paused = false;
  state.wateringAnim = 0;
  if (query.shot) stageShot(state, query.shot);
}

function onClick(x, y, button) {
  audio.unlock();
  if (state.screen === 'end') {
    restartYear();
    return;
  }
  if (state.screen === 'market') {
    handleMarketClick(x, y);
    return;
  }
  if (state.screen === 'title' || state.screen === 'night' || state.screen === 'season') {
    sleepToNextDay();
    return;
  }
  if (state.screen !== 'playing') return;
  // rain butt refill
  if (Math.hypot(x - BUTT_POS.x, y - BUTT_POS.y) < 46) {
    refillCan(state);
    return;
  }
  // seed pouch selection
  const sp = SEED_PANEL;
  if (pointIn(x, y, sp)) {
    const idx = Math.floor((y - (sp.y + 25)) / 36);
    if (idx >= 0 && idx < CROPS.length) {
      state.selectedSeed = CROPS[idx].id;
      state.tool = 'trowel';
      setMessage(state, `${CROPS[idx].name} selected — trowel in hand.`);
    }
    return;
  }
  // tool bar
  for (let i = 0; i < TOOLS.length; i++) {
    const bx = TOOL_BAR.x + i * (TOOL_BAR.w + TOOL_BAR.gap);
    if (pointIn(x, y, { x: bx, y: TOOL_BAR.y, w: TOOL_BAR.w, h: TOOL_BAR.h })) {
      state.tool = TOOLS[i].id;
      setMessage(state, `${TOOLS[i].name} in hand — ${TOOLS[i].hint}.`);
      return;
    }
  }
  // market stall panel
  if (pointIn(x, y, MARKET_PANEL)) {
    state.screen = 'market';
    return;
  }
  // water meter: click refills from butt
  if (pointIn(x, y, WATER_METER)) {
    refillCan(state);
    return;
  }
  // plots
  const hit = hitTest(x, y);
  if (hit.bed >= 0) useToolOnPlot(hit.bed, hit.plot);
}

function handleMarketClick(x, y) {
  // Sell rows: y 226..418 step 24; buy rows: y 448.. step 20 (see render.js).
  if (y >= 214 && y < 418) {
    const idx = Math.floor((y - 214) / 24);
    if (idx >= 0 && idx < CROPS.length) {
      if (sellHarvest(state, CROPS[idx].id) > 0) audio.play('coin');
      return;
    }
  }
  if (y >= 436 && y < 596) {
    const idx = Math.floor((y - 436) / 20);
    if (idx >= 0 && idx < CROPS.length) {
      if (buySeeds(state, CROPS[idx].id, 1)) audio.play('coin');
      return;
    }
  }
  if (y >= 604 && y < 636) {
    // stick / straw / scarecrow row: left third stick, middle straw, right build
    if (x < 520) { if (buyStick(state)) audio.play('coin'); }
    else if (x < 700) { if (buyStraw(state)) audio.play('coin'); }
    else { if (buildScarecrow(state)) audio.play('coin'); }
    return;
  }
  if (y >= 636 && y < 664) {
    if (buyBigCan(state)) audio.play('coin');
  }
}

const input = createInput(canvas, {
  hitTest,
  onClick,
  onTool(id) {
    state.tool = id;
    const tool = TOOLS.find((t) => t.id === id);
    if (tool) setMessage(state, `${tool.name} in hand — ${tool.hint}.`);
  },
  onSpace() {
    if (state.screen !== 'playing') return;
    const hit = hitTest(input.mouseX, input.mouseY);
    if (hit.bed >= 0) {
      state.tool = 'can';
      if (waterPlot(state, hit.bed, hit.plot)) {
        audio.play('water');
        state.wateringAnim = 0.9;
      }
    }
  },
  onEnter() { sleepToNextDay(); },
  onPause() {
    if (state.screen === 'playing') state.paused = !state.paused;
  },
  onRestart() { restartYear(); },
  onEscape() {
    if (state.screen === 'market') state.screen = 'playing';
  },
  onMarket() {
    if (state.screen === 'playing') state.screen = 'market';
    else if (state.screen === 'market') state.screen = 'playing';
  },
});

// Exposed for automated play-testing only (read-only handle to live state).
window.__garden = { state, input, bedRects };

function frame(now) {
  const dt = Math.min(0.1, (now - lastT) / 1000);
  lastT = now;
  const t = now / 1000;
  if (state.wateringAnim > 0) state.wateringAnim -= dt;
  if (state.messageAge < 600) state.messageAge += dt;
  if (!state.paused) render(ctx, state, input, t);
  requestAnimationFrame(frame);
}

requestAnimationFrame(frame);
