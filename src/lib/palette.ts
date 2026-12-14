/** Brand colors sampled from the Figma home frame, plus a few punchy extras. */
export const palette = {
  bg: '#111111',
  surface: '#272727',
  red: '#F83737',
  yellow: '#F0D551',
  periwinkle: '#7586E7',
  orange: '#FF8A3D',
  green: '#3DCB7A',
  blue: '#3EA8FF',
  purple: '#C27CFF',
  pink: '#FF7AC4',
} as const;

export const CATEGORY_COLOR = {
  party: palette.red,
  board: palette.yellow,
  solo: palette.periwinkle,
} as const;
