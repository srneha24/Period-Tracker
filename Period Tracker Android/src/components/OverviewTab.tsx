import React from 'react';
import { Text, View } from 'react-native';
import { type AppStyles } from '../styles/makeStyles';
import { type PredictionResult } from '../types';
import {
  NextOvulationPredictionCard,
  NextPeriodPredictionCard,
} from './PredictionCards';

type OverviewTabProps = {
  displayName: string;
  todayEmoji: string;
  recentPeriodAverage: number | null;
  recentCycleAverage: number | null;
  historicalPeriodAverage: number | null;
  historicalCycleAverage: number | null;
  predictions: PredictionResult;
  s: AppStyles;
};

/**
 * Renders the Overview tab with greeting, recent averages, predictions, and
 * historical averages.
 */
export function OverviewTab({
  displayName,
  todayEmoji,
  recentPeriodAverage,
  recentCycleAverage,
  historicalPeriodAverage,
  historicalCycleAverage,
  predictions,
  s,
}: OverviewTabProps) {
  return (
    <>
      <View style={s.greetingRow}>
        <Text style={s.greeting} numberOfLines={1}>
          {displayName ? `Hi, ${displayName}` : 'Hello there!'}
        </Text>
        <View
          style={s.todayBadge}
          accessible
          accessibilityRole="text"
          accessibilityLabel={`Today: ${todayEmoji}`}
        >
          <Text style={s.todayBadgeText}>Today: {todayEmoji}</Text>
        </View>
      </View>

      <Text style={s.section}>Recent</Text>
      <Text style={s.helper}>
        Up to 6 latest consecutive cycles, ending at the latest record.
      </Text>
      <View style={s.stats}>
        <View style={s.stat}>
          <Text style={s.statIcon}>🩸</Text>
          <Text style={s.statNum}>
            {recentPeriodAverage ? `${recentPeriodAverage} days` : '—'}
          </Text>
          <Text style={s.statLabel}>AVG. PERIOD</Text>
        </View>
        <View style={s.stat}>
          <Text style={s.statIcon}>☀️</Text>
          <Text style={s.statNum}>
            {recentCycleAverage ? `${recentCycleAverage} days` : '—'}
          </Text>
          <Text style={s.statLabel}>AVG. CYCLE</Text>
        </View>
      </View>

      <Text style={s.section}>Predictions</Text>
      <Text style={s.helper}>
        {predictions.reason ?? 'Estimated from your latest consecutive cycles.'}
      </Text>
      <View style={s.stats}>
        <NextPeriodPredictionCard prediction={predictions.nextPeriod} s={s} />
        <NextOvulationPredictionCard
          prediction={predictions.nextOvulation}
          s={s}
        />
      </View>

      <Text style={s.section}>Historical</Text>
      <Text style={s.helper}>Based on every record in your database.</Text>
      <View style={s.stats}>
        <View style={s.stat}>
          <Text style={s.statIcon}>🩸</Text>
          <Text style={s.statNum}>
            {historicalPeriodAverage ? `${historicalPeriodAverage} days` : '—'}
          </Text>
          <Text style={s.statLabel}>AVG. PERIOD</Text>
        </View>
        <View style={s.stat}>
          <Text style={s.statIcon}>☀️</Text>
          <Text style={s.statNum}>
            {historicalCycleAverage ? `${historicalCycleAverage} days` : '—'}
          </Text>
          <Text style={s.statLabel}>AVG. CYCLE</Text>
        </View>
      </View>
    </>
  );
}
