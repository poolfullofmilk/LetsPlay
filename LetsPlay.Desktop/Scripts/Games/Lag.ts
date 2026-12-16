import type { Lags } from "./Contract.ts";
import { clamp } from "./Geometry.ts";

export const lagOf = (lags: Lags, slot: number, most: number): number => clamp(lags[slot] ?? 0, 0, most);

export const behindHost = (lags: Lags, slot: number, most: number): number => clamp((lags[slot] ?? 0) - (lags[0] ?? 0), 0, most);
