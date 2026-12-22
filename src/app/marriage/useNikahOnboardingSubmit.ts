import { useRef, useState } from 'react';
import { Animated } from 'react-native';
import { MAX_INTERESTS } from '../../constants/nikahOnboardingData';
import { Gender, ManagedBy, MaritalStatus, marriageService, MatrimonyProfile, ProfilePhoto } from '../api/marrigaeService';
import { LocalPhoto } from '../components/Nikkah/Step6Photos';

export interface SubmitPayload {
  initialId?: string | null;
  gender: Gender;
  managedBy: ManagedBy;
  fullName: string;
  dateOfBirth: string;
  heightFeet: number;
  heightInches: number;
  homeDistrict: string;
  maritalStatus: MaritalStatus;
  educationTitle: string;
  educationLevel: number;
  profession: string;
  prayerHabit: 'always' | 'usually' | 'sometimes';
  familyLocation: string;
  interests: string[];
  ageMin: number;
  ageMax: number;
  preferredDistricts: string[];
  educationPref: string;
  religiousCommitment: string;
  allowedMarital: MaritalStatus;
  photos: LocalPhoto[];
}

export function useNikahOnboardingSubmit(onComplete: (profile: MatrimonyProfile) => void) {
  const profileIdRef = useRef<string | null>(null);
  const progressAnim = useRef(new Animated.Value(0)).current;
  const checkScaleAnim = useRef(new Animated.Value(0)).current;
  const [creating, setCreating] = useState(false);
  const [creationDone, setCreationDone] = useState(false);
  const [status, setStatus] = useState('Preparing your profile...');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const setPct = (v: number) => Animated.timing(progressAnim, { toValue: v, duration: 300, useNativeDriver: false }).start();

  async function submit(p: SubmitPayload) {
    setErrorMsg(null);
    setCreating(true);
    setCreationDone(false);
    progressAnim.setValue(0);
    checkScaleAnim.setValue(0);

    try {
      let profileId = profileIdRef.current ?? p.initialId ?? null;
      if (!profileId) {
        setStatus('Creating your profile...');
        setPct(0.16);
        const created = await marriageService.createProfile({ gender: p.gender, managedBy: p.managedBy });
        profileId = created.profile._id;
        profileIdRef.current = profileId;
      }

      setStatus('Saving basic details...');
      setPct(0.32);
      await marriageService.updateProfileStep(profileId, {
        step: 2,
        data: {
          fullName: p.fullName.trim(),
          dateOfBirth: p.dateOfBirth.trim(),
          heightFeet: p.heightFeet,
          heightInches: p.heightInches,
          homeDistrict: p.homeDistrict.trim(),
          maritalStatus: p.maritalStatus,
        },
      });

      setStatus('Saving education & faith...');
      setPct(0.5);
      await marriageService.updateProfileStep(profileId, {
        step: 3,
        data: {
          educationTitle: p.educationTitle,
          educationLevel: p.educationLevel,
          profession: p.profession.trim(),
          prayerHabit: p.prayerHabit,
          ...(p.familyLocation.trim() ? { familyLocation: p.familyLocation.trim() } : {}),
        },
      });

      const interests = Array.from(new Set(p.interests.map((x) => x.trim()).filter(Boolean))).slice(0, MAX_INTERESTS);
      setStatus('Saving interests & preferences...');
      setPct(0.66);
      await marriageService.updateProfileStep(profileId, {
        step: 5,
        data: {
          interests,
          preferences: {
            ageMin: p.ageMin,
            ageMax: p.ageMax,
            preferredDistricts: p.preferredDistricts,
            educationPreference: p.educationPref,
            religiousCommitment: p.religiousCommitment.trim(),
            maritalStatuses: [p.allowedMarital],
          },
        },
      });

      const uploaded: ProfilePhoto[] = [];
      for (let i = 0; i < p.photos.length; i++) {
        const item = p.photos[i];
        setStatus(`Uploading photo ${i + 1} of ${p.photos.length}...`);
        setPct(0.66 + ((i + 1) / p.photos.length) * 0.26);
        const { uploadUrl, key, publicUrl } = await marriageService.getPhotoUploadUrl(profileId, { mimeType: item.mimeType });
        await marriageService.uploadPhotoToR2(uploadUrl, item.localUri, item.mimeType);
        uploaded.push({ url: publicUrl, key, isPrimary: item.isPrimary, isBlurred: item.isBlurred });
      }

      setStatus('Finalizing your profile...');
      setPct(1);
      const finalRes = await marriageService.savePhotos(profileId, { photos: uploaded });

      setCreationDone(true);
      setStatus('Profile created successfully!');
      Animated.spring(checkScaleAnim, { toValue: 1, friction: 5, tension: 80, useNativeDriver: true }).start();

      setTimeout(() => {
        setCreating(false);
        onComplete(finalRes.profile);
      }, 1300);
    } catch (err: any) {
      setCreating(false);
      setErrorMsg(
        err?.response?.status === 409
          ? 'You already have an active Nikah profile.'
          : err?.response?.data?.message || err?.message || 'Could not complete profile.'
      );
    }
  }

  return { creating, creationDone, status, errorMsg, setErrorMsg, progressAnim, checkScaleAnim, submit };
}