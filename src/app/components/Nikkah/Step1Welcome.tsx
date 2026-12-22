import { Pressable, ScrollView, Text, View } from 'react-native';
import { Gender, ManagedBy } from '../../api/marrigaeService';
import { FemaleAvatar, MaleAvatar } from '../NikahAvatars';
import { onboardingStyles as s } from './onboardingStyles';

interface Props {
  managedBy: ManagedBy;
  gender: Gender;
  acceptedTerms: boolean;
  onManagedByChange: (v: ManagedBy) => void;
  onGenderChange: (v: Gender) => void;
  onToggleTerms: () => void;
}

const MANAGED_OPTIONS: [ManagedBy, string][] = [
  ['parent', 'Parent / Guardian'],
  ['self', 'Self'],
  ['sibling', 'Sibling / Family'],
];

export function Step1Welcome({
  managedBy,
  gender,
  acceptedTerms,
  onManagedByChange,
  onGenderChange,
  onToggleTerms,
}: Props) {
  return (
    <>
      <Text style={s.h1}>Who is this profile for?</Text>
      <Text style={s.sub}>Choose the candidate&apos;s gender to begin</Text>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={s.managedScroll}
      >
        {MANAGED_OPTIONS.map(([val, label]) => {
          const active = managedBy === val;
          return (
            <Pressable
              key={val}
              onPress={() => onManagedByChange(val)}
              style={[s.pill, active && s.pillActive]}
            >
              <Text style={[s.pillText, active && s.pillTextActive]}>{label}</Text>
            </Pressable>
          );
        })}
      </ScrollView>

      <View style={s.genderGrid}>
        <Pressable
          onPress={() => onGenderChange('male')}
          style={[s.genderCard, gender === 'male' && s.cardSelected]}
        >
          {gender === 'male' && (
            <View style={s.checkBadge}><Text style={s.checkText}>✓</Text></View>
          )}
          <View style={s.avatarWrap}><MaleAvatar size={72} /></View>
          <Text style={s.genderTitle}>Male</Text>
          <Text style={s.genderDesc}>Son, Brother, or Self</Text>
        </Pressable>

        <Pressable
          onPress={() => onGenderChange('female')}
          style={[s.genderCard, gender === 'female' && s.cardSelected]}
        >
          {gender === 'female' && (
            <View style={s.checkBadge}><Text style={s.checkText}>✓</Text></View>
          )}
          <View style={s.avatarWrap}><FemaleAvatar size={72} /></View>
          <Text style={s.genderTitle}>Female</Text>
          <Text style={s.genderDesc}>Daughter, Sister, or Self</Text>
        </Pressable>
      </View>

      <Pressable onPress={onToggleTerms} style={s.consentRow}>
        <View style={[s.checkbox, acceptedTerms && s.checkboxChecked]}>
          {acceptedTerms && <Text style={s.checkboxTick}>✓</Text>}
        </View>
        <Text style={s.consentText}>
          Candidate is 18+ and consents to UK/global Privacy Policy &amp; Terms. *
        </Text>
      </Pressable>
    </>
  );
}