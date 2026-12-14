import { useCallback, useEffect, useState } from 'react';
import {
  View, Text, ScrollView, StyleSheet, Alert, Share, RefreshControl, Pressable,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../context/AuthContext';
import { useJaktlag } from '../context/TeamContext';
import { fetchInviteCode, createInviteCode } from '../lib/team';
import { getErrorMessage } from '../lib/errors';
import { formatDate } from '../lib/format';
import TextField from '../components/TextField';
import Button from '../components/Button';
import ErrorBox from '../components/ErrorBox';
import Loading from '../components/Loading';
import ConsentBox from '../components/ConsentBox';
import { colors, spacing, typography, radius } from '../theme/theme';

const CODE_LENGTH = 6;

// Jaktlag i tre trinn: navn → opprett/bli med (samtykke) → laget.
export default function TeamScreen() {
  const insets = useSafeAreaInsets();
  const { profile, team, loading, error: errorMessage, reload } = useJaktlag();
  const [refreshing, setRefreshing] = useState(false);

  // Henter på nytt når fanen åpnes, så nye medlemmer vises.
  useFocusEffect(
    useCallback(() => {
      reload();
    }, [reload])
  );

  async function dragForAOppdatere() {
    setRefreshing(true);
    await reload();
    setRefreshing(false);
  }

  if (loading) {
    return <Loading />;
  }

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={[styles.content, { paddingTop: insets.top + spacing.l }]}
      keyboardShouldPersistTaps="handled"
      refreshControl={
        <RefreshControl refreshing={refreshing} onRefresh={dragForAOppdatere} tintColor={colors.accent} />
      }
    >
      <Text style={styles.title}>{team ? team.name : 'Jaktlag'}</Text>
      <Text style={styles.subtitle}>
        {team ? (team.myRole === 'leder' ? 'Du er leder' : 'Du er medlem') : 'Del innlegg med jaktkameratene'}
      </Text>

      <ErrorBox message={errorMessage} onRetry={reload} style={styles.section} />

      {!errorMessage && !profile ? <NameForm /> : null}
      {!errorMessage && profile && !team ? <ChooseTeam /> : null}
      {!errorMessage && profile && team ? <TeamView /> : null}
    </ScrollView>
  );
}

// Trinn 1: navnet som vises for de andre i laget.
function NameForm() {
  const { profile, saveName } = useJaktlag();
  const [name, setName] = useState(profile?.name ?? '');
  const [errorMessage, setErrorMessage] = useState('');
  const [saving, setSaving] = useState(false);

  async function save() {
    const trimmed = name.trim();
    if (trimmed.length < 2 || trimmed.length > 50) {
      setErrorMessage('Navnet må være mellom 2 og 50 tegn.');
      return;
    }
    setErrorMessage('');
    setSaving(true);
    try {
      await saveName(trimmed);
    } catch (e) {
      setErrorMessage(getErrorMessage(e));
    } finally {
      setSaving(false);
    }
  }

  return (
    <View style={styles.section}>
      <Text style={styles.explanation}>
        Først trenger vi navnet ditt. Det er det de andre i laget ser.
      </Text>
      <TextField
        label="Ditt navn"
        value={name}
        onChangeText={(t) => {
          setName(t);
          setErrorMessage('');
        }}
        placeholder="F.eks. Kari Nordmann"
        autoCapitalize="words"
        maxLength={50}
        error={errorMessage}
        style={styles.field}
      />
      <Button title="Lagre navn" onPress={save} loading={saving} style={styles.button} />
    </View>
  );
}

// Trinn 2: opprett et nytt lag eller bli med i et med kode. Samtykke kreves for begge.
function ChooseTeam() {
  const { create, join } = useJaktlag();
  const [teamName, setTeamName] = useState('');
  const [code, setCode] = useState('');
  const [consent, setConsent] = useState(false);
  const [errorMessage, setErrorMessage] = useState<{ teamName?: string; code?: string; consent?: string; server?: string }>({});
  const [submitting, setSubmitting] = useState<'create' | 'join' | null>(null);

  function changeConsent(value: boolean) {
    setConsent(value);
    setErrorMessage((f) => ({ ...f, consent: undefined }));
  }

  async function createTeam() {
    const newErrors: typeof errorMessage = {};
    if (teamName.trim().length < 2 || teamName.trim().length > 50) {
      newErrors.teamName = 'Navnet på laget må være mellom 2 og 50 tegn.';
    }
    if (!consent) newErrors.consent = 'Du må godta dette for å opprette et lag.';
    setErrorMessage(newErrors);
    if (Object.keys(newErrors).length > 0) return;

    setSubmitting('create');
    try {
      await create(teamName.trim(), consent);
    } catch (e) {
      setErrorMessage({ server: getErrorMessage(e) });
      setSubmitting(null);
    }
  }

  async function joinTeam() {
    const newErrors: typeof errorMessage = {};
    if (code.trim().length !== CODE_LENGTH) {
      newErrors.code = `Koden har ${CODE_LENGTH} tegn.`;
    }
    if (!consent) newErrors.consent = 'Du må godta dette for å bli med i et lag.';
    setErrorMessage(newErrors);
    if (Object.keys(newErrors).length > 0) return;

    setSubmitting('join');
    try {
      await join(code.trim().toUpperCase(), consent);
    } catch (e) {
      setErrorMessage({ server: getErrorMessage(e) });
      setSubmitting(null);
    }
  }

  return (
    <View>
      <ConsentBox
        accepted={consent}
        onChange={changeConsent}
        error={errorMessage.consent}
        style={styles.section}
      />

      <ErrorBox message={errorMessage.server ?? ''} style={styles.section} />

      <Text style={[styles.label, styles.section]}>Bli med i et lag</Text>
      <TextField
        label="Invitasjonskode fra lederen"
        value={code}
        onChangeText={(t) => {
          setCode(t.toUpperCase());
          setErrorMessage((f) => ({ ...f, code: undefined, server: undefined }));
        }}
        placeholder="F.eks. K7M2QX"
        autoCapitalize="characters"
        autoCorrect={false}
        maxLength={CODE_LENGTH}
        error={errorMessage.code}
        style={styles.field}
      />
      <Button
        title="Bli med"
        onPress={joinTeam}
        loading={submitting === 'join'}
        disabled={submitting !== null}
        style={styles.button}
      />

      <Text style={[styles.label, styles.sectionLarge]}>Eller opprett et nytt lag</Text>
      <TextField
        label="Navn på laget"
        value={teamName}
        onChangeText={(t) => {
          setTeamName(t);
          setErrorMessage((f) => ({ ...f, teamName: undefined, server: undefined }));
        }}
        placeholder="F.eks. Elgjakta Nordmarka"
        maxLength={50}
        error={errorMessage.teamName}
        style={styles.field}
      />
      <Button
        title="Opprett lag"
        variant="outline"
        onPress={createTeam}
        loading={submitting === 'create'}
        disabled={submitting !== null}
        style={styles.button}
      />
    </View>
  );
}

// Trinn 3: laget.
function TeamView() {
  const { user } = useAuth();
  const { team, members, leave } = useJaktlag();
  const isLeader = team?.myRole === 'leder';
  const [code, setCode] = useState<string | null>(null);
  const [codeError, setCodeError] = useState('');
  const [creatingCode, setCreatingCode] = useState(false);

  // Bare lederen henter koden. RLS ville uansett gitt null til andre.
  useEffect(() => {
    if (!team || !isLeader) return;
    fetchInviteCode(team.id)
      .then(setCode)
      .catch((e) => setCodeError(getErrorMessage(e)));
  }, [team, isLeader]);

  async function shareCode() {
    if (!code || !team) return;
    await Share.share({
      message: `Bli med i jaktlaget «${team.name}» i Jaktkompis. Invitasjonskode: ${code}`,
    });
  }

  async function createNewCode() {
    setCreatingCode(true);
    setCodeError('');
    try {
      setCode(await createInviteCode());
    } catch (e) {
      setCodeError(getErrorMessage(e));
    } finally {
      setCreatingCode(false);
    }
  }

  function confirmLeave() {
    Alert.alert(
      'Forlate laget?',
      isLeader && members.length > 1
        ? 'Den som har vært lengst med, blir ny leder. Innleggene du har delt, blir private igjen.'
        : 'Innleggene du har delt, blir private igjen. Er du den siste i laget, slettes det.',
      [
        { text: 'Avbryt', style: 'cancel' },
        {
          text: 'Forlat',
          style: 'destructive',
          onPress: async () => {
            try {
              await leave();
            } catch (e) {
              Alert.alert('Noe gikk galt', getErrorMessage(e));
            }
          },
        },
      ]
    );
  }

  return (
    <View>
      <Text style={[styles.label, styles.section]}>
        Medlemmer ({members.length})
      </Text>
      <View style={styles.card}>
        {members.map((m, i) => (
          <View key={m.userId} style={[styles.member, i > 0 && styles.memberDivider]}>
            <Ionicons
              name={m.role === 'leder' ? 'star' : 'person-outline'}
              size={spacing.m + spacing.xs}
              color={colors.accent}
            />
            <View style={styles.memberText}>
              <Text style={styles.memberName}>
                {m.name}
                {m.userId === user?.id ? ' (deg)' : ''}
              </Text>
              <Text style={styles.muted}>
                {m.role === 'leder' ? 'Leder' : 'Medlem'} · med siden {formatDate(m.memberSince)}
              </Text>
            </View>
          </View>
        ))}
      </View>

      {isLeader ? (
        <>
          <Text style={[styles.label, styles.sectionLarge]}>Inviter jaktkamerater</Text>
          <View style={[styles.card, styles.codeCard]}>
            <Text style={styles.muted}>Invitasjonskode</Text>
            <Text style={styles.code} selectable>{code ?? '······'}</Text>
            <Text style={styles.muted}>Bare du som leder ser koden.</Text>
          </View>
          <ErrorBox message={codeError} style={styles.section} />
          <Button title="Del koden" onPress={shareCode} disabled={!code} style={styles.button} />
          <Pressable onPress={createNewCode} disabled={creatingCode} hitSlop={spacing.s} style={styles.linkBox}>
            <Text style={styles.link}>{creatingCode ? 'Lager ny kode …' : 'Lag ny kode (den gamle slutter å virke)'}</Text>
          </Pressable>
        </>
      ) : null}

      <Text style={[styles.explanation, styles.sectionLarge]}>
        Del et logginnlegg med laget ved å slå på «Del med laget» i skjemaet.
      </Text>

      <Button title="Forlat laget" variant="danger" onPress={confirmLeave} style={styles.leave} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  content: {
    paddingHorizontal: spacing.m,
    paddingBottom: spacing.xl,
  },
  title: {
    ...typography.title,
    color: colors.text,
  },
  subtitle: {
    ...typography.body,
    color: colors.textMuted,
    marginTop: spacing.xs,
  },
  label: {
    ...typography.label,
    color: colors.textMuted,
  },
  section: {
    marginTop: spacing.m,
  },
  sectionLarge: {
    marginTop: spacing.xl,
  },
  explanation: {
    ...typography.body,
    color: colors.textMuted,
  },
  field: {
    marginTop: spacing.s,
  },
  button: {
    marginTop: spacing.s,
  },
  card: {
    marginTop: spacing.s,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.m,
    paddingHorizontal: spacing.m,
  },
  member: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: spacing.m,
  },
  memberDivider: {
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  memberText: {
    marginLeft: spacing.m,
    flex: 1,
  },
  memberName: {
    ...typography.body,
    color: colors.text,
    fontWeight: '600',
  },
  muted: {
    ...typography.small,
    color: colors.textMuted,
  },
  codeCard: {
    alignItems: 'center',
    paddingVertical: spacing.m,
  },
  code: {
    ...typography.title,
    color: colors.text,
    letterSpacing: spacing.xs,
    marginVertical: spacing.s,
  },
  linkBox: {
    marginTop: spacing.m,
    alignItems: 'center',
  },
  link: {
    ...typography.small,
    color: colors.accent,
    fontWeight: '600',
    textDecorationLine: 'underline',
  },
  leave: {
    marginTop: spacing.l,
  },
});
