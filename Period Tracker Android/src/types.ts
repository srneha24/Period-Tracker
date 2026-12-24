export type Period = {
  id: number;
  start_date: string;
  end_date: string | null;
  total_days: number | null;
};

export type PeriodDay = {
  id: number;
  period_id: number;
  date: string;
  flow: number | null;
  note: string | null;
};

export type PeriodDayDraft = {
  periodId: number;
  date: string;
  dayNumber: number;
  flow: number | null;
  note: string | null;
};

export type ThemePreference = 'system' | 'light' | 'dark';

export type Tab = 'overview' | 'calendar' | 'history' | 'personalisation';

export type RangeDraft = {
  periodId?: number;
  start: string;
  end: string;
};

export type CalendarDayInfo = {
  dateString: string;
  dayNumber: number;
  monthOffset: -1 | 0 | 1;
  isCurrentMonth: boolean;
  col: number;
  row: number;
};

export type PredictionResult = {
  nextPeriod: string | null;
  nextOvulation: string | null;
  reason: string | null;
};

export type RangeConfirmation = {
  periodId?: number;
  start: string;
  end: string;
};
