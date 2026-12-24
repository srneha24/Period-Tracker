import React from 'react';
import { Text, View } from 'react-native';
import { type AppStyles } from '../styles/makeStyles';
import { daysBetween, getToday, prettyDate } from '../utils/dateUtils';

type PredictionCardProps = {
  prediction: string | null;
  s: AppStyles;
};

type BasePredictionCardProps = PredictionCardProps & {
  icon: string;
  label: string;
};

function PredictionCard({
  prediction,
  s,
  icon,
  label,
}: BasePredictionCardProps) {
  const today = getToday();
  const daysAway = prediction ? daysBetween(today, prediction) : null;
  const badge =
    daysAway !== null
      ? daysAway > 0
        ? `In ${daysAway}d`
        : daysAway === 0
          ? 'Today'
          : `${Math.abs(daysAway)}d ago`
      : null;

  return (
    <View style={s.stat}>
      <View style={s.statHeaderRow}>
        <Text style={s.statIcon}>{icon}</Text>
        {badge && <Text style={s.predictionBadge}>{badge}</Text>}
      </View>
      <Text style={prediction ? s.statDateNum : s.statNum}>
        {prediction ? prettyDate(prediction) : '—'}
      </Text>
      <Text style={s.statLabel}>{label}</Text>
    </View>
  );
}

/**
 * Displays the estimated next period date card.
 */
export function NextPeriodPredictionCard({
  prediction,
  s,
}: PredictionCardProps) {
  return (
    <PredictionCard
      prediction={prediction}
      s={s}
      icon="🩸"
      label="NEXT PERIOD"
    />
  );
}

/**
 * Displays the estimated next ovulation date card.
 */
export function NextOvulationPredictionCard({
  prediction,
  s,
}: PredictionCardProps) {
  return (
    <PredictionCard
      prediction={prediction}
      s={s}
      icon="🥚"
      label="NEXT OVULATION"
    />
  );
}
