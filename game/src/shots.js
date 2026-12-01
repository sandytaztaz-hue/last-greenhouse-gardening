// shots.js — ?shot= staging for screenshots.
// One job: put the garden into an exact, reproducible state per shot name.
import { setMessage } from './garden.js';
import { CROPS } from './config.js';

function stageCrop(state, bed, plot, cropId, stage, moisture) {
  const p = state.beds[bed].plots[plot];
  p.crop = cropId;
  p.stage = stage;
  p.growth = 0;
  p.moisture = moisture;
  p.withered = false;
  p.pest = null;
}

export function stageShot(state, shot) {
  if (shot === 'start') {
    state.screen = 'title';
    state.day = 1;
    state.weather = 'sun';
    state.tomorrowWeather = 'sun';
    stageCrop(state, 0, 0, 'sun-tomato', 1, 1);
    stageCrop(state, 0, 1, 'cloud-bean', 2, 1);
    stageCrop(state, 1, 0, 'star-carrot', 2, 2);
    stageCrop(state, 1, 2, 'ember-pepper', 3, 1);
    setMessage(state, 'Dawn over the flooded city. The greenhouse wakes.');
    return state;
  }

  if (shot === 'play') {
    // Dense cover frame: Day 12 Summer, crops at all four stages.
    state.screen = 'playing';
    state.day = 12;
    state.weather = 'sun';
    state.tomorrowWeather = 'sun';
    state.tool = 'can';
    state.wateringAnim = 999;
    state.coins = 86;
    state.water = 70;
    state.butt = 80;
    CROPS.forEach((c, i) => {
      state.seeds[c.id] = 6 - (i % 3);
      state.harvest[c.id] = (i * 2) % 5;
    });
    const stages = [
      ['sun-tomato', 0, 0], ['cloud-bean', 1, 1], ['ember-pepper', 2, 2], ['star-carrot', 3, 1],
      ['moon-melon', 1, 2], ['deep-potato', 2, 1], ['honey-squash', 3, 2], ['frost-berry', 0, 0],
      ['sun-tomato', 3, 2], ['cloud-bean', 2, 1], ['ember-pepper', 0, 1], ['star-carrot', 1, 2],
      ['moon-melon', 3, 1], ['deep-potato', 0, 0], ['honey-squash', 2, 2], ['frost-berry', 3, 1],
      ['sun-tomato', 2, 1], ['cloud-bean', 3, 2], ['ember-pepper', 1, 0], ['star-carrot', 0, 1],
      ['moon-melon', 2, 2], ['deep-potato', 3, 1], ['honey-squash', 0, 0], ['frost-berry', 2, 2],
    ];
    let k = 0;
    for (let b = 0; b < 6; b++) {
      for (let p = 0; p < 4; p++) {
        const [crop, stage, moist] = stages[k++];
        stageCrop(state, b, p, crop, stage, moist);
      }
    }
    setMessage(state, 'Summer Day 12 — water the beds, harvest the ripe Moon-Melons.');
    return state;
  }

  if (shot === 'frost') {
    // Day 20 Autumn: frost warning, a crow at the scarecrow, Maren harvesting.
    state.screen = 'playing';
    state.day = 20;
    state.weather = 'sun';
    state.tomorrowWeather = 'frost';
    state.frostWarned = true;
    state.tool = 'shears';
    state.scarecrowBuilt = true;
    state.crowVisiting = true;
    state.coins = 54;
    state.water = 40;
    state.butt = 30;
    CROPS.forEach((c, i) => {
      state.seeds[c.id] = 3 + (i % 2);
      state.harvest[c.id] = i % 4;
    });
    stageCrop(state, 0, 0, 'moon-melon', 3, 1);
    stageCrop(state, 0, 1, 'moon-melon', 3, 1);
    stageCrop(state, 0, 2, 'frost-berry', 2, 1);
    stageCrop(state, 0, 3, 'frost-berry', 3, 2);
    stageCrop(state, 1, 0, 'honey-squash', 3, 1);
    stageCrop(state, 1, 1, 'honey-squash', 2, 0);
    stageCrop(state, 1, 2, 'sun-tomato', 2, 1);
    stageCrop(state, 1, 3, 'ember-pepper', 3, 1);
    stageCrop(state, 2, 0, 'deep-potato', 1, 2);
    stageCrop(state, 2, 1, 'star-carrot', 3, 1);
    stageCrop(state, 2, 2, 'cloud-bean', 2, 1);
    stageCrop(state, 2, 3, 'frost-berry', 1, 0);
    stageCrop(state, 3, 0, 'sun-tomato', 3, 1);
    stageCrop(state, 3, 1, 'moon-melon', 2, 1);
    stageCrop(state, 3, 2, 'ember-pepper', 2, 2);
    stageCrop(state, 3, 3, 'honey-squash', 1, 0);
    stageCrop(state, 4, 0, 'frost-berry', 3, 1);
    stageCrop(state, 4, 1, 'frost-berry', 2, 2);
    stageCrop(state, 4, 2, 'star-carrot', 2, 1);
    stageCrop(state, 4, 3, 'deep-potato', 3, 1);
    stageCrop(state, 5, 0, 'cloud-bean', 3, 1);
    stageCrop(state, 5, 1, 'sun-tomato', 1, 1);
    stageCrop(state, 5, 2, 'moon-melon', 1, 2);
    stageCrop(state, 5, 3, 'frost-berry', 3, 1);
    setMessage(state, 'Frost tonight — harvest what you can, only Frost-Berry survives.');
    return state;
  }

  if (shot === 'end') {
    // Year-end summary over a full garden.
    state.screen = 'end';
    state.day = 28;
    state.weather = 'sun';
    state.tomorrowWeather = 'sun';
    state.coins = 212;
    state.totalHarvested = 47;
    state.totalEarned = 248;
    CROPS.forEach((c, i) => {
      state.harvest[c.id] = 3 + ((i * 3) % 5);
      state.seeds[c.id] = 2;
    });
    stageCrop(state, 0, 0, 'frost-berry', 3, 1);
    stageCrop(state, 0, 1, 'honey-squash', 3, 1);
    stageCrop(state, 1, 0, 'sun-tomato', 2, 1);
    stageCrop(state, 1, 2, 'moon-melon', 3, 2);
    state.yearSummary = {
      harvested: 47,
      coins: 212,
      earned: 248,
      grade: 'A',
      perCrop: CROPS.map((c) => ({ id: c.id, name: c.name, count: state.harvest[c.id], earned: 0 })),
      bestYear: 248,
    };
    state.bestYear = 248;
    setMessage(state, 'The year is done. The rooftop ate well.');
    return state;
  }

  return state;
}

export function parseShotQuery(search) {
  const params = new URLSearchParams(search || '');
  return {
    shot: params.get('shot') || '',
    seed: Number(params.get('seed') || '1') || 1,
  };
}
