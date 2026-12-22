import { Pressable, Text, TextInput, View } from 'react-native';
import { DISTRICTS, MARITAL_OPTIONS, MONTHS } from '../../../constants/nikahOnboardingData';
import { MaritalStatus } from '../../api/marrigaeService';
import { onboardingStyles as s } from './onboardingStyles';

interface Props {
  fullName: string;
  dateOfBirth: string;
  computedAge: number | null;
  heightFeet: number;
  heightInches: number;
  homeDistrict: string;
  maritalStatus: MaritalStatus;
  onFullNameChange: (v: string) => void;
  onOpenCalendar: () => void;
  onOpenFeet: () => void;
  onOpenInches: () => void;
  onHomeDistrictChange: (v: string) => void;
  onMaritalStatusChange: (v: MaritalStatus) => void;
}

export function Step2BasicInfo({
  fullName,
  dateOfBirth,
  computedAge,
  heightFeet,
  heightInches,
  homeDistrict,
  maritalStatus,
  onFullNameChange,
  onOpenCalendar,
  onOpenFeet,
  onOpenInches,
  onHomeDistrictChange,
  onMaritalStatusChange,
}: Props) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateOfBirth.trim());
  const monthLabel = match ? MONTHS[Math.min(11, Math.max(0, Number(match[2]) - 1))] : '';
  const dayLabel = match ? Number(match[3]) : '';

  return (
    <>
      <Text style={s.h1}>Candidate&apos;s Basic Details</Text>
      <Text style={s.sub}>Fields marked * are mandatory</Text>

      <Text style={s.label}>Full Name *</Text>
      <TextInput
        style={s.input}
        value={fullName}
        onChangeText={onFullNameChange}
        placeholder="e.g. Imran Ahmed"
      />

      <Text style={s.label}>
        Date of Birth * {computedAge !== null ? `(Age ${computedAge})` : ''}
      </Text>
      <Pressable onPress={onOpenCalendar} style={s.dropdownInput}>
        <Text style={s.dropdownValue}>
          {dateOfBirth}
          {monthLabel ? `  ·  ${monthLabel} ${dayLabel}` : ''}
        </Text>
        <Text style={s.dropdownChevron}>📅</Text>
      </Pressable>

      <Text style={s.label}>Height (ft / in) *</Text>
      <View style={s.heightRow}>
        <Pressable onPress={onOpenFeet} style={[s.dropdownInput, s.halfInput]}>
          <Text style={s.dropdownValue}>{heightFeet} ft</Text>
          <Text style={s.dropdownChevron}>⌄</Text>
        </Pressable>
        <Pressable onPress={onOpenInches} style={[s.dropdownInput, s.halfInput]}>
          <Text style={s.dropdownValue}>{heightInches} in</Text>
          <Text style={s.dropdownChevron}>⌄</Text>
        </Pressable>
      </View>

      <Text style={s.label}>Home District (Pitri Bhumi) * ({DISTRICTS.length})</Text>
      <View style={s.districtRow}>
        {DISTRICTS.map((d) => {
          const active = homeDistrict === d;
          return (
            <Pressable
              key={d}
              onPress={() => onHomeDistrictChange(d)}
              style={[s.districtChip, active && s.chipActive]}
            >
              <Text style={[s.districtChipText, active && s.chipTextActive]}>
                {d} {active ? '✓' : ''}
              </Text>
            </Pressable>
          );
        })}
      </View>

      <Text style={s.label}>Marital Status *</Text>
      <View style={s.pillRow}>
        {MARITAL_OPTIONS.map((opt) => {
          const active = maritalStatus === opt.value;
          return (
            <Pressable
              key={opt.value}
              onPress={() => onMaritalStatusChange(opt.value)}
              style={[s.chip, active && s.chipActive]}
            >
              <Text style={[s.chipText, active && s.chipTextActive]}>{opt.label}</Text>
            </Pressable>
          );
        })}
      </View>
    </>
  );
}