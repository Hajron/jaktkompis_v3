import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { Ionicons } from '@expo/vector-icons';

import KartScreen from '../screens/KartScreen';
import LoggScreen from '../screens/LoggScreen';
import LoggDetaljScreen from '../screens/LoggDetaljScreen';
import LoggSkjemaScreen from '../screens/LoggSkjemaScreen';
import VaerScreen from '../screens/VaerScreen';
import FarevarselScreen from '../screens/FarevarselScreen';
import LagetScreen from '../screens/LagetScreen';
import ProfilScreen from '../screens/ProfilScreen';
import { farger, rom, tekst } from '../theme/theme';
import type { FaneParams, LoggStackParams, VaerStackParams } from './typer';

// Typene sier hvilke skjermer som finnes og hvilke parametere de tar.
const Stack = createNativeStackNavigator<LoggStackParams>();
const VaerStackNav = createNativeStackNavigator<VaerStackParams>();
const Tab = createBottomTabNavigator<FaneParams>();

// Stack = skjerm over skjerm, med tilbakeknapp.
// Jaktloggen: liste → detalj → skjema (nytt eller rediger).
function LoggStack() {
  return (
    <Stack.Navigator>
      <Stack.Screen
        name="Logg"
        component={LoggScreen}
        options={{ headerShown: false }}
      />
      <Stack.Screen
        name="LoggDetalj"
        component={LoggDetaljScreen}
        options={{ title: 'Logginnlegg' }}
      />
      <Stack.Screen
        name="LoggSkjema"
        component={LoggSkjemaScreen}
        // Tittelen avhenger av om skjemaet får en id (redigering) eller ikke.
        options={({ route }) => ({
          title: route.params?.id ? 'Rediger innlegg' : 'Nytt innlegg',
        })}
      />
    </Stack.Navigator>
  );
}

// Vær: værskjermen, og farevarsler som egen skjerm med tilbakeknapp.
function VaerStack() {
  return (
    <VaerStackNav.Navigator>
      <VaerStackNav.Screen
        name="VaerHoved"
        component={VaerScreen}
        // Tittelen vises ikke her, men brukes som tekst på tilbakeknappen.
        options={{ title: 'Været', headerShown: false }}
      />
      <VaerStackNav.Screen
        name="Farevarsler"
        component={FarevarselScreen}
        options={{ title: 'Farevarsler' }}
      />
    </VaerStackNav.Navigator>
  );
}

// Ikon for hver fane. Fylt ikon når fanen er valgt, omriss ellers.
// «as const» gjør `${navn}-outline` til en fast type (f.eks. 'map-outline'),
// så kompilatoren kan sjekke at ikonet finnes.
type FaneIkon = 'map' | 'book' | 'partly-sunny' | 'people' | 'person';

function fanIkon(navn: FaneIkon) {
  return ({ color, size, focused }: { color: string; size: number; focused: boolean }) => (
    <Ionicons name={focused ? navn : (`${navn}-outline` as const)} size={size} color={color} />
  );
}

// DEL 4: Tabs = bunnmeny. Vises bare for innloggede brukere (se App.js).
export default function InnloggetNavigator() {
  return (
    <Tab.Navigator
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: farger.aksent,
        tabBarInactiveTintColor: farger.tekstSvak,
        tabBarLabelStyle: tekst.fane,
        tabBarStyle: {
          backgroundColor: farger.flate,
          borderTopColor: farger.linje,
          paddingTop: rom.xs,
        },
      }}
    >
      <Tab.Screen
        name="Kart"
        component={KartScreen}
        options={{ title: 'Kart', tabBarIcon: fanIkon('map') }}
      />
      <Tab.Screen
        name="LoggFane"
        component={LoggStack}
        options={{ title: 'Logg', tabBarIcon: fanIkon('book') }}
      />
      <Tab.Screen
        name="Vaer"
        component={VaerStack}
        options={{ title: 'Vær', tabBarIcon: fanIkon('partly-sunny') }}
      />
      <Tab.Screen
        name="Laget"
        component={LagetScreen}
        options={{ title: 'Laget', tabBarIcon: fanIkon('people') }}
      />
      <Tab.Screen
        name="Profil"
        component={ProfilScreen}
        options={{ title: 'Profil', tabBarIcon: fanIkon('person') }}
      />
    </Tab.Navigator>
  );
}
