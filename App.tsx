import { NavigationContainer } from '@react-navigation/native';

import { AuthProvider, useAuth } from './context/AuthContext';
import { JaktlagProvider } from './context/JaktlagContext';
import InnloggetNavigator from './navigation/InnloggetNavigator';
import LoggInnScreen from './screens/LoggInnScreen';
import Laster from './components/Laster';

// App legger AuthProvider rundt alt. Selve valget av skjerm skjer i Rot,
// fordi useAuth() bare virker i komponenter som ligger INNI provideren.
export default function App() {
  return (
    <AuthProvider>
      <Rot />
    </AuthProvider>
  );
}

function Rot() {
  // DEL 1: innloggede og ikke-innloggede brukere skilles her.
  // Ingen skjerm navigerer selv ved inn- eller utlogging – når økten endres,
  // tegnes Rot på nytt og velger riktig gren.
  const { session, laster } = useAuth();

  if (laster) {
    return <Laster />;
  }

  if (!session) {
    return <LoggInnScreen />;
  }

  return (
    // JaktlagProvider ligger bare rundt den innloggede delen: den trenger en bruker.
    <JaktlagProvider>
      <NavigationContainer>
        <InnloggetNavigator />
      </NavigationContainer>
    </JaktlagProvider>
  );
}
