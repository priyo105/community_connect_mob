import React, { useEffect, useRef } from 'react';
import {
  Animated,
  Easing,
  SafeAreaView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';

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
};

interface ApplicationSuccessScreenProps {
  jobTitle: string;
  companyName?: string;
  isSubmitting: boolean;
  onDone: () => void;
}

export default function ApplicationSuccessScreen({
  jobTitle,
  companyName,
  isSubmitting,
  onDone,
}: ApplicationSuccessScreenProps) {
  // Submitting loop animations
  const pulseScale = useRef(new Animated.Value(1)).current;
  const pulseOpacity = useRef(new Animated.Value(0.45)).current;
  const planeOffset = useRef(new Animated.Value(0)).current;

  // Success entrance animations
  const checkScale = useRef(new Animated.Value(0.3)).current;
  const contentOpacity = useRef(new Animated.Value(0)).current;
  const contentTranslateY = useRef(new Animated.Value(18)).current;

  useEffect(() => {
    if (!isSubmitting) return;

    const pulseAnim = Animated.loop(
      Animated.parallel([
        Animated.timing(pulseScale, {
          toValue: 1.5,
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

    const floatAnim = Animated.loop(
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

    pulseAnim.start();
    floatAnim.start();

    return () => {
      pulseAnim.stop();
      floatAnim.stop();
      pulseScale.setValue(1);
      pulseOpacity.setValue(0.45);
      planeOffset.setValue(0);
    };
  }, [isSubmitting, pulseScale, pulseOpacity, planeOffset]);

  useEffect(() => {
    if (isSubmitting) {
      checkScale.setValue(0.3);
      contentOpacity.setValue(0);
      contentTranslateY.setValue(18);
      return;
    }

    Animated.parallel([
      Animated.spring(checkScale, {
        toValue: 1,
        friction: 5,
        tension: 85,
        useNativeDriver: true,
      }),
      Animated.timing(contentOpacity, {
        toValue: 1,
        duration: 380,
        easing: Easing.out(Easing.ease),
        useNativeDriver: true,
      }),
      Animated.timing(contentTranslateY, {
        toValue: 0,
        duration: 380,
        easing: Easing.out(Easing.ease),
        useNativeDriver: true,
      }),
    ]).start();
  }, [isSubmitting, checkScale, contentOpacity, contentTranslateY]);

  return (
    <SafeAreaView style={styles.safeArea}>
      {isSubmitting ? (
        <View style={styles.centerBox}>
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
                styles.submittingBadge,
                { transform: [{ translateY: planeOffset }] },
              ]}
            >
              <Ionicons name="paper-plane" size={32} color={COLORS.white} />
            </Animated.View>
          </View>

          <Text style={styles.submittingTitle}>Submitting Application...</Text>
          <Text style={styles.submittingSubtitle}>
            Sending your details for {jobTitle}
          </Text>
        </View>
      ) : (
        <Animated.View
          style={[
            styles.centerBox,
            {
              opacity: contentOpacity,
              transform: [{ translateY: contentTranslateY }],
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

          <View style={styles.statusTag}>
            <Ionicons
              name="checkmark-circle"
              size={15}
              color={COLORS.emerald}
            />
            <Text style={styles.statusTagText}>APPLICATION SENT</Text>
          </View>

          <Text style={styles.successTitle}>Application Successful!</Text>

          <Text style={styles.successBody}>
            You have successfully applied to{' '}
            <Text style={styles.jobHighlight}>{jobTitle}</Text>
            {companyName ? ` at ${companyName}` : ''}.
          </Text>

          <TouchableOpacity
            style={styles.doneButton}
            activeOpacity={0.85}
            onPress={onDone}
          >
            <Text style={styles.doneButtonText}>Back to Jobs</Text>
          </TouchableOpacity>
        </Animated.View>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  centerBox: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 28,
  },
  animStage: {
    width: 110,
    height: 110,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 22,
  },
  pulseCircle: {
    position: 'absolute',
    width: 84,
    height: 84,
    borderRadius: 42,
    backgroundColor: COLORS.emeraldMid,
  },
  submittingBadge: {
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
    color: COLORS.textSecondary,
    textAlign: 'center',
    lineHeight: 20,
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
  statusTag: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: COLORS.emeraldLight,
    borderWidth: 1,
    borderColor: COLORS.emeraldBorder,
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 999,
    marginBottom: 14,
  },
  statusTagText: {
    fontSize: 11,
    fontWeight: '800',
    color: COLORS.emerald,
    letterSpacing: 0.7,
  },
  successTitle: {
    fontSize: 25,
    fontWeight: '800',
    color: COLORS.textPrimary,
    textAlign: 'center',
    marginBottom: 10,
  },
  successBody: {
    fontSize: 16,
    lineHeight: 24,
    color: COLORS.textSecondary,
    textAlign: 'center',
    marginBottom: 30,
  },
  jobHighlight: {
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
});