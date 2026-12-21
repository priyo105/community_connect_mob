import { useFocusEffect, useNavigation } from '@react-navigation/native';
import { useCallback, useMemo, useState } from 'react';
import {
    ActivityIndicator,
    FlatList,
    Platform,
    RefreshControl,
    SafeAreaView,
    StatusBar,
    StyleSheet,
    Text,
    TextInput,
    TouchableOpacity,
    View,
} from 'react-native';
import { JobItem, jobsService } from '../../api/jobService';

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

function formatDeadline(isoDate?: string): string {
  if (!isoDate) return 'No deadline';
  const parsed = new Date(isoDate);
  if (Number.isNaN(parsed.getTime())) return isoDate;
  return parsed.toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

function getCategoryName(category?: JobItem['category']): string | undefined {
  if (!category) return undefined;
  if (typeof category === 'string') return category;
  return category.name;
}

function getStatusBadge(job: JobItem): {
  label: string;
  bg: string;
  color: string;
} {
  if (job.isExpired) {
    return { label: 'Expired', bg: '#FEE2E2', color: '#B91C1C' };
  }
  if (job.isActive === false) {
    return { label: 'Inactive', bg: '#E2E8F0', color: '#475569' };
  }
  return { label: 'Active', bg: '#D1FAE5', color: '#065F46' };
}

export default function PostedJobsScreen() {
  const navigation = useNavigation<any>();
  const [jobs, setJobs] = useState<JobItem[]>([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const fetchMyJobs = useCallback(async (isRefresh = false) => {
    try {
      if (isRefresh) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }
      setErrorMsg(null);

      const res = await jobsService.getMyJobs();
      setJobs(Array.isArray(res?.jobs) ? res.jobs : []);
    } catch (err: any) {
      setErrorMsg(
        err?.response?.data?.message ||
          err?.message ||
          'Could not load your posted jobs.'
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      fetchMyJobs(false);
    }, [fetchMyJobs])
  );

  const filteredJobs = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return jobs;
    return jobs.filter((job) => {
      const cat = getCategoryName(job.category)?.toLowerCase() ?? '';
      return (
        job.title?.toLowerCase().includes(q) ||
        job.companyName?.toLowerCase().includes(q) ||
        job.ukCity?.toLowerCase().includes(q) ||
        cat.includes(q)
      );
    });
  }, [jobs, search]);

  const activeCount = useMemo(
    () => jobs.filter((j) => j.isActive && !j.isExpired).length,
    [jobs]
  );

  const renderJobCard = ({ item }: { item: JobItem }) => {
    const status = getStatusBadge(item);
    const categoryName = getCategoryName(item.category);
    const count = typeof item.applicantCount === 'number' ? item.applicantCount : 0;

    return (
      <TouchableOpacity
        style={styles.card}
        activeOpacity={0.9}
        onPress={() =>
          navigation.navigate('JobApplicants', {
            jobId: item._id,
            jobTitle: item.title,
          })
        }
      >
        <View style={styles.cardHeader}>
          <View style={styles.titleCol}>
            <Text style={styles.jobTitle} numberOfLines={1}>
              {item.title}
            </Text>
            {item.companyName ? (
              <Text style={styles.companyName} numberOfLines={1}>
                {item.companyName}
              </Text>
            ) : null}
          </View>

          <View style={[styles.statusBadge, { backgroundColor: status.bg }]}>
            <Text style={[styles.statusText, { color: status.color }]}>
              {status.label}
            </Text>
          </View>
        </View>

        <Text style={styles.metaText} numberOfLines={1}>
          📍 {item.ukCity || 'UK'}
          {categoryName ? ` • ${categoryName}` : ''}
          {item.feedType === 'quick-gig' ? ' • Quick Gig' : ''}
        </Text>

        {item.salaryRange ? (
          <Text style={styles.metaText} numberOfLines={1}>
            💼 {item.salaryRange}
          </Text>
        ) : null}

        <View style={styles.applicantsRow}>
          <View style={styles.applicantsPill}>
            <Text style={styles.applicantsPillText}>
              👥 {count} {count === 1 ? 'Applicant' : 'Applicants'}
            </Text>
          </View>

          <Text style={styles.deadlineText}>
            Deadline: {formatDeadline(item.deadline)}
          </Text>
        </View>
      </TouchableOpacity>
    );
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar barStyle="light-content" />

      {/* Emerald Header */}
      <View style={styles.header}>
        <View style={styles.headerTopRow}>
          <TouchableOpacity
            onPress={() => navigation.goBack()}
            style={styles.backBtn}
            activeOpacity={0.8}
            accessibilityLabel="Go back"
          >
            <Text style={styles.backArrow}>←</Text>
          </TouchableOpacity>

          <Text style={styles.headerTitle}>My Job Listings</Text>

          <View style={styles.headerSpacer} />
        </View>

        <View style={styles.searchBar}>
          <Text style={styles.searchIcon}>🔍</Text>
          <TextInput
            value={search}
            onChangeText={setSearch}
            placeholder="Search title, company, or city..."
            placeholderTextColor="#A7F3D0"
            style={styles.searchInput}
            returnKeyType="search"
          />
          {search.length > 0 ? (
            <TouchableOpacity onPress={() => setSearch('')}>
              <Text style={styles.clearText}>✕</Text>
            </TouchableOpacity>
          ) : null}
        </View>
      </View>

      {loading ? (
        <View style={styles.centerState}>
          <ActivityIndicator size="large" color="#064E3B" />
          <Text style={styles.stateSubtext}>Loading your posted jobs...</Text>
        </View>
      ) : errorMsg ? (
        <View style={styles.centerState}>
          <Text style={styles.errorTitle}>Couldn’t load jobs</Text>
          <Text style={styles.stateSubtext}>{errorMsg}</Text>
          <TouchableOpacity
            style={styles.retryBtn}
            onPress={() => fetchMyJobs(false)}
          >
            <Text style={styles.retryBtnText}>Try Again</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <FlatList
          data={filteredJobs}
          keyExtractor={(item) => item._id}
          renderItem={renderJobCard}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => fetchMyJobs(true)}
              tintColor="#064E3B"
              colors={['#064E3B']}
            />
          }
          ListHeaderComponent={
            <View style={styles.summaryRow}>
              <View style={styles.countPill}>
                <Text style={styles.countPillText}>
                  Active Posts ({activeCount})
                </Text>
              </View>
              <Text style={styles.totalLabel}>
                {filteredJobs.length} {filteredJobs.length === 1 ? 'listing' : 'listings'}
              </Text>
            </View>
          }
          ListEmptyComponent={
            <View style={styles.emptyCard}>
              <Text style={styles.emptyTitle}>No job posts found</Text>
              <Text style={styles.stateSubtext}>
                {search.trim()
                  ? 'Try clearing your search filter.'
                  : 'Tap + to post your first job to the community.'}
              </Text>
            </View>
          }
        />
      )}

      {/* Floating + Post Job Button */}
      <TouchableOpacity
        style={styles.fab}
        activeOpacity={0.85}
        onPress={() => navigation.navigate('PostJob')}
        accessibilityLabel="Post a new job"
      >
        <Text style={styles.fabText}>+</Text>
      </TouchableOpacity>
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
    marginBottom: 14,
  },
  backBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: 'rgba(255, 255, 255, 0.14)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  backArrow: {
    color: '#FFFFFF',
    fontSize: 18,
    fontFamily: STANDARD_FONT,
    fontWeight: '600',
  },
  headerTitle: {
    color: '#FFFFFF',
    fontSize: 20,
    fontFamily: DISPLAY_FONT,
    fontWeight: '700',
  },
  headerSpacer: {
    width: 34,
    height: 34,
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.14)',
    borderRadius: 12,
    paddingHorizontal: 12,
    height: 42,
  },
  searchIcon: {
    fontSize: 14,
    marginRight: 8,
  },
  searchInput: {
    flex: 1,
    color: '#FFFFFF',
    fontSize: 14,
    fontFamily: STANDARD_FONT,
  },
  clearText: {
    color: '#D1FAE5',
    fontSize: 14,
    paddingHorizontal: 6,
    fontWeight: '700',
  },
  listContent: {
    paddingHorizontal: 16,
    paddingTop: 14,
    paddingBottom: 96,
    gap: 12,
  },
  summaryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  countPill: {
    backgroundColor: '#ECFDF5',
    borderWidth: 1,
    borderColor: '#A7F3D0',
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 999,
  },
  countPillText: {
    color: '#064E3B',
    fontSize: 12,
    fontFamily: DISPLAY_FONT,
    fontWeight: '700',
  },
  totalLabel: {
    color: '#64748B',
    fontSize: 12,
    fontFamily: STANDARD_FONT,
  },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 6,
    elevation: 2,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: 10,
    marginBottom: 6,
  },
  titleCol: {
    flex: 1,
  },
  jobTitle: {
    fontSize: 17,
    fontFamily: DISPLAY_FONT,
    fontWeight: '700',
    color: '#0F172A',
  },
  companyName: {
    fontSize: 13,
    fontFamily: STANDARD_FONT,
    color: '#64748B',
    marginTop: 2,
  },
  statusBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
  },
  statusText: {
    fontSize: 11,
    fontFamily: DISPLAY_FONT,
    fontWeight: '700',
  },
  metaText: {
    fontSize: 13,
    fontFamily: STANDARD_FONT,
    color: '#475569',
    marginTop: 4,
  },
  applicantsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 12,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: '#F1F5F9',
    gap: 8,
  },
  applicantsPill: {
    backgroundColor: '#ECFDF5',
    borderWidth: 1,
    borderColor: '#6EE7B7',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
  },
  applicantsPillText: {
    color: '#064E3B',
    fontSize: 13,
    fontFamily: DISPLAY_FONT,
    fontWeight: '700',
  },
  deadlineText: {
    fontSize: 12,
    fontFamily: STANDARD_FONT,
    color: '#64748B',
  },
  centerState: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 24,
    gap: 10,
  },
  errorTitle: {
    fontSize: 17,
    fontFamily: DISPLAY_FONT,
    fontWeight: '700',
    color: '#0F172A',
  },
  stateSubtext: {
    fontSize: 13,
    fontFamily: STANDARD_FONT,
    color: '#64748B',
    textAlign: 'center',
  },
  retryBtn: {
    marginTop: 4,
    backgroundColor: '#064E3B',
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: 10,
  },
  retryBtnText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontFamily: DISPLAY_FONT,
    fontWeight: '700',
  },
  emptyCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 24,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    gap: 6,
    marginTop: 8,
  },
  emptyTitle: {
    fontSize: 16,
    fontFamily: DISPLAY_FONT,
    fontWeight: '700',
    color: '#0F172A',
  },
  fab: {
    position: 'absolute',
    right: 20,
    bottom: 24,
    width: 54,
    height: 54,
    borderRadius: 27,
    backgroundColor: '#064E3B',
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.2,
    shadowRadius: 5,
  },
  fabText: {
    color: '#FFFFFF',
    fontSize: 28,
    lineHeight: 30,
    fontFamily: STANDARD_FONT,
    fontWeight: '400',
  },
});