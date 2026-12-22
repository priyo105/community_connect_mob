import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import {
    AGE_MAX_BOUND,
    AGE_MIN_BOUND,
    DISTRICTS,
    MARITAL_OPTIONS,
} from '../../../constants/nikahOnboardingData';
import { MaritalStatus } from '../../api/marrigaeService';
import { onboardingStyles as s } from './onboardingStyles';

const EDU_PREFS = ["Bachelor's", "Master's", 'Doctor'];

interface Props {
  ageMin: number;
  ageMax: number;
  preferredDistricts: string[];
  educationPref: string;
  religiousCommitment: string;
  allowedMarital: MaritalStatus;
  onAgeRangeChange: (min: number, max: number) => void;
  onToggleDistrict: (d: string) => void;
  onEducationPrefChange: (v: string) => void;
  onOpenCommitment: () => void;
  onAllowedMaritalChange: (v: MaritalStatus) => void;
}

export function Step5Preferences({
  ageMin,
  ageMax,
  preferredDistricts,
  educationPref,
  religiousCommitment,
  allowedMarital,
  onAgeRangeChange,
  onToggleDistrict,
  onEducationPrefChange,
  onOpenCommitment,
  onAllowedMaritalChange,
}: Props) {
  const [trackWidth, setTrackWidth] = useState(280);

  const span = AGE_MAX_BOUND - AGE_MIN_BOUND;
  const minPct = ((ageMin - AGE_MIN_BOUND) / span) * 100;
  const maxPct = ((ageMax - AGE_MIN_BOUND) / span) * 100;

  function pickAgeFromX(x: number) {
    if (trackWidth <= 0) return;
    const ratio = Math.min(1, Math.max(0, x / trackWidth));
    const val = Math.round(AGE_MIN_BOUND + ratio * span);
    const distMin = Math.abs(x - (minPct / 100) * trackWidth);
    const distMax = Math.abs(x - (maxPct / 100) * trackWidth);
    if (distMin <= distMax) {
      onAgeRangeChange(Math.min(val, ageMax), ageMax);
    } else {
      onAgeRangeChange(ageMin, Math.max(val, ageMin));
    }
  }

  return (
    <>
      <Text style={s.h1}>What are you seeking in a spouse?</Text>
      <Text style={s.sub}>Fields marked * are mandatory</Text>

      <Text style={s.label}>Preferred Age Range *</Text>
      <View style={s.ageHeaderRow}>
        <Text style={s.ageValue}>{ageMin} – {ageMax} years</Text>
        <View style={s.ageStepBtns}>
          <Pressable onPress={() => onAgeRangeChange(Math.max(AGE_MIN_BOUND, ageMin - 1), ageMax)} style={s.ageMiniBtn}>
            <Text style={s.ageMiniBtnText}>Min -</Text>
          </Pressable>
          <Pressable onPress={() => onAgeRangeChange(Math.min(ageMax, ageMin + 1), ageMax)} style={s.ageMiniBtn}>
            <Text style={s.ageMiniBtnText}>Min +</Text>
          </Pressable>
          <Pressable onPress={() => onAgeRangeChange(ageMin, Math.max(ageMin, ageMax - 1))} style={s.ageMiniBtn}>
            <Text style={s.ageMiniBtnText}>Max -</Text>
          </Pressable>
          <Pressable onPress={() => onAgeRangeChange(ageMin, Math.min(AGE_MAX_BOUND, ageMax + 1))} style={s.ageMiniBtn}>
            <Text style={s.ageMiniBtnText}>Max +</Text>
          </Pressable>
        </View>
      </View>

      <View style={s.sliderWrap} onLayout={(e) => setTrackWidth(e.nativeEvent.layout.width)}>
        <Pressable style={s.sliderTrack} onPress={(e) => pickAgeFromX(e.nativeEvent.locationX)}>
          <View style={[s.sliderActiveRange, { left: `${minPct}%`, width: `${Math.max(0, maxPct - minPct)}%` }]} />
        </Pressable>
        <View style={[s.sliderThumb, { left: `${minPct}%` }]} pointerEvents="none" />
        <View style={[s.sliderThumb, { left: `${maxPct}%` }]} pointerEvents="none" />
      </View>
      <View style={s.sliderScaleRow}>
        <Text style={s.sliderScaleText}>18 yrs</Text>
        <Text style={s.sliderScaleText}>40 yrs</Text>
        <Text style={s.sliderScaleText}>65 yrs</Text>
      </View>

      <Text style={s.label}>Home District Preferences * ({preferredDistricts.length} selected)</Text>
      <View style={s.districtRow}>
        {DISTRICTS.map((d) => {
          const active = preferredDistricts.includes(d);
          return (
            <Pressable key={d} onPress={() => onToggleDistrict(d)} style={[s.districtChip, active && s.chipActive]}>
              <Text style={[s.districtChipText, active && s.chipTextActive]}>{d}</Text>
            </Pressable>
          );
        })}
      </View>

      <Text style={s.label}>Education Preference</Text>
      <View style={s.pillRow}>
        {EDU_PREFS.map((ed) => {
          const active = educationPref === ed;
          return (
            <Pressable key={ed} onPress={() => onEducationPrefChange(ed)} style={[s.chip, active && s.chipActive]}>
              <Text style={[s.chipText, active && s.chipTextActive]}>{ed}</Text>
            </Pressable>
          );
        })}
      </View>

      <Text style={s.label}>Religious Commitment *</Text>
      <Pressable onPress={onOpenCommitment} style={s.dropdownInput}>
        <Text style={s.dropdownValue} numberOfLines={1}>{religiousCommitment}</Text>
        <Text style={s.dropdownChevron}>⌄</Text>
      </Pressable>

      <Text style={s.label}>Marital Status Allowed</Text>
      <View style={s.pillRow}>
        {MARITAL_OPTIONS.map((opt) => {
          const active = allowedMarital === opt.value;
          return (
            <Pressable key={opt.value} onPress={() => onAllowedMaritalChange(opt.value)} style={[s.chip, active && s.chipActive]}>
              <Text style={[s.chipText, active && s.chipTextActive]}>{opt.label}</Text>
            </Pressable>
          );
        })}
      </View>
    </>
  );
}