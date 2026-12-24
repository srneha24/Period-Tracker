import { type Period, type PredictionResult } from '../types';
import {
  MS_PER_DAY,
  average,
  daysBetween,
  formatDate,
  parseDate,
} from './dateUtils';

export type CycleStats = {
  chronological: Period[];
  nextPeriodById: Map<number, Period | null>;
  recentPeriodAverage: number | null;
  recentCycleAverage: number | null;
  historicalPeriodAverage: number | null;
  historicalCycleAverage: number | null;
};

export type FertilityData = {
  ovulationDates: Set<string>;
  fertilityDates: Set<string>;
  windowRanges: Array<{ start: string; end: string }>;
};

/**
 * Estimates the next period and ovulation dates from recent consecutive cycles.
 */
export function calculatePredictions(
  periods: Period[],
  today: string
): PredictionResult {
  const minimumCycles = 3;
  const maximumCycles = 6;
  const numberOfPeriodsToConsider = maximumCycles + 1;

  const sortedDesc = [...periods].sort(
    (a, b) => b.start_date.localeCompare(a.start_date) || b.id - a.id
  );
  const results = sortedDesc.slice(0, numberOfPeriodsToConsider);

  if (results.length < minimumCycles + 1) {
    return {
      nextPeriod: null,
      nextOvulation: null,
      reason:
        'At least 3 consecutive cycles are needed to estimate predictions.',
    };
  }

  const latestPeriod = results[0];
  const daysSinceLastStart = daysBetween(latestPeriod.start_date, today);

  if (daysSinceLastStart < 0 || daysSinceLastStart > 45) {
    return {
      nextPeriod: null,
      nextOvulation: null,
      reason: 'The latest period must have started within the last 45 days.',
    };
  }

  const recentPeriods = [...results].sort(
    (a, b) => a.start_date.localeCompare(b.start_date) || a.id - b.id
  );

  const consecutiveCycleLengths: number[] = [];
  for (let i = recentPeriods.length - 2; i >= 0; i--) {
    const currentPeriod = recentPeriods[i];
    const nextPeriod = recentPeriods[i + 1];
    const startDateGap = daysBetween(
      currentPeriod.start_date,
      nextPeriod.start_date
    );
    if (startDateGap > 45) {
      break;
    }
    consecutiveCycleLengths.push(startDateGap - 1);
  }

  if (consecutiveCycleLengths.length < minimumCycles) {
    return {
      nextPeriod: null,
      nextOvulation: null,
      reason:
        'At least 3 consecutive cycles, each no more than 45 days apart, ' +
        'are needed.',
    };
  }

  const cycleLengthsToAverage = consecutiveCycleLengths.slice(0, maximumCycles);
  const averageCycleLength = Math.ceil(
    cycleLengthsToAverage.reduce((a, b) => a + b, 0) /
      cycleLengthsToAverage.length
  );

  const latestStartMs = parseDate(latestPeriod.start_date).getTime();
  const nextPeriodMs = latestStartMs + (averageCycleLength + 1) * MS_PER_DAY;
  const nextOvulationMs = nextPeriodMs - 14 * MS_PER_DAY;

  return {
    nextPeriod: formatDate(new Date(nextPeriodMs)),
    nextOvulation: formatDate(new Date(nextOvulationMs)),
    reason: null,
  };
}

/**
 * Computes recent (up to 6 consecutive cycles) and historical cycle averages.
 */
export function calculateCycleStats(periods: Period[]): CycleStats {
  const chronological = [...periods].sort(
    (a, b) => a.start_date.localeCompare(b.start_date) || a.id - b.id
  );

  const nextPeriodById = new Map(
    chronological.map((p, i) => [p.id, chronological[i + 1] ?? null])
  );

  const historicalPeriods = periods.filter(p => p.end_date);
  const historicalPeriodAverage = average(
    historicalPeriods.map(
      p => p.total_days ?? daysBetween(p.start_date, p.end_date!) + 1
    )
  );

  const historicalCycleValues = chronological.slice(0, -1).flatMap((p, i) => {
    const gap = daysBetween(p.start_date, chronological[i + 1].start_date);
    return gap <= 45 ? [gap - 1] : [];
  });
  const historicalCycleAverage = average(historicalCycleValues);

  const recentChain: Period[] = chronological.length
    ? [chronological[chronological.length - 1]]
    : [];
  for (let i = chronological.length - 2; i >= 0 && recentChain.length < 7; i--) {
    const gap = daysBetween(
      chronological[i].start_date,
      chronological[i + 1].start_date
    );
    if (gap > 45) {
      break;
    }
    recentChain.unshift(chronological[i]);
  }

  const recentPeriodAverage = average(
    recentChain
      .filter(p => p.end_date)
      .map(p => p.total_days ?? daysBetween(p.start_date, p.end_date!) + 1)
  );
  const recentCycleValues = recentChain
    .slice(0, -1)
    .map(
      (p, i) => daysBetween(p.start_date, recentChain[i + 1].start_date) - 1
    );
  const recentCycleAverage = average(recentCycleValues);

  return {
    chronological,
    nextPeriodById,
    recentPeriodAverage,
    recentCycleAverage,
    historicalPeriodAverage,
    historicalCycleAverage,
  };
}

/**
 * Determines the status emoji for today based on active period or predictions.
 */
export function getTodayStatusEmoji(
  periods: Period[],
  predictions: PredictionResult,
  recentPeriodAverage: number | null,
  today: string
): string {
  const isInActivePeriod = periods.some(
    p => today >= p.start_date && today <= (p.end_date ?? today)
  );
  if (isInActivePeriod) {
    return '🩸';
  }

  if (predictions.nextPeriod && predictions.nextOvulation) {
    const periodDays = recentPeriodAverage ?? 5;
    const nextPeriodStart = predictions.nextPeriod;
    const nextPeriodEnd = formatDate(
      new Date(
        parseDate(nextPeriodStart).getTime() + (periodDays - 1) * MS_PER_DAY
      )
    );

    if (today >= nextPeriodStart && today <= nextPeriodEnd) {
      return '🩸';
    }

    if (today === predictions.nextOvulation) {
      return '🥚';
    }

    const fertileStart = formatDate(
      new Date(parseDate(predictions.nextOvulation).getTime() - 5 * MS_PER_DAY)
    );
    if (today >= fertileStart && today < predictions.nextOvulation) {
      return '🌸';
    }

    return '😎';
  }

  return '🤷‍♀️';
}

/**
 * Computes historical and predicted ovulation dates and fertile windows.
 */
export function calculateFertilityData(
  periods: Period[],
  predictions?: PredictionResult
): FertilityData {
  const chronological = [...periods].sort(
    (a, b) => a.start_date.localeCompare(b.start_date) || a.id - b.id
  );
  const ovulationDates = new Set<string>();
  const fertilityDates = new Set<string>();
  const windowRanges: Array<{ start: string; end: string }> = [];

  for (let i = 0; i < chronological.length - 1; i++) {
    const period = chronological[i];
    const nextPeriod = chronological[i + 1];

    if (!period.end_date) {
      continue;
    }

    const gap = daysBetween(period.start_date, nextPeriod.start_date);
    if (gap > 45) {
      continue;
    }

    const nextStartMs = parseDate(nextPeriod.start_date).getTime();
    const ovulationMs = nextStartMs - 14 * MS_PER_DAY;
    const ovulationDate = formatDate(new Date(ovulationMs));
    const fertileStartDate = formatDate(new Date(ovulationMs - 5 * MS_PER_DAY));

    if (fertileStartDate <= period.end_date) {
      continue;
    }

    ovulationDates.add(ovulationDate);

    for (let offset = 5; offset >= 1; offset--) {
      const fDate = formatDate(new Date(ovulationMs - offset * MS_PER_DAY));
      fertilityDates.add(fDate);
    }

    windowRanges.push({ start: fertileStartDate, end: ovulationDate });
  }

  if (predictions?.nextOvulation) {
    const ovulationDate = predictions.nextOvulation;
    const ovulationMs = parseDate(ovulationDate).getTime();
    const fertileStartDate = formatDate(
      new Date(ovulationMs - 5 * MS_PER_DAY)
    );
    const latestPeriod = chronological[chronological.length - 1];
    const latestBoundary = latestPeriod
      ? (latestPeriod.end_date ?? latestPeriod.start_date)
      : null;

    if (!latestBoundary || fertileStartDate > latestBoundary) {
      ovulationDates.add(ovulationDate);

      for (let offset = 5; offset >= 1; offset--) {
        const fDate = formatDate(new Date(ovulationMs - offset * MS_PER_DAY));
        fertilityDates.add(fDate);
      }

      windowRanges.push({ start: fertileStartDate, end: ovulationDate });
    }
  }

  return { ovulationDates, fertilityDates, windowRanges };
}
