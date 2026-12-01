// garden.js — beds, plots, soil moisture, growth, pests, market, days.
// One job: the garden's state and rules. No DOM, no drawing, no sound.
import { CROPS, MARKET, SEASONS, START, cropById, seasonOfDay } from './config.js';

// Small deterministic RNG (mulberry32) so ?seed= stages reproduce exactly.
export function makeRng(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function newPlot() {
  return { crop: null, stage: 0, growth: 0, moisture: 0, withered: false, pest: null, fed: false };
}

export function newBed() {
  return { plots: [newPlot(), newPlot(), newPlot(), newPlot()] };
}

export function newGame(seed = 1) {
  const rng = makeRng(seed);
  const state = {
    seed,
    day: 1,
    coins: START.coins,
    seeds: { ...START.seeds },
    harvest: {},
    water: START.water,
    butt: START.butt,
    canCapacity: MARKET.canCapacity,
    bigCan: false,
    sticks: 0,
    straw: 0,
    scarecrow: false,
    scarecrowBuilt: false,
    tool: 'can',
    selectedSeed: 'sun-tomato',
    beds: [newBed(), newBed(), newBed(), newBed(), newBed(), newBed()],
    weather: 'sun',
    tomorrowWeather: 'sun',
    pestAlert: null,
    pestPlot: null,
    crowVisiting: false,
    message: 'Plant, water, harvest before the season turns.',
    messageAge: 0,
    slept: false,
    lastNight: null,
    seasonSummary: null,
    yearSummary: null,
    gameOver: false,
    bestYear: 0,
    totalHarvested: 0,
    totalEarned: 0,
    frostWarned: false,
    rng,
    dayLog: [],
  };
  CROPS.forEach((c) => { state.harvest[c.id] = 0; });
  rollWeather(state);
  return state;
}

function rollWeather(state) {
  // Tomorrow's weather is rolled a day ahead so frost can be warned.
  const r = state.rng();
  const season = seasonOfDay(state.day);
  let w = 'sun';
  if (season.name === 'WINTER') {
    w = r < 0.45 ? 'frost' : r < 0.7 ? 'sun' : r < 0.9 ? 'rain' : 'wind';
  } else if (season.name === 'AUTUMN') {
    w = r < 0.4 ? 'sun' : r < 0.6 ? 'rain' : r < 0.8 ? 'wind' : 'frost';
  } else if (season.name === 'SUMMER') {
    w = r < 0.55 ? 'sun' : r < 0.75 ? 'rain' : 'wind';
  } else {
    w = r < 0.45 ? 'sun' : r < 0.75 ? 'rain' : 'wind';
  }
  state.tomorrowWeather = w;
}

export function weatherToday(state) {
  return state.weather;
}

export function plotAt(state, bed, plot) {
  return state.beds[bed].plots[plot];
}

export function setMessage(state, text) {
  state.message = text;
  state.messageAge = 0;
}

export function plantSeed(state, bed, plot) {
  const p = plotAt(state, bed, plot);
  const crop = cropById(state.selectedSeed);
  if (!crop) return false;
  if (p.crop) { setMessage(state, 'That plot is already planted.'); return false; }
  if (p.withered) { setMessage(state, 'Clear the withered plant first (fork).'); return false; }
  if ((state.seeds[crop.id] || 0) <= 0) { setMessage(state, `No ${crop.name} seeds left — buy more at the stall.`); return false; }
  state.seeds[crop.id] -= 1;
  p.crop = crop.id; p.stage = 0; p.growth = 0; p.pest = null;
  setMessage(state, `${crop.name} planted. Water it to wake it up.`);
  return true;
}

export function waterPlot(state, bed, plot) {
  const p = plotAt(state, bed, plot);
  if (state.water <= 0) {
    if (state.butt > 0) { refillCan(state); }
    else { setMessage(state, 'The can is empty and the butt is dry — wait for rain.'); return false; }
  }
  if (p.moisture >= 2) {
    // Over-watering a soaked plot rots the crop.
    if (p.crop && !p.withered) {
      p.withered = true;
      setMessage(state, 'Over-watered! The soaked crop rotted. Clear it with the fork.');
    } else {
      setMessage(state, 'Already soaked — more water would rot the crop.');
    }
    return false;
  }
  state.water = Math.max(0, state.water - 10);
  p.moisture = Math.min(2, p.moisture + 1);
  if (p.crop && p.stage < 3) setMessage(state, 'Watered — the plant perks up.');
  return true;
}

export function refillCan(state) {
  const room = state.canCapacity - state.water;
  const take = Math.min(room, state.butt);
  state.water += take;
  state.butt -= take;
  if (take > 0) setMessage(state, `Can refilled from the rain butt (+${take}).`);
  return take;
}

export function harvestPlot(state, bed, plot) {
  const p = plotAt(state, bed, plot);
  if (!p.crop || p.withered) { setMessage(state, 'Nothing ripe to harvest here.'); return false; }
  if (p.stage < 3) { setMessage(state, 'Not ripe yet — wait for the last stage.'); return false; }
  const crop = cropById(p.crop);
  state.harvest[crop.id] += 1;
  state.totalHarvested += 1;
  const cleared = p;
  cleared.crop = null; cleared.stage = 0; cleared.growth = 0; cleared.pest = null;
  setMessage(state, `${crop.name} harvested into the basket.`);
  return true;
}

export function collectBed(state, bed) {
  let n = 0;
  state.beds[bed].plots.forEach((p) => {
    if (p.crop && !p.withered && p.stage >= 3) {
      const crop = cropById(p.crop);
      state.harvest[crop.id] += 1;
      state.totalHarvested += 1;
      p.crop = null; p.stage = 0; p.growth = 0; p.pest = null;
      n += 1;
    }
  });
  if (n > 0) setMessage(state, `Basket collected ${n} ripe crop${n > 1 ? 's' : ''} from the bed.`);
  else setMessage(state, 'No ripe crops in this bed yet.');
  return n;
}

export function forkPlot(state, bed, plot) {
  const p = plotAt(state, bed, plot);
  if (p.withered) {
    p.withered = false; p.crop = null; p.stage = 0; p.growth = 0; p.pest = null; p.moisture = 0;
    setMessage(state, 'Withered plant cleared and composted.');
    return true;
  }
  if (p.pest) {
    const pest = p.pest; p.pest = null;
    setMessage(state, `${pest === 'aphid' ? 'Aphids' : 'Snail'} cleared with the fork.`);
    return true;
  }
  if (p.crop && !p.fed) {
    p.fed = true;
    p.growth += 1;
    setMessage(state, 'Compost forked in — the plant feeds and grows faster.');
    return true;
  }
  setMessage(state, 'Nothing for the fork to do here.');
  return false;
}

export function sellHarvest(state, cropId, count = Infinity) {
  const have = state.harvest[cropId] || 0;
  if (have <= 0) return 0;
  const crop = cropById(cropId);
  const season = seasonOfDay(state.day);
  const mult = season.favoured === cropId ? 2 : 1;
  const n = Math.min(have, count);
  const earned = n * crop.price * mult;
  state.harvest[cropId] -= n;
  state.coins += earned;
  state.totalEarned += earned;
  setMessage(state, `Sold ${n} ${crop.name} for ${earned} coins${mult === 2 ? ' (season favourite ×2!)' : ''}.`);
  return earned;
}

export function buySeeds(state, cropId, count = 1) {
  const crop = cropById(cropId);
  const cost = crop.seedPrice * count;
  if (state.coins < cost) { setMessage(state, 'Not enough coins for those seeds.'); return false; }
  state.coins -= cost;
  state.seeds[cropId] = (state.seeds[cropId] || 0) + count;
  setMessage(state, `Bought ${count} ${crop.name} seed${count > 1 ? 's' : ''} for ${cost} coins.`);
  return true;
}

export function buyStick(state) {
  if (state.coins < MARKET.stickPrice) { setMessage(state, 'Not enough coins for a stick.'); return false; }
  state.coins -= MARKET.stickPrice; state.sticks += 1;
  setMessage(state, `Stick bought (${state.sticks}/3 for the scarecrow).`);
  return true;
}

export function buyStraw(state) {
  if (state.coins < MARKET.strawPrice) { setMessage(state, 'Not enough coins for straw.'); return false; }
  state.coins -= MARKET.strawPrice; state.straw += 1;
  setMessage(state, `Straw bought (${state.straw}/1 for the scarecrow).`);
  return true;
}

export function buildScarecrow(state) {
  if (state.scarecrowBuilt) { setMessage(state, 'The scarecrow already stands guard.'); return false; }
  if (state.sticks < MARKET.scarecrowSticks || state.straw < MARKET.scarecrowStraw) {
    setMessage(state, `Scarecrow needs 3 sticks + 1 straw (have ${state.sticks} sticks, ${state.straw} straw).`);
    return false;
  }
  state.sticks -= MARKET.scarecrowSticks;
  state.straw -= MARKET.scarecrowStraw;
  state.scarecrowBuilt = true;
  state.scarecrow = true;
  setMessage(state, 'Scarecrow built! Crows will keep their distance.');
  return true;
}

export function buyBigCan(state) {
  if (state.bigCan) { setMessage(state, 'You already carry the big can.'); return false; }
  if (state.coins < MARKET.bigCanPrice) { setMessage(state, 'Not enough coins for the big can.'); return false; }
  state.coins -= MARKET.bigCanPrice;
  state.bigCan = true;
  state.canCapacity = MARKET.bigCanCapacity;
  setMessage(state, 'Big watering can bought — twice the water per fill.');
  return true;
}

function applyPest(state) {
  // One pest event most days, from the seeded RNG.
  const r = state.rng();
  state.pestAlert = null; state.pestPlot = null; state.crowVisiting = false;
  if (r < 0.55) return;
  const kind = r < 0.72 ? 'aphid' : r < 0.88 ? 'snail' : 'crow';
  const bed = Math.floor(state.rng() * 6);
  const plot = Math.floor(state.rng() * 4);
  const p = state.beds[bed].plots[plot];
  if (kind === 'crow') {
    if (state.scarecrowBuilt) return; // deterred
    const ripe = state.beds.flatMap((b) => b.plots).find((q) => q.crop && !q.withered && q.stage >= 3);
    if (!ripe) return;
    ripe.crop = null; ripe.stage = 0; ripe.growth = 0;
    state.crowVisiting = true;
    state.pestAlert = 'crow';
    state.pestPlot = { bed, plot };
    return;
  }
  if (!p.crop || p.withered) return;
  if (kind === 'snail' && p.stage > 0) { p.stage = Math.max(0, p.stage - 1); p.growth = 0; }
  p.pest = kind;
  state.pestAlert = kind;
  state.pestPlot = { bed, plot };
}

export function advanceDay(state) {
  const grown = [];
  const withered = [];
  const seasonBefore = seasonOfDay(state.day);
  // Weather of the day that just ended applies overnight.
  const weather = state.weather;
  state.beds.forEach((bed) => {
    bed.plots.forEach((p) => {
      if (!p.crop || p.withered) return;
      const crop = cropById(p.crop);
      if (weather === 'frost' && crop.id !== 'frost-berry') {
        p.withered = true; withered.push(crop.name);
        return;
      }
      if (p.pest === 'aphid') { /* aphids slow growth: no progress tonight */ p.pest = null; return; }
      if (p.moisture === 0) return; // dry soil: no growth
      p.growth += 1;
      const need = Math.ceil(crop.days / 3);
      if (p.growth >= need && p.stage < 3) {
        p.stage += 1; p.growth = 0;
        grown.push(`${crop.name} → ${['seed', 'sprout', 'growing', 'ripe'][p.stage]}`);
      }
      // Soil dries a little overnight; rain soaks everything.
      if (weather === 'rain') p.moisture = 2;
      else if (weather === 'wind') p.moisture = Math.max(0, p.moisture - 1);
      else p.moisture = Math.max(0, p.moisture - (p.stage >= 2 ? 1 : 0));
    });
  });
  if (weather === 'rain') state.butt = Math.min(MARKET.buttCapacity, state.butt + 40);
  state.day += 1;
  state.weather = state.tomorrowWeather;
  rollWeather(state);
  state.frostWarned = state.tomorrowWeather === 'frost';
  applyPest(state);
  const seasonAfter = seasonOfDay(Math.min(state.day, 28));
  const seasonEnded = state.day <= 28 && seasonAfter.name !== seasonBefore.name;
  state.lastNight = {
    grown, withered, weather,
    waterCarried: state.water,
    coins: state.coins,
    seasonEnded,
    seasonName: seasonBefore.name,
  };
  if (seasonEnded) {
    state.seasonSummary = makeSeasonSummary(state, seasonBefore.name);
  }
  if (state.day > 28) {
    state.gameOver = true;
    state.yearSummary = makeYearSummary(state);
    if (state.yearSummary.coins > state.bestYear) state.bestYear = state.yearSummary.coins;
  }
  return state.lastNight;
}

function makeSeasonSummary(state, seasonName) {
  const earned = state.totalEarned;
  const grade = earned >= 120 ? 'S' : earned >= 80 ? 'A' : earned >= 45 ? 'B' : 'C';
  return { season: seasonName, harvested: state.totalHarvested, coins: state.coins, earned, grade };
}

function makeYearSummary(state) {
  const perCrop = CROPS.map((c) => ({ id: c.id, name: c.name, count: state.harvest[c.id] + 0, earned: 0 }));
  const grade = state.totalEarned >= 300 ? 'S' : state.totalEarned >= 200 ? 'A' : state.totalEarned >= 120 ? 'B' : 'C';
  return {
    harvested: state.totalHarvested,
    coins: state.coins,
    earned: state.totalEarned,
    grade,
    perCrop,
    bestYear: Math.max(state.bestYear, state.totalEarned),
  };
}

export function seasonProgress(state) {
  const season = seasonOfDay(state.day);
  const dayIn = ((state.day - 1) % 7) + 1;
  return { season, dayIn, daysLeft: 7 - dayIn };
}
