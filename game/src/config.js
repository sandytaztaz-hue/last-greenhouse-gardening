// config.js — tuning: crops, schedules, prices, seasons, weather, tools.
// One job: every number the garden balances on lives here.
export const CANVAS_W = 1280;
export const CANVAS_H = 800;

export const SEASONS = [
  { name: 'SPRING', favoured: 'cloud-bean', colour: '#7ec850', days: 7 },
  { name: 'SUMMER', favoured: 'sun-tomato', colour: '#f2b234', days: 7 },
  { name: 'AUTUMN', favoured: 'honey-squash', colour: '#d97b2f', days: 7 },
  { name: 'WINTER', favoured: 'frost-berry', colour: '#7fb7d9', days: 7 },
];

export const CROPS = [
  { id: 'sun-tomato',  name: 'Sun-Tomato',  days: 3, price: 6,  seedPrice: 2, leaf: '#3f8f3a', fruit: '#e8442e', fruitSize: 9 },
  { id: 'moon-melon',  name: 'Moon-Melon',  days: 6, price: 14, seedPrice: 5, leaf: '#2f7d4f', fruit: '#8fce6a', fruitSize: 15 },
  { id: 'ember-pepper', name: 'Ember-Pepper', days: 4, price: 9,  seedPrice: 3, leaf: '#2e6b34', fruit: '#d92b1f', fruitSize: 8 },
  { id: 'cloud-bean',  name: 'Cloud-Bean',  days: 2, price: 4,  seedPrice: 1, leaf: '#4da34a', fruit: '#e8f2d8', fruitSize: 6 },
  { id: 'star-carrot', name: 'Star-Carrot', days: 5, price: 11, seedPrice: 4, leaf: '#3c8a3c', fruit: '#f07f1f', fruitSize: 8 },
  { id: 'deep-potato', name: 'Deep-Potato', days: 4, price: 8,  seedPrice: 3, leaf: '#356b2e', fruit: '#c9a86a', fruitSize: 9 },
  { id: 'honey-squash', name: 'Honey-Squash', days: 7, price: 18, seedPrice: 6, leaf: '#2f7d3a', fruit: '#f2a81d', fruitSize: 16 },
  { id: 'frost-berry', name: 'Frost-Berry', days: 5, price: 12, seedPrice: 4, leaf: '#4a6b8a', fruit: '#7fb7e8', fruitSize: 7 },
];

export const STAGE_NAMES = ['seed', 'sprout', 'growing', 'ripe'];

export const TOOLS = [
  { id: 'trowel', name: 'Trowel', key: '1', hint: 'Plant seed' },
  { id: 'can', name: 'Watering Can', key: '2', hint: 'Water plot' },
  { id: 'shears', name: 'Shears', key: '3', hint: 'Harvest ripe' },
  { id: 'fork', name: 'Compost Fork', key: '4', hint: 'Clear / feed' },
  { id: 'basket', name: 'Basket', key: '5', hint: 'Collect bed' },
];

export const WEATHERS = {
  sun:  { name: 'Sun',  colour: '#ffd94d' },
  rain: { name: 'Rain', colour: '#7fb7d9' },
  wind: { name: 'Wind', colour: '#b8c4c9' },
  frost:{ name: 'Frost', colour: '#cfe8f5' },
};

export const PESTS = {
  aphid: { name: 'Aphid', slows: true, colour: '#8a6d3b' },
  snail: { name: 'Snail', eatsSprouts: true, colour: '#7a5c3e' },
  crow:  { name: 'Crow', stealsRipe: true, colour: '#2b2b33' },
};

export const MARKET = {
  stickPrice: 5,
  strawPrice: 10,
  scarecrowSticks: 3,
  scarecrowStraw: 1,
  bigCanPrice: 40,
  bigCanCapacity: 200,
  canCapacity: 100,
  buttCapacity: 100,
};

export const START = {
  coins: 24,
  seeds: { 'sun-tomato': 4, 'moon-melon': 2, 'ember-pepper': 3, 'cloud-bean': 5, 'star-carrot': 3, 'deep-potato': 3, 'honey-squash': 2, 'frost-berry': 2 },
  water: 100,
  butt: 60,
};

export function cropById(id) {
  return CROPS.find((c) => c.id === id) || null;
}

export function seasonOfDay(day) {
  return SEASONS[Math.min(3, Math.floor((day - 1) / 7))];
}

export function dayInSeason(day) {
  return ((day - 1) % 7) + 1;
}
