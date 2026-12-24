import React, { useState } from 'react';
import { Text, TouchableOpacity, View } from 'react-native';
import { type AppStyles } from '../styles/makeStyles';
import { type Period, type PeriodDay } from '../types';
import { daysBetween, prettyDate } from '../utils/dateUtils';

type PeriodCardProps = {
  p: Period;
  nextPeriod: Period | null;
  days: PeriodDay[];
  s: AppStyles;
  onEdit: (p: Period) => void;
  onDelete: (id: number) => void;
  onSelectDay: (period: Period, date: string, dayNumber: number) => void;
};

/**
 * Renders a single logged period row in the history list with expandable days.
 */
export function PeriodCard({
  p,
  nextPeriod,
  days,
  s,
  onEdit,
  onDelete,
  onSelectDay,
}: PeriodCardProps) {
  const [expanded, setExpanded] = useState(false);

  const gap = nextPeriod
    ? daysBetween(p.start_date, nextPeriod.start_date)
    : null;
  const cycleText =
    !p.end_date || gap === null
      ? 'Ongoing or N/A'
      : gap > 45
        ? `>45 days gap in records (${gap - 1} days)`
        : `${gap - 1} days cycle length`;

  const flowValues = days
    .map(d => d.flow)
    .filter((flow): flow is number => flow !== null);
  const avgFlow = flowValues.length
    ? Math.round(
        (flowValues.reduce((sum, val) => sum + val, 0) / flowValues.length) *
          10
      ) / 10
    : null;
  const notesCount = days.filter(
    d => d.note !== null && d.note.trim().length > 0
  ).length;

  const summaryParts: string[] = [];
  if (avgFlow !== null) {
    summaryParts.push(`Avg flow ${avgFlow}/10`);
  }
  if (notesCount > 0) {
    summaryParts.push(`${notesCount} ${notesCount === 1 ? 'note' : 'notes'}`);
  }
  const daySummaryText = summaryParts.length
    ? summaryParts.join(' · ')
    : 'Tap to log daily flow & notes';

  return (
    <View style={s.periodCard}>
      <View style={s.periodHeaderRow}>
        <TouchableOpacity
          accessibilityRole="button"
          accessibilityLabel={`Toggle daily details for ${prettyDate(p.start_date)}`}
          style={s.periodSummaryButton}
          onPress={() => setExpanded(prev => !prev)}
        >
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
              style={[
                s.periodGap,
                gap !== null && gap > 45 && s.periodGapWarning,
              ]}
            >
              {cycleText}
            </Text>
            <Text style={s.periodDaySummary}>
              {daySummaryText} {expanded ? '▴' : '▾'}
            </Text>
          </View>
        </TouchableOpacity>
        <TouchableOpacity style={s.action} onPress={() => onEdit(p)}>
          <Text style={s.actionText}>Edit</Text>
        </TouchableOpacity>
        <TouchableOpacity style={s.trash} onPress={() => onDelete(p.id)}>
          <Text style={s.trashText}>×</Text>
        </TouchableOpacity>
      </View>

      {expanded && days.length > 0 && (
        <View style={s.periodDaysList}>
          {days.map((day, index) => {
            const hasNote = Boolean(day.note && day.note.trim().length > 0);
            return (
              <TouchableOpacity
                key={day.date}
                accessibilityRole="button"
                style={s.periodDayRow}
                onPress={() => onSelectDay(p, day.date, index + 1)}
              >
                <View style={s.periodDayInfo}>
                  <Text style={s.periodDayDate}>
                    Day {index + 1} · {prettyDate(day.date)}
                  </Text>
                  {hasNote && (
                    <Text style={s.periodDayNote} numberOfLines={1}>
                      {day.note}
                    </Text>
                  )}
                </View>
                <View style={s.periodDayFlowBadge}>
                  <Text style={s.periodDayFlowText}>
                    {day.flow !== null ? `🌊 ${day.flow}/10` : 'Log'}
                  </Text>
                </View>
              </TouchableOpacity>
            );
          })}
        </View>
      )}
    </View>
  );
}
