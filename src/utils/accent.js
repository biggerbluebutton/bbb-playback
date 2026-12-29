import { THEME } from 'utils/constants';
import { getColor } from 'utils/params';

// The accent of a recording opened with `color=<hex>`, instead of the pink.
// Any color can be asked for, so what goes with it is worked out from it: areas
// (top bar, buttons, selected tab) have it as it was given, with white or dark
// text on them, whichever reads; text, icons and lines in it are made darker in
// the light theme and brighter in the dark one, as far as they need to be. In
// the dark theme that goes for the areas below the top bar too, as a navy
// button would vanish there. The podcast and video players, which aren't part
// of this repository, follow the same rules

const WHITE = [255, 255, 255];
const BLACK = [0, 0, 0];

// The dark text and icons, for colors too light for white
const INK = [15, 23, 42];

// In each theme, the surface the accent reads least on
// (--secondary-highlight-color)
const SURFACE = {
  [THEME.DARK]: [31, 38, 48],
  [THEME.LIGHT]: [238, 242, 246],
};

// Least contrast (WCAG AA) of small text, and of large text, icons and lines
const TEXT = 4.5;
const GRAPHICS = 3;

// From here up white goes on the accent: small text on the top bar's chips then
// has 4.5 too
const TAKES_WHITE = 3.2;

const mix = (from, to, share) => from.map((channel, i) => Math.round(channel + (to[i] - channel) * share));

const getLuminance = (color) => {
  const [r, g, b] = color.map(channel => {
    const value = channel / 255;

    return value <= .04045 ? value / 12.92 : ((value + .055) / 1.055) ** 2.4;
  });

  return .2126 * r + .7152 * g + .0722 * b;
};

const getContrast = (a, b) => {
  const [dark, light] = [getLuminance(a), getLuminance(b)].sort((x, y) => x - y);

  return (light + .05) / (dark + .05);
};

// The color, changed as little as it takes to have this contrast on the
// background: darker on a light one; on a dark one brighter, then paler
const getReadable = (color, background, contrast) => {
  const peak = Math.max(...color);
  const bright = peak ? color.map(channel => Math.round(channel * 255 / peak)) : WHITE;
  const path = getLuminance(background) > .5 ? [color, BLACK] : [color, bright, WHITE];

  for (let i = 1; i < path.length; i++) {
    for (let step = 0; step <= 20; step++) {
      const candidate = mix(path[i - 1], path[i], step / 20);
      if (getContrast(candidate, background) >= contrast) return candidate;
    }
  }

  return path[path.length - 1];
};

const getShades = (color, theme) => {
  const dark = theme === THEME.DARK;
  const line = getReadable(color, SURFACE[theme], GRAPHICS);
  // Text also goes on the surface tinted with the accent (--accent-soft)
  const soft = mix(SURFACE[theme], line, dark ? .14 : .1);

  return {
    fill: dark ? line : color,
    line,
    text: getReadable(color, soft, TEXT),
  };
};

// The accent's tokens (styles/colors.scss) in this color
const getTokens = (color, theme) => {
  const dark = getShades(color, THEME.DARK);
  const light = getShades(color, THEME.LIGHT);
  // The toast is dark in the light theme and light in the dark one
  const [shades, toast] = theme === THEME.DARK ? [dark, light] : [light, dark];

  const white = getContrast(WHITE, color) >= TAKES_WHITE;
  const overlay = white ? BLACK : WHITE;
  const getStart = (end) => white ? mix(end, BLACK, .12) : mix(end, WHITE, .25);
  const getGradient = (end) => `linear-gradient(90deg, rgb(${getStart(end)}) 0%, rgb(${end}) 100%)`;

  const tokens = {
    '--accent-rgb': shades.line,
    '--accent-from-rgb': getStart(shades.fill),
    '--accent-to-rgb': shades.fill,
    '--accent-gradient': getGradient(shades.fill),
    '--accent-text-color': `rgb(${shades.text})`,
    '--accent-fill-rgb': shades.fill,
    '--accent-bar-background': getGradient(color),
    '--accent-line-background': `rgb(${shades.line})`,
    '--accent-on-dark-background': getGradient(dark.fill),
    '--accent-toast-line-background': `rgb(${toast.text})`,
    '--accent-toast-color': `rgb(${toast.text})`,
    '--accent-on-white-color': `rgb(${light.text})`,
    '--accent-tint-color': `rgb(${mix(WHITE, color, .07)})`,
    '--accent-contrast-rgb': white ? WHITE : INK,
    '--accent-overlay-rgb': overlay,
    '--accent-chip-rgb': overlay,
    '--accent-shade-rgb': mix(color, BLACK, .75),
    // The caption settings' arrow, an image and so without access to tokens
    '--accent-chevron': `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='12' viewBox='0 0 24 24' fill='none' stroke='rgb(${shades.text})' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='m6 9 6 6 6-6'/%3E%3C/svg%3E")`,
  };
  if (theme === THEME.LIGHT) tokens['--stage-color'] = `rgb(${mix(WHITE, color, .05)})`;

  return tokens;
};

const getRule = (selector, tokens) => {
  const declarations = Object.entries(tokens).map(([name, value]) => `${name}:${value}`);

  return `${selector}{${declarations.join(';')}}`;
};

const initAccent = () => {
  const color = getColor();
  if (!color) return;

  const style = document.createElement('style');
  style.textContent = [
    getRule(':root', getTokens(color, THEME.LIGHT)),
    getRule(`:root[data-theme="${THEME.DARK}"]`, getTokens(color, THEME.DARK)),
  ].join('');
  document.head.appendChild(style);
};

export {
  initAccent,
};
