import { useNavigation, useRoute } from '@react-navigation/native';
import { Directory, File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import { useCallback, useEffect, useMemo, useState } from 'react';
import {
    ActivityIndicator,
    Alert,
    Linking,
    Platform,
    SafeAreaView,
    StatusBar,
    StyleSheet,
    Text,
    TouchableOpacity,
    View,
} from 'react-native';
import { WebView } from 'react-native-webview';
import { apiClient } from '../../api/api'; // Adjust path to match your project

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

function isHttpUrl(value: string): boolean {
  return /^https?:\/\//i.test(value.trim());
}

function looksLikePdf(url: string): boolean {
  const lower = url.toLowerCase();
  return (
    lower.includes('.pdf') ||
    lower.includes('application/pdf') ||
    lower.includes('response-content-type=application%2fpdf')
  );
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
    if (match?.[1]) {
      ext = match[1].toLowerCase();
    }
  } catch {
    if (url.toLowerCase().includes('.docx')) ext = 'docx';
    else if (url.toLowerCase().includes('.doc')) ext = 'doc';
  }

  return `${safeName}_Resume.${ext}`;
}

export default function ResumeViewerScreen() {
  const navigation = useNavigation<any>();
  const route = useRoute<any>();

  const applicationId: string | undefined = route.params?.applicationId;
  const initialResumeUrl: string = route.params?.resumeUrl ?? '';
  const candidateName: string = route.params?.candidateName ?? 'Candidate';

  const [resolvedUrl, setResolvedUrl] = useState<string>(initialResumeUrl.trim());
  const [resolving, setResolving] = useState<boolean>(false);
  const [downloading, setDownloading] = useState<boolean>(false);
  const [webLoading, setWebLoading] = useState<boolean>(true);
  const [hasError, setHasError] = useState<boolean>(false);

  const resolveR2Url = useCallback(async () => {
    setHasError(false);
    const trimmedInitial = initialResumeUrl.trim();

    if (isHttpUrl(trimmedInitial)) {
      setResolvedUrl(trimmedInitial);
      return;
    }

    if (!applicationId) {
      setResolvedUrl('');
      setHasError(true);
      return;
    }

    try {
      setResolving(true);
      const res = await apiClient.get(`/applications/${applicationId}/resume-url`);
      const signed = extractUrlFromPayload(res?.data);
      if (signed && isHttpUrl(signed)) {
        setResolvedUrl(signed);
      } else {
        setResolvedUrl('');
        setHasError(true);
      }
    } catch {
      setResolvedUrl(isHttpUrl(trimmedInitial) ? trimmedInitial : '');
      setHasError(true);
    } finally {
      setResolving(false);
    }
  }, [applicationId, initialResumeUrl]);

  useEffect(() => {
    resolveR2Url();
  }, [resolveR2Url]);

  const viewerUrl = useMemo(() => {
    if (!resolvedUrl || !isHttpUrl(resolvedUrl)) return '';
    if (Platform.OS === 'android' && looksLikePdf(resolvedUrl)) {
      return `https://docs.google.com/gview?embedded=true&url=${encodeURIComponent(
        resolvedUrl
      )}`;
    }
    return resolvedUrl;
  }, [resolvedUrl]);

  const handleOpenExternal = async () => {
    const target = resolvedUrl || initialResumeUrl.trim();
    if (!target || !isHttpUrl(target)) {
      Alert.alert('Unavailable', 'No valid resume link is available.');
      return;
    }
    const supported = await Linking.canOpenURL(target);
    if (supported) {
      await Linking.openURL(target);
    } else {
      Alert.alert('Cannot open link', target);
    }
  };

  const handleDownloadResume = async () => {
    const targetUrl = resolvedUrl || initialResumeUrl.trim();
    if (!targetUrl || !isHttpUrl(targetUrl)) {
      Alert.alert('Unavailable', 'No valid R2 resume URL to download.');
      return;
    }

    try {
      setDownloading(true);

      const resumesDir = new Directory(Paths.cache, 'resumes');
      resumesDir.create({ intermediates: true, idempotent: true });

      const fileName = buildResumeFileName(candidateName, targetUrl);
      const destination = new File(resumesDir, fileName);

      // Remove stale copy if re-downloading the same filename
      if (destination.exists) {
        destination.delete();
      }

      const downloadedFile = await File.downloadFileAsync(targetUrl, destination);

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
        err?.message || 'Could not download the resume from R2. Try opening in browser.'
      );
    } finally {
      setDownloading(false);
    }
  };

  const hasValidUrl = Boolean(resolvedUrl && isHttpUrl(resolvedUrl));

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar barStyle="dark-content" />

      {/* Header */}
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
            {candidateName} — Resume
          </Text>
        </View>

        <View style={styles.headerActions}>
          {hasValidUrl ? (
            <>
              <TouchableOpacity
                onPress={handleDownloadResume}
                style={[styles.downloadBtn, downloading && styles.disabledAction]}
                disabled={downloading}
              >
                {downloading ? (
                  <ActivityIndicator size="small" color="#FFFFFF" />
                ) : (
                  <Text style={styles.downloadBtnText}>Download</Text>
                )}
              </TouchableOpacity>

              <TouchableOpacity onPress={handleOpenExternal} style={styles.openBtn}>
                <Text style={styles.openBtnText}>Open</Text>
              </TouchableOpacity>
            </>
          ) : null}
        </View>
      </View>

      {resolving ? (
        <View style={styles.centerState}>
          <ActivityIndicator size="large" color="#064E3B" />
          <Text style={styles.loadingText}>Preparing R2 resume link...</Text>
        </View>
      ) : !viewerUrl || hasError ? (
        <View style={styles.centerState}>
          <Text style={styles.errorTitle}>Couldn’t preview resume</Text>
          <Text style={styles.errorSubtitle}>
            The R2 link may have expired or require external viewing.
          </Text>

          <View style={styles.errorActions}>
            <TouchableOpacity style={styles.retryBtn} onPress={resolveR2Url}>
              <Text style={styles.btnText}>Retry</Text>
            </TouchableOpacity>

            {hasValidUrl || isHttpUrl(initialResumeUrl) ? (
              <>
                <TouchableOpacity
                  style={styles.downloadBtn}
                  onPress={handleDownloadResume}
                  disabled={downloading}
                >
                  <Text style={styles.btnText}>
                    {downloading ? 'Saving...' : 'Download'}
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={styles.externalBtn}
                  onPress={handleOpenExternal}
                >
                  <Text style={styles.btnText}>Open</Text>
                </TouchableOpacity>
              </>
            ) : null}
          </View>
        </View>
      ) : (
        <View style={styles.webViewWrap}>
          <WebView
            source={{ uri: viewerUrl }}
            onLoadStart={() => setWebLoading(true)}
            onLoadEnd={() => setWebLoading(false)}
            onError={() => {
              setWebLoading(false);
              setHasError(true);
            }}
            onHttpError={(e) => {
              if (e.nativeEvent.statusCode >= 400) {
                setWebLoading(false);
                setHasError(true);
              }
            }}
            startInLoadingState={false}
          />

          {webLoading ? (
            <View style={styles.loadingOverlay}>
              <ActivityIndicator size="large" color="#064E3B" />
              <Text style={styles.loadingText}>Loading resume...</Text>
            </View>
          ) : null}
        </View>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#FFFFFF',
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
    gap: 8,
  },
  backBtn: {
    width: 32,
    height: 32,
    alignItems: 'center',
    justifyContent: 'center',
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
    fontSize: 16,
    fontFamily: DISPLAY_FONT,
    fontWeight: '700',
    color: '#111827',
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  downloadBtn: {
    minWidth: 74,
    height: 30,
    paddingHorizontal: 10,
    borderRadius: 8,
    backgroundColor: '#064E3B',
    alignItems: 'center',
    justifyContent: 'center',
  },
  downloadBtnText: {
    fontSize: 12,
    fontFamily: DISPLAY_FONT,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  openBtn: {
    height: 30,
    paddingHorizontal: 10,
    borderRadius: 8,
    backgroundColor: '#ECFDF5',
    borderWidth: 1,
    borderColor: '#A7F3D0',
    alignItems: 'center',
    justifyContent: 'center',
  },
  openBtnText: {
    fontSize: 12,
    fontFamily: DISPLAY_FONT,
    fontWeight: '700',
    color: '#064E3B',
  },
  disabledAction: {
    opacity: 0.7,
  },
  webViewWrap: {
    flex: 1,
  },
  loadingOverlay: {
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
  },
  loadingText: {
    fontSize: 13,
    fontFamily: STANDARD_FONT,
    color: '#6B7280',
  },
  centerState: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 24,
    gap: 10,
  },
  errorTitle: {
    fontSize: 16,
    fontFamily: DISPLAY_FONT,
    fontWeight: '700',
    color: '#111827',
  },
  errorSubtitle: {
    fontSize: 13,
    fontFamily: STANDARD_FONT,
    color: '#6B7280',
    textAlign: 'center',
  },
  errorActions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: 10,
    marginTop: 6,
  },
  retryBtn: {
    backgroundColor: '#374151',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 8,
  },
  externalBtn: {
    backgroundColor: '#047857',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 8,
  },
  btnText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontFamily: DISPLAY_FONT,
    fontWeight: '700',
  },
});