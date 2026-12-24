export type Tick = { at: number; label: string };

export type Axis = { ticks: Tick[]; step: number };

export function niceStep(minimum: number): number {
  const power = 10 ** Math.floor(Math.log10(minimum));
  return [1, 2, 5, 10]
    .map((factor) => factor * power)
    .find((step) => step >= minimum * 0.9999999) as number;
}

export function tickLabel(value: number, step: number): string {
  const unit = step >= 1000 ? 1000 : 1;
  const decimals = Math.max(0, -Math.floor(Math.log10(step / unit) + 1e-9));
  return `${(value / unit).toFixed(decimals)}${unit === 1000 ? "s" : "ms"}`;
}

export function axisTicks(total: number, width: number): Axis {
  const step = niceStep((total * 80) / width);
  const count = Math.floor(total / step + 1e-9);
  const ticks = Array.from({ length: count + 1 }, (_, tick) => ({
    at: ((tick * step) / total) * 100,
    label: tickLabel(tick * step, step),
  }));
  return { ticks, step: (step / total) * 100 };
}
