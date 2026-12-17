import type { Lags } from "./Contract.ts";
import { clamp } from "./Geometry.ts";

export const lagOf = (lags: Lags, slot: number, most: number): number => clamp(lags[slot] ?? 0, 0, most);

export const hostLag = (lags: Lags): number => lags.host ?? lags[0] ?? 0;

export const behindHost = (lags: Lags, slot: number, most: number): number => clamp((lags[slot] ?? 0) - hostLag(lags), 0, most);

export const mostBehind = (lags: Lags, slots: readonly number[], most: number): number => Math.max(0, ...slots.map((slot) => behindHost(lags, slot, most)));
