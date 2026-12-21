import { useFocusEffect, useNavigation, useRoute } from '@react-navigation/native';
import { useCallback, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Image,
  Linking,
  Platform,
  RefreshControl,
  SafeAreaView,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import {
  applicationService,
  ApplicationStatus,
  JobApplicationItem,
} from '../../api/applicationService';
import { jobsService } from '../../api/jobService';

// Update these paths to match your actual assets folder location
const EMAIL_ICON = require('../../../../assets/images/gmail.png');
const PHONE_ICON = require('../../../../assets/images/call.png');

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

type FilterTab = 'all' | ApplicationStatus;

const VALID_STATUSES: ApplicationStatus[] = [
  'pending',
  'reviewed',
  'accepted',
  'rejected',
];

function normalizeStatus(status?: string): ApplicationStatus {
  const lower = (status || 'pending').toLowerCase() as ApplicationStatus;
  return VALID_STATUSES.includes(lower) ? lower : 'pending';
}

function getInitials(fullName?: string): string {
  if (!fullName) return '?';
  return (
    fullName
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase() ?? '')
      .join('') || '?'
  );
}

function formatRelativeTime(isoDate?: string): string {
  if (!isoDate) return 'Applied recently';
  const parsed = new Date(isoDate);
  if (Number.isNaN(parsed.getTime())) return 'Applied recently';

  const diffMs = Date.now() - parsed.getTime();
  const diffMins = Math.floor(diffMs / 60000);
  if (diffMins < 1) return 'Applied just now';
  if (diffMins < 60) return `Applied ${diffMins}m ago`;

  const diffHours = Math.floor(diffMins / 60);
  if (diffHours < 24) return `Applied ${diffHours}h ago`;

  const diffDays = Math.floor(diffHours / 24);
  if (diffDays < 30) return `Applied ${diffDays}d ago`;

  return `Applied ${parsed.toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'short',
  })}`;
}

function getStatusPill(status?: string): {
  label: string;
  bg: string;
  color: string;
} {
  switch (normalizeStatus(status)) {
    case 'accepted':
      return { label: 'Shortlisted', bg: '#E6F4EA', color: '#137333' };
    case 'reviewed':
      return { label: 'Reviewed', bg: '#E8F0FE', color: '#1967D2' };
    case 'rejected':
      return { label: 'Rejected', bg: '#FCE8E6', color: '#C5221F' };
    default:
      return { label: 'New Applicant', bg: '#E8F5EE', color: '#1B5E3A' };
  }
}

export default function JobApplicantsScreen() {
  const navigation = useNavigation<any>();
  const route = useRoute<any>();

  const jobId: string = route.params?.jobId;
  const initialJobTitle: string = route.params?.jobTitle ?? 'Job Applicants';

  const [jobTitle, setJobTitle] = useState<string>(initialJobTitle);
  const [applications, setApplications] = useState<JobApplicationItem[]>([]);
  const [activeTab, setActiveTab] = useState<FilterTab>('all');
  const [loading, setLoading] = useState<boolean>(true);
  const [refreshing, setRefreshing] = useState<boolean>(false);
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const fetchApplications = useCallback(
    async (isRefresh = false) => {
      if (!jobId) {
        setErrorMsg('Missing job ID.');
        setLoading(false);
        return;
      }

      try {
        if (isRefresh) {
          setRefreshing(true);
        } else {
          setLoading(true);
        }
        setErrorMsg(null);

        const res = await jobsService.getJobApplications(jobId);
        const rawList = Array.isArray(res?.applications) ? res.applications : [];
        const normalizedList: JobApplicationItem[] = rawList.map((app: any) => ({
          ...app,
          status: normalizeStatus(app?.status),
        }));

        setApplications(normalizedList);
        if (res?.jobTitle) {
          setJobTitle(res.jobTitle);
        }
      } catch (err: any) {
        setErrorMsg(
          err?.response?.data?.message ||
            err?.message ||
            'Could not load applicants for this job.'
        );
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [jobId]
  );

  useFocusEffect(
    useCallback(() => {
      fetchApplications(false);
    }, [fetchApplications])
  );

  const counts = useMemo(() => {
    return {
      all: applications.length,
      accepted: applications.filter((a) => normalizeStatus(a.status) === 'accepted').length,
      pending: applications.filter((a) => normalizeStatus(a.status) === 'pending').length,
      reviewed: applications.filter((a) => normalizeStatus(a.status) === 'reviewed').length,
      rejected: applications.filter((a) => normalizeStatus(a.status) === 'rejected').length,
    };
  }, [applications]);

  const filteredApplications = useMemo(() => {
    if (activeTab === 'all') return applications;
    return applications.filter((app) => normalizeStatus(app.status) === activeTab);
  }, [applications, activeTab]);

  const handleOpenEmail = async (email?: string) => {
    if (!email) return;
    const url = `mailto:${email}`;
    const supported = await Linking.canOpenURL(url);
    if (supported) {
      await Linking.openURL(url);
    } else {
      Alert.alert('Email', email);
    }
  };

  const handleOpenPhone = async (phone?: string) => {
    if (!phone) return;
    const cleaned = phone.replace(/[^\d+]/g, '');
    const url = `tel:${cleaned}`;
    const supported = await Linking.canOpenURL(url);
    if (supported) {
      await Linking.openURL(url);
    } else {
      Alert.alert('Phone', phone);
    }
  };

  const handleStatusUpdate = async (
    applicationId: string,
    nextStatus: ApplicationStatus
  ) => {
    const existing = applications.find((a) => a._id === applicationId);
    const previousStatus = normalizeStatus(existing?.status);
    if (previousStatus === nextStatus) return;

    setUpdatingId(applicationId);
    // Optimistic UI update
    setApplications((prev) =>
      prev.map((app) =>
        app._id === applicationId ? { ...app, status: nextStatus } : app
      )
    );

    try {
      const res = await applicationService.updateApplicationStatus(
        applicationId,
        nextStatus
      );
      const updated = res?.application;
      if (updated) {
        setApplications((prev) =>
          prev.map((app) =>
            app._id === applicationId
              ? { ...app, ...updated, status: normalizeStatus(updated.status) }
              : app
          )
        );
      }
    } catch (err: any) {
      // Revert on failure
      setApplications((prev) =>
        prev.map((app) =>
          app._id === applicationId ? { ...app, status: previousStatus } : app
        )
      );
      Alert.alert(
        'Update failed',
        err?.response?.data?.message ||
          err?.message ||
          'Could not update application status.'
      );
    } finally {
      setUpdatingId(null);
    }
  };

  const tabs: Array<{ key: FilterTab; label: string }> = [
    { key: 'all', label: `All (${counts.all})` },
    { key: 'accepted', label: `Shortlisted (${counts.accepted})` },
    { key: 'pending', label: `Pending (${counts.pending})` },
    { key: 'reviewed', label: `Reviewed (${counts.reviewed})` },
    { key: 'rejected', label: `Rejected (${counts.rejected})` },
  ];

  const renderApplicantCard = ({ item }: { item: JobApplicationItem }) => {
    const currentStatus = normalizeStatus(item.status);
    const pill = getStatusPill(currentStatus);
    const isUpdating = updatingId === item._id;

    return (
      <TouchableOpacity
        style={styles.card}
        activeOpacity={0.93}
        onPress={() =>
          navigation.navigate('CandidateDetails', {
            candidate: item,
            jobTitle,
            onStatusChange: (nextStatus: ApplicationStatus) =>
              handleStatusUpdate(item._id, nextStatus),
          })
        }
      >
        {/* Top Row: Initials Avatar + Name + Headline + Pill */}
        <View style={styles.cardTop}>
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>{getInitials(item.applicantName)}</Text>
          </View>

          <View style={styles.cardInfo}>
            <Text style={styles.name} numberOfLines={1}>
              {item.applicantName}
            </Text>

            <Text style={styles.headline} numberOfLines={1}>
              {item.relevantExperience ||
                item.expectedSalary ||
                item.applicantEmail}
            </Text>

            <View style={[styles.tagPill, { backgroundColor: pill.bg }]}>
              <Text style={[styles.tagPillText, { color: pill.color }]}>
                {pill.label}
              </Text>
            </View>
          </View>
        </View>

        {/* Applied Timestamp + Compact Email / Phone Icons */}
        <View style={styles.metaRow}>
          <Text style={styles.appliedText}>
            {formatRelativeTime(item.createdAt)}
          </Text>

          <View style={styles.iconGroup}>
            {item.applicantEmail ? (
              <TouchableOpacity
                style={styles.iconButton}
                onPress={() => handleOpenEmail(item.applicantEmail)}
                hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
                accessibilityLabel={`Email ${item.applicantName}`}
              >
                <Image
                  source={EMAIL_ICON}
                  style={styles.iconImage}
                  resizeMode="contain"
                />
              </TouchableOpacity>
            ) : null}

            {item.applicantContact ? (
              <TouchableOpacity
                style={styles.iconButton}
                onPress={() => handleOpenPhone(item.applicantContact)}
                hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
                accessibilityLabel={`Call ${item.applicantName}`}
              >
                <Image
                  source={PHONE_ICON}
                  style={styles.iconImage}
                  resizeMode="contain"
                />
              </TouchableOpacity>
            ) : null}
          </View>
        </View>

        {/* Reject / Shortlist Action Buttons */}
        <View style={styles.buttonRow}>
          <TouchableOpacity
            style={[
              styles.rejectBtn,
              currentStatus === 'rejected' && styles.rejectBtnSelected,
              isUpdating && styles.btnDisabled,
            ]}
            disabled={isUpdating}
            onPress={() => handleStatusUpdate(item._id, 'rejected')}
          >
            {isUpdating && currentStatus !== 'rejected' ? (
              <ActivityIndicator size="small" color="#B91C1C" />
            ) : (
              <Text
                style={[
                  styles.rejectBtnText,
                  currentStatus === 'rejected' && styles.whiteText,
                ]}
              >
                {currentStatus === 'rejected' ? 'Rejected' : 'Reject'}
              </Text>
            )}
          </TouchableOpacity>

          <TouchableOpacity
            style={[
              styles.shortlistBtn,
              currentStatus === 'accepted' && styles.shortlistBtnSelected,
              isUpdating && styles.btnDisabled,
            ]}
            disabled={isUpdating}
            onPress={() => handleStatusUpdate(item._id, 'accepted')}
          >
            {isUpdating && currentStatus !== 'accepted' ? (
              <ActivityIndicator size="small" color="#FFFFFF" />
            ) : (
              <Text style={styles.whiteText}>
                {currentStatus === 'accepted' ? 'Shortlisted' : 'Shortlist'}
              </Text>
            )}
          </TouchableOpacity>
        </View>
      </TouchableOpacity>
    );
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar barStyle="dark-content" />

      {/* Clean White Header */}
      <View style={styles.header}>
        <TouchableOpacity
          onPress={() => navigation.goBack()}
          style={styles.backBtn}
          hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
          accessibilityLabel="Back"
        >
          <Text style={styles.backChevron}>‹</Text>
        </TouchableOpacity>

        <View style={styles.headerTextWrap}>
          <Text style={styles.headerTitle} numberOfLines={1}>
            {jobTitle} Applicants
          </Text>
          <Text style={styles.headerSubtitle}>
            {counts.all} {counts.all === 1 ? 'candidate' : 'candidates'} applied
          </Text>
        </View>
      </View>

      {/* Filter Pills */}
      <View style={styles.filterBar}>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.filterContent}
        >
          {tabs.map((tab) => {
            const selected = activeTab === tab.key;
            return (
              <TouchableOpacity
                key={tab.key}
                style={[styles.filterPill, selected && styles.filterPillActive]}
                onPress={() => setActiveTab(tab.key)}
              >
                <Text
                  style={[
                    styles.filterPillText,
                    selected && styles.filterPillTextActive,
                  ]}
                >
                  {tab.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      </View>

      {loading ? (
        <View style={styles.centerState}>
          <ActivityIndicator size="large" color="#064E3B" />
          <Text style={styles.stateText}>Loading applicants...</Text>
        </View>
      ) : errorMsg ? (
        <View style={styles.centerState}>
          <Text style={styles.stateTitle}>Couldn’t load applicants</Text>
          <Text style={styles.stateText}>{errorMsg}</Text>
          <TouchableOpacity
            style={styles.retryBtn}
            onPress={() => fetchApplications(false)}
          >
            <Text style={styles.whiteText}>Try Again</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <FlatList
          data={filteredApplications}
          keyExtractor={(item) => item._id}
          renderItem={renderApplicantCard}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => fetchApplications(true)}
              tintColor="#064E3B"
              colors={['#064E3B']}
            />
          }
          ListEmptyComponent={
            <View style={styles.emptyCard}>
              <Text style={styles.stateTitle}>No applicants yet</Text>
              <Text style={styles.stateText}>
                {activeTab === 'all'
                  ? 'Candidates who apply to this job will appear here.'
                  : 'No candidates match this filter.'}
              </Text>
            </View>
          }
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#F4F6F5',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 14,
    paddingTop: 10,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  backBtn: {
    width: 32,
    height: 32,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 6,
  },
  backChevron: {
    fontSize: 30,
    lineHeight: 32,
    color: '#111827',
    fontWeight: '300',
  },
  headerTextWrap: {
    flex: 1,
  },
  headerTitle: {
    fontSize: 18,
    fontFamily: DISPLAY_FONT,
    fontWeight: '700',
    color: '#111827',
  },
  headerSubtitle: {
    fontSize: 12,
    fontFamily: STANDARD_FONT,
    color: '#6B7280',
    marginTop: 1,
  },
  filterBar: {
    backgroundColor: '#F4F6F5',
    paddingTop: 10,
    paddingBottom: 6,
  },
  filterContent: {
    paddingHorizontal: 14,
    gap: 8,
  },
  filterPill: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#D1D5DB',
  },
  filterPillActive: {
    backgroundColor: '#064E3B',
    borderColor: '#064E3B',
  },
  filterPillText: {
    fontSize: 12,
    fontFamily: STANDARD_FONT,
    fontWeight: '600',
    color: '#1F2937',
  },
  filterPillTextActive: {
    color: '#FFFFFF',
  },
  listContent: {
    padding: 14,
    paddingBottom: 28,
    gap: 12,
  },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    padding: 14,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 1,
  },
  cardTop: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  avatar: {
    width: 46,
    height: 46,
    borderRadius: 23,
    backgroundColor: '#E6F4EA',
    borderWidth: 1,
    borderColor: '#B7E1C4',
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    fontSize: 15,
    fontFamily: DISPLAY_FONT,
    fontWeight: '700',
    color: '#064E3B',
  },
  cardInfo: {
    flex: 1,
    marginLeft: 12,
  },
  name: {
    fontSize: 15,
    fontFamily: DISPLAY_FONT,
    fontWeight: '700',
    color: '#111827',
  },
  headline: {
    fontSize: 12,
    fontFamily: STANDARD_FONT,
    color: '#4B5563',
    marginTop: 2,
  },
  tagPill: {
    alignSelf: 'flex-start',
    marginTop: 6,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 6,
  },
  tagPillText: {
    fontSize: 11,
    fontFamily: STANDARD_FONT,
    fontWeight: '600',
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 12,
  },
  appliedText: {
    fontSize: 12,
    fontFamily: STANDARD_FONT,
    color: '#6B7280',
  },
  iconGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  iconButton: {
    width: 28,
    height: 28,
    borderRadius: 6,
    backgroundColor: '#F3F4F6',
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconImage: {
    width: 15,
    height: 15,
  },
  buttonRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 12,
  },
  rejectBtn: {
    flex: 1,
    height: 36,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#E5A9A9',
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  rejectBtnSelected: {
    backgroundColor: '#B91C1C',
    borderColor: '#B91C1C',
  },
  rejectBtnText: {
    fontSize: 13,
    fontFamily: DISPLAY_FONT,
    fontWeight: '600',
    color: '#B91C1C',
  },
  shortlistBtn: {
    flex: 1,
    height: 36,
    borderRadius: 8,
    backgroundColor: '#064E3B',
    alignItems: 'center',
    justifyContent: 'center',
  },
  shortlistBtnSelected: {
    backgroundColor: '#047857',
  },
  whiteText: {
    fontSize: 13,
    fontFamily: DISPLAY_FONT,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  btnDisabled: {
    opacity: 0.65,
  },
  centerState: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 24,
    gap: 8,
  },
  stateTitle: {
    fontSize: 16,
    fontFamily: DISPLAY_FONT,
    fontWeight: '700',
    color: '#111827',
  },
  stateText: {
    fontSize: 13,
    fontFamily: STANDARD_FONT,
    color: '#6B7280',
    textAlign: 'center',
  },
  retryBtn: {
    marginTop: 6,
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: 8,
    backgroundColor: '#064E3B',
  },
  emptyCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    padding: 24,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#E5E7EB',
    gap: 6,
  },
});