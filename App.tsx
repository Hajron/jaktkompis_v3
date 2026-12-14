import { NavigationContainer } from '@react-navigation/native';

import { AuthProvider, useAuth } from './context/AuthContext';
import { TeamProvider } from './context/TeamContext';
import SignedInNavigator from './navigation/SignedInNavigator';
import SignInScreen from './screens/SignInScreen';
import Loading from './components/Loading';

// AuthProvider rundt alt. Root ligger inni, fordi useAuth() bare virker under provideren.
export default function App() {
  return (
    <AuthProvider>
      <Root />
    </AuthProvider>
  );
}

function Root() {
  // DEL 1: innlogget eller ikke avgjøres her. Når økten endres, tegnes Root på nytt.
  const { session, loading } = useAuth();

  if (loading) {
    return <Loading />;
  }

  if (!session) {
    return <SignInScreen />;
  }

  return (
    // TeamProvider ligger bare rundt den innloggede delen: den trenger en bruker.
    <TeamProvider>
      <NavigationContainer>
        <SignedInNavigator />
      </NavigationContainer>
    </TeamProvider>
  );
}
