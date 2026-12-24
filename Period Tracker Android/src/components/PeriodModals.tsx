import DateTimePicker, {
  type DateTimePickerChangeEvent,
} from '@react-native-community/datetimepicker';
import React from 'react';
import { Modal, Platform, Text, TouchableOpacity, View } from 'react-native';
import { type AppStyles } from '../styles/makeStyles';
import { type Period, type RangeConfirmation } from '../types';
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
