import { useNavigation, useRoute } from '@react-navigation/native';
import { Directory, File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import { useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Linking,
  Modal,
  Platform,
  Pressable,
  SafeAreaView,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { apiClient } from '../../api/api';
import {
  applicationService,
  ApplicationStatus,
  JobApplicationItem,
} from '../../api/applicationService';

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

function formatAppliedDate(isoDate?: string): string {
  if (!isoDate) return 'Not available';
  const parsed = new Date(isoDate);
  if (Number.isNaN(parsed.getTime())) return isoDate;
  return parsed.toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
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
      return { label: 'Pending', bg: '#FEF3C7', color: '#92400E' };
  }
}

function isHttpUrl(value?: string): boolean {
  return Boolean(value && /^https?:\/\//i.test(value.trim()));
}

function extractUrlFromPayload(data: any): string {
  const payload = data?.data ?? data;
  const candidate =
    payload?.url ??
    payload?.resumeUrl ??
    payload?.signedUrl ??
    payload?.presignedUrl ??
    '';
  return typeof candidate === 'string' ? candidate.trim() : '';
}

function buildResumeFileName(candidateName: string, url: string): string {
  const safeName =
    candidateName
      .trim()
      .replace(/[^a-zA-Z0-9_-]+/g, '_')
      .replace(/^_+|_+$/g, '') || 'Candidate';

  let ext = 'pdf';
  try {
    const pathname = new URL(url).pathname.toLowerCase();
    const match = pathname.match(/\.(pdf|doc|docx|png|jpg|jpeg|webp)$/i);
    if (match?.[1]) ext = match[1].toLowerCase();
  } catch {
    if (url.toLowerCase().includes('.docx')) ext = 'docx';
    else if (url.toLowerCase().includes('.doc')) ext = 'doc';
  }

  return `${safeName}_Resume.${ext}`;
}

export default function CandidateDetailsScreen() {
  const navigation = useNavigation<any>();
  const route = useRoute<any>();

  const initialCandidate: JobApplicationItem = route.params?.candidate;
  const jobTitle: string = route.params?.jobTitle ?? 'Job Role';
  const onStatusChange: ((nextStatus: ApplicationStatus) => void) | undefined =
    route.params?.onStatusChange;

  const [candidate, setCandidate] = useState<JobApplicationItem | undefined>(
    initialCandidate
      ? {
          ...initialCandidate,
          status: normalizeStatus(initialCandidate.status),
        }
      : undefined
  );
  const [downloading, setDownloading] = useState<boolean>(false);
  const [updatingStatus, setUpdatingStatus] = useState<boolean>(false);
  const [menuVisible, setMenuVisible] = useState<boolean>(false);

  if (!candidate) {
    return (
      <SafeAreaView style={styles.safeArea}>
        <StatusBar barStyle="light-content"  />

        <View style={styles.header}>
          <TouchableOpacity
            onPress={() => navigation.goBack()}
            style={styles.backBtn}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            accessibilityLabel="Go back"
          >
            <Text style={styles.backChevron}>‹</Text>
          </TouchableOpacity>

          <View style={styles.headerTextWrap}>
            <Text style={styles.headerTitle}>Application Details</Text>
          </View>
        </View>

        <View style={styles.centerFallback}>
          <Text style={styles.fallbackTitle}>Candidate not found</Text>
          <TouchableOpacity
            style={styles.backFallbackBtn}
            onPress={() => navigation.goBack()}
          >
            <Text style={styles.whiteBtnText}>Go Back</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  const currentStatus = normalizeStatus(candidate.status);
  const pill = getStatusPill(currentStatus);

  const handleUpdateStatus = async (nextStatus: ApplicationStatus) => {
    if (currentStatus === nextStatus || updatingStatus) return;

    const previousStatus = currentStatus;
    setUpdatingStatus(true);
    setCandidate((prev) => (prev ? { ...prev, status: nextStatus } : prev));

    try {
      const res = await applicationService.updateApplicationStatus(
        candidate._id,
        nextStatus
      );
      const serverStatus = normalizeStatus(res?.application?.status ?? nextStatus);
      setCandidate((prev) =>
        prev
          ? {
              ...prev,
              ...(res?.application ?? {}),
              status: serverStatus,
            }
          : prev
      );
      onStatusChange?.(serverStatus);
    } catch (err: any) {
      setCandidate((prev) =>
        prev ? { ...prev, status: previousStatus } : prev
      );
      Alert.alert(
        'Update failed',
        err?.response?.data?.message ||
          err?.message ||
          'Could not update application status.'
      );
    } finally {
      setUpdatingStatus(false);
    }
  };

  const handleOpenEmail = async () => {
    if (!candidate.applicantEmail) return;
    const url = `mailto:${candidate.applicantEmail}`;
    const supported = await Linking.canOpenURL(url);
    if (supported) {
      await Linking.openURL(url);
    } else {
      Alert.alert('Email', candidate.applicantEmail);
    }
  };

  const handleOpenPhone = async () => {
    if (!candidate.applicantContact) return;
    const cleaned = candidate.applicantContact.replace(/[^\d+]/g, '');
    const url = `tel:${cleaned}`;
    const supported = await Linking.canOpenURL(url);
    if (supported) {
      await Linking.openURL(url);
    } else {
      Alert.alert('Phone', candidate.applicantContact);
    }
  };

  const handleViewResume = () => {
    if (!candidate.resumeUrl) {
      Alert.alert('No Resume', 'This candidate did not attach a resume.');
      return;
    }

    navigation.navigate('resumeViewer', {
      applicationId: candidate._id,
      resumeUrl: candidate.resumeUrl,
      candidateName: candidate.applicantName,
    });
  };

  const handleDownloadResume = async () => {
    if (!candidate.resumeUrl) {
      Alert.alert('No Resume', 'This candidate did not attach a resume.');
      return;
    }

    try {
      setDownloading(true);

      let targetUrl = candidate.resumeUrl.trim();

      if (!isHttpUrl(targetUrl)) {
        const res = await apiClient.get(
          `/applications/${candidate._id}/resume-url`
        );
        targetUrl = extractUrlFromPayload(res?.data);
      }

      if (!isHttpUrl(targetUrl)) {
        throw new Error('No valid Cloudflare R2 resume URL available.');
      }

      const resumesDir = new Directory(Paths.cache, 'resumes');
      resumesDir.create({ intermediates: true, idempotent: true });

      const fileName = buildResumeFileName(candidate.applicantName, targetUrl);
      const destination = new File(resumesDir, fileName);

      if (destination.exists) {
        destination.delete();
      }

      const downloadedFile = await File.downloadFileAsync(
        targetUrl,
        destination
      );

      const canShare = await Sharing.isAvailableAsync();
      if (canShare) {
        await Sharing.shareAsync(downloadedFile.uri, {
          dialogTitle: `Save ${fileName}`,
        });
      } else {
        Alert.alert('Downloaded', `Saved to ${downloadedFile.uri}`);
      }
    } catch (err: any) {
      Alert.alert(
        'Download failed',
        err?.message || 'Could not download the resume from R2.'
      );
    } finally {
      setDownloading(false);
    }
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar barStyle="light-content"  />

      {/* Green Header */}
      <View style={styles.header}>
        <TouchableOpacity
          onPress={() => navigation.goBack()}
          style={styles.backBtn}
          hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
          accessibilityLabel="Go back"
        >
          <Text style={styles.backChevron}>‹</Text>
        </TouchableOpacity>

        <View style={styles.headerTextWrap}>
          <Text style={styles.headerTitle} numberOfLines={1}>
            Application Details
          </Text>
          <Text style={styles.headerSubtitle} numberOfLines={1}>
            {jobTitle}
          </Text>
        </View>

        <TouchableOpacity
          onPress={() => setMenuVisible(true)}
          style={styles.menuBtn}
          hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
          accessibilityLabel="More candidate actions"
        >
          <Text style={styles.menuDots}>•••</Text>
        </TouchableOpacity>
      </View>

      <ScrollView
        style={styles.body}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Profile Summary Card */}
        <View style={styles.profileCard}>
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>
              {getInitials(candidate.applicantName)}
            </Text>
          </View>

          <View style={styles.profileInfo}>
            <Text style={styles.candidateName}>{candidate.applicantName}</Text>
            <Text style={styles.appliedDate}>
              Applied on {formatAppliedDate(candidate.createdAt)}
            </Text>
            <View style={[styles.statusPill, { backgroundColor: pill.bg }]}>
              <Text style={[styles.statusPillText, { color: pill.color }]}>
                {pill.label}
              </Text>
            </View>
          </View>
        </View>

        {/* Quick Contact Actions */}
        <View style={styles.contactRow}>
          <TouchableOpacity
            style={[
              styles.contactBtn,
              !candidate.applicantEmail && styles.disabledBtn,
            ]}
            onPress={handleOpenEmail}
            disabled={!candidate.applicantEmail}
          >
            <Text style={styles.contactBtnText}>Email Candidate</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[
              styles.contactBtn,
              !candidate.applicantContact && styles.disabledBtn,
            ]}
            onPress={handleOpenPhone}
            disabled={!candidate.applicantContact}
          >
            <Text style={styles.contactBtnText}>Call Candidate</Text>
          </TouchableOpacity>
        </View>

        {/* Submitted Application Form Details */}
        <View style={styles.sectionCard}>
          <Text style={styles.sectionTitle}>Application Form</Text>

          <View style={styles.fieldBlock}>
            <Text style={styles.fieldLabel}>Full Name</Text>
            <Text style={styles.fieldValue}>
              {candidate.applicantName || 'Not provided'}
            </Text>
          </View>

          <View style={styles.divider} />

          <View style={styles.fieldBlock}>
            <Text style={styles.fieldLabel}>Email Address</Text>
            <Text style={styles.fieldValue}>
              {candidate.applicantEmail || 'Not provided'}
            </Text>
          </View>

          <View style={styles.divider} />

          <View style={styles.fieldBlock}>
            <Text style={styles.fieldLabel}>Contact Number</Text>
            <Text style={styles.fieldValue}>
              {candidate.applicantContact || 'Not provided'}
            </Text>
          </View>

          <View style={styles.divider} />

          <View style={styles.fieldBlock}>
            <Text style={styles.fieldLabel}>Expected Salary</Text>
            <Text style={styles.fieldValue}>
              {candidate.expectedSalary || 'Not specified'}
            </Text>
          </View>

          <View style={styles.divider} />

          <View style={styles.fieldBlock}>
            <Text style={styles.fieldLabel}>Relevant Experience</Text>
            <Text style={styles.fieldValue}>
              {candidate.relevantExperience || 'Not provided'}
            </Text>
          </View>

          <View style={styles.divider} />

          <View style={styles.fieldBlock}>
            <Text style={styles.fieldLabel}>Cover Note</Text>
            <Text style={styles.fieldValue}>
              {candidate.coverNote || 'No cover note included.'}
            </Text>
          </View>
        </View>

        {/* Resume / CV Card */}
        <View style={styles.sectionCard}>
          <Text style={styles.sectionTitle}>Resume / CV</Text>

          {candidate.resumeUrl ? (
            <View style={styles.resumeActions}>
              <TouchableOpacity
                style={styles.resumeBtn}
                activeOpacity={0.88}
                onPress={handleViewResume}
              >
                <View style={styles.resumeTextCol}>
                  <Text style={styles.resumeTitle}>View Resume</Text>
                  <Text style={styles.resumeSubtitle} numberOfLines={1}>
                    Opens in a separate viewer screen
                  </Text>
                </View>
                <Text style={styles.resumeArrow}>›</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.downloadBtn, downloading && styles.disabledBtn]}
                activeOpacity={0.88}
                onPress={handleDownloadResume}
                disabled={downloading}
              >
                {downloading ? (
                  <ActivityIndicator size="small" color="#FFFFFF" />
                ) : (
                  <Text style={styles.downloadBtnText}>Download Resume</Text>
                )}
              </TouchableOpacity>
            </View>
          ) : (
            <Text style={styles.fieldMuted}>No resume uploaded.</Text>
          )}
        </View>
      </ScrollView>

      {/* Bottom Decision Bar */}
      <View style={styles.bottomBar}>
        <TouchableOpacity
          style={[
            styles.rejectBtn,
            currentStatus === 'rejected' && styles.rejectBtnActive,
            updatingStatus && styles.disabledBtn,
          ]}
          disabled={updatingStatus}
          onPress={() => handleUpdateStatus('rejected')}
        >
          {updatingStatus && currentStatus !== 'rejected' ? (
            <ActivityIndicator size="small" color="#B91C1C" />
          ) : (
            <Text
              style={[
                styles.rejectBtnText,
                currentStatus === 'rejected' && styles.whiteBtnText,
              ]}
            >
              {currentStatus === 'rejected' ? 'Rejected' : 'Reject'}
            </Text>
          )}
        </TouchableOpacity>

        <TouchableOpacity
          style={[
            styles.shortlistBtn,
            currentStatus === 'accepted' && styles.shortlistBtnActive,
            updatingStatus && styles.disabledBtn,
          ]}
          disabled={updatingStatus}
          onPress={() => handleUpdateStatus('accepted')}
        >
          {updatingStatus && currentStatus !== 'accepted' ? (
            <ActivityIndicator size="small" color="#FFFFFF" />
          ) : (
            <Text style={styles.whiteBtnText}>
              {currentStatus === 'accepted' ? 'Shortlisted' : 'Shortlist'}
            </Text>
          )}
        </TouchableOpacity>
      </View>

      {/* Header Action Sheet */}
      <Modal
        visible={menuVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setMenuVisible(false)}
      >
        <Pressable
          style={styles.modalBackdrop}
          onPress={() => setMenuVisible(false)}
        >
          <View style={styles.sheetCard}>
            <Text style={styles.sheetTitle}>{candidate.applicantName}</Text>
            <Text style={styles.sheetSubtitle}>{jobTitle}</Text>

            {candidate.resumeUrl ? (
              <>
                <TouchableOpacity
                  style={styles.sheetItem}
                  onPress={() => {
                    setMenuVisible(false);
                    handleViewResume();
                  }}
                >
                  <Text style={styles.sheetItemText}>View Resume</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={styles.sheetItem}
                  onPress={() => {
                    setMenuVisible(false);
                    handleDownloadResume();
                  }}
                >
                  <Text style={styles.sheetItemText}>Download Resume</Text>
                </TouchableOpacity>
              </>
            ) : null}

            <TouchableOpacity
              style={styles.sheetItem}
              onPress={() => {
                setMenuVisible(false);
                handleUpdateStatus('reviewed');
              }}
            >
              <Text style={styles.sheetItemText}>Mark as Reviewed</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.sheetItem}
              onPress={() => {
                setMenuVisible(false);
                handleUpdateStatus('pending');
              }}
            >
              <Text style={styles.sheetItemText}>Reset to Pending</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.sheetCancel}
              onPress={() => setMenuVisible(false)}
            >
              <Text style={styles.sheetCancelText}>Close</Text>
            </TouchableOpacity>
          </View>
        </Pressable>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#064E3B',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#064E3B',
    paddingHorizontal: 14,
    paddingTop: 12,
    paddingBottom: 14,
    gap: 10,
  },
  backBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: 'rgba(255, 255, 255, 0.14)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  backChevron: {
    fontSize: 28,
    lineHeight: 30,
    color: '#FFFFFF',
    fontWeight: '300',
    marginTop: -2,
  },
  headerTextWrap: {
    flex: 1,
  },
  headerTitle: {
    fontSize: 18,
    fontFamily: DISPLAY_FONT,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  headerSubtitle: {
    fontSize: 12,
    fontFamily: STANDARD_FONT,
    color: '#D1FAE5',
    marginTop: 1,
  },
  menuBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: 'rgba(255, 255, 255, 0.14)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  menuDots: {
    fontSize: 12,
    letterSpacing: 1,
    color: '#FFFFFF',
    fontWeight: '700',
  },
  body: {
    flex: 1,
    backgroundColor: '#F4F6F5',
  },
  scrollContent: {
    padding: 14,
    paddingBottom: 28,
    gap: 12,
  },
  profileCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    padding: 16,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  avatar: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: '#E6F4EA',
    borderWidth: 1,
    borderColor: '#B7E1C4',
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    fontSize: 18,
    fontFamily: DISPLAY_FONT,
    fontWeight: '700',
    color: '#064E3B',
  },
  profileInfo: {
    flex: 1,
    marginLeft: 14,
  },
  candidateName: {
    fontSize: 18,
    fontFamily: DISPLAY_FONT,
    fontWeight: '700',
    color: '#111827',
  },
  appliedDate: {
    fontSize: 12,
    fontFamily: STANDARD_FONT,
    color: '#6B7280',
    marginTop: 2,
  },
  statusPill: {
    alignSelf: 'flex-start',
    marginTop: 8,
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: 999,
  },
  statusPillText: {
    fontSize: 11,
    fontFamily: DISPLAY_FONT,
    fontWeight: '700',
  },
  contactRow: {
    flexDirection: 'row',
    gap: 10,
  },
  contactBtn: {
    flex: 1,
    height: 40,
    borderRadius: 10,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#D1D5DB',
    alignItems: 'center',
    justifyContent: 'center',
  },
  disabledBtn: {
    opacity: 0.45,
  },
  contactBtnText: {
    fontSize: 13,
    fontFamily: DISPLAY_FONT,
    fontWeight: '600',
    color: '#064E3B',
  },
  sectionCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    padding: 16,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  sectionTitle: {
    fontSize: 15,
    fontFamily: DISPLAY_FONT,
    fontWeight: '700',
    color: '#111827',
    marginBottom: 12,
  },
  fieldBlock: {
    paddingVertical: 4,
  },
  fieldLabel: {
    fontSize: 11,
    fontFamily: DISPLAY_FONT,
    fontWeight: '600',
    color: '#6B7280',
    textTransform: 'uppercase',
    letterSpacing: 0.4,
    marginBottom: 4,
  },
  fieldValue: {
    fontSize: 14,
    fontFamily: STANDARD_FONT,
    color: '#111827',
    lineHeight: 20,
  },
  fieldMuted: {
    fontSize: 13,
    fontFamily: STANDARD_FONT,
    color: '#6B7280',
  },
  divider: {
    height: 1,
    backgroundColor: '#F3F4F6',
    marginVertical: 10,
  },
  resumeActions: {
    gap: 10,
  },
  resumeBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#ECFDF5',
    borderWidth: 1,
    borderColor: '#A7F3D0',
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  resumeTextCol: {
    flex: 1,
  },
  resumeTitle: {
    fontSize: 14,
    fontFamily: DISPLAY_FONT,
    fontWeight: '700',
    color: '#064E3B',
  },
  resumeSubtitle: {
    fontSize: 12,
    fontFamily: STANDARD_FONT,
    color: '#047857',
    marginTop: 2,
  },
  resumeArrow: {
    fontSize: 24,
    color: '#064E3B',
    marginLeft: 10,
  },
  downloadBtn: {
    height: 44,
    borderRadius: 10,
    backgroundColor: '#064E3B',
    alignItems: 'center',
    justifyContent: 'center',
  },
  downloadBtnText: {
    fontSize: 14,
    fontFamily: DISPLAY_FONT,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  bottomBar: {
    flexDirection: 'row',
    gap: 10,
    paddingHorizontal: 14,
    paddingVertical: 12,
    backgroundColor: '#FFFFFF',
    borderTopWidth: 1,
    borderTopColor: '#E5E7EB',
  },
  rejectBtn: {
    flex: 1,
    height: 44,
    borderRadius: 10,
    borderWidth: 1.5,
    borderColor: '#E5A9A9',
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  rejectBtnActive: {
    backgroundColor: '#B91C1C',
    borderColor: '#B91C1C',
  },
  rejectBtnText: {
    fontSize: 14,
    fontFamily: DISPLAY_FONT,
    fontWeight: '700',
    color: '#B91C1C',
  },
  shortlistBtn: {
    flex: 1,
    height: 44,
    borderRadius: 10,
    backgroundColor: '#064E3B',
    alignItems: 'center',
    justifyContent: 'center',
  },
  shortlistBtnActive: {
    backgroundColor: '#047857',
  },
  whiteBtnText: {
    fontSize: 14,
    fontFamily: DISPLAY_FONT,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  centerFallback: {
    flex: 1,
    backgroundColor: '#F4F6F5',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
  },
  fallbackTitle: {
    fontSize: 16,
    fontFamily: DISPLAY_FONT,
    fontWeight: '700',
    color: '#111827',
  },
  backFallbackBtn: {
    backgroundColor: '#064E3B',
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: 8,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(17, 24, 39, 0.45)',
    justifyContent: 'flex-end',
  },
  sheetCard: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 18,
    borderTopRightRadius: 18,
    padding: 16,
    paddingBottom: 28,
    gap: 8,
  },
  sheetTitle: {
    fontSize: 16,
    fontFamily: DISPLAY_FONT,
    fontWeight: '700',
    color: '#111827',
  },
  sheetSubtitle: {
    fontSize: 12,
    fontFamily: STANDARD_FONT,
    color: '#6B7280',
    marginBottom: 6,
  },
  sheetItem: {
    paddingVertical: 12,
    paddingHorizontal: 14,
    borderRadius: 10,
    backgroundColor: '#F4F6F5',
  },
  sheetItemText: {
    fontSize: 14,
    fontFamily: DISPLAY_FONT,
    fontWeight: '600',
    color: '#111827',
  },
  sheetCancel: {
    marginTop: 4,
    paddingVertical: 12,
    alignItems: 'center',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  sheetCancelText: {
    fontSize: 14,
    fontFamily: DISPLAY_FONT,
    fontWeight: '700',
    color: '#6B7280',
  },
});