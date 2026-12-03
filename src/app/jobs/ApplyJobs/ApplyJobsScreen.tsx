import React, { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Animated,
  Easing,
  KeyboardAvoidingView,
  Platform,
  SafeAreaView,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as DocumentPicker from 'expo-document-picker';
import { useNavigation, useRoute, RouteProp } from '@react-navigation/native';
import { applicationService } from '../../api/applicationService';
import { JobItem } from '../../api/jobService';
import {
  formatFileSize,
  PickedResumeFile,
  uploadResumeToBackend,
  validateResumeFile,
} from '../../utlis/uploadDirectToR2';
import {
  buildApplyJobPayload,
  validateContactStep,
} from '../../utlis/applicationValidation';

const COLORS = {
  emerald: '#064E3B',
  emeraldMid: '#047857',
  emeraldLight: '#ECFDF5',
  emeraldBorder: '#A7F3D0',
  crimson: '#DC2626',
  background: '#F8FAFC',
  white: '#FFFFFF',
  textPrimary: '#0F172A',
  textSecondary: '#475569',
  textMuted: '#94A3B8',
  border: '#E2E8F0',
  borderFocus: '#064E3B',
  error: '#DC2626',
  pdfBadgeBg: '#FEE2E2',
  pdfBadgeText: '#DC2626',
};

type ApplyJobRouteParams = {
  ApplyJob: {
    job: JobItem;
    defaultName?: string;
    defaultEmail?: string;
    defaultPhone?: string;
  };
};

const STEPS = [
  { id: 1, label: 'Contact' },
  { id: 2, label: 'Experience' },
  { id: 3, label: 'Finalize' },
];

export default function ApplyJobScreen() {
  const navigation = useNavigation<any>();
  const route = useRoute<RouteProp<ApplyJobRouteParams, 'ApplyJob'>>();
  const { job, defaultName = '', defaultEmail = '', defaultPhone = '' } = route.params;

  const [currentStep, setCurrentStep] = useState<1 | 2 | 3>(1);

  // Step 1: Contact Details
  const [applicantName, setApplicantName] = useState(defaultName);
  const [phoneNumber, setPhoneNumber] = useState(defaultPhone);
  const [applicantEmail, setApplicantEmail] = useState(defaultEmail);

  // Step 2: Professional Info
  const [relevantExperience, setRelevantExperience] = useState('');
  const [expectedSalary, setExpectedSalary] = useState('');
  const [coverNote, setCoverNote] = useState('');

  // Step 3: Finalize Application
  const [resumeFile, setResumeFile] = useState<PickedResumeFile | null>(null);
  const [portfolioUrl, setPortfolioUrl] = useState('');

  // UI, Validation & Submission/Success States
  const [focusedField, setFocusedField] = useState<string | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const [showSuccessScreen, setShowSuccessScreen] = useState(false);

  // Submitting animation refs
  const pulseScale = useRef(new Animated.Value(1)).current;
  const pulseOpacity = useRef(new Animated.Value(0.45)).current;
  const planeOffset = useRef(new Animated.Value(0)).current;

  // Success entrance animation refs
  const checkScale = useRef(new Animated.Value(0.35)).current;
  const successOpacity = useRef(new Animated.Value(0)).current;
  const successTranslateY = useRef(new Animated.Value(18)).current;

  useEffect(() => {
    if (!showSuccessScreen || !submitting) return;

    const pulseLoop = Animated.loop(
      Animated.parallel([
        Animated.timing(pulseScale, {
          toValue: 1.55,
          duration: 1100,
          easing: Easing.out(Easing.ease),
          useNativeDriver: true,
        }),
        Animated.timing(pulseOpacity, {
          toValue: 0,
          duration: 1100,
          easing: Easing.out(Easing.ease),
          useNativeDriver: true,
        }),
      ])
    );

    const floatLoop = Animated.loop(
      Animated.sequence([
        Animated.timing(planeOffset, {
          toValue: -7,
          duration: 650,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
        Animated.timing(planeOffset, {
          toValue: 5,
          duration: 650,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
      ])
    );

    pulseLoop.start();
    floatLoop.start();

    return () => {
      pulseLoop.stop();
      floatLoop.stop();
      pulseScale.setValue(1);
      pulseOpacity.setValue(0.45);
      planeOffset.setValue(0);
    };
  }, [showSuccessScreen, submitting, pulseScale, pulseOpacity, planeOffset]);

  useEffect(() => {
    if (!showSuccessScreen || submitting) {
      checkScale.setValue(0.35);
      successOpacity.setValue(0);
      successTranslateY.setValue(18);
      return;
    }

    Animated.parallel([
      Animated.spring(checkScale, {
        toValue: 1,
        friction: 5,
        tension: 85,
        useNativeDriver: true,
      }),
      Animated.timing(successOpacity, {
        toValue: 1,
        duration: 380,
        easing: Easing.out(Easing.ease),
        useNativeDriver: true,
      }),
      Animated.timing(successTranslateY, {
        toValue: 0,
        duration: 380,
        easing: Easing.out(Easing.ease),
        useNativeDriver: true,
      }),
    ]).start();
  }, [showSuccessScreen, submitting, checkScale, successOpacity, successTranslateY]);

  const clearError = (key: string) => {
    if (errors[key]) {
      setErrors((prev) => {
        const next = { ...prev };
        delete next[key];
        return next;
      });
    }
  };

  const handleBack = () => {
    if (currentStep > 1) {
      setCurrentStep((prev) => (prev - 1) as 1 | 2 | 3);
    } else {
      navigation.goBack();
    }
  };

  const handleContinue = () => {
    if (currentStep === 1) {
      const stepErrors = validateContactStep(applicantName, applicantEmail);
      setErrors(stepErrors);
      if (Object.keys(stepErrors).length > 0) return;
      setCurrentStep(2);
    } else if (currentStep === 2) {
      setCurrentStep(3);
    }
  };

  const handlePickResume = async () => {
    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: [
          'application/pdf',
          'application/msword',
          'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
        ],
        copyToCacheDirectory: true,
      });

      if (result.canceled || !result.assets || result.assets.length === 0) {
        return;
      }

      const asset = result.assets[0];
      const picked: PickedResumeFile = {
        uri: asset.uri,
        name: asset.name,
        size: asset.size,
        mimeType: asset.mimeType,
      };

      const validationError = validateResumeFile(picked);
      if (validationError) {
        Alert.alert('Invalid File', validationError);
        return;
      }

      setResumeFile(picked);
    } catch (err) {
      console.error('[ApplyJobScreen] Document picker error:', err);
      Alert.alert('Error', 'Unable to open document picker. Please try again.');
    }
  };

  const handleSubmitApplication = async () => {
    const stepErrors = validateContactStep(applicantName, applicantEmail);
    if (Object.keys(stepErrors).length > 0) {
      setErrors(stepErrors);
      setCurrentStep(1);
      return;
    }

    setSubmitting(true);
    setShowSuccessScreen(true);

    try {
      let uploadedResumeUrl: string | undefined;

      if (resumeFile) {
        uploadedResumeUrl = await uploadResumeToBackend(resumeFile);
      }

      const payload = buildApplyJobPayload(
        {
          applicantName,
          applicantEmail,
          phoneNumber,
          relevantExperience,
          expectedSalary,
          coverNote,
          portfolioUrl,
        },
        uploadedResumeUrl
      );

      await applicationService.applyToJob(job._id, payload);
      setSubmitting(false);
    } catch (error: any) {
      setSubmitting(false);
      setShowSuccessScreen(false);
      const serverMessage =
        error?.response?.data?.message ||
        error?.message ||
        'Failed to submit application.';
      Alert.alert('Submission Failed', serverMessage);
    }
  };

  const getInputStyle = (fieldKey: string, multiline = false) => [
    styles.input,
    multiline && styles.textArea,
    focusedField === fieldKey && styles.inputFocused,
    errors[fieldKey] && styles.inputError,
  ];

  // Submitting Animation + Application Successful Screen
  if (showSuccessScreen) {
    const companyName = (job as any)?.company || (job as any)?.companyName;

    return (
      <SafeAreaView style={styles.successSafeArea}>
        <StatusBar barStyle="dark-content" />

        {submitting ? (
          <View style={styles.successCenter}>
            <View style={styles.animStage}>
              <Animated.View
                style={[
                  styles.pulseCircle,
                  {
                    opacity: pulseOpacity,
                    transform: [{ scale: pulseScale }],
                  },
                ]}
              />
              <Animated.View
                style={[
                  styles.submittingCircle,
                  { transform: [{ translateY: planeOffset }] },
                ]}
              >
                <Ionicons name="paper-plane" size={32} color={COLORS.white} />
              </Animated.View>
            </View>

            <Text style={styles.submittingTitle}>Submitting Application...</Text>
            <Text style={styles.submittingSubtitle}>
              {resumeFile
                ? `Uploading resume & sending your application for ${job.title}`
                : `Sending your application for ${job.title}`}
            </Text>
          </View>
        ) : (
          <Animated.View
            style={[
              styles.successCenter,
              {
                opacity: successOpacity,
                transform: [{ translateY: successTranslateY }],
              },
            ]}
          >
            <Animated.View
              style={[
                styles.successOuterRing,
                { transform: [{ scale: checkScale }] },
              ]}
            >
              <View style={styles.successInnerCircle}>
                <Ionicons name="checkmark" size={44} color={COLORS.white} />
              </View>
            </Animated.View>

            <View style={styles.sentPill}>
              <Ionicons
                name="checkmark-circle"
                size={15}
                color={COLORS.emerald}
              />
              <Text style={styles.sentPillText}>APPLICATION SUBMITTED</Text>
            </View>

            <Text style={styles.successHeading}>Application Successful!</Text>

            <Text style={styles.successMessage}>
              You have successfully applied to{' '}
              <Text style={styles.jobTitleHighlight}>{job.title}</Text>
              {companyName ? ` at ${companyName}` : ''}.
            </Text>

            <TouchableOpacity
              style={styles.doneButton}
              activeOpacity={0.85}
              onPress={() => navigation.goBack()}
            >
              <Text style={styles.doneButtonText}>Back to Jobs</Text>
            </TouchableOpacity>
          </Animated.View>
        )}
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar barStyle="light-content" />

      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity
          onPress={handleBack}
          style={styles.backButton}
          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
        >
          <Ionicons name="chevron-back" size={24} color={COLORS.white} />
        </TouchableOpacity>
        <Text style={styles.headerTitle} numberOfLines={1}>
          Apply: {job.title}
        </Text>
        <View style={styles.headerSpacer} />
      </View>

      {/* 3-Step Indicator */}
      <View style={styles.stepperContainer}>
        {STEPS.map((step, index) => {
          const isCompleted = currentStep > step.id;
          const isActive = currentStep === step.id;

          return (
            <React.Fragment key={step.id}>
              <TouchableOpacity
                style={styles.stepItem}
                activeOpacity={0.7}
                onPress={() => {
                  if (step.id < currentStep) {
                    setCurrentStep(step.id as 1 | 2 | 3);
                  }
                }}
              >
                <View
                  style={[
                    styles.stepCircle,
                    (isActive || isCompleted) && styles.stepCircleActive,
                  ]}
                >
                  {isCompleted ? (
                    <Ionicons name="checkmark" size={14} color={COLORS.white} />
                  ) : (
                    <Text
                      style={[
                        styles.stepNumber,
                        isActive && styles.stepNumberActive,
                      ]}
                    >
                      {step.id}
                    </Text>
                  )}
                </View>
                <Text
                  style={[
                    styles.stepLabel,
                    (isActive || isCompleted) && styles.stepLabelActive,
                  ]}
                >
                  {step.label}
                </Text>
              </TouchableOpacity>

              {index < STEPS.length - 1 && (
                <View
                  style={[
                    styles.stepLine,
                    currentStep > step.id && styles.stepLineActive,
                  ]}
                />
              )}
            </React.Fragment>
          );
        })}
      </View>

      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {/* STEP 1: Contact Details */}
          {currentStep === 1 && (
            <View>
              <Text style={styles.sectionHeading}>Contact Details</Text>
              <Text style={styles.sectionSubheading}>
                Employers will use these details to reach out to you.
              </Text>

              <View style={styles.fieldGroup}>
                <Text style={styles.label}>
                  Full Name <Text style={styles.required}>*</Text>
                </Text>
                <TextInput
                  style={getInputStyle('applicantName')}
                  placeholder="Enter your full name"
                  placeholderTextColor={COLORS.textMuted}
                  value={applicantName}
                  onChangeText={(text) => {
                    setApplicantName(text);
                    clearError('applicantName');
                  }}
                  onFocus={() => setFocusedField('applicantName')}
                  onBlur={() => setFocusedField(null)}
                  autoCapitalize="words"
                />
                {errors.applicantName && (
                  <Text style={styles.errorText}>{errors.applicantName}</Text>
                )}
              </View>

              <View style={styles.fieldGroup}>
                <Text style={styles.label}>Phone Number</Text>
                <TextInput
                  style={getInputStyle('phoneNumber')}
                  placeholder="+44 7700 900077"
                  placeholderTextColor={COLORS.textMuted}
                  value={phoneNumber}
                  onChangeText={setPhoneNumber}
                  onFocus={() => setFocusedField('phoneNumber')}
                  onBlur={() => setFocusedField(null)}
                  keyboardType="phone-pad"
                />
              </View>

              <View style={styles.fieldGroup}>
                <Text style={styles.label}>
                  Email Address <Text style={styles.required}>*</Text>
                </Text>
                <TextInput
                  style={getInputStyle('applicantEmail')}
                  placeholder="you@example.com"
                  placeholderTextColor={COLORS.textMuted}
                  value={applicantEmail}
                  onChangeText={(text) => {
                    setApplicantEmail(text);
                    clearError('applicantEmail');
                  }}
                  onFocus={() => setFocusedField('applicantEmail')}
                  onBlur={() => setFocusedField(null)}
                  keyboardType="email-address"
                  autoCapitalize="none"
                />
                {errors.applicantEmail && (
                  <Text style={styles.errorText}>{errors.applicantEmail}</Text>
                )}
              </View>
            </View>
          )}

          {/* STEP 2: Professional Info */}
          {currentStep === 2 && (
            <View>
              <Text style={styles.sectionHeading}>Professional Info</Text>
              <Text style={styles.sectionSubheading}>
                Share your background and salary expectations for this role.
              </Text>

              <View style={styles.fieldGroup}>
                <Text style={styles.label}>Relevant Experience</Text>
                <TextInput
                  style={getInputStyle('relevantExperience')}
                  placeholder="e.g., 3 years in React & TypeScript"
                  placeholderTextColor={COLORS.textMuted}
                  value={relevantExperience}
                  onChangeText={setRelevantExperience}
                  onFocus={() => setFocusedField('relevantExperience')}
                  onBlur={() => setFocusedField(null)}
                />
              </View>

              <View style={styles.fieldGroup}>
                <Text style={styles.label}>Expected Salary</Text>
                <TextInput
                  style={getInputStyle('expectedSalary')}
                  placeholder="e.g., £45,000 / year"
                  placeholderTextColor={COLORS.textMuted}
                  value={expectedSalary}
                  onChangeText={setExpectedSalary}
                  onFocus={() => setFocusedField('expectedSalary')}
                  onBlur={() => setFocusedField(null)}
                />
              </View>

              <View style={styles.fieldGroup}>
                <Text style={styles.label}>Cover Letter</Text>
                <TextInput
                  style={getInputStyle('coverNote', true)}
                  placeholder="Briefly highlight why you're a great fit for this position..."
                  placeholderTextColor={COLORS.textMuted}
                  value={coverNote}
                  onChangeText={setCoverNote}
                  onFocus={() => setFocusedField('coverNote')}
                  onBlur={() => setFocusedField(null)}
                  multiline
                  numberOfLines={6}
                  textAlignVertical="top"
                />
              </View>
            </View>
          )}

          {/* STEP 3: Finalize Application */}
          {currentStep === 3 && (
            <View>
              <Text style={styles.sectionHeading}>Finalize Application</Text>
              <Text style={styles.sectionSubheading}>
                Attach your CV or share a portfolio link (both optional).
              </Text>

              <View style={styles.fieldGroup}>
                <View style={styles.labelRow}>
                  <Text style={styles.label}>Resume Upload</Text>
                  <View style={styles.optionalPill}>
                    <Text style={styles.optionalPillText}>Optional</Text>
                  </View>
                </View>

                {!resumeFile ? (
                  <TouchableOpacity
                    style={styles.uploadCard}
                    activeOpacity={0.75}
                    onPress={handlePickResume}
                  >
                    <View style={styles.uploadTextCol}>
                      <Text style={styles.uploadTitle}>Upload Resume / CV</Text>
                      <Text style={styles.uploadSubtitle}>
                        PDF, DOC, or DOCX (Max 5 MB)
                      </Text>
                    </View>
                    <View style={styles.pdfIconBox}>
                      <Ionicons
                        name="document-text-outline"
                        size={24}
                        color={COLORS.crimson}
                      />
                      <Text style={styles.pdfIconLabel}>PDF</Text>
                    </View>
                  </TouchableOpacity>
                ) : (
                  <View style={styles.fileAttachedCard}>
                    <View style={styles.pdfIconBox}>
                      <Ionicons
                        name="document-text"
                        size={22}
                        color={COLORS.crimson}
                      />
                      <Text style={styles.pdfIconLabel}>
                        {resumeFile.name.split('.').pop()?.toUpperCase() || 'FILE'}
                      </Text>
                    </View>

                    <View style={styles.fileInfoCol}>
                      <Text style={styles.fileName} numberOfLines={1}>
                        {resumeFile.name}
                      </Text>
                      <Text style={styles.fileSize}>
                        {formatFileSize(resumeFile.size)}
                      </Text>
                    </View>

                    <TouchableOpacity
                      onPress={() => setResumeFile(null)}
                      style={styles.removeFileBtn}
                      hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                    >
                      <Ionicons
                        name="trash-outline"
                        size={20}
                        color={COLORS.textSecondary}
                      />
                    </TouchableOpacity>
                  </View>
                )}
              </View>

              <View style={styles.fieldGroup}>
                <Text style={styles.label}>Website / LinkedIn / GitHub</Text>
                <TextInput
                  style={getInputStyle('portfolioUrl')}
                  placeholder="https://linkedin.com/in/yourname"
                  placeholderTextColor={COLORS.textMuted}
                  value={portfolioUrl}
                  onChangeText={setPortfolioUrl}
                  onFocus={() => setFocusedField('portfolioUrl')}
                  onBlur={() => setFocusedField(null)}
                  keyboardType="url"
                  autoCapitalize="none"
                  autoCorrect={false}
                />
              </View>
            </View>
          )}
        </ScrollView>

        {/* Bottom Crimson Primary Action */}
        <View style={styles.footer}>
          {currentStep < 3 ? (
            <TouchableOpacity
              style={styles.primaryButton}
              activeOpacity={0.85}
              onPress={handleContinue}
            >
              <Text style={styles.primaryButtonText}>
                Continue to Step {currentStep + 1}
              </Text>
            </TouchableOpacity>
          ) : (
            <TouchableOpacity
              style={[
                styles.primaryButton,
                submitting && styles.primaryButtonDisabled,
              ]}
              activeOpacity={0.85}
              disabled={submitting}
              onPress={handleSubmitApplication}
            >
              {submitting ? (
                <ActivityIndicator color={COLORS.white} />
              ) : (
                <Text style={styles.primaryButtonText}>Submit Application</Text>
              )}
            </TouchableOpacity>
          )}
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: COLORS.emerald,
  },
  successSafeArea: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  successCenter: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 28,
  },
  animStage: {
    width: 112,
    height: 112,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 22,
  },
  pulseCircle: {
    position: 'absolute',
    width: 86,
    height: 86,
    borderRadius: 43,
    backgroundColor: COLORS.emeraldMid,
  },
  submittingCircle: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: COLORS.emerald,
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 4,
  },
  submittingTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: COLORS.textPrimary,
    marginBottom: 8,
  },
  submittingSubtitle: {
    fontSize: 14,
    lineHeight: 21,
    color: COLORS.textSecondary,
    textAlign: 'center',
  },
  successOuterRing: {
    width: 108,
    height: 108,
    borderRadius: 54,
    backgroundColor: COLORS.emeraldLight,
    borderWidth: 2,
    borderColor: COLORS.emeraldBorder,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 18,
  },
  successInnerCircle: {
    width: 78,
    height: 78,
    borderRadius: 39,
    backgroundColor: COLORS.emerald,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sentPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: COLORS.emeraldLight,
    borderWidth: 1,
    borderColor: COLORS.emeraldBorder,
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 999,
    marginBottom: 14,
  },
  sentPillText: {
    fontSize: 11,
    fontWeight: '800',
    color: COLORS.emerald,
    letterSpacing: 0.7,
  },
  successHeading: {
    fontSize: 25,
    fontWeight: '800',
    color: COLORS.textPrimary,
    textAlign: 'center',
    marginBottom: 10,
  },
  successMessage: {
    fontSize: 16,
    lineHeight: 24,
    color: COLORS.textSecondary,
    textAlign: 'center',
    marginBottom: 30,
  },
  jobTitleHighlight: {
    fontWeight: '700',
    color: COLORS.emerald,
  },
  doneButton: {
    width: '100%',
    height: 52,
    borderRadius: 999,
    backgroundColor: COLORS.crimson,
    alignItems: 'center',
    justifyContent: 'center',
  },
  doneButtonText: {
    color: COLORS.white,
    fontSize: 16,
    fontWeight: '700',
  },
  flex: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  header: {
    backgroundColor: COLORS.emerald,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  backButton: {
    width: 32,
    height: 32,
    alignItems: 'flex-start',
    justifyContent: 'center',
  },
  headerTitle: {
    flex: 1,
    color: COLORS.white,
    fontSize: 17,
    fontWeight: '700',
    textAlign: 'center',
    marginHorizontal: 8,
  },
  headerSpacer: {
    width: 32,
  },
  stepperContainer: {
    backgroundColor: COLORS.white,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 28,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  stepItem: {
    alignItems: 'center',
  },
  stepCircle: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: COLORS.white,
    borderWidth: 1.5,
    borderColor: '#CBD5E1',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 6,
  },
  stepCircleActive: {
    backgroundColor: COLORS.emerald,
    borderColor: COLORS.emerald,
  },
  stepNumber: {
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.textMuted,
  },
  stepNumberActive: {
    color: COLORS.white,
  },
  stepLabel: {
    fontSize: 12,
    fontWeight: '500',
    color: COLORS.textMuted,
  },
  stepLabelActive: {
    color: COLORS.emerald,
    fontWeight: '700',
  },
  stepLine: {
    flex: 1,
    height: 1.5,
    backgroundColor: COLORS.border,
    marginHorizontal: 10,
    marginBottom: 18,
  },
  stepLineActive: {
    backgroundColor: COLORS.emerald,
  },
  scrollContent: {
    paddingHorizontal: 20,
    paddingTop: 24,
    paddingBottom: 32,
  },
  sectionHeading: {
    fontSize: 22,
    fontWeight: '700',
    color: COLORS.textPrimary,
    marginBottom: 4,
  },
  sectionSubheading: {
    fontSize: 14,
    color: COLORS.textSecondary,
    marginBottom: 22,
  },
  fieldGroup: {
    marginBottom: 18,
  },
  labelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.textPrimary,
    marginBottom: 8,
  },
  required: {
    color: COLORS.crimson,
  },
  optionalPill: {
    backgroundColor: COLORS.emeraldLight,
    borderWidth: 1,
    borderColor: COLORS.emeraldBorder,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 999,
    marginBottom: 8,
  },
  optionalPillText: {
    fontSize: 11,
    fontWeight: '600',
    color: COLORS.emerald,
  },
  input: {
    backgroundColor: COLORS.white,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 13,
    fontSize: 15,
    color: COLORS.textPrimary,
  },
  inputFocused: {
    borderColor: COLORS.borderFocus,
    borderWidth: 1.5,
  },
  inputError: {
    borderColor: COLORS.error,
  },
  textArea: {
    minHeight: 140,
    paddingTop: 14,
  },
  errorText: {
    marginTop: 5,
    fontSize: 12,
    color: COLORS.error,
  },
  uploadCard: {
    backgroundColor: COLORS.white,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: '#CBD5E1',
    borderRadius: 14,
    padding: 18,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  uploadTextCol: {
    flex: 1,
    paddingRight: 12,
  },
  uploadTitle: {
    fontSize: 15,
    fontWeight: '600',
    color: COLORS.textPrimary,
    marginBottom: 4,
  },
  uploadSubtitle: {
    fontSize: 13,
    color: COLORS.textSecondary,
  },
  pdfIconBox: {
    width: 48,
    height: 52,
    borderRadius: 10,
    backgroundColor: COLORS.pdfBadgeBg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pdfIconLabel: {
    fontSize: 10,
    fontWeight: '800',
    color: COLORS.pdfBadgeText,
    marginTop: 2,
  },
  fileAttachedCard: {
    backgroundColor: COLORS.white,
    borderWidth: 1,
    borderColor: COLORS.emeraldBorder,
    borderRadius: 14,
    padding: 14,
    flexDirection: 'row',
    alignItems: 'center',
  },
  fileInfoCol: {
    flex: 1,
    marginLeft: 12,
    marginRight: 8,
  },
  fileName: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.textPrimary,
    marginBottom: 2,
  },
  fileSize: {
    fontSize: 12,
    color: COLORS.emerald,
    fontWeight: '500',
  },
  removeFileBtn: {
    padding: 6,
  },
  footer: {
    backgroundColor: COLORS.background,
    paddingHorizontal: 20,
    paddingTop: 10,
    paddingBottom: Platform.OS === 'ios' ? 12 : 20,
  },
  primaryButton: {
    backgroundColor: COLORS.crimson,
    borderRadius: 999,
    height: 52,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: COLORS.crimson,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 3,
  },
  primaryButtonDisabled: {
    opacity: 0.7,
  },
  primaryButtonText: {
    color: COLORS.white,
    fontSize: 16,
    fontWeight: '700',
  },
});