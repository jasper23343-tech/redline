import { americas } from './americas';
import { asia } from './asia';
import { europe } from './europe';
import type { Yard } from './index';

export const heroes: Record<string, (y: Yard) => void> = { ...europe, ...asia, ...americas };
