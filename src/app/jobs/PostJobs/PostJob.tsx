import { useNavigation } from '@react-navigation/native';
import {
    ArrowLeft,
    Calendar,
    Check,
    ChevronDown,
    ClipboardPaste,
    Folder,
    MapPin,
    Minus,
    Plus,
    X,
} from 'lucide-react-native';
import { useEffect, useMemo, useState } from 'react';
import {
    ActivityIndicator,
    Alert,
    KeyboardAvoidingView,
    Modal,
    Platform,
    Pressable,
    SafeAreaView,
    ScrollView,
    StatusBar,
    StyleSheet,
    Switch,
    Text,
    TextInput,
    TouchableOpacity,
    View,
} from 'react-native';
import { CreateJobPayload, jobsService } from '../../api/jobService';
import { CategoryOption } from '../../db/categoryCache';
import { useJobCategories } from '../../hooks/useJobCategories'; // for getting the categories from local database....

// Optional clipboard support if @react-native-clipboard/clipboard is installed
let ClipboardModule: { getString?: () => Promise<string> } | null = null;
try {
  // eslint-disable-next-line @typescript-eslint/no-var-requires
  ClipboardModule = require('@react-native-clipboard/clipboard')?.default ?? null;
} catch {
  ClipboardModule = null;
}

const UK_CITIES: string[] = [
  'London',
  'Birmingham',
  'Manchester',
  'Leeds',
  'Glasgow',
  'Edinburgh',
  'Liverpool',
  'Bristol',
  'Sheffield',
  'Nottingham',
  'Leicester',
  'Coventry',
  'Bradford',
  'Cardiff',
  'Belfast',
  'Newcastle upon Tyne',
  'Southampton',
  'Reading',
  'Milton Keynes',
  'Aberdeen',
];

const WEEKDAY_LABELS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

type PayUnit = 'year' | 'hour';

const SALARY_CONFIG: Record<
  PayUnit,
  { min: number; max: number; step: number; defaultLow: number; defaultHigh: number }
> = {
  year: {
    min: 18000,
    max: 120000,
    step: 1000,
    defaultLow: 42000,
    defaultHigh: 52000,
  },
  hour: {
    min: 10,
    max: 60,
    step: 1,
    defaultLow: 14,
    defaultHigh: 20,
  },
};

function getDefaultDeadlineDate(daysFromNow = 3): Date {
  const date = new Date();
  date.setDate(date.getDate() + daysFromNow);
  date.setHours(23, 59, 59, 0);
  return date;
}

function startOfDay(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

function isSameDay(a: Date, b: Date): boolean {
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  );
}

function formatMonthYear(date: Date): string {
  return date.toLocaleDateString('en-GB', {
    month: 'long',
    year: 'numeric',
  });
}

function getCalendarCells(monthAnchor: Date): (Date | null)[] {
  const year = monthAnchor.getFullYear();
  const month = monthAnchor.getMonth();

  const firstDayOfMonth = new Date(year, month, 1);
  const daysInMonth = new Date(year, month + 1, 0).getDate();

  // Monday = 0 ... Sunday = 6 
  const leadingBlanks = (firstDayOfMonth.getDay() + 6) % 7;
  const cells: (Date | null)[] = [];

  for (let i = 0; i < leadingBlanks; i += 1) {
    cells.push(null);
  }
  for (let day = 1; day <= daysInMonth; day += 1) {
    cells.push(new Date(year, month, day));
  }
  while (cells.length % 7 !== 0) {
    cells.push(null);
  }

  return cells;
}

function formatCurrency(amount: number): string {
  return `£${amount.toLocaleString('en-GB')}`;
}

function formatSalaryPayload(low: number, high: number, unit: PayUnit): string {
  return `${formatCurrency(low)} - ${formatCurrency(high)}/${unit}`;
}

function formatSalaryDisplay(low: number, high: number, unit: PayUnit): string {
  return `${formatCurrency(low)} – ${formatCurrency(high)} / ${unit}`;
}

function formatDateReadable(date: Date): string {
  return date.toLocaleDateString('en-GB', {
    weekday: 'short',
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

function toEndOfDayISO(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}T23:59:59.000Z`;
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function textToHtmlDescription(rawText: string): string {
  const blocks = rawText
    .split(/\n\s*\n/)
    .map((block) => block.trim())
    .filter(Boolean);

  if (blocks.length === 0) return '';

  return blocks
    .map((block) => {
      const colonIndex = block.indexOf(':');
      if (colonIndex > 0 && colonIndex < 70) {
        const heading = block.slice(0, colonIndex + 1).trim();
        const body = block.slice(colonIndex + 1).trim().replace(/\n/g, ' ');
        return `<p><strong>${escapeHtml(heading)}</strong>${
          body ? `<br>${escapeHtml(body)}` : ''
        }</p>`;
      }
      return `<p>${escapeHtml(block).replace(/\n/g, '<br>')}</p>`;
    })
    .join('');
}

function htmlToPlainEditorText(html: string): string {
  return html
    .replace(/<\/p>\s*<p>/gi, '\n\n')
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/?strong>/gi, '')
    .replace(/<\/?p>/gi, '')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .trim();
}


export default function PostJobScreen() {
  const navigation = useNavigation<any>();

  const {
    dropdownOptions: categories,
    loading: loadingCategories,
    syncCategories,
  } = useJobCategories();

  const [step, setStep] = useState<1 | 2>(1);
  const [submitting, setSubmitting] = useState(false);

  // Step 1 state
  const [title, setTitle] = useState('');
  const [companyName, setCompanyName] = useState('');
  const [categoryId, setCategoryId] = useState<string>('');
  const [ukCity, setUkCity] = useState<string>('London');

  const [payUnit, setPayUnit] = useState<PayUnit>('year');
  const [minSalary, setMinSalary] = useState<number>(SALARY_CONFIG.year.defaultLow);
  const [maxSalary, setMaxSalary] = useState<number>(SALARY_CONFIG.year.defaultHigh);
  const [trackWidth, setTrackWidth] = useState<number>(280);

  const [deadlineDate, setDeadlineDate] = useState<Date>(() => getDefaultDeadlineDate(3));
  const [showDateModal, setShowDateModal] = useState(false);
  const [tempDate, setTempDate] = useState<Date>(() => getDefaultDeadlineDate(3));
  const [calendarMonth, setCalendarMonth] = useState<Date>(() => {
    const initial = getDefaultDeadlineDate(3);
    return new Date(initial.getFullYear(), initial.getMonth(), 1);
  });

  const [isStudentFriendly, setIsStudentFriendly] = useState<boolean>(true);
  const [noExperienceRequired, setNoExperienceRequired] = useState<boolean>(false);

  // Dropdown modal states
  const [showCategoryModal, setShowCategoryModal] = useState(false);
  const [showCityModal, setShowCityModal] = useState(false);
  const [citySearch, setCitySearch] = useState('');

  // Step 2 full-screen description editor state
  const [descriptionText, setDescriptionText] = useState<string>("");

  useEffect(() => {
    if (categories.length > 0 && !categories.some((c) => c.id === categoryId)) {
      setCategoryId(categories[0].id);
    }
  }, [categories, categoryId]);

  const selectedCategory: CategoryOption = useMemo(
    () =>
      categories.find((c) => c.id === categoryId) ||
      categories[0] || {
        id: '',
        label: loadingCategories ? 'Loading categories...' : 'Select Category',
        slug: '',
      },
    [categories, categoryId, loadingCategories]
  );

  const filteredCities = useMemo(() => {
    const q = citySearch.trim().toLowerCase();
    if (!q) return UK_CITIES;
    return UK_CITIES.filter((city) => city.toLowerCase().includes(q));
  }, [citySearch]);

  const sectionCount = useMemo(() => {
    return descriptionText
      .split(/\n\s*\n/)
      .map((s) => s.trim())
      .filter(Boolean).length;
  }, [descriptionText]);

  const todayStart = useMemo(() => startOfDay(new Date()), []);
  const currentMonthStart = useMemo(
    () => new Date(todayStart.getFullYear(), todayStart.getMonth(), 1),
    [todayStart]
  );
  const isPrevMonthDisabled =
    calendarMonth.getFullYear() === currentMonthStart.getFullYear() &&
    calendarMonth.getMonth() === currentMonthStart.getMonth();
  const calendarCells = useMemo(() => getCalendarCells(calendarMonth), [calendarMonth]);

  const handleUnitChange = (nextUnit: PayUnit) => {
    if (nextUnit === payUnit) return;
    setPayUnit(nextUnit);
    setMinSalary(SALARY_CONFIG[nextUnit].defaultLow);
    setMaxSalary(SALARY_CONFIG[nextUnit].defaultHigh);
  };

  const adjustSalary = (which: 'min' | 'max', direction: -1 | 1) => {
    const cfg = SALARY_CONFIG[payUnit];
    if (which === 'min') {
      const nextMin = Math.max(
        cfg.min,
        Math.min(maxSalary - cfg.step, minSalary + direction * cfg.step)
      );
      setMinSalary(nextMin);
    } else {
      const nextMax = Math.min(
        cfg.max,
        Math.max(minSalary + cfg.step, maxSalary + direction * cfg.step)
      );
      setMaxSalary(nextMax);
    }
  };

  const updateSalaryFromTouch = (which: 'min' | 'max', locationX: number) => {
    if (trackWidth <= 0) return;
    const cfg = SALARY_CONFIG[payUnit];
    const ratio = Math.max(0, Math.min(1, locationX / trackWidth));
    const rawValue = cfg.min + ratio * (cfg.max - cfg.min);
    const snapped = Math.round(rawValue / cfg.step) * cfg.step;

    if (which === 'min') {
      setMinSalary(Math.max(cfg.min, Math.min(maxSalary - cfg.step, snapped)));
    } else {
      setMaxSalary(Math.min(cfg.max, Math.max(minSalary + cfg.step, snapped)));
    }
  };

  const handleNextStep = () => {
    if (!title.trim()) {
      Alert.alert('Missing Job Title', 'Please enter a job title to continue.');
      return;
    }
    if (!companyName.trim()) {
      Alert.alert('Missing Company Name', 'Please enter a company or business name.');
      return;
    }
    if (!categoryId) {
      Alert.alert('Missing Category', 'Please select a job category to continue.');
      return;
    }
    if (!ukCity.trim()) {
      Alert.alert('Select UK City', 'Please choose a UK city from the dropdown.');
      return;
    }
    setStep(2);
  };

  const handlePasteFromClipboard = async () => {
    try {
      if (ClipboardModule?.getString) {
        const copied = await ClipboardModule.getString();
        if (copied && copied.trim()) {
          setDescriptionText((prev) =>
            prev.trim() ? `${prev.trim()}\n\n${copied.trim()}` : copied.trim()
          );
          return;
        }
      }
      Alert.alert(
        'Paste Directly',
        'Tap inside the editor area and hold or tap Paste on your keyboard to paste copied text.'
      );
    } catch {
      Alert.alert(
        'Paste Directly',
        'Tap inside the editor area and use your device Paste option.'
      );
    }
  };

  const handleFormatBoldHeaders = () => {
    if (!descriptionText.trim()) return;
    const formatted = descriptionText
      .split('\n')
      .map((line) => line.trimEnd())
      .join('\n');
    setDescriptionText(formatted);
    Alert.alert(
      'Formatted for Publishing',
      'Section titles before ":" will automatically publish with bold headings.'
    );
  };

  const handlePublishJob = async () => {
    const trimmedDesc = descriptionText.trim();
    if (!trimmedDesc) {
      Alert.alert('Description Required', 'Please write or paste a job description.');
      return;
    }
    if (!categoryId) {
      Alert.alert('Missing Category', 'Please select a category on Step 1 before publishing.');
      return;
    }

    const safeDeadline =
      startOfDay(deadlineDate) < todayStart ? getDefaultDeadlineDate(3) : deadlineDate;

    const payload: CreateJobPayload = {
      title: title.trim(),
      companyName: companyName.trim(),
      category: categoryId,
      feedType: 'standard',
      description: textToHtmlDescription(trimmedDesc),
      ukCity,
      isStudentFriendly,
      noExperienceRequired,
      salaryRange: formatSalaryPayload(minSalary, maxSalary, payUnit),
      deadline: toEndOfDayISO(safeDeadline),
    };

    try {
      setSubmitting(true);
      await jobsService.createJob(payload);
      Alert.alert('Job Published', 'Your job listing is now live.', [
        {
          text: 'Done',
          onPress: () => navigation.goBack(),
        },
      ]);
    } catch (error: any) {
      const serverMessage =
        error?.response?.data?.message ||
        error?.response?.data?.error ||
        error?.message ||
        'Could not publish job. Please try again.';
      Alert.alert('Post Failed', String(serverMessage));
    } finally {
      setSubmitting(false);
    }
  };

  const cfg = SALARY_CONFIG[payUnit];
  const minRatio = Math.max(0, Math.min(1, (minSalary - cfg.min) / (cfg.max - cfg.min)));
  const maxRatio = Math.max(0, Math.min(1, (maxSalary - cfg.min) / (cfg.max - cfg.min)));

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar barStyle="light-content" />

      {/* Top Emerald Header */}
      <View style={styles.header}>
        <View style={styles.headerTopRow}>
          <TouchableOpacity
            onPress={() => {
              if (step === 2) {
                setStep(1);
              } else {
                navigation.goBack();
              }
            }}
            style={styles.headerIconBtn}
            activeOpacity={0.8}
          >
            <ArrowLeft size={20} color="#FFFFFF" />
          </TouchableOpacity>

          <Text style={styles.headerTitle}>Post a Job</Text>

          <TouchableOpacity
            onPress={() => navigation.goBack()}
            style={styles.headerCloseBtn}
            activeOpacity={0.8}
          >
            <X size={18} color="#D1FAE5" />
          </TouchableOpacity>
        </View>

        <View style={styles.stepPill}>
          <Text style={styles.stepPillText}>
            {step === 1
              ? 'Step 1 of 2 • Role & Details'
              : 'Step 2 of 2 • Job Description & Publish'}
          </Text>
        </View>

        <View style={styles.progressTrack}>
          <View
            style={[
              styles.progressFill,
              { width: step === 1 ? '50%' : '100%' },
            ]}
          />
        </View>
      </View>

      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        {step === 1 ? (
          <ScrollView
            style={styles.flex}
            contentContainerStyle={styles.scrollContentStep1}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
          >
            {/* Role & Business Card */}
            <View style={styles.card}>
              <Text style={styles.cardTitle}>Role &amp; Business</Text>

              <Text style={styles.fieldLabel}>Job Title</Text>
              <TextInput
                value={title}
                onChangeText={setTitle}
                placeholder="e.g. Frontend Developer"
                placeholderTextColor="#94A3B8"
                style={styles.input}
              />

              <Text style={styles.fieldLabel}>Company / Business Name</Text>
              <TextInput
                value={companyName}
                onChangeText={setCompanyName}
                placeholder="e.g. Deshi Tech Labs"
                placeholderTextColor="#94A3B8"
                style={styles.input}
              />

              <Text style={styles.fieldLabel}>Category</Text>
              <TouchableOpacity
                style={styles.dropdownField}
                onPress={() => {
                  if (categories.length === 0) {
                    syncCategories();
                  }
                  setShowCategoryModal(true);
                }}
                activeOpacity={0.8}
              >
                <View style={styles.dropdownLeft}>
                  <Folder size={18} color="#475569" />
                  <Text style={styles.dropdownValue}>{selectedCategory.label}</Text>
                </View>
                <ChevronDown size={18} color="#64748B" />
              </TouchableOpacity>

              <Text style={styles.fieldLabel}>UK City</Text>
              <TouchableOpacity
                style={styles.dropdownField}
                onPress={() => {
                  setCitySearch('');
                  setShowCityModal(true);
                }}
                activeOpacity={0.8}
              >
                <View style={styles.dropdownLeft}>
                  <MapPin size={18} color="#DC2626" />
                  <Text style={styles.dropdownValue}>{ukCity || 'Select UK City'}</Text>
                </View>
                <ChevronDown size={18} color="#64748B" />
              </TouchableOpacity>
            </View>

            {/* Salary Range Selector Card */}
            <View style={styles.card}>
              <View style={styles.salaryHeaderRow}>
                <Text style={styles.cardTitleNoMargin}>Salary Range</Text>

                <View style={styles.unitToggleGroup}>
                  <TouchableOpacity
                    style={[
                      styles.unitPill,
                      payUnit === 'year' && styles.unitPillActive,
                    ]}
                    onPress={() => handleUnitChange('year')}
                  >
                    <Text
                      style={[
                        styles.unitPillText,
                        payUnit === 'year' && styles.unitPillTextActive,
                      ]}
                    >
                      /year
                    </Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={[
                      styles.unitPill,
                      payUnit === 'hour' && styles.unitPillActive,
                    ]}
                    onPress={() => handleUnitChange('hour')}
                  >
                    <Text
                      style={[
                        styles.unitPillText,
                        payUnit === 'hour' && styles.unitPillTextActive,
                      ]}
                    >
                      /hour
                    </Text>
                  </TouchableOpacity>
                </View>
              </View>

              <Text style={styles.salaryAmountText}>
                {formatSalaryDisplay(minSalary, maxSalary, payUnit)}
              </Text>

              <View
                style={styles.sliderContainer}
                onLayout={(e) => setTrackWidth(e.nativeEvent.layout.width)}
              >
                <View style={styles.sliderRail} />
                <View
                  style={[
                    styles.sliderActiveTrack,
                    {
                      left: `${minRatio * 100}%`,
                      width: `${Math.max(4, (maxRatio - minRatio) * 100)}%`,
                    },
                  ]}
                />

                <Pressable
                  onPressIn={(e) => updateSalaryFromTouch('min', e.nativeEvent.locationX)}
                  style={[
                    styles.sliderThumb,
                    { left: Math.max(0, minRatio * Math.max(0, trackWidth - 24)) },
                  ]}
                />

                <Pressable
                  onPressIn={(e) => updateSalaryFromTouch('max', e.nativeEvent.locationX)}
                  style={[
                    styles.sliderThumb,
                    { left: Math.max(0, maxRatio * Math.max(0, trackWidth - 24)) },
                  ]}
                />
              </View>

              <View style={styles.stepAdjustRow}>
                <View style={styles.stepAdjustBox}>
                  <Text style={styles.stepAdjustLabel}>Min: {formatCurrency(minSalary)}</Text>
                  <View style={styles.stepBtns}>
                    <TouchableOpacity
                      style={styles.miniStepBtn}
                      onPress={() => adjustSalary('min', -1)}
                    >
                      <Minus size={15} color="#064E3B" />
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={styles.miniStepBtn}
                      onPress={() => adjustSalary('min', 1)}
                    >
                      <Plus size={15} color="#064E3B" />
                    </TouchableOpacity>
                  </View>
                </View>

                <View style={styles.stepAdjustBox}>
                  <Text style={styles.stepAdjustLabel}>Max: {formatCurrency(maxSalary)}</Text>
                  <View style={styles.stepBtns}>
                    <TouchableOpacity
                      style={styles.miniStepBtn}
                      onPress={() => adjustSalary('max', -1)}
                    >
                      <Minus size={15} color="#064E3B" />
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={styles.miniStepBtn}
                      onPress={() => adjustSalary('max', 1)}
                    >
                      <Plus size={15} color="#064E3B" />
                    </TouchableOpacity>
                  </View>
                </View>
              </View>
            </View>

            {/* Application Deadline Calendar Card */}
            <View style={styles.card}>
              <View style={styles.deadlineRow}>
                <View>
                  <Text style={styles.cardTitle}>Application Deadline</Text>
                  <View style={styles.deadlineDateRow}>
                    <Calendar size={17} color="#475569" />
                    <Text style={styles.deadlineDateText}>
                      {formatDateReadable(deadlineDate)}
                    </Text>
                  </View>
                </View>

                <TouchableOpacity
                  style={styles.changeDateBtn}
                  onPress={() => {
                    const baseDate =
                      startOfDay(deadlineDate) < todayStart ? todayStart : deadlineDate;
                    setTempDate(baseDate);
                    setCalendarMonth(
                      new Date(baseDate.getFullYear(), baseDate.getMonth(), 1)
                    );
                    setShowDateModal(true);
                  }}
                  activeOpacity={0.8}
                >
                  <Calendar size={15} color="#0F172A" />
                  <Text style={styles.changeDateText}>Change</Text>
                </TouchableOpacity>
              </View>
            </View>

            {/* Eligibility Switches Card */}
            <View style={styles.card}>
              <View style={styles.switchRow}>
                <View style={styles.switchTextCol}>
                  <Text style={styles.switchTitle}>Student Friendly</Text>
                  <Text style={styles.switchSubtitle}>
                    Make this visible to students looking for flexible roles
                  </Text>
                </View>
                <Switch
                  value={isStudentFriendly}
                  onValueChange={setIsStudentFriendly}
                  trackColor={{ false: '#CBD5E1', true: '#10B981' }}
                  thumbColor="#FFFFFF"
                />
              </View>

              <View style={styles.divider} />

              <View style={styles.switchRow}>
                <View style={styles.switchTextCol}>
                  <Text style={styles.switchTitle}>No Experience Required</Text>
                  <Text style={styles.switchSubtitle}>
                    Open to entry-level candidates without prior work history
                  </Text>
                </View>
                <Switch
                  value={noExperienceRequired}
                  onValueChange={setNoExperienceRequired}
                  trackColor={{ false: '#CBD5E1', true: '#10B981' }}
                  thumbColor="#FFFFFF"
                />
              </View>
            </View>
          </ScrollView>
        ) : (
          /* Step 2: Full-Screen Job Description Editor */
          <View style={styles.step2Container}>
            <View style={styles.editorToolbar}>
              <TouchableOpacity
                style={styles.pasteChipBtn}
                onPress={handlePasteFromClipboard}
                activeOpacity={0.8}
              >
                <ClipboardPaste size={16} color="#064E3B" />
                <Text style={styles.pasteChipText}>Paste from Clipboard</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.formatChipBtn}
                onPress={handleFormatBoldHeaders}
                activeOpacity={0.8}
              >
                <Text style={styles.formatChipText}>Aa Format / Bold</Text>
              </TouchableOpacity>
            </View>

            <View style={styles.editorCard}>
              <TextInput
                value={descriptionText}
                onChangeText={setDescriptionText}
                multiline
                textAlignVertical="top"
                placeholder="Type or paste the full job description here..."
                placeholderTextColor="#94A3B8"
                style={styles.fullScreenTextInput}
              />

              <View style={styles.editorFooterMeta}>
                <Text style={styles.editorMetaText}>
                  {sectionCount} {sectionCount === 1 ? 'section' : 'sections'} • Ready to publish
                </Text>
              </View>
            </View>
          </View>
        )}

        {/* Bottom Sticky Action Footer */}
        <View style={styles.bottomFooter}>
          {step === 1 ? (
            <TouchableOpacity
              style={styles.primaryEmeraldBtn}
              onPress={handleNextStep}
              activeOpacity={0.85}
            >
              <Text style={styles.primaryEmeraldBtnText}>Next: Write Description  →</Text>
            </TouchableOpacity>
          ) : (
            <View style={styles.step2FooterRow}>
              <TouchableOpacity
                style={styles.backOutlineBtn}
                onPress={() => setStep(1)}
                disabled={submitting}
                activeOpacity={0.8}
              >
                <Text style={styles.backOutlineBtnText}>← Back</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.publishRedBtn, submitting && styles.disabledBtn]}
                onPress={handlePublishJob}
                disabled={submitting}
                activeOpacity={0.85}
              >
                {submitting ? (
                  <ActivityIndicator size="small" color="#FFFFFF" />
                ) : (
                  <Text style={styles.publishRedBtnText}>Publish Job  →</Text>
                )}
              </TouchableOpacity>
            </View>
          )}
        </View>
      </KeyboardAvoidingView>

      {/* Category Dropdown Modal */}
      <Modal
        visible={showCategoryModal}
        transparent
        animationType="slide"
        onRequestClose={() => setShowCategoryModal(false)}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.modalSheet}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Select Category</Text>
              <TouchableOpacity onPress={() => setShowCategoryModal(false)}>
                <X size={22} color="#334155" />
              </TouchableOpacity>
            </View>
            <ScrollView>
              {loadingCategories && categories.length === 0 ? (
                <ActivityIndicator
                  size="small"
                  color="#064E3B"
                  style={styles.modalLoader}
                />
              ) : categories.length === 0 ? (
                <TouchableOpacity
                  style={styles.retryBox}
                  onPress={() => syncCategories()}
                >
                  <Text style={styles.retryText}>No categories loaded. Tap to retry.</Text>
                </TouchableOpacity>
              ) : (
                categories.map((item) => {
                  const active = item.id === categoryId;
                  return (
                    <TouchableOpacity
                      key={item.id}
                      style={[styles.modalOptionRow, active && styles.modalOptionActive]}
                      onPress={() => {
                        setCategoryId(item.id);
                        setShowCategoryModal(false);
                      }}
                    >
                      <Text style={[styles.modalOptionText, active && styles.modalOptionTextActive]}>
                        {item.label}
                      </Text>
                      {active && <Check size={20} color="#064E3B" />}
                    </TouchableOpacity>
                  );
                })
              )}
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* UK City Searchable Dropdown Modal */}
      <Modal
        visible={showCityModal}
        transparent
        animationType="slide"
        onRequestClose={() => setShowCityModal(false)}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.modalSheetTall}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Select UK City</Text>
              <TouchableOpacity onPress={() => setShowCityModal(false)}>
                <X size={22} color="#334155" />
              </TouchableOpacity>
            </View>

            <TextInput
              value={citySearch}
              onChangeText={setCitySearch}
              placeholder="Search UK city..."
              placeholderTextColor="#94A3B8"
              style={styles.searchInput}
            />

            <ScrollView keyboardShouldPersistTaps="handled">
              {filteredCities.map((city) => {
                const active = city === ukCity;
                return (
                  <TouchableOpacity
                    key={city}
                    style={[styles.modalOptionRow, active && styles.modalOptionActive]}
                    onPress={() => {
                      setUkCity(city);
                      setShowCityModal(false);
                    }}
                  >
                    <Text style={[styles.modalOptionText, active && styles.modalOptionTextActive]}>
                      {city}
                    </Text>
                    {active && <Check size={20} color="#064E3B" />}
                  </TouchableOpacity>
                );
              })}
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* Interactive Calendar Deadline Picker Modal */}
      <Modal
        visible={showDateModal}
        transparent
        animationType="fade"
        onRequestClose={() => setShowDateModal(false)}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.calendarModalCard}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Choose Application Deadline</Text>
              <TouchableOpacity onPress={() => setShowDateModal(false)}>
                <X size={22} color="#334155" />
              </TouchableOpacity>
            </View>

            <Text style={styles.calendarSubText}>
              Selected: {formatDateReadable(tempDate)}
            </Text>

            <View style={styles.monthHeaderRow}>
              <TouchableOpacity
                disabled={isPrevMonthDisabled}
                style={[
                  styles.monthNavBtn,
                  isPrevMonthDisabled && styles.disabledMonthNavBtn,
                ]}
                onPress={() =>
                  setCalendarMonth(
                    (prev) => new Date(prev.getFullYear(), prev.getMonth() - 1, 1)
                  )
                }
              >
                <Text
                  style={[
                    styles.monthNavText,
                    isPrevMonthDisabled && styles.disabledMonthNavText,
                  ]}
                >
                  ‹ Prev
                </Text>
              </TouchableOpacity>

              <Text style={styles.monthTitleText}>{formatMonthYear(calendarMonth)}</Text>

              <TouchableOpacity
                style={styles.monthNavBtn}
                onPress={() =>
                  setCalendarMonth(
                    (prev) => new Date(prev.getFullYear(), prev.getMonth() + 1, 1)
                  )
                }
              >
                <Text style={styles.monthNavText}>Next ›</Text>
              </TouchableOpacity>
            </View>

            <View style={styles.weekdayRow}>
              {WEEKDAY_LABELS.map((label) => (
                <Text key={label} style={styles.weekdayLabel}>
                  {label}
                </Text>
              ))}
            </View>

            <View style={styles.daysGrid}>
              {calendarCells.map((cellDate, index) => {
                if (!cellDate) {
                  return <View key={`empty-${index}`} style={styles.dayCell} />;
                }

                const isPast = startOfDay(cellDate) < todayStart;
                const isSelected = isSameDay(cellDate, tempDate);
                const isToday = isSameDay(cellDate, todayStart);

                return (
                  <TouchableOpacity
                    key={cellDate.toISOString()}
                    disabled={isPast}
                    onPress={() => setTempDate(cellDate)}
                    style={[
                      styles.dayCell,
                      isToday && styles.todayCell,
                      isSelected && styles.selectedDayCell,
                    ]}
                  >
                    <Text
                      style={[
                        styles.dayText,
                        isPast && styles.pastDayText,
                        isToday && !isSelected && styles.todayDayText,
                        isSelected && styles.selectedDayText,
                      ]}
                    >
                      {cellDate.getDate()}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            <View style={styles.calendarActionsRow}>
              <TouchableOpacity
                style={styles.calendarCancelBtn}
                onPress={() => setShowDateModal(false)}
              >
                <Text style={styles.calendarCancelText}>Cancel</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.calendarConfirmBtn}
                onPress={() => {
                  const safeDate =
                    startOfDay(tempDate) < todayStart ? todayStart : tempDate;
                  setDeadlineDate(safeDate);
                  setShowDateModal(false);
                }}
              >
                <Text style={styles.calendarConfirmText}>Confirm Date</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#064E3B',
  },
  flex: {
    flex: 1,
    backgroundColor: '#F8FAFC',
  },
  header: {
    backgroundColor: '#064E3B',
    paddingHorizontal: 16,
    paddingTop: 10,
    paddingBottom: 18,
    borderBottomLeftRadius: 24,
    borderBottomRightRadius: 24,
  },
  headerTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  headerIconBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: 'rgba(255,255,255,0.14)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerCloseBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    borderWidth: 1,
    borderColor: 'rgba(209,250,229,0.45)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  stepPill: {
    alignSelf: 'center',
    marginTop: 10,
    backgroundColor: '#ECFDF5',
    paddingHorizontal: 14,
    paddingVertical: 5,
    borderRadius: 999,
  },
  stepPillText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#064E3B',
  },
  progressTrack: {
    height: 5,
    borderRadius: 999,
    backgroundColor: 'rgba(255,255,255,0.2)',
    marginTop: 14,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    backgroundColor: '#10B981',
    borderRadius: 999,
  },
  scrollContentStep1: {
    padding: 16,
    paddingBottom: 28,
    gap: 14,
  },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  cardTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#0F172A',
    marginBottom: 4,
  },
  cardTitleNoMargin: {
    fontSize: 16,
    fontWeight: '700',
    color: '#0F172A',
  },
  fieldLabel: {
    fontSize: 13,
    fontWeight: '600',
    color: '#334155',
    marginTop: 12,
    marginBottom: 6,
  },
  input: {
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 11,
    fontSize: 15,
    color: '#0F172A',
    backgroundColor: '#FFFFFF',
  },
  dropdownField: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 12,
    backgroundColor: '#FFFFFF',
  },
  dropdownLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  dropdownValue: {
    fontSize: 15,
    fontWeight: '500',
    color: '#0F172A',
  },
  salaryHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  unitToggleGroup: {
    flexDirection: 'row',
    backgroundColor: '#F1F5F9',
    borderRadius: 999,
    padding: 3,
  },
  unitPill: {
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 999,
  },
  unitPillActive: {
    backgroundColor: '#064E3B',
  },
  unitPillText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#475569',
  },
  unitPillTextActive: {
    color: '#FFFFFF',
  },
  salaryAmountText: {
    fontSize: 22,
    fontWeight: '800',
    color: '#0F172A',
    marginTop: 10,
  },
  sliderContainer: {
    height: 32,
    justifyContent: 'center',
    marginTop: 12,
    position: 'relative',
  },
  sliderRail: {
    height: 5,
    borderRadius: 999,
    backgroundColor: '#E2E8F0',
    width: '100%',
  },
  sliderActiveTrack: {
    position: 'absolute',
    height: 5,
    borderRadius: 999,
    backgroundColor: '#064E3B',
  },
  sliderThumb: {
    position: 'absolute',
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: '#FFFFFF',
    borderWidth: 2,
    borderColor: '#064E3B',
    elevation: 2,
  },
  stepAdjustRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 12,
    marginTop: 10,
  },
  stepAdjustBox: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  stepAdjustLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: '#334155',
  },
  stepBtns: {
    flexDirection: 'row',
    gap: 6,
  },
  miniStepBtn: {
    width: 24,
    height: 24,
    borderRadius: 6,
    backgroundColor: '#ECFDF5',
    alignItems: 'center',
    justifyContent: 'center',
  },
  deadlineRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  deadlineDateRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 8,
  },
  deadlineDateText: {
    fontSize: 15,
    fontWeight: '600',
    color: '#1E293B',
  },
  changeDateBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 8,
    backgroundColor: '#FFFFFF',
  },
  changeDateText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#0F172A',
  },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  switchTextCol: {
    flex: 1,
  },
  switchTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: '#0F172A',
  },
  switchSubtitle: {
    fontSize: 12,
    color: '#64748B',
    marginTop: 2,
  },
  divider: {
    height: 1,
    backgroundColor: '#E2E8F0',
    marginVertical: 14,
  },
  step2Container: {
    flex: 1,
    padding: 16,
    gap: 12,
  },
  editorToolbar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  pasteChipBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#ECFDF5',
    borderWidth: 1,
    borderColor: '#A7F3D0',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 999,
  },
  pasteChipText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#064E3B',
  },
  formatChipBtn: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#CBD5E1',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 999,
  },
  formatChipText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#334155',
  },
  editorCard: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    overflow: 'hidden',
  },
  fullScreenTextInput: {
    flex: 1,
    padding: 16,
    fontSize: 15,
    lineHeight: 23,
    color: '#0F172A',
  },
  editorFooterMeta: {
    borderTopWidth: 1,
    borderTopColor: '#F1F5F9',
    paddingHorizontal: 16,
    paddingVertical: 10,
    backgroundColor: '#FAFAFA',
  },
  editorMetaText: {
    fontSize: 12,
    fontWeight: '500',
    color: '#64748B',
  },
  bottomFooter: {
    backgroundColor: '#FFFFFF',
    borderTopWidth: 1,
    borderTopColor: '#E2E8F0',
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  primaryEmeraldBtn: {
    backgroundColor: '#064E3B',
    borderRadius: 12,
    paddingVertical: 15,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryEmeraldBtnText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '700',
  },
  step2FooterRow: {
    flexDirection: 'row',
    gap: 12,
  },
  backOutlineBtn: {
    flex: 1,
    borderWidth: 1,
    borderColor: '#064E3B',
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FFFFFF',
  },
  backOutlineBtnText: {
    color: '#064E3B',
    fontSize: 15,
    fontWeight: '700',
  },
  publishRedBtn: {
    flex: 1.6,
    backgroundColor: '#DC2626',
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  publishRedBtnText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '700',
  },
  disabledBtn: {
    opacity: 0.65,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.5)',
    justifyContent: 'flex-end',
  },
  modalSheet: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    padding: 18,
    maxHeight: '65%',
  },
  modalSheetTall: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    padding: 18,
    maxHeight: '80%',
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  modalTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: '#0F172A',
  },
  modalLoader: {
    marginVertical: 20,
  },
  retryBox: {
    paddingVertical: 18,
    alignItems: 'center',
  },
  retryText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#064E3B',
  },
  searchInput: {
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 10,
    fontSize: 14,
    color: '#0F172A',
    marginBottom: 12,
  },
  modalOptionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 13,
    paddingHorizontal: 12,
    borderRadius: 10,
  },
  modalOptionActive: {
    backgroundColor: '#ECFDF5',
  },
  modalOptionText: {
    fontSize: 15,
    color: '#1E293B',
  },
  modalOptionTextActive: {
    fontWeight: '700',
    color: '#064E3B',
  },
  calendarModalCard: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    padding: 20,
  },
  calendarSubText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#064E3B',
    marginTop: 2,
    marginBottom: 12,
  },
  monthHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  monthNavBtn: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    backgroundColor: '#F1F5F9',
  },
  disabledMonthNavBtn: {
    opacity: 0.4,
  },
  monthNavText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#0F172A',
  },
  disabledMonthNavText: {
    color: '#94A3B8',
  },
  monthTitleText: {
    fontSize: 15,
    fontWeight: '700',
    color: '#0F172A',
  },
  weekdayRow: {
    flexDirection: 'row',
    marginBottom: 6,
  },
  weekdayLabel: {
    width: '14.2857%',
    textAlign: 'center',
    fontSize: 12,
    fontWeight: '600',
    color: '#64748B',
  },
  daysGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  dayCell: {
    width: '14.2857%',
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 10,
    marginVertical: 2,
  },
  todayCell: {
    borderWidth: 1,
    borderColor: '#064E3B',
  },
  selectedDayCell: {
    backgroundColor: '#064E3B',
  },
  dayText: {
    fontSize: 14,
    fontWeight: '500',
    color: '#0F172A',
  },
  pastDayText: {
    color: '#CBD5E1',
  },
  todayDayText: {
    fontWeight: '700',
    color: '#064E3B',
  },
  selectedDayText: {
    fontWeight: '700',
    color: '#FFFFFF',
  },
  calendarActionsRow: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 10,
    marginTop: 16,
  },
  calendarCancelBtn: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#CBD5E1',
  },
  calendarCancelText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#475569',
  },
  calendarConfirmBtn: {
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: 10,
    backgroundColor: '#064E3B',
  },
  calendarConfirmText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#FFFFFF',
  },
});