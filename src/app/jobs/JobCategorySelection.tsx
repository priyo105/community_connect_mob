import { useFocusEffect, useNavigation } from '@react-navigation/native';
import { useCallback, useState } from 'react';
import {
  Platform,
  SafeAreaView,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useLocalization } from '../../localization/LocalizationContext';
import { applicationService } from '../api/applicationService';

export type JobBrowseMode = 'standard' | 'quick-gigs';

interface JobsAndGigsHubScreenProps {
  onSelectMode: (mode: JobBrowseMode) => void;
  onPostPress?: () => void;
  onBack?: () => void;
  onAppliedJobsPress?: () => void;
  onPostedJobsPress?: () => void;
  postedCountProp?: number;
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

export default function JobsAndGigsHubScreen({
  onSelectMode,
  onPostPress,
  onBack,
  onAppliedJobsPress,
  onPostedJobsPress,
  postedCountProp,
}: JobsAndGigsHubScreenProps) {
  const { t } = useLocalization();
  const navigation = useNavigation<any>();
  const [appliedCount, setAppliedCount] = useState<number>(0);
  const [postedCount, setPostedCount] = useState<number>(postedCountProp ?? 0);

  const loadCounts = useCallback(async () => {
    try {
      const res = await applicationService.getMyApplications();
      if (typeof res.count === 'number') {
        setAppliedCount(res.count);
      } else if (Array.isArray(res.applications)) {
        setAppliedCount(res.applications.length);
      }
    } catch {
      // keep existing count
    }

    if (typeof postedCountProp === 'number') {
      setPostedCount(postedCountProp);
    }
  }, [postedCountProp]);

  useFocusEffect(
    useCallback(() => {
      loadCounts();
    }, [loadCounts])
  );

  const handleOpenAppliedJobs = () => {
    if (onAppliedJobsPress) {
      onAppliedJobsPress();
      return;
    }
    navigation.navigate('appliedjob');
  };

  const handleOpenPostedJobs = () => {
    if (onPostedJobsPress) {
      onPostedJobsPress();
      return;
    }
    navigation.navigate('postedjob');
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar barStyle="light-content" />

      {/* Medium Emerald Header */}
      <View style={styles.header}>
        <View style={styles.headerTopRow}>
          {onBack ? (
            <TouchableOpacity
              onPress={onBack}
              style={styles.backButton}
              activeOpacity={0.8}
              accessibilityLabel="Go back"
            >
              <Text style={styles.backArrow}>←</Text>
            </TouchableOpacity>
          ) : (
            <View style={styles.headerSpacer} />
          )}

          <Text style={styles.headerBrand}>Deshi Connect</Text>

          {onPostPress ? (
            <TouchableOpacity
              onPress={onPostPress}
              style={styles.postPill}
              activeOpacity={0.85}
            >
              <Text style={styles.postPillText}>{t('postButton')}</Text>
            </TouchableOpacity>
          ) : (
            <View style={styles.headerSpacer} />
          )}
        </View>

        <Text style={styles.headerTitle}>{t('jobsAndGigs')}</Text>
        <Text style={styles.headerSubtitle} numberOfLines={2}>
          {t('jobsHubSubtitle')}
        </Text>
      </View>

      {/* 4 Medium Cards */}
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* 1. Standard Jobs */}
        <TouchableOpacity
          style={[styles.optionCard, styles.standardCard]}
          activeOpacity={0.92}
          onPress={() => {
            onSelectMode('standard');
            navigation.navigate('JobsListing');
          }}
        >
          <View style={styles.cardTopRow}>
            <View style={[styles.iconBadge, styles.standardIconBadge]}>
              <Text style={styles.iconEmoji}>💼</Text>
            </View>
            <View style={[styles.typeTag, styles.standardTag]}>
              <Text style={[styles.typeTagText, styles.standardTagText]}>
                {t('standardJobsBadge')}
              </Text>
            </View>
          </View>

          <Text style={styles.cardTitle}>{t('jobsOptionTitle')}</Text>
          <Text style={styles.cardDescription} numberOfLines={2}>
            {t('jobsOptionDescription')}
          </Text>

          <View style={styles.cardFooter}>
            <Text style={[styles.ctaLabel, { color: '#064E3B' }]}>
              {t('browseJobsCta')}
            </Text>
            <Text style={[styles.ctaArrow, { color: '#064E3B' }]}>→</Text>
          </View>
        </TouchableOpacity>

        {/* 2. Short-Term Jobs */}
        <TouchableOpacity
          style={[styles.optionCard, styles.gigCard]}
          activeOpacity={0.92}
          onPress={() => onSelectMode('quick-gigs')}
        >
          <View style={styles.cardTopRow}>
            <View style={[styles.iconBadge, styles.gigIconBadge]}>
              <Text style={styles.iconEmoji}>⚡</Text>
            </View>
            <View style={[styles.typeTag, styles.gigTag]}>
              <Text style={[styles.typeTagText, styles.gigTagText]}>
                {t('quickGigsBadge')}
              </Text>
            </View>
          </View>

          <Text style={styles.cardTitle}>{t('shortTermJobsTitle')}</Text>
          <Text style={styles.cardDescription} numberOfLines={2}>
            {t('shortTermJobsDescription')}
          </Text>

          <View style={styles.cardFooter}>
            <Text style={[styles.ctaLabel, { color: '#DC2626' }]}>
              {t('browseShortTermJobsCta')}
            </Text>
            <Text style={[styles.ctaArrow, { color: '#DC2626' }]}>→</Text>
          </View>
        </TouchableOpacity>

        {/* 3. Applied Jobs */}
        <TouchableOpacity
          style={[styles.optionCard, styles.appliedCard]}
          activeOpacity={0.92}
          onPress={handleOpenAppliedJobs}
        >
          <View style={styles.cardTopRow}>
            <View style={[styles.iconBadge, styles.appliedIconBadge]}>
              <Text style={styles.iconEmoji}>✅</Text>
            </View>
            <View style={[styles.typeTag, styles.appliedTag]}>
              <Text style={[styles.typeTagText, styles.appliedTagText]}>
                {appliedCount} Applied
              </Text>
            </View>
          </View>

          <Text style={styles.cardTitle}>Applied Jobs</Text>
          <Text style={styles.cardDescription} numberOfLines={2}>
            Track your submitted applications and check status updates.
          </Text>

          <View style={styles.cardFooter}>
            <Text style={[styles.ctaLabel, { color: '#047857' }]}>
              View Applied Jobs
            </Text>
            <Text style={[styles.ctaArrow, { color: '#047857' }]}>→</Text>
          </View>
        </TouchableOpacity>

        {/* 4. Posted Jobs */}
        <TouchableOpacity
          style={[styles.optionCard, styles.postedCard]}
          activeOpacity={0.92}
          onPress={handleOpenPostedJobs}
        >
          <View style={styles.cardTopRow}>
            <View style={[styles.iconBadge, styles.postedIconBadge]}>
              <Text style={styles.iconEmoji}>📋</Text>
            </View>
            <View style={[styles.typeTag, styles.postedTag]}>
              <Text style={[styles.typeTagText, styles.postedTagText]}>
                {postedCount} Posted
              </Text>
            </View>
          </View>

          <Text style={styles.cardTitle}>Posted Jobs</Text>
          <Text style={styles.cardDescription} numberOfLines={2}>
            Manage your job posts, review applicants, and view CVs.
          </Text>

          <View style={styles.cardFooter}>
            <Text style={[styles.ctaLabel, { color: '#065F46' }]}>
              Manage Posted Jobs
            </Text>
            <Text style={[styles.ctaArrow, { color: '#065F46' }]}>→</Text>
          </View>
        </TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#F8FAFC',
  },
  header: {
    backgroundColor: '#064E3B',
    paddingHorizontal: 18,
    paddingTop: 12,
    paddingBottom: 18,
    borderBottomLeftRadius: 22,
    borderBottomRightRadius: 22,
  },
  headerTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  backButton: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: 'rgba(255, 255, 255, 0.14)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerSpacer: {
    width: 34,
    height: 34,
  },
  backArrow: {
    color: '#FFFFFF',
    fontSize: 17,
    fontFamily: STANDARD_FONT,
    fontWeight: '600',
  },
  headerBrand: {
    color: '#D1FAE5',
    fontSize: 13,
    fontFamily: DISPLAY_FONT,
    fontWeight: '700',
    letterSpacing: 0.3,
  },
  postPill: {
    backgroundColor: '#DC2626',
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 999,
  },
  postPillText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontFamily: STANDARD_FONT,
    fontWeight: '700',
  },
  headerTitle: {
    color: '#FFFFFF',
    fontSize: 24,
    fontFamily: DISPLAY_FONT,
    fontWeight: '700',
    marginBottom: 3,
  },
  headerSubtitle: {
    color: '#A7F3D0',
    fontSize: 13,
    lineHeight: 18,
    fontFamily: STANDARD_FONT,
    fontWeight: '400',
  },
  scrollContent: {
    paddingHorizontal: 18,
    paddingTop: 14,
    paddingBottom: 24,
    gap: 12,
  },
  optionCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderWidth: 1.5,
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  standardCard: {
    borderColor: '#A7F3D0',
  },
  gigCard: {
    borderColor: '#FECACA',
  },
  appliedCard: {
    borderColor: '#6EE7B7',
  },
  postedCard: {
    borderColor: '#A7F3D0',
  },
  cardTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  iconBadge: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  standardIconBadge: {
    backgroundColor: '#ECFDF5',
  },
  gigIconBadge: {
    backgroundColor: '#FEF2F2',
  },
  appliedIconBadge: {
    backgroundColor: '#ECFDF5',
  },
  postedIconBadge: {
    backgroundColor: '#D1FAE5',
  },
  iconEmoji: {
    fontSize: 19,
  },
  typeTag: {
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 999,
  },
  standardTag: {
    backgroundColor: '#D1FAE5',
  },
  gigTag: {
    backgroundColor: '#FEE2E2',
  },
  appliedTag: {
    backgroundColor: '#D1FAE5',
  },
  postedTag: {
    backgroundColor: '#ECFDF5',
  },
  typeTagText: {
    fontSize: 11,
    fontFamily: STANDARD_FONT,
    fontWeight: '700',
  },
  standardTagText: {
    color: '#064E3B',
  },
  gigTagText: {
    color: '#DC2626',
  },
  appliedTagText: {
    color: '#047857',
  },
  postedTagText: {
    color: '#065F46',
  },
  cardTitle: {
    fontSize: 18,
    fontFamily: DISPLAY_FONT,
    fontWeight: '700',
    color: '#0F172A',
    marginBottom: 3,
  },
  cardDescription: {
    fontSize: 12,
    lineHeight: 17,
    fontFamily: STANDARD_FONT,
    fontWeight: '400',
    color: '#475569',
    marginBottom: 10,
  },
  cardFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: '#F1F5F9',
  },
  ctaLabel: {
    fontSize: 14,
    fontFamily: DISPLAY_FONT,
    fontWeight: '700',
  },
  ctaArrow: {
    fontSize: 16,
    fontFamily: STANDARD_FONT,
    fontWeight: '700',
  },
});