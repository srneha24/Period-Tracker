import { type DateTimePickerChangeEvent } from '@react-native-community/datetimepicker';
import { SQLiteProvider, useSQLiteContext } from 'expo-sqlite';
import { StatusBar } from 'expo-status-bar';
import React, {
  Suspense,
  useCallback,
  useEffect,
  useMemo,
  useState,
} from 'react';
import {
  Alert,
  Keyboard,
  Platform,
  ScrollView,
  Text,
  ToastAndroid,
  TouchableOpacity,
  useColorScheme,
  View,
} from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { CalendarTab } from './src/components/CalendarTab';
import { HistoryTab } from './src/components/HistoryTab';
import { OverviewTab } from './src/components/OverviewTab';
import {
  ConfirmRangeModal,
  ConfirmStartModal,
  EditPeriodModal,
} from './src/components/PeriodModals';
import { PersonalisationTab } from './src/components/PersonalisationTab';
import {
  deletePeriodRecord,
  getAllPeriods,
  getAppSettings,
  insertPeriodRange,
  insertPeriodStart,
  migrateDb,
  saveAppSetting,
  updatePeriodRecord,
} from './src/db/database';
import { makeStyles } from './src/styles/makeStyles';
import {
  type Period,
  type RangeConfirmation,
  type RangeDraft,
  type Tab,
  type ThemePreference,
} from './src/types';
import {
  calculateCycleStats,
  calculatePredictions,
  getTodayStatusEmoji,
} from './src/utils/cycleCalculations';
import { daysBetween, formatDate, getToday } from './src/utils/dateUtils';

function TrackerContent() {
  const db = useSQLiteContext();
  const today = getToday();

  const [periods, setPeriods] = useState<Period[]>([]);
  const [tab, setTab] = useState<Tab>('overview');
  const [editingRecord, setEditingRecord] = useState<Period | null>(null);
  const [editStart, setEditStart] = useState(today);
  const [editEnd, setEditEnd] = useState('');
  const [picker, setPicker] = useState<'start' | 'end' | null>(null);
  const [filter, setFilter] = useState('All');
  const [calendarMonth, setCalendarMonth] = useState(
    () => new Date(new Date().getFullYear(), new Date().getMonth(), 1)
  );
  const [confirmDate, setConfirmDate] = useState<string | null>(null);
  const [rangeConfirmation, setRangeConfirmation] =
    useState<RangeConfirmation | null>(null);
  const [rangeDraft, setRangeDraft] = useState<RangeDraft | null>(null);
  const [scrollEnabled, setScrollEnabled] = useState(true);
  const [themePreference, setThemePreference] =
    useState<ThemePreference>('system');
  const [displayName, setDisplayName] = useState('');
  const [nameDraft, setNameDraft] = useState('');

  const systemColorScheme = useColorScheme();
  const isDark =
    themePreference === 'dark' ||
    (themePreference === 'system' && systemColorScheme === 'dark');
  const s = useMemo(() => makeStyles(isDark), [isDark]);

  const refresh = useCallback(() => {
    try {
      setPeriods(getAllPeriods(db));
    } catch (e) {
      console.error('Failed to load periods:', e);
    }
  }, [db]);

  useEffect(() => {
    try {
      const settings = getAppSettings(db);
      setThemePreference(settings.theme);
      setDisplayName(settings.name);
      setNameDraft(settings.name);
      refresh();
    } catch (e) {
      console.error('Failed to load personalisation:', e);
    }
  }, [db, refresh]);

  const stats = useMemo(() => calculateCycleStats(periods), [periods]);
  const predictions = useMemo(
    () => calculatePredictions(periods, today),
    [periods, today]
  );
  const todayEmoji = useMemo(
    () =>
      getTodayStatusEmoji(
        periods,
        predictions,
        stats.recentPeriodAverage,
        today
      ),
    [periods, predictions, stats.recentPeriodAverage, today]
  );

  const shown = useMemo(
    () =>
      filter === 'All'
        ? periods
        : filter === 'Recent'
          ? periods.slice(0, 5)
          : periods.filter(p => p.start_date.startsWith(filter)),
    [periods, filter]
  );
  const years = useMemo(
    () => [
      'All',
      'Recent',
      ...Array.from(new Set(periods.map(p => p.start_date.slice(0, 4)))),
    ],
    [periods]
  );

  const onDateValueChange = (
    _event: DateTimePickerChangeEvent,
    selectedDate: Date
  ) => {
    const dateStr = formatDate(selectedDate);
    if (picker === 'start') {
      setEditStart(dateStr);
      if (editEnd && dateStr > editEnd) {
        setEditEnd('');
      }
    } else if (picker === 'end') {
      setEditEnd(dateStr);
    }
    if (Platform.OS === 'android') {
      setPicker(null);
    }
  };

  const chooseTheme = (value: ThemePreference) => {
    saveAppSetting(db, 'theme', value);
    setThemePreference(value);
  };

  const saveName = () => {
    const value = nameDraft.trim();
    saveAppSetting(db, 'name', value);
    setDisplayName(value);
    setNameDraft(value);
    Keyboard.dismiss();
    if (Platform.OS === 'android') {
      ToastAndroid.show('Name saved', ToastAndroid.SHORT);
    }
  };

  const edit = (p: Period) => {
    setEditingRecord(p);
    setEditStart(p.start_date);
    setEditEnd(p.end_date || '');
    setPicker(null);
  };

  const closeEditModal = () => {
    setEditingRecord(null);
    setPicker(null);
  };

  const saveEditModal = () => {
    if (!editingRecord) return;
    if (editStart > today) {
      Alert.alert(
        'Check your dates',
        'A period start date cannot be in the future.'
      );
      return;
    }
    if (editEnd && editEnd < editStart) {
      Alert.alert(
        'Check your dates',
        'The end date must be on or after the start date.'
      );
      return;
    }
    if (editEnd && editEnd > today) {
      Alert.alert(
        'Check your dates',
        'A period end date cannot be in the future.'
      );
      return;
    }

    const hasOverlap = periods.some(p => {
      if (p.id === editingRecord.id) return false;
      const otherStart = p.start_date;
      const otherEnd = p.end_date ?? today;
      const thisStart = editStart;
      const thisEnd = editEnd || today;
      return thisStart <= otherEnd && otherStart <= thisEnd;
    });

    if (hasOverlap) {
      Alert.alert(
        'Conflicting dates',
        'This period overlaps with another period in your records.'
      );
      return;
    }

    const total = editEnd ? daysBetween(editStart, editEnd) + 1 : null;
    updatePeriodRecord(
      db,
      editingRecord.id,
      editStart,
      editEnd || null,
      total
    );
    setEditingRecord(null);
    setPicker(null);
    refresh();
  };

  const remove = (id: number) => {
    Alert.alert(
      'Delete this record?',
      'This period will be removed from your history.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: () => {
            deletePeriodRecord(db, id);
            refresh();
          },
        },
      ]
    );
  };

  const pickCalendarDate = useCallback(
    (date: string) => {
      if (date > today) {
        return Alert.alert(
          'Check your dates',
          'A period start date cannot be in the future.'
        );
      }
      if (
        periods.some(
          p => date >= p.start_date && date <= (p.end_date ?? p.start_date)
        )
      ) {
        return;
      }
      setConfirmDate(date);
    },
    [periods, today]
  );

  const confirmCycleStart = () => {
    if (!confirmDate) return;
    insertPeriodStart(db, confirmDate);
    setConfirmDate(null);
    refresh();
  };

  const saveCalendarRange = useCallback(
    (periodId: number | undefined, startDate: string, endDate: string) => {
      if (endDate < startDate) return;
      const total = daysBetween(startDate, endDate) + 1;
      if (periodId != null) {
        updatePeriodRecord(db, periodId, startDate, endDate, total);
      } else {
        insertPeriodRange(db, startDate, endDate, total);
      }
      setRangeConfirmation(null);
      setRangeDraft(null);
      refresh();
    },
    [db, refresh]
  );

  const requestRangeSave = useCallback(
    (periodId: number | undefined, startDate: string, endDate: string) => {
      setRangeConfirmation({ periodId, start: startDate, end: endDate });
    },
    []
  );

  const cancelRangeConfirmation = () => {
    setRangeConfirmation(null);
    setRangeDraft(null);
  };

  return (
    <SafeAreaView style={s.safe} edges={['top', 'bottom']}>
      <StatusBar style={isDark ? 'light' : 'dark'} />
      <View style={s.top}>
        <View>
          <Text style={s.eyebrow}>YOUR PRIVATE CYCLE JOURNAL</Text>
          <Text style={s.brand}>Period Tracker</Text>
        </View>
        <TouchableOpacity
          accessibilityRole="button"
          accessibilityLabel="Personalisation"
          style={s.personalisationButton}
          onPress={() => setTab('personalisation')}
        >
          <Text style={s.personalisationIcon}>🎨</Text>
        </TouchableOpacity>
      </View>

      <ScrollView
        scrollEnabled={scrollEnabled}
        contentContainerStyle={s.content}
        keyboardShouldPersistTaps="handled"
      >
        {tab === 'overview' && (
          <OverviewTab
            displayName={displayName}
            todayEmoji={todayEmoji}
            recentPeriodAverage={stats.recentPeriodAverage}
            recentCycleAverage={stats.recentCycleAverage}
            historicalPeriodAverage={stats.historicalPeriodAverage}
            historicalCycleAverage={stats.historicalCycleAverage}
            predictions={predictions}
            s={s}
          />
        )}
        {tab === 'calendar' && (
          <CalendarTab
            calendarMonth={calendarMonth}
            onMonthChange={setCalendarMonth}
            periods={periods}
            confirmDate={confirmDate}
            rangeDraft={rangeDraft}
            onRangeDraftChange={setRangeDraft}
            s={s}
            isDark={isDark}
            onPickDate={pickCalendarDate}
            onRangeEnd={requestRangeSave}
            setScrollEnabled={setScrollEnabled}
          />
        )}
        {tab === 'history' && (
          <HistoryTab
            years={years}
            filter={filter}
            onFilterChange={setFilter}
            shown={shown}
            nextPeriodById={stats.nextPeriodById}
            s={s}
            onEdit={edit}
            onDelete={remove}
          />
        )}
        {tab === 'personalisation' && (
          <PersonalisationTab
            nameDraft={nameDraft}
            onNameDraftChange={setNameDraft}
            onSaveName={saveName}
            themePreference={themePreference}
            onChooseTheme={chooseTheme}
            isDark={isDark}
            s={s}
          />
        )}
      </ScrollView>

      <ConfirmStartModal
        confirmDate={confirmDate}
        onCancel={() => setConfirmDate(null)}
        onConfirm={confirmCycleStart}
        s={s}
      />
      <ConfirmRangeModal
        rangeConfirmation={rangeConfirmation}
        onCancel={cancelRangeConfirmation}
        onSave={saveCalendarRange}
        s={s}
      />
      <EditPeriodModal
        editingRecord={editingRecord}
        editStart={editStart}
        editEnd={editEnd}
        picker={picker}
        isDark={isDark}
        onSetPicker={setPicker}
        onClearEnd={() => setEditEnd('')}
        onDateValueChange={onDateValueChange}
        onClose={closeEditModal}
        onSave={saveEditModal}
        s={s}
      />

      <View style={s.nav}>
        {(['overview', 'calendar', 'history'] as const).map((t, i) => (
          <TouchableOpacity
            key={t}
            style={s.navItem}
            onPress={() => setTab(t)}
          >
            <Text style={[s.navIcon, tab === t && s.active]}>
              {['⌂', '▦', '▤'][i]}
            </Text>
            <Text style={[s.navText, tab === t && s.active]}>
              {t[0].toUpperCase() + t.slice(1)}
            </Text>
          </TouchableOpacity>
        ))}
      </View>
    </SafeAreaView>
  );
}

export default function App() {
  return (
    <SafeAreaProvider>
      <Suspense fallback={null}>
        <SQLiteProvider
          databaseName="period-tracker.db"
          onInit={migrateDb}
          useSuspense
        >
          <TrackerContent />
        </SQLiteProvider>
      </Suspense>
    </SafeAreaProvider>
  );
}
