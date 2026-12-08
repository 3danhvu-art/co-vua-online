// Final palette: style A "Antique Gold" (see docs/design/style.md and ../palette.json).
import { hex } from './pixel.mjs';

export const ramp = (a) => a.map(hex);

export const GREY = {
  bg: '#101115',
  panel: '#1a1c21',
  panelRaised: '#2d3039',
  line: '#3a3d48',
  dark: '#2f323a',
  light: '#838995',
  outlineW: '#1b1d23',
  outlineB: '#040506',
};

export const RAMPS = {
  white: ['#666b78', '#979cab', '#c4c8d2', '#e4e6ec', '#fbfbfd'],
  black: ['#0c0d10', '#16171c', '#24262e', '#383b46', '#5b606f'],
  gold: ['#4a2f08', '#8a5a10', '#c98f1f', '#f0be3a', '#fff0a8'],
  // Illustration-only hues (cards / skill icons). Never used for UI chrome.
  ice: ['#123a52', '#1f7396', '#3fb4d8', '#8fe3f7', '#e6fbff'],
  lava: ['#3a0e06', '#8a2410', '#d4400f', '#ff7a1f', '#ffd08a'],
  steel: ['#1d2027', '#3a3f4b', '#6a7080', '#a3a9b8', '#e0e3ea'],
  violet: ['#2a1250', '#5a2ba0', '#8a4be0', '#bf8cff', '#f0dcff'],
};

export const palFor = (side) => ({
  body: ramp(side === 'w' ? RAMPS.white : RAMPS.black),
  trim: ramp(RAMPS.gold),
  gem: ramp(RAMPS.gold),
  outline: hex(side === 'w' ? GREY.outlineW : GREY.outlineB),
  cut: hex(side === 'w' ? GREY.outlineW : '#000000'),
});

// palette for illustrations (cards, icons): every ramp available as a part kind
export const illoPal = () => ({
  body: ramp(RAMPS.steel),
  trim: ramp(RAMPS.gold),
  gem: ramp(RAMPS.gold),
  white: ramp(RAMPS.white),
  black: ramp(RAMPS.black),
  ice: ramp(RAMPS.ice),
  lava: ramp(RAMPS.lava),
  violet: ramp(RAMPS.violet),
  outline: hex('#040506'),
  cut: hex('#040506'),
});
