import React from 'react';
import { Text, TouchableOpacity, View } from 'react-native';
import { type AppStyles } from '../styles/makeStyles';
import { type Period } from '../types';
import { daysBetween, prettyDate } from '../utils/dateUtils';

type PeriodCardProps = {
  p: Period;
  nextPeriod: Period | null;
  s: AppStyles;
  onEdit: (p: Period) => void;
  onDelete: (id: number) => void;
};

/**
 * Renders a single logged period row in the history list.
 */
export function PeriodCard({
  p,
  nextPeriod,
  s,
  onEdit,
  onDelete,
}: PeriodCardProps) {
  const gap = nextPeriod
    ? daysBetween(p.start_date, nextPeriod.start_date)
    : null;
  const cycleText =
    !p.end_date || gap === null
      ? 'Ongoing or N/A'
      : gap > 45
        ? `>45 days gap in records (${gap - 1} days)`
        : `${gap - 1} days cycle length`;

  return (
    <View style={s.period}>
      <View style={s.periodIcon}>
        <Text style={{ fontSize: 18 }}>🩸</Text>
      </View>
      <View style={{ flex: 1 }}>
        <Text style={s.periodDate}>
          {prettyDate(p.start_date)} –{' '}
          {p.end_date ? prettyDate(p.end_date) : 'Ongoing'}
        </Text>
        <Text style={s.periodMeta}>
          {p.total_days !== null ? `${p.total_days} days` : 'In progress'}
        </Text>
        <Text
          style={[s.periodGap, gap !== null && gap > 45 && s.periodGapWarning]}
        >
          {cycleText}
        </Text>
      </View>
      <TouchableOpacity style={s.action} onPress={() => onEdit(p)}>
        <Text style={s.actionText}>Edit</Text>
      </TouchableOpacity>
      <TouchableOpacity style={s.trash} onPress={() => onDelete(p.id)}>
        <Text style={s.trashText}>×</Text>
      </TouchableOpacity>
    </View>
  );
}
