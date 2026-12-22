import { useCallback, useEffect, useState } from 'react';
import { marriageService, MatrimonyProfile } from '../api/marrigaeService';
export function useMarriageOnboardingGate() {
  const [loading, setLoading] = useState(true);
  const [existingProfile, setExistingProfile] = useState<MatrimonyProfile | null>(null);
  const [needsOnboarding, setNeedsOnboarding] = useState(false);

  const refresh = useCallback(async () => {
    setLoading(true);
    try {
      const res = await marriageService.getMyProfiles();
      const active = (res.profiles || []).find((p) => p.isActive !== false) || null;
      setExistingProfile(active);
      // Show onboarding only if no active profile exists yet (or draft is incomplete)
      setNeedsOnboarding(!active || active.isComplete === false);
    } catch {
      setExistingProfile(null);
      setNeedsOnboarding(true);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  return { loading, existingProfile, needsOnboarding, refresh };
}