import dayjs from 'dayjs';

import { toTime } from '@components';
import { YearMonth } from '../interfaces';

/** A month's point on a datetime axis, at its first day */
export const monthTime = (month: YearMonth): number => toTime(`${month}-01`);

/** Today as `YYYY-MM-DD`, for `todayPlotLine` */
export const todayDate = (): string => dayjs().format('YYYY-MM-DD');
