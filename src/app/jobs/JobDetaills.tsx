import AsyncStorage from '@react-native-async-storage/async-storage';
import { RouteProp, useFocusEffect, useNavigation, useRoute } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Platform,
  SafeAreaView,
  ScrollView,
  Share,
  StatusBar,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { applicationService } from '../api/applicationService';
import { CategoryItem, categoryService } from '../api/categoryService';
import { JobItem } from '../api/jobService';

const APPLIED_JOBS_KEY = '@deshi_connect_applied_jobs';

type JobsStackParamList = {
  JobsListing: { mode?: 'standard' | 'quick-gigs' };
  JobDetail: { job: JobItem };
  ApplyJob: { job: JobItem };
  PostJob: { mode?: 'standard' | 'quick-gigs' };
};

interface JobDetailScreenProps {
  job?: JobItem;
  onBack?: () => void;
  onSaveToggle?: (job: JobItem, saved: boolean) => void;
  onApplyPress?: (job: JobItem) => void;
}

const STANDARD_FONT = Platform.select({
  ios: 'ProximaNova-Medium',
  android: 'ProximaNova-Medium',
  default: 'ProximaNova-Medium',
});

const DISPLAY_FONT = Platform.select({
  ios: 'ProximaNova-Bold',
  android: 'ProximaNova-Bold',
  default: STANDARD_FONT,
});

function formatDateLabel(dateValue?: string): string {
  if (!dateValue) return 'Not specified';
  const parsed = new Date(dateValue);
  if (Number.isNaN(parsed.getTime())) return dateValue;
  return parsed.toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

function parseDescriptionBlocks(raw?: string): { heading?: string; body: string }[] {
  if (!raw || !raw.trim()) return [];

  // If HTML <p><strong>...</strong>...</p> blocks exist, preserve sections cleanly
  const pMatches = [...raw.matchAll(/<p[^>]*>([\s\S]*?)<\/p>/gi)];
  if (pMatches.length > 0) {
    return pMatches
      .map((match) => {
        const inner = match[1] || '';
        const strongMatch = inner.match(/<strong[^>]*>([\s\S]*?)<\/strong>/i);
        const heading = strongMatch
          ? strongMatch[1]
              .replace(/<[^>]*>/g, '')
              .replace(/&amp;/gi, '&')
              .replace(/&nbsp;/gi, ' ')
              .trim()
          : undefined;

        const withoutHeading = strongMatch
          ? inner.replace(strongMatch[0], '')
          : inner;

        const body = withoutHeading
          .replace(/<br\s*\/?>/gi, '\n')
          .replace(/<[^>]*>/g, '')
          .replace(/&nbsp;/gi, ' ')
          .replace(/&amp;/gi, '&')
          .replace(/&lt;/gi, '<')
          .replace(/&gt;/gi, '>')
          .replace(/&quot;/gi, '"')
          .replace(/&#39;/gi, "'")
          .replace(/[ \t]+/g, ' ')
          .replace(/\n{3,}/g, '\n\n')
          .trim();

        return { heading, body };
      })
      .filter((block) => Boolean(block.heading || block.body));
  }

  // Fallback for plain text or non-<p> HTML
  const plain = raw
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/(div|li|h[1-6])>/gi, '\n')
    .replace(/<[^>]*>/g, '')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
    .replace(/[ \t]+/g, ' ')
    .replace(/\n{3,}/g, '\n\n')
    .trim();

  return plain ? [{ body: plain }] : [];
}

function extractSkillsLookingFor(job: JobItem, blocks: { heading?: string; body: string }[]): string[] {
  const skills: string[] = [];

  if (job.isStudentFriendly) skills.push('Student Friendly');
  if (job.noExperienceRequired) skills.push('No Experience Required');
  if (job.isPaid !== false) skills.push('Paid Role');

  for (const block of blocks) {
    if (block.heading) {
      const cleanHeading = block.heading.replace(/[:：]\s*$/, '').trim();
      if (cleanHeading && !skills.includes(cleanHeading)) {
        skills.push(cleanHeading);
      }
    }
  }

  return skills;
}

export default function JobDetailScreen({
  job: propJob,
  onBack,
  onSaveToggle,
  onApplyPress,
}: JobDetailScreenProps) {
  const navigation = useNavigation<NativeStackNavigationProp<JobsStackParamList>>();
  const route = useRoute<RouteProp<JobsStackParamList, 'JobDetail'>>();

  const job = propJob ?? route.params?.job;

  const [savedForLater, setSavedForLater] = useState(false);
  const [alreadyApplied, setAlreadyApplied] = useState(false);
  const [categoryName, setCategoryName] = useState<string>(
    typeof job?.category === 'string' ? job.category : 'General'
  );
  const [loadingCategory, setLoadingCategory] = useState(false);

  const checkAppliedStatus = useCallback(async () => {
    if (!job?._id) return;
    const targetId = String(job._id);

    try {
      // 1. Check local cache first for immediate UI update
      const raw = await AsyncStorage.getItem(APPLIED_JOBS_KEY);
      const cachedIds: string[] = raw ? JSON.parse(raw) : [];
      if (Array.isArray(cachedIds) && cachedIds.map(String).includes(targetId)) {
        setAlreadyApplied(true);
      }

      // 2. Fetch user's applications from backend and sync cache
      const res: any = await (applicationService as any).getMyApplications?.();
      if (res) {
        const list = Array.isArray(res)
          ? res
          : res?.applications || res?.data || [];

        const backendIds: string[] = list
          .map((item: any) => item?.jobId?._id || item?.jobId)
          .filter(Boolean)
          .map(String);

        await AsyncStorage.setItem(APPLIED_JOBS_KEY, JSON.stringify(backendIds));
        setAlreadyApplied(backendIds.includes(targetId));
      }
    } catch (err) {
      console.log('[JobDetailScreen] Applied check error:', err);
    }
  }, [job?._id]);

  useEffect(() => {
    checkAppliedStatus();
  }, [checkAppliedStatus]);

  useFocusEffect(
    useCallback(() => {
      checkAppliedStatus();
    }, [checkAppliedStatus])
  );

  const loadCategoryLabel = useCallback(async () => {
    if (!job?.category) {
      setCategoryName('General');
      return;
    }
    if (typeof job.category !== 'string') {
      setCategoryName((job.category as any)?.name || 'General');
      return;
    }

    try {
      setLoadingCategory(true);
      const res: any = await categoryService.getCategories();
      const list: CategoryItem[] = Array.isArray(res?.categories)
        ? res.categories
        : Array.isArray(res?.data?.categories)
          ? res.data.categories
          : [];
      const matched = list.find(
        (c) => c._id === job.category || c.slug === job.category
      );
      setCategoryName(matched?.name || job.category);
    } catch {
      setCategoryName(job.category);
    } finally {
      setLoadingCategory(false);
    }
  }, [job?.category]);

  useEffect(() => {
    loadCategoryLabel();
  }, [loadCategoryLabel]);

  const descriptionBlocks = useMemo(
    () => parseDescriptionBlocks(job?.description),
    [job?.description]
  );

  const skillsLookingFor = useMemo(
    () => (job ? extractSkillsLookingFor(job, descriptionBlocks) : []),
    [job, descriptionBlocks]
  );

  if (!job) {
    return (
      <SafeAreaView style={styles.safeArea}>
        <View style={styles.emptyState}>
          <Text style={styles.emptyTitle}>Job details unavailable</Text>
          <TouchableOpacity
            style={styles.backFallbackBtn}
            onPress={() => (onBack ? onBack() : navigation.goBack())}
          >
            <Text style={styles.backFallbackText}>Go Back</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  const handleBack = () => {
    if (onBack) {
      onBack();
    } else if (navigation.canGoBack()) {
      navigation.goBack();
    }
  };

  const handleToggleSave = () => {
    const nextSaved = !savedForLater;
    setSavedForLater(nextSaved);
    onSaveToggle?.(job, nextSaved);
    Alert.alert(
      nextSaved ? 'Saved for Later' : 'Removed from Saved',
      nextSaved
        ? `${job.title} has been added to your saved list.`
        : `${job.title} was removed from your saved list.`
    );
  };

  const handleShare = async () => {
    try {
      await Share.share({
        message: `${job.title}${job.companyName ? ` at ${job.companyName}` : ''}${job.ukCity ? ` (${job.ukCity})` : ''}${job.salaryRange ? ` — ${job.salaryRange}` : ''}`,
      });
    } catch {
      // Ignore share cancellation
    }
  };

  const handleApply = () => {
    if (alreadyApplied) {
      Alert.alert('You have already applied');
      return;
    }

    if (onApplyPress) {
      onApplyPress(job);
      return;
    }

    navigation.navigate('ApplyJob', {
      job,
    });
  };

  const jobTypeLabel =
    job.feedType === 'quick-gig' ? 'Quick Gig' : 'Standard Job';

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar barStyle="light-content" />

      {/* Top Emerald Navigation Header */}
      <View style={styles.topBar}>
        <TouchableOpacity onPress={handleBack} style={styles.iconBtn} activeOpacity={0.8}>
          <Text style={styles.iconBtnText}>←</Text>
        </TouchableOpacity>

        <Text style={styles.topBarTitle}>Job Details</Text>

        <TouchableOpacity onPress={handleShare} style={styles.iconBtn} activeOpacity={0.8}>
          <Text style={styles.iconBtnText}>↗</Text>
        </TouchableOpacity>
      </View>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Main Role & Company Card */}
        <View style={[styles.heroCard, alreadyApplied && styles.heroCardApplied]}>
          {alreadyApplied ? (
            <View style={styles.alreadyAppliedBadge}>
              <Text style={styles.alreadyAppliedBadgeText}>✓ Already Applied</Text>
            </View>
          ) : null}

          <View style={styles.companyBadge}>
            <Text style={styles.companyBadgeText}>
              {(job.companyName || job.title || 'DC').slice(0, 2).toUpperCase()}
            </Text>
          </View>

          <Text style={styles.jobTitle}>{job.title}</Text>
          {job.companyName ? (
            <Text style={styles.companyName}>{job.companyName}</Text>
          ) : null}
          {job.ukCity ? (
            <Text style={styles.locationText}>📍 {job.ukCity}</Text>
          ) : null}

          {/* Highlight Pills */}
          <View style={styles.pillsRow}>
            {job.salaryRange ? (
              <View style={[styles.pill, styles.payPill]}>
                <Text style={[styles.pillText, styles.payPillText]}>
                  {job.salaryRange}
                </Text>
              </View>
            ) : null}

            {job.isStudentFriendly ? (
              <View style={[styles.pill, styles.studentPill]}>
                <Text style={[styles.pillText, styles.studentPillText]}>
                  Student Friendly
                </Text>
              </View>
            ) : null}

            {job.noExperienceRequired ? (
              <View style={[styles.pill, styles.noExpPill]}>
                <Text style={[styles.pillText, styles.noExpPillText]}>
                  No Experience Required
                </Text>
              </View>
            ) : null}
          </View>

          {/* Dates Row: Date Posted & Deadline */}
          <View style={styles.datesRow}>
            <View style={styles.dateBox}>
              <Text style={styles.dateLabel}>Date Posted</Text>
              <Text style={styles.dateValue}>{formatDateLabel(job.createdAt)}</Text>
            </View>

            <View style={styles.dateDivider} />

            <View style={styles.dateBox}>
              <Text style={styles.dateLabel}>Application Deadline</Text>
              <Text style={[styles.dateValue, styles.deadlineValue]}>
                {formatDateLabel(job.deadline)}
              </Text>
            </View>
          </View>
        </View>

        {/* Overview / Metadata Card (Category, Job Type, Status, Applicants) */}
        <View style={styles.sectionCard}>
          <Text style={styles.sectionTitle}>Job Overview</Text>

          <View style={styles.metaRow}>
            <Text style={styles.metaKey}>Category</Text>
            {loadingCategory ? (
              <ActivityIndicator size="small" color="#064E3B" />
            ) : (
              <Text style={styles.metaVal}>{categoryName}</Text>
            )}
          </View>

          <View style={styles.metaRow}>
            <Text style={styles.metaKey}>Job Type</Text>
            <Text style={styles.metaVal}>{jobTypeLabel}</Text>
          </View>

          <View style={styles.metaRow}>
            <Text style={styles.metaKey}>Location</Text>
            <Text style={styles.metaVal}>{job.ukCity || 'Not specified'}</Text>
          </View>

          <View style={styles.metaRow}>
            <Text style={styles.metaKey}>Compensation</Text>
            <Text style={styles.metaVal}>{job.salaryRange || 'Not specified'}</Text>
          </View>

          <View style={styles.metaRow}>
            <Text style={styles.metaKey}>Date Posted</Text>
            <Text style={styles.metaVal}>{formatDateLabel(job.createdAt)}</Text>
          </View>

          <View style={[styles.metaRow, styles.metaRowLast]}>
            <Text style={styles.metaKey}>Deadline</Text>
            <Text style={[styles.metaVal, styles.deadlineValue]}>
              {formatDateLabel(job.deadline)}
            </Text>
          </View>
        </View>

        {/* Skills / Requirements Looking For */}
        {skillsLookingFor.length > 0 ? (
          <View style={styles.sectionCard}>
            <Text style={styles.sectionTitle}>Skills & Focus Areas</Text>
            <View style={styles.skillsWrap}>
              {skillsLookingFor.map((skill) => (
                <View key={skill} style={styles.skillChip}>
                  <Text style={styles.skillChipText}>{skill}</Text>
                </View>
              ))}
            </View>
          </View>
        ) : null}

        {/* Full Description Card */}
        <View style={styles.sectionCard}>
          <Text style={styles.sectionTitle}>Description</Text>

          {descriptionBlocks.length > 0 ? (
            descriptionBlocks.map((block, index) => (
              <View
                key={`${block.heading || 'sec'}-${index}`}
                style={styles.descBlock}
              >
                {block.heading ? (
                  <Text style={styles.descHeading}>• {block.heading}</Text>
                ) : null}
                {block.body ? (
                  <Text style={styles.descBody}>{block.body}</Text>
                ) : null}
              </View>
            ))
          ) : (
            <Text style={styles.descBody}>No description provided.</Text>
          )}
        </View>
      </ScrollView>

      {/* Bottom Sticky Action Bar: Save for Later + Apply / Applied */}
      <View style={styles.bottomBar}>
        <TouchableOpacity
          style={[styles.saveBtn, savedForLater && styles.saveBtnActive]}
          onPress={handleToggleSave}
          activeOpacity={0.85}
        >
          <Text style={[styles.saveBtnText, savedForLater && styles.saveBtnTextActive]}>
            {savedForLater ? '✓ Saved' : 'Save for Later'}
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.applyBtn, alreadyApplied && styles.appliedBtn]}
          onPress={handleApply}
          activeOpacity={0.88}
        >
          <Text style={styles.applyBtnText}>
            {alreadyApplied ? 'Applied' : 'Apply Now'}
          </Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#F8FAFC',
  },
  topBar: {
    backgroundColor: '#064E3B',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  iconBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: 'rgba(255, 255, 255, 0.14)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconBtnText: {
    color: '#FFFFFF',
    fontSize: 17,
    fontFamily: STANDARD_FONT,
    fontWeight: '700',
  },
  topBarTitle: {
    color: '#FFFFFF',
    fontSize: 18,
    fontFamily: DISPLAY_FONT,
    fontWeight: '700',
  },
  scroll: {
    flex: 1,
  },
  scrollContent: {
    padding: 16,
    paddingBottom: 104,
    gap: 14,
  },
  heroCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    padding: 20,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  heroCardApplied: {
    borderColor: '#10B981',
    backgroundColor: '#F0FDF4',
  },
  alreadyAppliedBadge: {
    backgroundColor: '#DCFCE7',
    borderWidth: 1,
    borderColor: '#86EFAC',
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 999,
    marginBottom: 12,
  },
  alreadyAppliedBadgeText: {
    fontSize: 12,
    fontFamily: DISPLAY_FONT,
    fontWeight: '700',
    color: '#064E3B',
  },
  companyBadge: {
    width: 56,
    height: 56,
    borderRadius: 16,
    backgroundColor: '#ECFDF5',
    borderWidth: 1,
    borderColor: '#A7F3D0',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  companyBadgeText: {
    fontSize: 18,
    fontFamily: DISPLAY_FONT,
    fontWeight: '700',
    color: '#064E3B',
  },
  jobTitle: {
    fontSize: 21,
    fontFamily: DISPLAY_FONT,
    fontWeight: '700',
    color: '#0F172A',
    textAlign: 'center',
  },
  companyName: {
    fontSize: 15,
    fontFamily: STANDARD_FONT,
    fontWeight: '600',
    color: '#475569',
    marginTop: 4,
    textAlign: 'center',
  },
  locationText: {
    fontSize: 13,
    fontFamily: STANDARD_FONT,
    fontWeight: '600',
    color: '#64748B',
    marginTop: 6,
  },
  pillsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: 8,
    marginTop: 14,
  },
  pill: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
  },
  pillText: {
    fontSize: 12,
    fontFamily: STANDARD_FONT,
    fontWeight: '700',
  },
  payPill: {
    backgroundColor: '#ECFDF5',
  },
  payPillText: {
    color: '#047857',
  },
  studentPill: {
    backgroundColor: '#E0F2FE',
  },
  studentPillText: {
    color: '#0369A1',
  },
  noExpPill: {
    backgroundColor: '#FEF3C7',
  },
  noExpPillText: {
    color: '#B45309',
  },
  datesRow: {
    flexDirection: 'row',
    width: '100%',
    marginTop: 18,
    paddingTop: 14,
    borderTopWidth: 1,
    borderTopColor: '#F1F5F9',
    alignItems: 'center',
  },
  dateBox: {
    flex: 1,
    alignItems: 'center',
  },
  dateDivider: {
    width: 1,
    height: 32,
    backgroundColor: '#E2E8F0',
  },
  dateLabel: {
    fontSize: 12,
    fontFamily: STANDARD_FONT,
    color: '#64748B',
    marginBottom: 3,
  },
  dateValue: {
    fontSize: 13,
    fontFamily: STANDARD_FONT,
    fontWeight: '700',
    color: '#0F172A',
  },
  deadlineValue: {
    color: '#DC2626',
  },
  sectionCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  sectionTitle: {
    fontSize: 16,
    fontFamily: DISPLAY_FONT,
    fontWeight: '700',
    color: '#0F172A',
    marginBottom: 12,
  },
  metaRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 9,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
    gap: 12,
  },
  metaRowLast: {
    borderBottomWidth: 0,
    paddingBottom: 2,
  },
  metaKey: {
    fontSize: 13,
    fontFamily: STANDARD_FONT,
    color: '#64748B',
  },
  metaVal: {
    fontSize: 13,
    fontFamily: STANDARD_FONT,
    fontWeight: '700',
    color: '#0F172A',
    flexShrink: 1,
    textAlign: 'right',
  },
  skillsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  skillChip: {
    backgroundColor: '#F1F5F9',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: 10,
  },
  skillChipText: {
    fontSize: 12,
    fontFamily: STANDARD_FONT,
    fontWeight: '600',
    color: '#1E293B',
  },
  descBlock: {
    marginBottom: 12,
  },
  descHeading: {
    fontSize: 14,
    fontFamily: DISPLAY_FONT,
    fontWeight: '700',
    color: '#064E3B',
    marginBottom: 4,
  },
  descBody: {
    fontSize: 14,
    lineHeight: 21,
    fontFamily: STANDARD_FONT,
    color: '#334155',
  },
  bottomBar: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: '#FFFFFF',
    borderTopWidth: 1,
    borderTopColor: '#E2E8F0',
    flexDirection: 'row',
    paddingHorizontal: 16,
    paddingVertical: 12,
    gap: 12,
  },
  saveBtn: {
    flex: 1,
    height: 48,
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: '#064E3B',
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  saveBtnActive: {
    backgroundColor: '#ECFDF5',
  },
  saveBtnText: {
    fontSize: 14,
    fontFamily: DISPLAY_FONT,
    fontWeight: '700',
    color: '#064E3B',
  },
  saveBtnTextActive: {
    color: '#047857',
  },
  applyBtn: {
    flex: 1.4,
    height: 48,
    borderRadius: 12,
    backgroundColor: '#DC2626',
    alignItems: 'center',
    justifyContent: 'center',
  },
  appliedBtn: {
    backgroundColor: '#064E3B',
  },
  applyBtnText: {
    fontSize: 15,
    fontFamily: DISPLAY_FONT,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  emptyState: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  emptyTitle: {
    fontSize: 16,
    fontFamily: DISPLAY_FONT,
    fontWeight: '700',
    color: '#0F172A',
    marginBottom: 12,
  },
  backFallbackBtn: {
    backgroundColor: '#064E3B',
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: 10,
  },
  backFallbackText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontFamily: STANDARD_FONT,
    fontWeight: '700',
  },
});