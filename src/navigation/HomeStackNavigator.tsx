import AppliedJobsScreen from '@/app/jobs/ApplyJobs/AppliedJobsByUser';
import ApplyJobScreen from '@/app/jobs/ApplyJobs/ApplyJobsScreen';
import JobDetailScreen from '@/app/jobs/JobDetaills';
import JobsListingScreen from '@/app/jobs/JobListing';
import CandidateDetailsScreen from '@/app/jobs/postedjobsMe/CandidateDetails';
import JobApplicantsScreen from '@/app/jobs/postedjobsMe/JobApplicant';
import PostedJobsScreen from '@/app/jobs/postedjobsMe/PostedJobsScreen';
import ResumeViewerScreen from '@/app/jobs/postedjobsMe/ResumeViewer';
import PostJobScreen from '@/app/jobs/PostJobs/PostJob';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import HomeScreen from '../app/home/HomeScreen';
import JobsAndGigsScreen from '../app/jobs/JobCategorySelection';
import MarriageStackNavigator from './MarriageNavigator';
export type HomeStackParamList = {
  HomeDashboard: undefined;
  JobsAndGigsHub: undefined;
  JobsListing: { mode: 'standard' | 'quick-gigs' };
  JobDetail: undefined;
  ApplyJob: undefined;
  appliedjob: undefined;
  postjob: undefined;
  postedjob: undefined;
  JobApplicants: undefined;
  CandidateDetails: undefined;
  resumeViewer: undefined;
  MarriageHub: undefined; // <-- add this
};

const Stack = createNativeStackNavigator<HomeStackParamList>();

export default function HomeStackNavigator({ user }: { user: any }) {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      <Stack.Screen name="HomeDashboard">
        {(props) => <HomeScreen {...props} user={user} />}
      </Stack.Screen>

      <Stack.Screen name="JobsAndGigsHub">
        {(props) => (
          <JobsAndGigsScreen
            {...props}
            onSelectMode={(mode) =>
              props.navigation.navigate('JobsListing', { mode })
            }
            onPostPress={() => { }}
            onBack={() => props.navigation.goBack()}
          />
        )}
      </Stack.Screen>

      <Stack.Screen name="JobsListing" component={JobsListingScreen} />
      <Stack.Screen name='JobDetail' component={JobDetailScreen} />
      <Stack.Screen
        name="ApplyJob"
        component={ApplyJobScreen}
        options={{ headerShown: false }}
      />

      <Stack.Screen
        name="appliedjob"
        component={AppliedJobsScreen}
        options={{ headerShown: false }}
      />

      <Stack.Screen
        name="postjob"
        component={PostJobScreen}
        options={{ headerShown: false }}
      />


      <Stack.Screen
        name="postedjob"
        component={PostedJobsScreen}
        options={{ headerShown: false }}
      />


      <Stack.Screen
        name="JobApplicants"
        component={JobApplicantsScreen}
        options={{ headerShown: false }}
      />

      <Stack.Screen
        name="CandidateDetails"
        component={CandidateDetailsScreen}
        options={{ headerShown: false }}
      />

      <Stack.Screen
        name="resumeViewer"
        component={ResumeViewerScreen}
        options={{ headerShown: false }}
      />

      <Stack.Screen name="MarriageHub" component={MarriageStackNavigator} />
    </Stack.Navigator>
  );
}