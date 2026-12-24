import React from 'react';
import { Text, View } from 'react-native';
import { type AppStyles } from '../styles/makeStyles';
import {
  type Period,
  type PeriodDay,
  type PredictionResult,
  type RangeDraft,
} from '../types';
import { CalendarGrid } from './CalendarGrid';

type CalendarTabProps = {
  calendarMonth: Date;
  onMonthChange: (month: Date | ((prev: Date) => Date)) => void;
  periods: Period[];
  predictions: PredictionResult;
  periodDaysByDate: Map<string, PeriodDay>;
  confirmDate: string | null;
  rangeDraft: RangeDraft | null;
  onRangeDraftChange: (draft: RangeDraft | null) => void;
  s: AppStyles;
  isDark: boolean;
  onPickDate: (date: string) => void;
  onRangeEnd: (periodId: number | undefined, start: string, end: string) => void;
  setScrollEnabled: (allowed: boolean) => void;
};

/**
 * Renders the Calendar tab with the interactive month grid and legend.
 */
export function CalendarTab({
  calendarMonth,
  onMonthChange,
  periods,
  predictions,
  periodDaysByDate,
  confirmDate,
  rangeDraft,
  onRangeDraftChange,
  s,
  isDark,
  onPickDate,
  onRangeEnd,
  setScrollEnabled,
}: CalendarTabProps) {
  return (
    <>
      <Text style={s.greeting}>Calendar</Text>
      <Text style={s.sub}>Your cycles at a glance.</Text>
      <CalendarGrid
        month={calendarMonth}
        onMonthChange={onMonthChange}
        periods={periods}
        predictions={predictions}
        periodDaysByDate={periodDaysByDate}
        selected={confirmDate ?? ''}
        rangeDraft={rangeDraft}
        onRangeDraftChange={onRangeDraftChange}
        s={s}
        isDark={isDark}
        onPick={onPickDate}
        onRangeEnd={onRangeEnd}
        setIsScrollingAllowed={setScrollEnabled}
      />
      <View style={s.legend}>
        <View style={s.legendItem}>
          <Text style={s.drop}>🩸</Text>
          <Text style={s.legendText}>Period</Text>
        </View>
        <View style={s.legendItem}>
          <Text style={s.drop}>🌸</Text>
          <Text style={s.legendText}>Fertile</Text>
        </View>
        <View style={s.legendItem}>
          <Text style={s.drop}>🥚</Text>
          <Text style={s.legendText}>Ovulation</Text>
        </View>
      </View>
      <Text style={s.gestureHelp}>
        Tap an available date to log a period start, or tap any period date to
        log flow and notes. Drag from start to end date to save the full period
        record.
      </Text>
    </>
  );
}
