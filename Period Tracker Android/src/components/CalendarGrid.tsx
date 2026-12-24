import React, { useCallback, useMemo, useRef, useState } from 'react';
import {
  PanResponder,
  Text,
  TouchableOpacity,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import { type AppStyles, CALENDAR_ROW_HEIGHT } from '../styles/makeStyles';
import {
  type CalendarDayInfo,
  type Period,
  type RangeDraft,
} from '../types';
import { calculateFertilityData } from '../utils/cycleCalculations';
import {
  MS_PER_DAY,
  buildMonthDays,
  formatDate,
  getToday,
  parseDate,
} from '../utils/dateUtils';

type CalendarGridProps = {
  month: Date;
  onMonthChange: (month: Date | ((prev: Date) => Date)) => void;
  periods: Period[];
  selected: string;
  rangeDraft: RangeDraft | null;
  onRangeDraftChange: (draft: RangeDraft | null) => void;
  s: AppStyles;
  isDark: boolean;
  onPick: (date: string) => void;
  onRangeEnd: (periodId: number | undefined, start: string, end: string) => void;
  setIsScrollingAllowed: (allowed: boolean) => void;
};

type TouchInfo = {
  startX: number;
  startY: number;
  startPageX: number;
  startPageY: number;
  startDate: string;
  periodId?: number;
  isOtherMonth: boolean;
  monthOffset: -1 | 0 | 1;
};

function getRangeCapStyle(
  s: AppStyles,
  isSingle: boolean,
  isStart: boolean,
  isEnd: boolean,
  col: number
): StyleProp<ViewStyle> {
  if (isSingle) return s.rangeSingle;
  if (isStart) return col === 6 ? s.rangeSingle : s.rangeCapLeft;
  if (isEnd) return col === 0 ? s.rangeSingle : s.rangeCapRight;
  if (col === 0) return s.rangeCapLeft;
  if (col === 6) return s.rangeCapRight;
  return s.rangeBarMiddle;
}

/**
 * Interactive month calendar supporting tap-to-start and drag-to-select ranges.
 */
export function CalendarGrid({
  month,
  onMonthChange,
  periods,
  selected,
  rangeDraft,
  onRangeDraftChange,
  s,
  isDark: _isDark,
  onPick,
  onRangeEnd,
  setIsScrollingAllowed,
}: CalendarGridProps) {
  const today = getToday();
  const [gridWidth, setGridWidth] = useState(0);
  const gridWidthRef = useRef(0);
  gridWidthRef.current = gridWidth;
  const gridOriginRef = useRef({ x: 0, y: 0 });

  const rows = useMemo(() => buildMonthDays(month), [month]);
  const flatCells = useMemo(() => rows.flat(), [rows]);

  const isViewingCurrentMonth = useMemo(() => {
    const now = new Date();
    return (
      month.getFullYear() === now.getFullYear() &&
      month.getMonth() === now.getMonth()
    );
  }, [month]);

  const monthTitle = useMemo(
    () => month.toLocaleDateString('en-US', { month: 'long', year: 'numeric' }),
    [month]
  );

  const goToPrevMonth = useCallback(() => {
    onMonthChange(m => new Date(m.getFullYear(), m.getMonth() - 1, 1));
  }, [onMonthChange]);

  const goToNextMonth = useCallback(() => {
    onMonthChange(m => new Date(m.getFullYear(), m.getMonth() + 1, 1));
  }, [onMonthChange]);

  const goToToday = useCallback(() => {
    const now = new Date();
    onMonthChange(new Date(now.getFullYear(), now.getMonth(), 1));
  }, [onMonthChange]);

  const periodsRef = useRef(periods);
  periodsRef.current = periods;

  const rangeDraftRef = useRef(rangeDraft);
  rangeDraftRef.current = rangeDraft;

  const touchInfoRef = useRef<TouchInfo | null>(null);
  const isDraggingRef = useRef(false);

  const cycleFertilityData = useMemo(
    () => calculateFertilityData(periods),
    [periods]
  );

  const getCellFromLocation = useCallback(
    (x: number, y: number): CalendarDayInfo | null => {
      const width = gridWidthRef.current || 350;
      const colWidth = width / 7;
      const col = Math.min(6, Math.max(0, Math.floor(x / colWidth)));
      const row = Math.min(5, Math.max(0, Math.floor(y / CALENDAR_ROW_HEIGHT)));
      return flatCells[row * 7 + col] ?? null;
    },
    [flatCells]
  );

  const isDateDisabled = useCallback(
    (dateString: string): boolean => {
      if (dateString > today) return true;
      const period = periodsRef.current.find(
        p =>
          dateString >= p.start_date &&
          dateString <= (p.end_date ?? p.start_date)
      );
      return Boolean(period && period.end_date !== null);
    },
    [today]
  );

  const clampRange = useCallback(
    (startDate: string, hoverDate: string, excludePeriodId?: number) => {
      let low = startDate < hoverDate ? startDate : hoverDate;
      let high = startDate < hoverDate ? hoverDate : startDate;

      if (high > today) high = today;

      const otherPeriods = periodsRef.current.filter(
        p => p.id !== excludePeriodId
      );

      if (hoverDate >= startDate) {
        const nextPeriod = otherPeriods
          .filter(p => p.start_date > startDate)
          .sort((a, b) => a.start_date.localeCompare(b.start_date))[0];
        if (nextPeriod && high >= nextPeriod.start_date) {
          const maxHigh = formatDate(
            new Date(parseDate(nextPeriod.start_date).getTime() - MS_PER_DAY)
          );
          high = maxHigh < startDate ? startDate : maxHigh;
        }
      }

      if (hoverDate <= startDate) {
        const prevPeriod = otherPeriods
          .filter(p => (p.end_date ?? p.start_date) < startDate)
          .sort((a, b) =>
            (b.end_date ?? b.start_date).localeCompare(a.end_date ?? a.start_date)
          )[0];
        if (prevPeriod) {
          const prevEnd = prevPeriod.end_date ?? prevPeriod.start_date;
          if (low <= prevEnd) {
            const minLow = formatDate(
              new Date(parseDate(prevEnd).getTime() + MS_PER_DAY)
            );
            low = minLow > startDate ? startDate : minLow;
          }
        }
      }

      return { start: low, end: high };
    },
    [today]
  );

  const panResponder = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: evt => {
          const { locationX, locationY } = evt.nativeEvent;
          const cell = getCellFromLocation(locationX, locationY);
          if (!cell || isDateDisabled(cell.dateString)) return false;
          return true;
        },

        onStartShouldSetPanResponderCapture: () => false,

        onMoveShouldSetPanResponder: (_evt, gestureState) =>
          Math.hypot(gestureState.dx, gestureState.dy) > 6,

        onPanResponderGrant: evt => {
          const { locationX, locationY, pageX, pageY } = evt.nativeEvent;
          gridOriginRef.current = { x: pageX - locationX, y: pageY - locationY };

          const cell = getCellFromLocation(locationX, locationY);
          if (!cell || isDateDisabled(cell.dateString)) return;

          const ongoing = periodsRef.current.find(
            p => p.start_date === cell.dateString && p.end_date === null
          );

          touchInfoRef.current = {
            startX: locationX,
            startY: locationY,
            startPageX: pageX,
            startPageY: pageY,
            startDate: cell.dateString,
            periodId: ongoing?.id,
            isOtherMonth: !cell.isCurrentMonth,
            monthOffset: cell.monthOffset,
          };

          isDraggingRef.current = false;
          setIsScrollingAllowed(false);
        },

        onPanResponderMove: evt => {
          const info = touchInfoRef.current;
          if (!info) return;

          const dx = evt.nativeEvent.pageX - info.startPageX;
          const dy = evt.nativeEvent.pageY - info.startPageY;
          const distance = Math.hypot(dx, dy);

          if (!isDraggingRef.current) {
            if (distance > 8 && !info.isOtherMonth) {
              isDraggingRef.current = true;
            } else {
              return;
            }
          }

          const currentX = evt.nativeEvent.pageX - gridOriginRef.current.x;
          const currentY = evt.nativeEvent.pageY - gridOriginRef.current.y;
          const cell = getCellFromLocation(currentX, currentY);
          if (cell) {
            const clamped = clampRange(
              info.startDate,
              cell.dateString,
              info.periodId
            );
            onRangeDraftChange({
              periodId: info.periodId,
              start: clamped.start,
              end: clamped.end,
            });
          }
        },

        onPanResponderRelease: () => {
          setIsScrollingAllowed(true);
          const info = touchInfoRef.current;
          const wasDragging = isDraggingRef.current;
          touchInfoRef.current = null;
          isDraggingRef.current = false;

          if (!info) return;

          if (wasDragging) {
            const draft = rangeDraftRef.current;
            if (draft && draft.start !== draft.end) {
              onRangeEnd(draft.periodId, draft.start, draft.end);
            } else {
              onRangeDraftChange(null);
              if (draft) {
                onPick(draft.start);
              }
            }
          } else {
            onRangeDraftChange(null);
            if (info.isOtherMonth) {
              if (info.monthOffset === -1) goToPrevMonth();
              else if (info.monthOffset === 1) goToNextMonth();
            } else {
              onPick(info.startDate);
            }
          }
        },

        onPanResponderTerminate: () => {
          setIsScrollingAllowed(true);
          touchInfoRef.current = null;
          isDraggingRef.current = false;
          onRangeDraftChange(null);
        },

        onPanResponderTerminationRequest: () => false,
      }),
    [
      getCellFromLocation,
      isDateDisabled,
      clampRange,
      onRangeDraftChange,
      onRangeEnd,
      onPick,
      setIsScrollingAllowed,
      goToPrevMonth,
      goToNextMonth,
    ]
  );

  return (
    <View style={s.calendar}>
      <View style={s.monthHeader}>
        <TouchableOpacity
          accessibilityRole="button"
          accessibilityLabel="Previous month"
          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
          style={s.monthArrow}
          onPress={goToPrevMonth}
        >
          <Text style={s.monthArrowText}>‹</Text>
        </TouchableOpacity>
        <View style={s.monthTitleContainer}>
          <Text style={s.monthTitle}>{monthTitle}</Text>
          {!isViewingCurrentMonth && (
            <TouchableOpacity
              accessibilityRole="button"
              accessibilityLabel="Go to current month"
              style={s.todayChip}
              onPress={goToToday}
            >
              <Text style={s.todayChipText}>Today</Text>
            </TouchableOpacity>
          )}
        </View>
        <TouchableOpacity
          accessibilityRole="button"
          accessibilityLabel="Next month"
          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
          style={s.monthArrow}
          onPress={goToNextMonth}
        >
          <Text style={s.monthArrowText}>›</Text>
        </TouchableOpacity>
      </View>

      <View style={s.weekRow}>
        {['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((d, i) => (
          <Text key={`${d}-${i}`} style={s.weekDay}>
            {d}
          </Text>
        ))}
      </View>

      <View
        style={s.daysGrid}
        onLayout={e => setGridWidth(e.nativeEvent.layout.width)}
        {...panResponder.panHandlers}
      >
        {rows.map((rowCells, r) => (
          <View key={`row-${r}`} style={s.gridRow}>
            {rowCells.map(cell => {
              const period = periods.find(
                p =>
                  cell.dateString >= p.start_date &&
                  cell.dateString <= (p.end_date ?? p.start_date)
              );
              const isInPeriod = Boolean(period);
              const isPeriodStart = period
                ? cell.dateString === period.start_date
                : false;
              const isPeriodEnd = period
                ? cell.dateString === (period.end_date ?? period.start_date)
                : false;
              const isSingleDay = period
                ? period.start_date === (period.end_date ?? period.start_date)
                : false;

              const isInDraft = Boolean(
                rangeDraft &&
                  cell.dateString >= rangeDraft.start &&
                  cell.dateString <= rangeDraft.end
              );
              const isDraftStart = rangeDraft
                ? cell.dateString === rangeDraft.start
                : false;
              const isDraftEnd = rangeDraft
                ? cell.dateString === rangeDraft.end
                : false;
              const isDraftSingle = rangeDraft
                ? rangeDraft.start === rangeDraft.end
                : false;

              const fertileWindow =
                !isInPeriod && !isInDraft
                  ? cycleFertilityData.windowRanges.find(
                      w =>
                        cell.dateString >= w.start && cell.dateString <= w.end
                    )
                  : null;
              const isOvulation = Boolean(
                !isInPeriod &&
                  !isInDraft &&
                  cycleFertilityData.ovulationDates.has(cell.dateString)
              );
              const isFertilityDate = Boolean(
                !isInPeriod &&
                  !isInDraft &&
                  cycleFertilityData.fertilityDates.has(cell.dateString)
              );

              const isToday = cell.dateString === today;
              const isSelected = selected === cell.dateString;
              const isFuture = cell.dateString > today;

              let rangeBarComponent = null;
              if (isInPeriod) {
                const capStyle = getRangeCapStyle(
                  s,
                  isSingleDay,
                  isPeriodStart,
                  isPeriodEnd,
                  cell.col
                );
                rangeBarComponent = (
                  <View
                    pointerEvents="none"
                    style={[s.rangeBar, s.rangeBarPeriod, capStyle]}
                  />
                );
              } else if (isInDraft) {
                const capStyle = getRangeCapStyle(
                  s,
                  isDraftSingle,
                  isDraftStart,
                  isDraftEnd,
                  cell.col
                );
                rangeBarComponent = (
                  <View
                    pointerEvents="none"
                    style={[s.rangeBar, s.rangeBarDraft, capStyle]}
                  />
                );
              } else if (fertileWindow) {
                const isWindowStart = cell.dateString === fertileWindow.start;
                const isWindowEnd = cell.dateString === fertileWindow.end;
                const capStyle = getRangeCapStyle(
                  s,
                  isWindowStart && isWindowEnd,
                  isWindowStart,
                  isWindowEnd,
                  cell.col
                );
                rangeBarComponent = (
                  <View
                    pointerEvents="none"
                    style={[s.rangeBar, s.rangeBarFertile, capStyle]}
                  />
                );
              }

              return (
                <View
                  key={cell.dateString}
                  style={s.gridCell}
                  pointerEvents="none"
                >
                  {rangeBarComponent}
                  <View
                    style={[
                      s.cellInner,
                      isSelected && s.cellSelected,
                      isOvulation && s.cellOvulation,
                    ]}
                  >
                    <Text
                      style={[
                        s.dayNumber,
                        !cell.isCurrentMonth && s.dayNumberOtherMonth,
                        isToday && cell.isCurrentMonth && s.dayNumberToday,
                        isInPeriod && s.dayNumberPeriod,
                        isInDraft && s.dayNumberDraft,
                        (isFertilityDate || isOvulation) && s.dayNumberFertile,
                        isFuture && !isInPeriod && s.dayNumberFuture,
                      ]}
                    >
                      {cell.dayNumber}
                    </Text>
                    {(isInPeriod || isInDraft) && (
                      <Text style={s.dayDrop}>🩸</Text>
                    )}
                    {isOvulation && <Text style={s.dayDrop}>🥚</Text>}
                    {isFertilityDate && <Text style={s.dayDrop}>🌸</Text>}
                    {!isInPeriod &&
                      !isInDraft &&
                      !isOvulation &&
                      !isFertilityDate &&
                      isToday && <View style={s.todayDot} />}
                  </View>
                </View>
              );
            })}
          </View>
        ))}
      </View>
    </View>
  );
}
