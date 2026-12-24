import { useCallback, useEffect, useState } from 'react';
import {
    ActivityIndicator,
    Alert,
    Image,
    Modal,
    Platform,
    SafeAreaView,
    StyleSheet,
    Text,
    TextInput,
    TouchableOpacity,
    View,
} from 'react-native';
import { MARRIAGE_BASE_URL } from '../api/apiUrls';
import { MatchFeedItem, nikahService } from '../api/matchingService';

interface MatchFeedScreenProps {
  activeProfileId: string;
  onOpenProfileDetail?: (item: MatchFeedItem) => void;
}

function getAge(dobIso?: string): number | null {
  if (!dobIso) return null;
  const dob = new Date(`${dobIso}T00:00:00`);
  if (Number.isNaN(dob.getTime())) return null;
  const now = new Date();
  let age = now.getFullYear() - dob.getFullYear();
  const m = now.getMonth() - dob.getMonth();
  if (m < 0 || (m === 0 && now.getDate() < dob.getDate())) age--;
  return age;
}

function normalizeImageUrl(rawUrl: string): string {
  const trimmed = rawUrl.trim();
  if (!trimmed) return '';

  const baseClean = (MARRIAGE_BASE_URL || '').replace(/\/$/, '');

  // Convert relative paths like "/uploads/avatar.jpg" into full URLs
  let resolved = trimmed;
  if (trimmed.startsWith('/')) {
    resolved = baseClean ? `${baseClean}${trimmed}` : trimmed;
  }

  // Rewrite localhost/127.0.0.1 for mobile devices/emulators
  if (/^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?/i.test(resolved)) {
    const baseHostMatch = baseClean.match(/^(https?:\/\/[^/]+)/i);
    if (baseHostMatch && !/localhost|127\.0\.0\.1/i.test(baseHostMatch[1])) {
      resolved = resolved.replace(/^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?/i, baseHostMatch[1]);
    } else if (Platform.OS === 'android') {
      resolved = resolved.replace(/localhost|127\.0\.0\.1/i, '10.0.2.2');
    }
  }

  return resolved;
}

function getPrimaryPhoto(item: MatchFeedItem): string | null {
  const profileAny = item.profile as any;
  const candidates: any[] =
    profileAny?.photos ||
    profileAny?.images ||
    profileAny?.photoUrls ||
    profileAny?.profilePhotos ||
    [];

  if (!Array.isArray(candidates) || candidates.length === 0) return null;

  const primaryObj =
    candidates.find((p) => typeof p === 'object' && p?.isPrimary) ?? candidates[0];

  const raw =
    typeof primaryObj === 'string'
      ? primaryObj
      : primaryObj?.url ||
        primaryObj?.uri ||
        primaryObj?.secure_url ||
        primaryObj?.path ||
        null;

  if (!raw || typeof raw !== 'string') return null;

  const normalized = normalizeImageUrl(raw);
  return normalized || null;
}

export default function MatchFeedScreen({
  activeProfileId,
  onOpenProfileDetail,
}: MatchFeedScreenProps) {
  const [matches, setMatches] = useState<MatchFeedItem[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [includeOutside, setIncludeOutside] = useState(false);
  const [promptOutside, setPromptOutside] = useState(false);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const [imageFailed, setImageFailed] = useState(false);

  // Direct Message Modal state
  const [messageModalVisible, setMessageModalVisible] = useState(false);
  const [messageText, setMessageText] = useState('');
  const [paywallVisible, setPaywallVisible] = useState(false);

  const loadMatches = useCallback(
    async (outsideFlag: boolean) => {
      setLoading(true);
      setImageFailed(false);
      try {
        const res = await nikahService.getMatches(activeProfileId, {
          includeOutside: outsideFlag,
          page: 1,
          limit: 20,
        });
        console.log(
          '[MatchFeedScreen] First match photo raw:',
          JSON.stringify(res.matches?.[0]?.profile?.photos ?? null)
        );
        setMatches(res.matches);
        setCurrentIndex(0);
        setPromptOutside(res.promptOutsidePreferences);
      } catch {
        Alert.alert('Error', 'Could not load matches right now. Please try again.');
      } finally {
        setLoading(false);
      }
    },
    [activeProfileId]
  );

  useEffect(() => {
    loadMatches(includeOutside);
  }, [includeOutside, loadMatches]);

  const currentItem = matches[currentIndex] ?? null;
  const photoUri = currentItem ? getPrimaryPhoto(currentItem) : null;

  useEffect(() => {
    setImageFailed(false);
  }, [currentIndex, currentItem?.profile?._id]);

  const advanceCard = () => {
    setImageFailed(false);
    setCurrentIndex((prev) => prev + 1);
  };

  const handlePass = async () => {
    if (!currentItem || actionLoading) return;
    setActionLoading(true);
    try {
      await nikahService.passMatch(activeProfileId, currentItem.profile._id);
      advanceCard();
    } catch {
      Alert.alert('Error', 'Failed to pass profile.');
    } finally {
      setActionLoading(false);
    }
  };

  const handleLike = async () => {
    if (!currentItem || actionLoading) return;
    setActionLoading(true);
    try {
      const res = await nikahService.sendLike(activeProfileId, currentItem.profile._id);
      if (res.isMutualMatch) {
        Alert.alert(
          'It’s a Match!',
          `You and ${currentItem.profile.fullName} liked each other. You can now message for free.`
        );
      }
      advanceCard();
    } catch {
      Alert.alert('Error', 'Failed to send interest.');
    } finally {
      setActionLoading(false);
    }
  };

  const handleSendDirectMessage = async () => {
    if (!currentItem || !messageText.trim() || actionLoading) return;
    setActionLoading(true);
    try {
      await nikahService.sendMessage(
        activeProfileId,
        currentItem.profile._id,
        messageText.trim()
      );
      setMessageModalVisible(false);
      setMessageText('');
      Alert.alert('Sent', 'Your message has been delivered.');
    } catch (error: any) {
      if (error?.response?.status === 402) {
        setMessageModalVisible(false);
        setPaywallVisible(true);
      } else {
        Alert.alert('Error', error?.response?.data?.error || 'Could not send message.');
      }
    } finally {
      setActionLoading(false);
    }
  };

  if (loading) {
    return (
      <SafeAreaView style={styles.centered}>
        <ActivityIndicator size="large" color="#0F5132" />
        <Text style={styles.loadingText}>Finding compatible matches...</Text>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      {/* Top Bar */}
      <View style={styles.header}>
        <Text style={styles.brandTitle}>Explore</Text>
        <TouchableOpacity
          style={styles.filterPill}
          onPress={() => setIncludeOutside((prev) => !prev)}
        >
          <Text style={styles.filterPillText}>
            {includeOutside ? 'All Nearby' : 'Strict Prefs'}
          </Text>
        </TouchableOpacity>
      </View>

      {/* Low Match Fallback Banner */}
      {promptOutside && !includeOutside && (
        <TouchableOpacity
          style={styles.fallbackBanner}
          onPress={() => setIncludeOutside(true)}
        >
          <Text style={styles.fallbackTitle}>Few strict matches right now</Text>
          <Text style={styles.fallbackAction}>Tap to see outside preferences →</Text>
        </TouchableOpacity>
      )}

      {/* Main Card */}
      {currentItem ? (
        <View style={styles.cardWrapper}>
          <TouchableOpacity
            activeOpacity={0.95}
            style={styles.card}
            onPress={() => onOpenProfileDetail?.(currentItem)}
          >
            {photoUri && !imageFailed ? (
              <Image
                key={photoUri}
                source={{ uri: photoUri }}
                style={styles.photo}
                resizeMode="cover"
                onError={(e) => {
                  console.log(
                    '[MatchFeedScreen] IMAGE LOAD ERROR:',
                    photoUri,
                    e.nativeEvent?.error
                  );
                  setImageFailed(true);
                }}
              />
            ) : (
              <View style={styles.photoPlaceholder}>
                <Text style={styles.placeholderInitial}>
                  {currentItem.profile.fullName?.charAt(0) || '?'}
                </Text>
              </View>
            )}

            {/* Top Badges */}
            <View style={styles.topBadges}>
              <View style={styles.scoreBadge}>
                <Text style={styles.scoreBadgeText}>
                  {currentItem.matchScore}% Match
                </Text>
              </View>
              {!currentItem.insidePreferences && (
                <View style={styles.outsideBadge}>
                  <Text style={styles.outsideBadgeText}>Outside Preferences</Text>
                </View>
              )}
            </View>

            {/* Bottom Info Overlay */}
            <View style={styles.cardFooter}>
              <Text style={styles.nameText}>
                {currentItem.profile.fullName}
                {getAge(currentItem.profile.dateOfBirth)
                  ? `, ${getAge(currentItem.profile.dateOfBirth)}`
                  : ''}
              </Text>
              <Text style={styles.metaText}>
                {[
                  currentItem.profile.homeDistrict,
                  currentItem.profile.familyLocation,
                ]
                  .filter(Boolean)
                  .join(' • ')}
              </Text>

              {currentItem.matchHighlights?.length > 0 && (
                <View style={styles.tagsRow}>
                  {currentItem.matchHighlights.slice(0, 3).map((tag: string) => (
                    <View key={tag} style={styles.tag}>
                      <Text style={styles.tagText}>{tag}</Text>
                    </View>
                  ))}
                </View>
              )}
            </View>
          </TouchableOpacity>

          {/* Action Bar */}
          <View style={styles.actionsRow}>
            <TouchableOpacity
              style={[styles.circleBtn, styles.passBtn]}
              onPress={handlePass}
              disabled={actionLoading}
            >
              <Text style={styles.passIcon}>✕</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.primaryBtn, styles.likeBtn]}
              onPress={handleLike}
              disabled={actionLoading}
            >
              <Text style={styles.likeBtnText}>Send Like</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.circleBtn, styles.dmBtn]}
              onPress={() => setMessageModalVisible(true)}
              disabled={actionLoading}
            >
              <Text style={styles.dmIcon}>✉</Text>
            </TouchableOpacity>
          </View>
        </View>
      ) : (
        <View style={styles.centered}>
          <Text style={styles.emptyTitle}>No more profiles for now</Text>
          {!includeOutside ? (
            <TouchableOpacity
              style={styles.emptyBtn}
              onPress={() => setIncludeOutside(true)}
            >
              <Text style={styles.emptyBtnText}>See outside preferences</Text>
            </TouchableOpacity>
          ) : (
            <TouchableOpacity
              style={styles.emptyBtn}
              onPress={() => loadMatches(true)}
            >
              <Text style={styles.emptyBtnText}>Refresh Feed</Text>
            </TouchableOpacity>
          )}
        </View>
      )}

      {/* Direct Message Composer Modal */}
      <Modal
        visible={messageModalVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setMessageModalVisible(false)}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>
              Message {currentItem?.profile.fullName}
            </Text>
            <TextInput
              style={styles.messageInput}
              placeholder="Assalamu Alaikum, I liked your profile..."
              multiline
              value={messageText}
              onChangeText={setMessageText}
            />
            <View style={styles.modalActions}>
              <TouchableOpacity
                style={styles.modalCancel}
                onPress={() => setMessageModalVisible(false)}
              >
                <Text style={styles.modalCancelText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.modalSend}
                onPress={handleSendDirectMessage}
                disabled={actionLoading || !messageText.trim()}
              >
                <Text style={styles.modalSendText}>Send</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* 402 Paywall Modal */}
      <Modal
        visible={paywallVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setPaywallVisible(false)}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>Direct Message</Text>
            <Text style={styles.paywallBody}>
              Messaging before a mutual match requires a subscription or direct
              message credit. You can still send a free Like to match first.
            </Text>
            <TouchableOpacity
              style={styles.modalSend}
              onPress={() => setPaywallVisible(false)}
            >
              <Text style={styles.modalSendText}>Got it</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F7F5F0' },
  centered: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24 },
  loadingText: { marginTop: 12, color: '#4B5563', fontSize: 15 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 10,
  },
  brandTitle: { fontSize: 26, fontWeight: '700', color: '#0F5132' },
  filterPill: {
    backgroundColor: '#E8F3EC',
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 20,
  },
  filterPillText: { color: '#0F5132', fontWeight: '600', fontSize: 13 },
  fallbackBanner: {
    marginHorizontal: 20,
    marginBottom: 10,
    backgroundColor: '#FEF3C7',
    borderRadius: 12,
    padding: 12,
    borderWidth: 1,
    borderColor: '#FDE68A',
  },
  fallbackTitle: { fontSize: 13, fontWeight: '700', color: '#92400E' },
  fallbackAction: { fontSize: 13, color: '#B45309', marginTop: 2 },
  cardWrapper: { flex: 1, paddingHorizontal: 16, paddingBottom: 16 },
  card: {
    flex: 1,
    minHeight: 420,
    borderRadius: 24,
    overflow: 'hidden',
    backgroundColor: '#1F2937',
    position: 'relative',
  },
  photo: { width: '100%', height: '100%' },
  photoPlaceholder: {
    flex: 1,
    minHeight: 420,
    backgroundColor: '#0F5132',
    alignItems: 'center',
    justifyContent: 'center',
  },
  placeholderInitial: { fontSize: 72, color: '#FFFFFF', fontWeight: '700' },
  topBadges: {
    position: 'absolute',
    top: 16,
    left: 16,
    right: 16,
    flexDirection: 'row',
    gap: 8,
  },
  scoreBadge: {
    backgroundColor: 'rgba(15, 81, 50, 0.92)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
  },
  scoreBadgeText: { color: '#FFFFFF', fontWeight: '700', fontSize: 13 },
  outsideBadge: {
    backgroundColor: 'rgba(0, 0, 0, 0.65)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
  },
  outsideBadgeText: { color: '#FDE68A', fontWeight: '600', fontSize: 12 },
  cardFooter: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    padding: 20,
    backgroundColor: 'rgba(0, 0, 0, 0.52)',
  },
  nameText: { color: '#FFFFFF', fontSize: 28, fontWeight: '700' },
  metaText: { color: '#E5E7EB', fontSize: 15, marginTop: 4 },
  tagsRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 12 },
  tag: {
    backgroundColor: 'rgba(255, 255, 255, 0.22)',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 14,
  },
  tagText: { color: '#FFFFFF', fontSize: 12, fontWeight: '600' },
  actionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 16,
    paddingHorizontal: 6,
    gap: 12,
  },
  circleBtn: {
    width: 58,
    height: 58,
    borderRadius: 29,
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 2,
  },
  passBtn: { backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: '#E5E7EB' },
  passIcon: { fontSize: 24, color: '#DC2626', fontWeight: '700' },
  primaryBtn: {
    flex: 1,
    height: 58,
    borderRadius: 29,
    alignItems: 'center',
    justifyContent: 'center',
  },
  likeBtn: { backgroundColor: '#0F5132' },
  likeBtnText: { color: '#FFFFFF', fontSize: 17, fontWeight: '700' },
  dmBtn: { backgroundColor: '#D4AF37' },
  dmIcon: { fontSize: 22, color: '#FFFFFF' },
  emptyTitle: { fontSize: 18, fontWeight: '700', color: '#1F2937', marginBottom: 14 },
  emptyBtn: {
    backgroundColor: '#0F5132',
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 24,
  },
  emptyBtnText: { color: '#FFFFFF', fontWeight: '700', fontSize: 15 },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    padding: 20,
  },
  modalCard: { backgroundColor: '#FFFFFF', borderRadius: 20, padding: 20 },
  modalTitle: { fontSize: 19, fontWeight: '700', color: '#111827', marginBottom: 10 },
  paywallBody: { fontSize: 14, color: '#4B5563', lineHeight: 20, marginBottom: 16 },
  messageInput: {
    borderWidth: 1,
    borderColor: '#D1D5DB',
    borderRadius: 12,
    minHeight: 96,
    padding: 12,
    textAlignVertical: 'top',
    fontSize: 15,
    marginBottom: 14,
  },
  modalActions: { flexDirection: 'row', justifyContent: 'flex-end', gap: 10 },
  modalCancel: { paddingHorizontal: 16, paddingVertical: 10 },
  modalCancelText: { color: '#6B7280', fontWeight: '600' },
  modalSend: {
    backgroundColor: '#0F5132',
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 10,
    alignItems: 'center',
  },
  modalSendText: { color: '#FFFFFF', fontWeight: '700' },
});