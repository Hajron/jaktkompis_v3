import { useRef, useState } from 'react';
import {
  Text, StyleSheet, KeyboardAvoidingView, ScrollView, Platform, type TextInput,
} from 'react-native';
import { supabase } from '../lib/supabase';
import { toNorwegianError } from '../lib/errors';
import TextField from '../components/TextField';
import Button from '../components/Button';
import ErrorBox from '../components/ErrorBox';
import { colors, spacing, typography, radius } from '../theme/theme';

const MIN_PASSWORD = 8;

type Mode = 'signIn' | 'signUp';
type FormErrors = { email?: string; password?: string; confirmPassword?: string };

// DEL 1: innlogging og registrering. Ved suksess bytter App skjerm via AuthContext.
export default function SignInScreen() {
  const [mode, setMode] = useState<Mode>('signIn');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [errorMessage, setErrorMessage] = useState<FormErrors>({});
  const [serverError, setServerError] = useState('');
  const [emailExists, setEmailExists] = useState(false);
  const [info, setInfo] = useState('');
  const [loading, setLoading] = useState(false);

  // Refs brukes til å hoppe til neste felt med «Neste» på tastaturet.
  const passwordRef = useRef<TextInput>(null);
  const confirmRef = useRef<TextInput>(null);

  const isSignUp = mode === 'signUp';

  // DEL 5: validering før kallet. Lengdekrav bare for nye passord.
  function validateForm() {
    const newErrors: FormErrors = {};

    if (!email.trim()) {
      newErrors.email = 'E-post må fylles ut';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      newErrors.email = 'Ugyldig e-postadresse';
    }

    if (!password) {
      newErrors.password = 'Passord må fylles ut';
    } else if (isSignUp && password.length < MIN_PASSWORD) {
      newErrors.password = `Passordet må være minst ${MIN_PASSWORD} tegn`;
    }

    if (isSignUp) {
      if (!confirmPassword) {
        newErrors.confirmPassword = 'Gjenta passordet';
      } else if (confirmPassword !== password) {
        newErrors.confirmPassword = 'Passordene er ikke like';
      }
    }

    setErrorMessage(newErrors);
    return Object.keys(newErrors).length === 0;
  }

  // Endret felt fjerner feilene som gjaldt det, også «e-posten finnes».
  function changeEmail(text: string) {
    setEmail(text);
    setErrorMessage((old) => ({ ...old, email: undefined }));
    setServerError('');
    setEmailExists(false);
  }

  function changePassword(text: string) {
    setPassword(text);
    setErrorMessage((old) => ({ ...old, password: undefined, confirmPassword: undefined }));
  }

  function changeConfirmPassword(text: string) {
    setConfirmPassword(text);
    setErrorMessage((old) => ({ ...old, confirmPassword: undefined }));
  }

  async function submit() {
    // Gamle meldinger fra forrige forsøk fjernes før ny validering.
    setServerError('');
    setEmailExists(false);
    setInfo('');

    // Først lokal validering, så Supabase.
    if (!validateForm()) return;

    setLoading(true);

    if (isSignUp) {
      const { data, error } = await supabase.auth.signUp({
        email: email.trim(),
        password,
      });

      if (error) {
        setServerError(toNorwegianError(error));
        // Finnes e-posten fra før, tilbys en snarvei til innlogging.
        setEmailExists(
          error.code === 'user_already_exists' ||
            error.code === 'email_exists' ||
            /already registered|already exists/i.test(error.message ?? '')
        );
      } else if (!data.session) {
        // Er «Confirm email» slått på, får vi ingen økt før e-posten er bekreftet.
        setInfo('Kontoen er opprettet. Sjekk e-posten din for å bekrefte den.');
      }
    } else {
      const { error } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });
      if (error) setServerError(toNorwegianError(error));
    }

    setLoading(false);
  }

  // Bytter mellom innlogging og registrering. E-posten beholdes.
  function toggleMode() {
    setMode(isSignUp ? 'signIn' : 'signUp');
    setPassword('');
    setConfirmPassword('');
    setErrorMessage({});
    setServerError('');
    setEmailExists(false);
    setInfo('');
  }

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <Text style={styles.title}>Jaktkompis</Text>
        <Text style={styles.subtitle}>
          {isSignUp
            ? `Opprett en konto. Passordet må være minst ${MIN_PASSWORD} tegn.`
            : 'Logg inn for å føre jaktloggen din.'}
        </Text>

        <TextField
          label="E-post"
          value={email}
          onChangeText={changeEmail}
          error={errorMessage.email}
          placeholder="navn@eksempel.no"
          autoCapitalize="none"
          autoCorrect={false}
          keyboardType="email-address"
          textContentType="emailAddress"
          autoComplete="email"
          returnKeyType="next"
          submitBehavior="submit"
          onSubmitEditing={() => passwordRef.current?.focus()}
        />

        {/* textContentType: iPhone kan fylle inn eller foreslå passord. */}
        <TextField
          ref={passwordRef}
          label="Passord"
          value={password}
          onChangeText={changePassword}
          error={errorMessage.password}
          placeholder={isSignUp ? `Minst ${MIN_PASSWORD} tegn` : 'Passord'}
          secureToggle
          autoCapitalize="none"
          autoCorrect={false}
          textContentType={isSignUp ? 'newPassword' : 'password'}
          autoComplete={isSignUp ? 'new-password' : 'current-password'}
          returnKeyType={isSignUp ? 'next' : 'done'}
          submitBehavior={isSignUp ? 'submit' : 'blurAndSubmit'}
          onSubmitEditing={() => (isSignUp ? confirmRef.current?.focus() : submit())}
        />

        {isSignUp ? (
          <TextField
            ref={confirmRef}
            label="Gjenta passord"
            value={confirmPassword}
            onChangeText={changeConfirmPassword}
            error={errorMessage.confirmPassword}
            placeholder="Skriv passordet en gang til"
            secureToggle
            autoCapitalize="none"
            autoCorrect={false}
            textContentType="newPassword"
            autoComplete="new-password"
            returnKeyType="done"
            onSubmitEditing={submit}
          />
        ) : null}

        <ErrorBox message={serverError} style={styles.message} />
        {emailExists ? (
          <Button title="Logg inn i stedet" variant="outline" onPress={toggleMode} style={styles.message} />
        ) : null}
        {info ? <Text style={[styles.info, styles.message]}>{info}</Text> : null}

        <Button
          title={isSignUp ? 'Opprett konto' : 'Logg inn'}
          onPress={submit}
          loading={loading}
          style={styles.primaryButton}
        />
        <Button
          title={isSignUp ? 'Har du allerede en konto? Logg inn' : 'Ny her? Opprett konto'}
          variant="secondary"
          onPress={toggleMode}
          disabled={loading}
          style={styles.switchButton}
        />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  content: {
    flexGrow: 1,
    justifyContent: 'center',
    padding: spacing.l,
  },
  title: {
    ...typography.title,
    color: colors.text,
  },
  subtitle: {
    ...typography.body,
    color: colors.textMuted,
    marginTop: spacing.xs,
    marginBottom: spacing.s,
  },
  message: {
    marginTop: spacing.m,
  },
  info: {
    ...typography.small,
    color: colors.accent,
    backgroundColor: colors.accentLight,
    padding: spacing.m,
    borderRadius: radius.s,
  },
  primaryButton: {
    marginTop: spacing.l,
  },
  switchButton: {
    marginTop: spacing.s,
  },
});
