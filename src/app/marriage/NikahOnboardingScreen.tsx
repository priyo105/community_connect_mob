import { useMemo, useState } from 'react';
import { Alert, Pressable, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
    Gender,
    ManagedBy,
    MaritalStatus,
    MatrimonyProfile,
} from '../../app/api/marrigaeService';
import {
    OnboardingModals,
    PickerModalType,
} from '../../app/components/Nikkah/OnboardingModals';
import { onboardingStyles as s } from '../../app/components/Nikkah/onboardingStyles';
import { Step1Welcome } from '../../app/components/Nikkah/Step1Welcome';
import { Step2BasicInfo } from '../../app/components/Nikkah/Step2BasicInfo';
import { Step3Background } from '../../app/components/Nikkah/Step3Background';
import { Step4Interests } from '../../app/components/Nikkah/Step4Interests';
import { Step5Preferences } from '../../app/components/Nikkah/Step5Preferences';
import { LocalPhoto, Step6Photos } from '../../app/components/Nikkah/Step6Photos';
import {
    AGE_MIN_BOUND,
    MAX_INTERESTS,
    RELIGIOUS_COMMITMENT_OPTIONS,
} from '../../constants/nikahOnboardingData';
import { useNikahOnboardingSubmit } from './useNikahOnboardingSubmit';

type StepNumber = 1 | 2 | 3 | 4 | 5 | 6;

const STEP_META: Record<StepNumber, { title: string; pct: `${number}%`; cta: string }> = {
  1: { title: 'Step 1 of 6  •  Welcome', pct: '16.6%', cta: 'Continue  →' },
  2: { title: 'Step 2 of 6  •  Basic Info', pct: '33.3%', cta: 'Continue  →' },
  3: { title: 'Step 3 of 6  •  Background & Faith', pct: '50%', cta: 'Continue  →' },
  4: { title: 'Step 4 of 6  •  Interests & Hobbies', pct: '66.6%', cta: 'Continue  →' },
  5: { title: 'Step 5 of 6  •  Preferences', pct: '83.3%', cta: 'Continue  →' },
  6: { title: 'Step 6 of 6  •  Photos (1 Required)', pct: '100%', cta: 'Complete Profile' },
};

export function NikahOnboardingScreen({
  initialDraft,
  onComplete,
}: {
  initialDraft?: MatrimonyProfile | null;
  onComplete: (p: MatrimonyProfile) => void;
}) {
  const insets = useSafeAreaInsets();
  const [step, setStep] = useState<StepNumber>(1);
  const [pickerModal, setPickerModal] = useState<PickerModalType>(null);
  const [managedBy, setManagedBy] = useState<ManagedBy>(initialDraft?.managedBy ?? 'parent');
  const [gender, setGender] = useState<Gender>(initialDraft?.gender ?? 'male');
  const [acceptedTerms, setAcceptedTerms] = useState(false);
  const [fullName, setFullName] = useState(initialDraft?.fullName ?? '');
  const [dateOfBirth, setDateOfBirth] = useState(initialDraft?.dateOfBirth ?? '1996-09-14');
  const [heightFeet, setHeightFeet] = useState(initialDraft?.heightFeet ?? 5);
  const [heightInches, setHeightInches] = useState(initialDraft?.heightInches ?? 9);
  const [homeDistrict, setHomeDistrict] = useState(initialDraft?.homeDistrict ?? 'Sylhet');
  const [maritalStatus, setMaritalStatus] = useState<MaritalStatus>(
    initialDraft?.maritalStatus ?? 'never_married'
  );
  const [educationTitle, setEducationTitle] = useState(
    initialDraft?.educationTitle ?? "Master's Degree"
  );
  const [educationLevel, setEducationLevel] = useState(initialDraft?.educationLevel ?? 5);
  const [profession, setProfession] = useState(initialDraft?.profession ?? '');
  const [prayerHabit, setPrayerHabit] = useState<'always' | 'usually' | 'sometimes'>(
    (initialDraft?.prayerHabit as any) ?? 'always'
  );
  const [familyLocation, setFamilyLocation] = useState(initialDraft?.familyLocation ?? '');
  const [interests, setInterests] = useState<string[]>((initialDraft as any)?.interests ?? []);
  const [ageMin, setAgeMin] = useState(initialDraft?.preferences?.ageMin ?? 22);
  const [ageMax, setAgeMax] = useState(initialDraft?.preferences?.ageMax ?? 27);
  const [preferredDistricts, setPreferredDistricts] = useState<string[]>(
    initialDraft?.preferences?.preferredDistricts ?? ['Sylhet']
  );
  const [educationPref, setEducationPref] = useState("Bachelor's");
  const [religiousCommitment, setReligiousCommitment] = useState(RELIGIOUS_COMMITMENT_OPTIONS[0]);
  const [allowedMarital, setAllowedMarital] = useState<MaritalStatus>('never_married');
  const [photos, setPhotos] = useState<LocalPhoto[]>([]);

  const submitter = useNikahOnboardingSubmit(onComplete);

  const computedAge = useMemo(() => {
    const dob = new Date(`${dateOfBirth}T00:00:00`);
    if (Number.isNaN(dob.getTime())) return null;
    const now = new Date();
    let age = now.getFullYear() - dob.getFullYear();
    const m = now.getMonth() - dob.getMonth();
    if (m < 0 || (m === 0 && now.getDate() < dob.getDate())) age--;
    return age;
  }, [dateOfBirth]);

  function validate(): string | null {
    if (step === 1 && !acceptedTerms) return 'Please confirm 18+ and accept Terms.';
    if (step === 2 && (fullName.trim().length < 2 || (computedAge ?? 0) < AGE_MIN_BOUND))
      return 'Enter valid name and 18+ DOB.';
    if (step === 3 && profession.trim().length < 2) return 'Profession is required.';
    if (step === 4 && interests.length > MAX_INTERESTS) return `Max ${MAX_INTERESTS} interests.`;
    if (step === 5 && preferredDistricts.length === 0)
      return 'Select at least one preferred district.';
    if (step === 6 && photos.length < 1) return 'At least 1 photo is required.';
    return null;
  }

  function onNext() {
    submitter.setErrorMsg(null);
    const err = validate();
    if (err) {
      submitter.setErrorMsg(err);
      Alert.alert('Required fields', err);
      return;
    }
    if (step < 6) {
      setStep((n) => (n + 1) as StepNumber);
      return;
    }

    submitter.submit({
      initialId: initialDraft?._id,
      gender,
      managedBy,
      fullName,
      dateOfBirth,
      heightFeet,
      heightInches,
      homeDistrict,
      maritalStatus,
      educationTitle,
      educationLevel,
      profession,
      prayerHabit,
      familyLocation,
      interests,
      ageMin,
      ageMax,
      preferredDistricts,
      educationPref,
      religiousCommitment,
      allowedMarital,
      photos,
    });
  }

  const meta = STEP_META[step];

  return (
    <View style={[s.safe, { paddingTop: Math.max(insets.top, 16) }]}>
      <OnboardingModals
        creating={submitter.creating}
        creationDone={submitter.creationDone}
        creationStatus={submitter.status}
        progressAnim={submitter.progressAnim}
        checkScaleAnim={submitter.checkScaleAnim}
        pickerModal={pickerModal}
        dateOfBirth={dateOfBirth}
        heightFeet={heightFeet}
        heightInches={heightInches}
        religiousCommitment={religiousCommitment}
        onClosePicker={() => setPickerModal(null)}
        onSelectDob={setDateOfBirth}
        onSelectFeet={setHeightFeet}
        onSelectInches={setHeightInches}
        onSelectCommitment={setReligiousCommitment}
      />

      <View style={s.topBar}>
        <Text style={s.topCaption}>{meta.title}</Text>
        <View style={s.track}>
          <View style={[s.fill, { width: meta.pct }]} />
        </View>
      </View>

      <ScrollView contentContainerStyle={s.body} showsVerticalScrollIndicator={false}>
        {submitter.errorMsg && (
          <View style={s.errorBox}>
            <Text style={s.errorText}>{submitter.errorMsg}</Text>
          </View>
        )}

        {step === 1 && (
          <Step1Welcome
            managedBy={managedBy}
            gender={gender}
            acceptedTerms={acceptedTerms}
            onManagedByChange={setManagedBy}
            onGenderChange={setGender}
            onToggleTerms={() => setAcceptedTerms((v) => !v)}
          />
        )}

        {step === 2 && (
          <Step2BasicInfo
            fullName={fullName}
            dateOfBirth={dateOfBirth}
            computedAge={computedAge}
            heightFeet={heightFeet}
            heightInches={heightInches}
            homeDistrict={homeDistrict}
            maritalStatus={maritalStatus}
            onFullNameChange={setFullName}
            onOpenCalendar={() => setPickerModal('calendar')}
            onOpenFeet={() => setPickerModal('feet')}
            onOpenInches={() => setPickerModal('inches')}
            onHomeDistrictChange={setHomeDistrict}
            onMaritalStatusChange={setMaritalStatus}
          />
        )}

        {step === 3 && (
          <Step3Background
            educationTitle={educationTitle}
            profession={profession}
            prayerHabit={prayerHabit}
            familyLocation={familyLocation}
            onEducationChange={(title, level) => {
              setEducationTitle(title);
              setEducationLevel(level);
            }}
            onProfessionChange={setProfession}
            onPrayerHabitChange={setPrayerHabit}
            onFamilyLocationChange={setFamilyLocation}
          />
        )}

        {step === 4 && <Step4Interests interests={interests} onChange={setInterests} />}

        {step === 5 && (
          <Step5Preferences
            ageMin={ageMin}
            ageMax={ageMax}
            preferredDistricts={preferredDistricts}
            educationPref={educationPref}
            religiousCommitment={religiousCommitment}
            allowedMarital={allowedMarital}
            onAgeRangeChange={(min, max) => {
              setAgeMin(min);
              setAgeMax(max);
            }}
            onToggleDistrict={(d) =>
              setPreferredDistricts((prev) =>
                prev.includes(d) ? prev.filter((x) => x !== d) : [...prev, d]
              )
            }
            onEducationPrefChange={setEducationPref}
            onOpenCommitment={() => setPickerModal('commitment')}
            onAllowedMaritalChange={setAllowedMarital}
          />
        )}

        {step === 6 && <Step6Photos photos={photos} onChange={setPhotos} />}
      </ScrollView>

      <View style={[s.footer, { paddingBottom: Math.max(insets.bottom, 16) }]}>
        {step > 1 && (
          <Pressable
            onPress={() => setStep((n) => (n - 1) as StepNumber)}
            style={s.backBtn}
            disabled={submitter.creating}
          >
            <Text style={s.backText}>Back</Text>
          </Pressable>
        )}
        <Pressable
          onPress={onNext}
          style={[s.primaryBtn, step === 6 && s.primaryBtnGoldBorder]}
          disabled={submitter.creating}
        >
          <Text style={s.primaryBtnText}>{meta.cta}</Text>
        </Pressable>
      </View>
    </View>
  );
}