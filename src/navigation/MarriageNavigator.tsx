import type { MatrimonyProfile } from '@/app/api/marrigaeService';
import MatchFeedScreen from '@/app/marriage/MatchMaking';
import { NikahOnboardingScreen } from '@/app/marriage/NikahOnboardingScreen';
import { createNativeStackNavigator } from '@react-navigation/native-stack';

export type MarriageStackParamList = {
  MarriageOnboarding: { initialDraft?: MatrimonyProfile | null } | undefined;
  Matchmaking: { profile?: MatrimonyProfile | null } | undefined;
};

const Stack = createNativeStackNavigator<MarriageStackParamList>();

export default function MarriageStackNavigator() {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      <Stack.Screen name="MarriageOnboarding">
        {({ navigation, route }) => (
          <NikahOnboardingScreen
            initialDraft={route.params?.initialDraft ?? null}
            onComplete={(profile) => {
              navigation.replace('Matchmaking', { profile });
            }}
          />
        )}
      </Stack.Screen>

      <Stack.Screen name="Matchmaking">
        {({ route }) => (
          <MatchFeedScreen
            activeProfileId={route.params?.profile?._id ?? ''}
          />
        )}
      </Stack.Screen>
    </Stack.Navigator>
  );
}