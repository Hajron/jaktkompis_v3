import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { Ionicons } from '@expo/vector-icons';

import MapScreen from '../screens/MapScreen';
import LogScreen from '../screens/LogScreen';
import LogDetailScreen from '../screens/LogDetailScreen';
import LogFormScreen from '../screens/LogFormScreen';
import WeatherScreen from '../screens/WeatherScreen';
import AlertsScreen from '../screens/AlertsScreen';
import TeamScreen from '../screens/TeamScreen';
import ProfileScreen from '../screens/ProfileScreen';
import { colors, spacing, typography } from '../theme/theme';
import type { TabParams, LogStackParams, WeatherStackParams } from './types';

// Typene sier hvilke skjermer som finnes og hvilke parametere de tar.
const Stack = createNativeStackNavigator<LogStackParams>();
const WeatherStackNav = createNativeStackNavigator<WeatherStackParams>();
const Tab = createBottomTabNavigator<TabParams>();

// Logg-stack: liste → detalj → skjema.
function LogStack() {
  return (
    <Stack.Navigator>
      <Stack.Screen
        name="LogList"
        component={LogScreen}
        options={{ headerShown: false }}
      />
      <Stack.Screen
        name="LogDetail"
        component={LogDetailScreen}
        options={{ title: 'Logginnlegg' }}
      />
      <Stack.Screen
        name="LogForm"
        component={LogFormScreen}
        // Tittelen avhenger av om skjemaet får en id (redigering) eller ikke.
        options={({ route }) => ({
          title: route.params?.id ? 'Rediger innlegg' : 'Nytt innlegg',
        })}
      />
    </Stack.Navigator>
  );
}

// Vær: værskjermen, og farevarsler som egen skjerm med tilbakeknapp.
function WeatherStack() {
  return (
    <WeatherStackNav.Navigator>
      <WeatherStackNav.Screen
        name="WeatherMain"
        component={WeatherScreen}
        // Tittelen vises ikke her, men brukes som tekst på tilbakeknappen.
        options={{ title: 'Været', headerShown: false }}
      />
      <WeatherStackNav.Screen
        name="Alerts"
        component={AlertsScreen}
        options={{ title: 'Farevarsler' }}
      />
    </WeatherStackNav.Navigator>
  );
}

// Fanikon: fylt når valgt, ellers omriss. «as const» gir typen 'map-outline' osv.
type TabIcon = 'map' | 'book' | 'partly-sunny' | 'people' | 'person';

function tabIcon(name: TabIcon) {
  return ({ color, size, focused }: { color: string; size: number; focused: boolean }) => (
    <Ionicons name={focused ? name : (`${name}-outline` as const)} size={size} color={color} />
  );
}

// DEL 4: bunnmeny, bare for innloggede brukere.
export default function SignedInNavigator() {
  return (
    <Tab.Navigator
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.accent,
        tabBarInactiveTintColor: colors.textMuted,
        tabBarLabelStyle: typography.tab,
        tabBarStyle: {
          backgroundColor: colors.surface,
          borderTopColor: colors.border,
          paddingTop: spacing.xs,
        },
      }}
    >
      <Tab.Screen
        name="MapTab"
        component={MapScreen}
        options={{ title: 'Kart', tabBarIcon: tabIcon('map') }}
      />
      <Tab.Screen
        name="LogTab"
        component={LogStack}
        options={{ title: 'Logg', tabBarIcon: tabIcon('book') }}
      />
      <Tab.Screen
        name="WeatherTab"
        component={WeatherStack}
        options={{ title: 'Vær', tabBarIcon: tabIcon('partly-sunny') }}
      />
      <Tab.Screen
        name="TeamTab"
        component={TeamScreen}
        options={{ title: 'Laget', tabBarIcon: tabIcon('people') }}
      />
      <Tab.Screen
        name="ProfileTab"
        component={ProfileScreen}
        options={{ title: 'Profil', tabBarIcon: tabIcon('person') }}
      />
    </Tab.Navigator>
  );
}
