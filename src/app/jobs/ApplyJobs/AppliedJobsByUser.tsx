import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import { useCallback, useMemo, useState } from 'react';
import {
    ActivityIndicator,
    FlatList,
    RefreshControl,
    StyleSheet,
    Text,
    TouchableOpacity,
    View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
    applicationService,
    JobApplicationItem,
    PopulatedJobSummary,
} from '../../api/applicationService';

type FilterTab = 'all' | 'active' | 'shortlisted' | 'expired';

function formatAppliedDate(dateStr?: string): string {
  if (!dateStr) return 'Recently';
  const d = new Date(dateStr);
  if (isNaN(d.getTime())) return 'Recently';

  const diffDays = Math.floor((Date.now() - d.getTime()) / (1000 * 60 * 60 * 24));
  if (diffDays <= 0) return 'Today';
  if (diffDays === 1) return '1 day ago';
  if (diffDays < 14) return `${diffDays} days ago`;

  return d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
}

function isApplicationClosed(
  app: JobApplicationItem,
  job: PopulatedJobSummary | null
): boolean {
  if (app.status === 'rejected') return true;
  if (!job) return false;
  if (job.isExpired || job.isActive === false) return true;
  if (job.deadline && new Date(job.deadline) < new Date()) return true;
  return false;
}

export default function AppliedJobsScreen() {
  const navigation = useNavigation<any>();
  const [applications, setApplications] = useState<JobApplicationItem[]>([]);
  const [totalCount, setTotalCount] = useState<number>(0);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [activeTab, setActiveTab] = useState<FilterTab>('all');

  const loadApplications = useCallback(async () => {
    try {
      const data = await applicationService.getMyApplications();
      const list = Array.isArray(data.applications) ? data.applications : [];
      setApplications(list);
      setTotalCount(typeof data.count === 'number' ? data.count : list.length);
    } catch (error) {
      console.error('Error fetching my applications:', error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadApplications();
    }, [loadApplications])
  );

  const onRefresh = () => {
    setRefreshing(true);
    loadApplications();
  };

  const counts = useMemo(() => {
    let active = 0;
    let shortlisted = 0;
    let expired = 0;

    for (const app of applications) {
      const job = typeof app.jobId === 'object' && app.jobId !== null ? app.jobId : null;
      const closed = isApplicationClosed(app, job);

      if (app.status === 'accepted' || app.status === 'reviewed') {
        shortlisted += 1;
      }
      if (closed) {
        expired += 1;
      } else {
        active += 1;
      }
    }

    return {
      all: totalCount || applications.length,
      active,
      shortlisted,
      expired,
    };
  }, [applications, totalCount]);

  const visibleApplications = useMemo(() => {
    return applications.filter((app) => {
      const job = typeof app.jobId === 'object' && app.jobId !== null ? app.jobId : null;
      const closed = isApplicationClosed(app, job);

      if (activeTab === 'active') return !closed;
      if (activeTab === 'shortlisted') {
        return app.status === 'accepted' || app.status === 'reviewed';
      }
      if (activeTab === 'expired') return closed;
      return true;
    });
  }, [applications, activeTab]);

  const renderStatusPill = (app: JobApplicationItem, closed: boolean) => {
    if (app.status === 'accepted') {
      return (
        <View style={[styles.badge, styles.badgeShortlisted]}>
          <Ionicons name="star" size={12} color="#0369A1" />
          <Text style={[styles.badgeText, { color: '#0369A1' }]}>Shortlisted</Text>
        </View>
      );
    }
    if (app.status === 'reviewed') {
      return (
        <View style={[styles.badge, styles.badgeShortlisted]}>
          <Ionicons name="eye-outline" size={13} color="#0369A1" />
          <Text style={[styles.badgeText, { color: '#0369A1' }]}>Reviewed</Text>
        </View>
      );
    }
    if (app.status === 'rejected') {
      return (
        <View style={[styles.badge, styles.badgeClosed]}>
          <Text style={[styles.badgeText, { color: '#64748B' }]}>Not Selected</Text>
        </View>
      );
    }
    if (closed) {
      return (
        <View style={[styles.badge, styles.badgeClosed]}>
          <Text style={[styles.badgeText, { color: '#64748B' }]}>Expired</Text>
        </View>
      );
    }
    // Default for 'pending' on an active job
    return (
      <View style={[styles.badge, styles.badgeApplied]}>
        <Ionicons name="checkmark" size={13} color="#065F46" />
        <Text style={[styles.badgeText, { color: '#065F46' }]}>Applied</Text>
      </View>
    );
  };

  const renderItem = ({ item }: { item: JobApplicationItem }) => {
    const job = typeof item.jobId === 'object' && item.jobId !== null ? item.jobId : null;
    const jobIdString = typeof item.jobId === 'string' ? item.jobId : job?._id;
    const closed = isApplicationClosed(item, job);
    const isGig = job?.feedType === 'quick_gig' || job?.feedType === 'quick-gig';

    return (
      <TouchableOpacity
        activeOpacity={0.85}
        style={[
          styles.card,
          !closed && styles.cardHighlight,
          closed && styles.cardDimmed,
        ]}
        onPress={() => {
          if (jobIdString) {
            navigation.navigate('JobDetail', {
              jobId: jobIdString,
              job,
              alreadyApplied: true,
              application: item,
            });
          }
        }}
      >
        {/* Top Row */}
        <View style={styles.cardTop}>
          <View style={styles.cardLeft}>
            <Text style={styles.title} numberOfLines={1}>
              {job?.title || 'Job Position'}
            </Text>
            <Text style={styles.company} numberOfLines={1}>
              {job?.companyName || 'Employer'}
            </Text>
          </View>

          <View style={styles.cardRight}>
            {renderStatusPill(item, closed)}
            {!!job?.ukCity && <Text style={styles.city}>{job.ukCity}</Text>}
          </View>
        </View>

        {/* Salary & Job Type Chips */}
        <View style={styles.chipsRow}>
          {!!job?.salaryRange && (
            <View style={[styles.chip, styles.chipGreen]}>
              <Text style={[styles.chipText, { color: '#065F46' }]}>{job.salaryRange}</Text>
            </View>
          )}

          <View style={[styles.chip, isGig ? styles.chipPurple : styles.chipBlue]}>
            <Text style={[styles.chipText, { color: isGig ? '#6D28D9' : '#1D4ED8' }]}>
              {isGig ? 'Short-Term Gig' : 'Standard Job'}
            </Text>
          </View>

          {!!item.expectedSalary && (
            <View style={[styles.chip, styles.chipNeutral]}>
              <Text style={[styles.chipText, { color: '#475569' }]}>
                Exp: {item.expectedSalary}
              </Text>
            </View>
          )}
        </View>

        {/* Footer Timeline */}
        <View style={styles.cardFooter}>
          <Text style={styles.footerText}>
            Applied {formatAppliedDate(item.createdAt)} •{' '}
            {closed ? 'Closed' : job?.isActive !== false ? 'Active Listing' : 'Closed'}
          </Text>
          <Ionicons name="chevron-forward" size={16} color="#94A3B8" />
        </View>
      </TouchableOpacity>
    );
  };

  return (
    <View style={styles.screen}>
      {/* Emerald Header */}
      <SafeAreaView edges={['top']} style={styles.header}>
        <View style={styles.headerInner}>
          <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
            <Ionicons name="chevron-back" size={24} color="#FFFFFF" />
          </TouchableOpacity>
          <View>
            <Text style={styles.headerTitle}>Applied Jobs</Text>
            <Text style={styles.headerSubtitle}>
              {counts.all} {counts.all === 1 ? 'application submitted' : 'applications submitted'}
            </Text>
          </View>
        </View>
      </SafeAreaView>

      {/* Filter Pills */}
      <View style={styles.filterBar}>
        {(
          [
            { key: 'all', label: `All (${counts.all})` },
            { key: 'active', label: `Active (${counts.active})` },
            { key: 'shortlisted', label: `Shortlisted (${counts.shortlisted})` },
            { key: 'expired', label: `Expired (${counts.expired})` },
          ] as { key: FilterTab; label: string }[]
        ).map((pill) => {
          const isSelected = activeTab === pill.key;
          return (
            <TouchableOpacity
              key={pill.key}
              style={[styles.pill, isSelected && styles.pillSelected]}
              onPress={() => setActiveTab(pill.key)}
            >
              {isSelected && <Ionicons name="checkmark" size={14} color="#FFFFFF" />}
              <Text style={[styles.pillLabel, isSelected && styles.pillLabelSelected]}>
                {pill.label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>

      {/* List */}
      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color="#064E3B" />
        </View>
      ) : (
        <FlatList
          data={visibleApplications}
          keyExtractor={(item) => item._id}
          renderItem={renderItem}
          contentContainerStyle={styles.list}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={onRefresh}
              tintColor="#064E3B"
            />
          }
          ListEmptyComponent={
            <View style={styles.empty}>
              <Ionicons name="briefcase-outline" size={44} color="#94A3B8" />
              <Text style={styles.emptyTitle}>No applications found</Text>
              <Text style={styles.emptyDesc}>
                Applications matching this filter will appear here.
              </Text>
            </View>
          }
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: '#F8FAFC',
  },
  header: {
    backgroundColor: '#064E3B',
    borderBottomLeftRadius: 20,
    borderBottomRightRadius: 20,
    paddingHorizontal: 16,
    paddingBottom: 18,
  },
  headerInner: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 6,
  },
  backButton: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: 'rgba(255,255,255,0.12)',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  headerTitle: {
    fontSize: 22,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  headerSubtitle: {
    fontSize: 13,
    color: '#A7F3D0',
    marginTop: 2,
  },
  filterBar: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 20,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  pillSelected: {
    backgroundColor: '#064E3B',
    borderColor: '#064E3B',
  },
  pillLabel: {
    fontSize: 13,
    fontWeight: '600',
    color: '#334155',
  },
  pillLabelSelected: {
    color: '#FFFFFF',
  },
  list: {
    paddingHorizontal: 16,
    paddingBottom: 32,
    gap: 14,
  },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    shadowColor: '#0F172A',
    shadowOpacity: 0.04,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 2 },
    elevation: 2,
  },
  cardHighlight: {
    borderColor: '#6EE7B7',
    backgroundColor: '#F0FDF9',
  },
  cardDimmed: {
    opacity: 0.75,
  },
  cardTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: 10,
  },
  cardLeft: {
    flex: 1,
  },
  title: {
    fontSize: 17,
    fontWeight: '700',
    color: '#0F172A',
  },
  company: {
    fontSize: 13.5,
    color: '#475569',
    marginTop: 2,
  },
  cardRight: {
    alignItems: 'flex-end',
  },
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    borderWidth: 1,
  },
  badgeApplied: {
    backgroundColor: '#ECFDF5',
    borderColor: '#6EE7B7',
  },
  badgeShortlisted: {
    backgroundColor: '#E0F2FE',
    borderColor: '#7DD3FC',
  },
  badgeClosed: {
    backgroundColor: '#F1F5F9',
    borderColor: '#CBD5E1',
  },
  badgeText: {
    fontSize: 12,
    fontWeight: '600',
  },
  city: {
    fontSize: 12,
    color: '#64748B',
    marginTop: 5,
  },
  chipsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 12,
  },
  chip: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
  },
  chipGreen: {
    backgroundColor: '#DCFCE7',
  },
  chipBlue: {
    backgroundColor: '#DBEAFE',
  },
  chipPurple: {
    backgroundColor: '#EDE9FE',
  },
  chipNeutral: {
    backgroundColor: '#F1F5F9',
  },
  chipText: {
    fontSize: 12,
    fontWeight: '600',
  },
  cardFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderTopWidth: 1,
    borderTopColor: '#E2E8F0',
    marginTop: 12,
    paddingTop: 10,
  },
  footerText: {
    fontSize: 12.5,
    color: '#64748B',
  },
  center: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  empty: {
    alignItems: 'center',
    paddingVertical: 60,
    paddingHorizontal: 24,
  },
  emptyTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: '#1E293B',
    marginTop: 12,
  },
  emptyDesc: {
    fontSize: 13.5,
    color: '#64748B',
    textAlign: 'center',
    marginTop: 6,
  },
});