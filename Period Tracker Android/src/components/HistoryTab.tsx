import React from 'react';
import { ScrollView, Text, TouchableOpacity, View } from 'react-native';
import { type AppStyles } from '../styles/makeStyles';
import { type Period, type PeriodDay } from '../types';
import { PeriodCard } from './PeriodCard';

type HistoryTabProps = {
  years: string[];
  filter: string;
  onFilterChange: (filter: string) => void;
  shown: Period[];
  nextPeriodById: Map<number, Period | null>;
  periodDaysByPeriodId: Map<number, PeriodDay[]>;
  s: AppStyles;
  onEdit: (p: Period) => void;
  onDelete: (id: number) => void;
  onSelectDay: (period: Period, date: string, dayNumber: number) => void;
};

/**
 * Renders the History tab with year/recent filter chips and period cards.
 */
export function HistoryTab({
  years,
  filter,
  onFilterChange,
  shown,
  nextPeriodById,
  periodDaysByPeriodId,
  s,
  onEdit,
  onDelete,
  onSelectDay,
}: HistoryTabProps) {
  const countLabel =
    filter === 'All'
      ? 'TOTAL RECORDS'
      : filter === 'Recent'
        ? 'MOST RECENT'
        : `STARTED IN ${filter}`;

  return (
    <>
      <Text style={s.greeting}>Your history</Text>
      <Text style={s.sub}>All the dates you’ve logged, in one place.</Text>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={s.filters}
      >
        {years.map(y => (
          <TouchableOpacity
            key={y}
            style={[s.chip, filter === y && s.chipOn]}
            onPress={() => onFilterChange(y)}
          >
            <Text style={[s.chipText, filter === y && s.chipTextOn]}>
              {y === 'Recent' ? 'Recent 5' : y}
            </Text>
          </TouchableOpacity>
        ))}
      </ScrollView>
      <View style={s.historyStats}>
        <Text style={s.historyCount}>{shown.length}</Text>
        <Text style={s.historyLabel}>{countLabel}</Text>
      </View>
      {shown.map(p => (
        <PeriodCard
          key={p.id}
          p={p}
          nextPeriod={nextPeriodById.get(p.id) ?? null}
          days={periodDaysByPeriodId.get(p.id) ?? []}
          s={s}
          onEdit={onEdit}
          onDelete={onDelete}
          onSelectDay={onSelectDay}
        />
      ))}
      {!shown.length && (
        <Text style={s.empty}>
          No periods to show yet. Start by tapping a date in Calendar.
        </Text>
      )}
    </>
  );
}
