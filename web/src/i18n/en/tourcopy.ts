import { HANDBOOK_EN } from '../../tour/handbook.en';
import { TOUR_STEPS_EN } from '../../tour/steps.en';
import type { Catalog } from '../registry';

export default { ...HANDBOOK_EN, ...TOUR_STEPS_EN } satisfies Catalog;
