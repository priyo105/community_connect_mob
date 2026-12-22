import { useMemo, useState } from 'react';
import { Alert, Pressable, Text, TextInput, View } from 'react-native';
import { INTEREST_CATEGORIES, MAX_INTERESTS } from '../../../constants/nikahOnboardingData';
import { onboardingStyles as s } from './onboardingStyles';

interface Props {
  interests: string[];
  onChange: (next: string[]) => void;
}

export function Step4Interests({ interests, onChange }: Props) {
  const [search, setSearch] = useState('');

  const groups = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return INTEREST_CATEGORIES;
    return INTEREST_CATEGORIES
      .map((g) => ({ title: g.title, items: g.items.filter((i) => i.toLowerCase().includes(q)) }))
      .filter((g) => g.items.length > 0);
  }, [search]);

  function toggle(item: string) {
    if (interests.includes(item)) return onChange(interests.filter((x) => x !== item));
    if (interests.length >= MAX_INTERESTS) {
      return Alert.alert('Limit reached', `You can select up to ${MAX_INTERESTS} interests.`);
    }
    onChange([...interests, item]);
  }

  return (
    <>
      <Text style={s.h1}>Interests &amp; Hobbies</Text>
      <Text style={s.sub}>
        Select up to {MAX_INTERESTS} interests ({interests.length}/{MAX_INTERESTS} selected)
      </Text>
      <TextInput
        style={[s.input, { marginBottom: 14 }]}
        value={search}
        onChangeText={setSearch}
        placeholder="Search (e.g. travel, anime, cooking)..."
      />

      {interests.length > 0 && (
        <View style={s.selectedInterestsBox}>
          <View style={s.selectedInterestsHeader}>
            <Text style={s.selectedInterestsTitle}>Selected</Text>
            <Pressable onPress={() => onChange([])}>
              <Text style={s.clearInterestsText}>Clear all</Text>
            </Pressable>
          </View>
          <View style={s.districtRow}>
            {interests.map((item) => (
              <Pressable key={item} onPress={() => toggle(item)} style={[s.districtChip, s.chipActive]}>
                <Text style={[s.districtChipText, s.chipTextActive]}>{item} ×</Text>
              </Pressable>
            ))}
          </View>
        </View>
      )}

      {groups.map((group) => (
        <View key={group.title} style={{ marginBottom: 14 }}>
          <Text style={s.categoryHeading}>{group.title}</Text>
          <View style={s.districtRow}>
            {group.items.map((item) => {
              const active = interests.includes(item);
              const disabled = !active && interests.length >= MAX_INTERESTS;
              return (
                <Pressable
                  key={item}
                  onPress={() => toggle(item)}
                  style={[s.districtChip, active && s.chipActive, disabled && s.chipDisabled]}
                >
                  <Text style={[s.districtChipText, active && s.chipTextActive]}>
                    {item} {active ? '✓' : ''}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>
      ))}
    </>
  );
}