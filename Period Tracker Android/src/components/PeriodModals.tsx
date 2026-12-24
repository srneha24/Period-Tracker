import DateTimePicker, {
  type DateTimePickerChangeEvent,
} from '@react-native-community/datetimepicker';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Modal,
  PanResponder,
  Platform,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { type AppStyles } from '../styles/makeStyles';
import {
  type Period,
  type PeriodDayDraft,
  type RangeConfirmation,
} from '../types';
import { daysBetween, parseDate, prettyDate } from '../utils/dateUtils';

type ConfirmStartModalProps = {
  confirmDate: string | null;
  onCancel: () => void;
  onConfirm: () => void;
  s: AppStyles;
};

/**
 * Confirmation modal for logging a new period start date.
 */
export function ConfirmStartModal({
  confirmDate,
  onCancel,
  onConfirm,
  s,
}: ConfirmStartModalProps) {
  return (
    <Modal
      visible={confirmDate !== null}
      transparent
      animationType="fade"
      onRequestClose={onCancel}
    >
      <View style={s.modalBackdrop}>
        <View style={s.confirmModal}>
          <Text style={s.confirmTitle}>First day of cycle?</Text>
          <Text style={s.confirmDate}>
            {confirmDate ? prettyDate(confirmDate) : ''}
          </Text>
          <Text style={s.confirmHelp}>
            Save this date as the start of a new period?
          </Text>
          <View style={s.confirmActions}>
            <TouchableOpacity
              accessibilityRole="button"
              style={s.modalCancel}
              onPress={onCancel}
            >
              <Text style={s.modalCancelText}>Cancel</Text>
            </TouchableOpacity>
            <TouchableOpacity
              accessibilityRole="button"
              style={s.modalConfirm}
              onPress={onConfirm}
            >
              <Text style={s.modalConfirmText}>Confirm</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
}

type ConfirmRangeModalProps = {
  rangeConfirmation: RangeConfirmation | null;
  onCancel: () => void;
  onSave: (periodId: number | undefined, start: string, end: string) => void;
  s: AppStyles;
};

/**
 * Confirmation modal for saving a dragged period date range.
 */
export function ConfirmRangeModal({
  rangeConfirmation,
  onCancel,
  onSave,
  s,
}: ConfirmRangeModalProps) {
  return (
    <Modal
      visible={rangeConfirmation !== null}
      transparent
      animationType="fade"
      onRequestClose={onCancel}
    >
      <View style={s.modalBackdrop}>
        <View style={s.confirmModal}>
          <Text style={s.confirmTitle}>Save period record?</Text>
          <Text style={s.confirmHelp}>
            Start date:{' '}
            <Text style={s.confirmDate}>
              {rangeConfirmation ? prettyDate(rangeConfirmation.start) : ''}
            </Text>
          </Text>
          <Text style={s.confirmHelp}>
            End date:{' '}
            <Text style={s.confirmDate}>
              {rangeConfirmation ? prettyDate(rangeConfirmation.end) : ''}
            </Text>
          </Text>
          {rangeConfirmation && (
            <Text style={s.confirmHelp}>
              Duration:{' '}
              <Text style={s.confirmDate}>
                {daysBetween(rangeConfirmation.start, rangeConfirmation.end) +
                  1}{' '}
                days
              </Text>
            </Text>
          )}
          <View style={s.confirmActions}>
            <TouchableOpacity
              accessibilityRole="button"
              style={s.modalCancel}
              onPress={onCancel}
            >
              <Text style={s.modalCancelText}>Cancel</Text>
            </TouchableOpacity>
            <TouchableOpacity
              accessibilityRole="button"
              style={s.modalConfirm}
              onPress={() =>
                rangeConfirmation &&
                onSave(
                  rangeConfirmation.periodId,
                  rangeConfirmation.start,
                  rangeConfirmation.end
                )
              }
            >
              <Text style={s.modalConfirmText}>Save record</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
}

type EditPeriodModalProps = {
  editingRecord: Period | null;
  editStart: string;
  editEnd: string;
  picker: 'start' | 'end' | null;
  isDark: boolean;
  onSetPicker: (picker: 'start' | 'end' | null) => void;
  onClearEnd: () => void;
  onDateValueChange: (
    event: DateTimePickerChangeEvent,
    selectedDate: Date
  ) => void;
  onClose: () => void;
  onSave: () => void;
  s: AppStyles;
};

/**
 * Modal for editing an existing period's start and optional end date.
 */
export function EditPeriodModal({
  editingRecord,
  editStart,
  editEnd,
  picker,
  isDark,
  onSetPicker,
  onClearEnd,
  onDateValueChange,
  onClose,
  onSave,
  s,
}: EditPeriodModalProps) {
  return (
    <Modal
      visible={editingRecord !== null}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <View style={s.modalBackdrop}>
        <View style={s.confirmModal}>
          <Text style={s.confirmTitle}>Edit period</Text>
          <Text style={s.confirmHelp}>
            Update the start or end date for this record.
          </Text>

          <Text style={s.label}>START DATE</Text>
          <TouchableOpacity
            accessibilityRole="button"
            accessibilityLabel={`Start date: ${prettyDate(editStart)}`}
            style={s.dateButton}
            onPress={() => onSetPicker('start')}
          >
            <Text style={s.dateText}>📅  {prettyDate(editStart)}</Text>
            <Text style={s.dateHint}>Change</Text>
          </TouchableOpacity>

          <Text style={s.label}>
            END DATE <Text style={s.optional}>· OPTIONAL</Text>
          </Text>
          <TouchableOpacity
            accessibilityRole="button"
            accessibilityLabel={
              editEnd ? `End date: ${prettyDate(editEnd)}` : 'Choose an end date'
            }
            style={s.dateButton}
            onPress={() => onSetPicker('end')}
          >
            <Text style={[s.dateText, !editEnd && s.datePlaceholder]}>
              {editEnd ? `📅  ${prettyDate(editEnd)}` : 'Choose an end date'}
            </Text>
            {editEnd ? (
              <TouchableOpacity
                accessibilityRole="button"
                accessibilityLabel="Clear end date"
                onPress={onClearEnd}
              >
                <Text style={s.clearDate}>Clear</Text>
              </TouchableOpacity>
            ) : (
              <Text style={s.dateHint}>Optional</Text>
            )}
          </TouchableOpacity>

          {picker && (
            <DateTimePicker
              value={
                picker === 'start'
                  ? parseDate(editStart)
                  : editEnd
                    ? parseDate(editEnd)
                    : parseDate(editStart)
              }
              mode="date"
              display={Platform.OS === 'ios' ? 'spinner' : 'default'}
              maximumDate={new Date()}
              minimumDate={picker === 'end' ? parseDate(editStart) : undefined}
              themeVariant={isDark ? 'dark' : 'light'}
              onValueChange={onDateValueChange}
              onDismiss={() => Platform.OS === 'android' && onSetPicker(null)}
            />
          )}
          {picker && Platform.OS === 'ios' && (
            <TouchableOpacity
              accessibilityRole="button"
              style={s.pickerDone}
              onPress={() => onSetPicker(null)}
            >
              <Text style={s.pickerDoneText}>Done</Text>
            </TouchableOpacity>
          )}

          <View style={s.editDurationRow}>
            <Text style={s.editDurationLabel}>Duration</Text>
            <Text style={s.editDurationValue}>
              {editEnd
                ? `${daysBetween(editStart, editEnd) + 1} days`
                : 'Ongoing'}
            </Text>
          </View>

          <View style={s.confirmActions}>
            <TouchableOpacity
              accessibilityRole="button"
              style={s.modalCancel}
              onPress={onClose}
            >
              <Text style={s.modalCancelText}>Cancel</Text>
            </TouchableOpacity>
            <TouchableOpacity
              accessibilityRole="button"
              style={s.modalConfirm}
              onPress={onSave}
            >
              <Text style={s.modalConfirmText}>Save changes</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
}

type PeriodDayModalProps = {
  dayDraft: PeriodDayDraft | null;
  isDark: boolean;
  onClose: () => void;
  onSave: (flow: number | null, note: string | null) => void;
  s: AppStyles;
};

const FLOW_STEPS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10] as const;
const THUMB_SIZE = 34;

type FlowSliderProps = {
  value: number | null;
  onChange: (value: number) => void;
  s: AppStyles;
};

/**
 * Interactive 1-10 flow intensity slider with a blood emoji pointer.
 */
function FlowSlider({ value, onChange, s }: FlowSliderProps) {
  const [trackWidth, setTrackWidth] = useState(0);
  const trackWidthRef = useRef(0);
  trackWidthRef.current = trackWidth;
  const trackOriginXRef = useRef(0);
  const onChangeRef = useRef(onChange);
  onChangeRef.current = onChange;

  const valueFromX = (x: number): number => {
    const width = trackWidthRef.current;
    if (width <= 0) return 1;
    const clamped = Math.max(0, Math.min(width, x));
    return Math.round((clamped / width) * 9) + 1;
  };

  const panResponder = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => true,
        onMoveShouldSetPanResponder: () => true,
        onPanResponderTerminationRequest: () => false,
        onPanResponderGrant: evt => {
          const innerX = evt.nativeEvent.locationX - THUMB_SIZE / 2;
          trackOriginXRef.current = evt.nativeEvent.pageX - innerX;
          onChangeRef.current(valueFromX(innerX));
        },
        onPanResponderMove: evt => {
          const innerX = evt.nativeEvent.pageX - trackOriginXRef.current;
          onChangeRef.current(valueFromX(innerX));
        },
      }),
    []
  );

  const ratio = value !== null ? (value - 1) / 9 : 0;
  const fillWidth = value !== null ? ratio * trackWidth : 0;
  const thumbLeft = ratio * trackWidth - THUMB_SIZE / 2;

  return (
    <View
      style={s.flowSliderContainer}
      accessible
      accessibilityRole="adjustable"
      accessibilityLabel={`Flow intensity ${value ?? 'not set'} out of 10`}
      {...panResponder.panHandlers}
    >
      <View
        style={s.flowTrack}
        pointerEvents="none"
        onLayout={e => setTrackWidth(e.nativeEvent.layout.width)}
      >
        <View style={[s.flowTrackFill, { width: fillWidth }]} />
        <View style={s.flowTicksRow}>
          {FLOW_STEPS.map(step => (
            <View
              key={step}
              style={[
                s.flowTick,
                value !== null && step <= value && s.flowTickActive,
              ]}
            />
          ))}
        </View>
        {trackWidth > 0 && (
          <View
            style={[
              s.flowThumb,
              value === null && s.flowThumbUnset,
              { left: thumbLeft },
            ]}
          >
            <Text style={s.flowThumbEmoji}>🩸</Text>
          </View>
        )}
      </View>
    </View>
  );
}

/**
 * Modal for logging flow intensity (1-10) and notes for a single period date.
 */
export function PeriodDayModal({
  dayDraft,
  isDark,
  onClose,
  onSave,
  s,
}: PeriodDayModalProps) {
  const [flow, setFlow] = useState<number | null>(null);
  const [note, setNote] = useState('');

  useEffect(() => {
    if (dayDraft) {
      setFlow(dayDraft.flow);
      setNote(dayDraft.note ?? '');
    }
  }, [dayDraft]);

  const handleSave = () => {
    const trimmed = note.trim();
    onSave(flow, trimmed.length > 0 ? trimmed : null);
  };

  return (
    <Modal
      visible={dayDraft !== null}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <View style={s.modalBackdrop}>
        <View style={s.confirmModal}>
          <Text style={s.confirmTitle}>
            {dayDraft ? prettyDate(dayDraft.date) : ''}
          </Text>
          <Text style={s.confirmHelp}>
            {dayDraft ? `Day ${dayDraft.dayNumber} of period` : ''}
          </Text>

          <View style={s.flowHeaderRow}>
            <Text style={s.label}>FLOW INTENSITY (1–10)</Text>
            <View style={s.flowHeaderActions}>
              <Text style={s.flowValueBadge}>
                {flow !== null ? `${flow} / 10` : 'Not set'}
              </Text>
              {flow !== null && (
                <TouchableOpacity
                  accessibilityRole="button"
                  onPress={() => setFlow(null)}
                >
                  <Text style={s.clearDate}>Clear</Text>
                </TouchableOpacity>
              )}
            </View>
          </View>
          <FlowSlider value={flow} onChange={setFlow} s={s} />
          <View style={s.flowScaleLabels}>
            <Text style={s.flowScaleText}>1 · Very light</Text>
            <Text style={s.flowScaleText}>5 · Medium</Text>
            <Text style={s.flowScaleText}>10 · Very heavy</Text>
          </View>

          <Text style={s.label}>
            NOTES <Text style={s.optional}>· OPTIONAL</Text>
          </Text>
          <TextInput
            style={s.dayNoteInput}
            value={note}
            onChangeText={setNote}
            placeholder="Symptoms, mood, or reminders..."
            placeholderTextColor={isDark ? '#8a7672' : '#b4a8a6'}
            multiline
            numberOfLines={3}
            textAlignVertical="top"
          />

          <View style={s.confirmActions}>
            <TouchableOpacity
              accessibilityRole="button"
              style={s.modalCancel}
              onPress={onClose}
            >
              <Text style={s.modalCancelText}>Cancel</Text>
            </TouchableOpacity>
            <TouchableOpacity
              accessibilityRole="button"
              style={s.modalConfirm}
              onPress={handleSave}
            >
              <Text style={s.modalConfirmText}>Save</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
}
