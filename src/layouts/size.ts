const minHeight = 120;
const minWidth = 280;

export const clampHeight = (height: number): number =>
  Math.min(Math.max(height, minHeight), window.innerHeight - 80);

export const clampWidth = (width: number): number =>
  Math.min(Math.max(width, minWidth), window.innerWidth - 80);
