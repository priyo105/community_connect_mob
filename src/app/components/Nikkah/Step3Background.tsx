import { Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { EDU_CARDS, PRAYER_CARDS, PROFESSION_PRESETS } from '../../../constants/nikahOnboardingData';
import { onboardingStyles as s } from './onboardingStyles';

type PrayerHabit = 'always' | 'usually' | 'sometimes';

interface Props {
  educationTitle: string;
  profession: string;
  prayerHabit: PrayerHabit;
  familyLocation: string;
  onEducationChange: (title: string, level: number) => void;
  onProfessionChange: (v: string) => void;
  onPrayerHabitChange: (v: PrayerHabit) => void;
  onFamilyLocationChange: (v: string) => void;
}

export function Step3Background({
  educationTitle,
  profession,
  prayerHabit,
  familyLocation,
  onEducationChange,
  onProfessionChange,
  onPrayerHabitChange,
  onFamilyLocationChange,
}: Props) {
  return (
    <>
      <Text style={s.h1}>Education, Profession &amp; Practice</Text>
      <Text style={s.sub}>Help families understand candidate&apos;s background</Text>

      <Text style={s.label}>Education Level *</Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={s.hScroll}>
        {EDU_CARDS.map((card) => {
          const active = educationTitle === card.label;
          return (
            <Pressable
              key={card.label}
              onPress={() => onEducationChange(card.label, card.level)}
              style={[s.eduCard, active && s.cardSelected]}
            >
              {active && (
                <View style={s.checkBadge}><Text style={s.checkText}>✓</Text></View>
              )}
              <Text style={s.assetGlyph}>{card.glyph}</Text>
              <Text style={s.eduTitle} numberOfLines={2}>{card.label}</Text>
            </Pressable>
          );
        })}
      </ScrollView>

      <Text style={s.label}>Profession / Occupation *</Text>
      <TextInput
        style={s.input}
        value={profession}
        onChangeText={onProfessionChange}
        placeholder="Software Engineer"
      />
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={s.presetScroll}>
        {PROFESSION_PRESETS.map((preset) => {
          const active = profession.toLowerCase() === preset.toLowerCase();
          return (
            <Pressable
              key={preset}
              onPress={() => onProfessionChange(preset)}
              style={[s.presetChip, active && s.chipActive]}
            >
              <Text style={[s.presetChipText, active && s.chipTextActive]}>{preset}</Text>
            </Pressable>
          );
        })}
      </ScrollView>

      <Text style={s.label}>Prayer &amp; Religious Practice *</Text>
      <View style={s.prayerRow}>
        {PRAYER_CARDS.map((p) => {
          const active = prayerHabit === p.key;
          return (
            <Pressable
              key={p.key}
              onPress={() => onPrayerHabitChange(p.key)}
              style={[s.prayerCard, active && s.cardSelected]}
            >
              {active && (
                <View style={s.checkBadge}><Text style={s.checkText}>✓</Text></View>
              )}
              <Text style={s.assetGlyph}>{p.glyph}</Text>
              <Text style={s.prayerText} numberOfLines={2}>{p.title}</Text>
            </Pressable>
          );
        })}
      </View>

      <Text style={s.label}>Family Location (Optional)</Text>
      <TextInput
        style={s.input}
        value={familyLocation}
        onChangeText={onFamilyLocationChange}
        placeholder="e.g. Living in Dhaka (Settled)"
      />
    </>
  );
}