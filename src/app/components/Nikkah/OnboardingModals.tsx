import { useEffect, useState } from 'react';
import { ActivityIndicator, Animated, Modal, Pressable, ScrollView, Text, View } from 'react-native';
import {
    HEIGHT_FEET_OPTIONS,
    HEIGHT_INCH_OPTIONS,
    MONTHS,
    RELIGIOUS_COMMITMENT_OPTIONS,
} from '../../../constants/nikahOnboardingData';
import { onboardingStyles as s } from './onboardingStyles';

export type PickerModalType = 'calendar' | 'feet' | 'inches' | 'commitment' | null;

interface Props {
  creating: boolean;
  creationDone: boolean;
  creationStatus: string;
  progressAnim: Animated.Value;
  checkScaleAnim: Animated.Value;
  pickerModal: PickerModalType;
  dateOfBirth: string;
  heightFeet: number;
  heightInches: number;
  religiousCommitment: string;
  onClosePicker: () => void;
  onSelectDob: (iso: string) => void;
  onSelectFeet: (ft: number) => void;
  onSelectInches: (inch: number) => void;
  onSelectCommitment: (val: string) => void;
}

function parseDob(value: string) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value.trim());
  if (!m) return { year: new Date().getFullYear() - 26, month: 0 };
  return { year: Number(m[1]), month: Math.min(11, Math.max(0, Number(m[2]) - 1)) };
}

export function OnboardingModals({
  creating,
  creationDone,
  creationStatus,
  progressAnim,
  checkScaleAnim,
  pickerModal,
  dateOfBirth,
  heightFeet,
  heightInches,
  religiousCommitment,
  onClosePicker,
  onSelectDob,
  onSelectFeet,
  onSelectInches,
  onSelectCommitment,
}: Props) {
  const [calYear, setCalYear] = useState(() => parseDob(dateOfBirth).year);
  const [calMonth, setCalMonth] = useState(() => parseDob(dateOfBirth).month);

  useEffect(() => {
    if (pickerModal === 'calendar') {
      const parsed = parseDob(dateOfBirth);
      setCalYear(parsed.year);
      setCalMonth(parsed.month);
    }
  }, [pickerModal, dateOfBirth]);

  const maxYear = new Date().getFullYear() - 18;
  const minYear = 1950;
  const days = new Date(calYear, calMonth + 1, 0).getDate();
  const offset = new Date(calYear, calMonth, 1).getDay();
  const cells: (number | null)[] = [
    ...Array.from({ length: offset }, () => null),
    ...Array.from({ length: days }, (_, i) => i + 1),
  ];

  const progressWidth = progressAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ['0%', '100%'],
  });

  return (
    <>
      <Modal visible={creating} transparent animationType="fade">
        <View style={s.modalBackdrop}>
          <View style={s.modalCard}>
            {creationDone ? (
              <Animated.View style={[s.successCircle, { transform: [{ scale: checkScaleAnim }] }]}>
                <Text style={s.successCheck}>✓</Text>
              </Animated.View>
            ) : (
              <View style={s.spinnerCircle}>
                <ActivityIndicator size="large" color="#0F5132" />
              </View>
            )}
            <Text style={s.modalTitle}>
              {creationDone ? 'Welcome to BD Nikah' : 'Creating Your Profile'}
            </Text>
            <Text style={s.modalSub}>{creationStatus}</Text>
            <View style={s.modalTrack}>
              <Animated.View style={[s.modalFill, { width: progressWidth }]} />
            </View>
          </View>
        </View>
      </Modal>

      <Modal visible={pickerModal !== null} transparent animationType="fade" onRequestClose={onClosePicker}>
        <Pressable style={s.modalBackdrop} onPress={onClosePicker}>
          <Pressable style={s.pickerSheet} onPress={(e) => e.stopPropagation()}>
            {pickerModal === 'calendar' && (
              <>
                <View style={s.calHeader}>
                  <Pressable
                    onPress={() =>
                      calMonth === 0
                        ? (setCalYear((y) => Math.max(minYear, y - 1)), setCalMonth(11))
                        : setCalMonth((m) => m - 1)
                    }
                    style={s.calNavBtn}
                  >
                    <Text style={s.calNavText}>‹</Text>
                  </Pressable>
                  <Text style={s.calTitle}>{MONTHS[calMonth]} {calYear}</Text>
                  <Pressable
                    onPress={() =>
                      calMonth === 11
                        ? calYear < maxYear && (setCalYear((y) => y + 1), setCalMonth(0))
                        : setCalMonth((m) => m + 1)
                    }
                    style={s.calNavBtn}
                  >
                    <Text style={s.calNavText}>›</Text>
                  </Pressable>
                </View>

                <View style={s.yearQuickRow}>
                  {[-5, -1, 1, 5].map((delta) => (
                    <Pressable
                      key={delta}
                      onPress={() => setCalYear((y) => Math.min(maxYear, Math.max(minYear, y + delta)))}
                      style={s.yearChip}
                    >
                      <Text style={s.yearChipText}>{delta > 0 ? `+${delta}y` : `${delta}y`}</Text>
                    </Pressable>
                  ))}
                </View>

                <View style={s.weekRow}>
                  {['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((d, i) => (
                    <Text key={`${d}-${i}`} style={s.weekLabel}>{d}</Text>
                  ))}
                </View>

                <View style={s.calGrid}>
                  {cells.map((day, idx) => {
                    if (!day) return <View key={`e-${idx}`} style={s.calCell} />;
                    const iso = `${calYear}-${String(calMonth + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
                    const cutoff = new Date();
                    cutoff.setFullYear(cutoff.getFullYear() - 18);
                    const disabled = new Date(calYear, calMonth, day) > cutoff;
                    const active = dateOfBirth === iso;
                    return (
                      <Pressable
                        key={day}
                        disabled={disabled}
                        onPress={() => {
                          onSelectDob(iso);
                          onClosePicker();
                        }}
                        style={[s.calCell, active && s.calCellSelected, disabled && s.calCellDisabled]}
                      >
                        <Text style={[s.calDayText, active && s.calDayTextSelected, disabled && s.calDayTextDisabled]}>
                          {day}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
              </>
            )}

            {pickerModal === 'feet' && (
              <>
                <Text style={s.pickerTitle}>Select Height (Feet)</Text>
                {HEIGHT_FEET_OPTIONS.map((ft) => (
                  <Pressable
                    key={ft}
                    onPress={() => {
                      onSelectFeet(ft);
                      onClosePicker();
                    }}
                    style={[s.pickerOption, heightFeet === ft && s.pickerOptionActive]}
                  >
                    <Text style={[s.pickerOptionText, heightFeet === ft && s.pickerOptionTextActive]}>{ft} ft</Text>
                    {heightFeet === ft && <Text style={s.pickerCheck}>✓</Text>}
                  </Pressable>
                ))}
              </>
            )}

            {pickerModal === 'inches' && (
              <>
                <Text style={s.pickerTitle}>Select Height (Inches)</Text>
                <ScrollView style={{ maxHeight: 320 }}>
                  {HEIGHT_INCH_OPTIONS.map((inch) => (
                    <Pressable
                      key={inch}
                      onPress={() => {
                        onSelectInches(inch);
                        onClosePicker();
                      }}
                      style={[s.pickerOption, heightInches === inch && s.pickerOptionActive]}
                    >
                      <Text style={[s.pickerOptionText, heightInches === inch && s.pickerOptionTextActive]}>
                        {inch} in
                      </Text>
                      {heightInches === inch && <Text style={s.pickerCheck}>✓</Text>}
                    </Pressable>
                  ))}
                </ScrollView>
              </>
            )}

            {pickerModal === 'commitment' && (
              <>
                <Text style={s.pickerTitle}>Religious Commitment</Text>
                {RELIGIOUS_COMMITMENT_OPTIONS.map((opt) => (
                  <Pressable
                    key={opt}
                    onPress={() => {
                      onSelectCommitment(opt);
                      onClosePicker();
                    }}
                    style={[s.pickerOption, religiousCommitment === opt && s.pickerOptionActive]}
                  >
                    <Text style={[s.pickerOptionText, religiousCommitment === opt && s.pickerOptionTextActive]}>
                      {opt}
                    </Text>
                    {religiousCommitment === opt && <Text style={s.pickerCheck}>✓</Text>}
                  </Pressable>
                ))}
              </>
            )}
          </Pressable>
        </Pressable>
      </Modal>
    </>
  );
}