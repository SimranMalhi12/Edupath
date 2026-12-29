import React, { useState, useContext } from 'react';
import {
  Alert,
  KeyboardAvoidingView,
  Platform,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { AuthContext } from '../context/AuthContext';
import {
  AppButton,
  AppInput,
  AuthIllustration,
  FadeInView,
  GradientBanner,
} from '../components/ui';
import { colors, radii, shadows, spacing, typography } from '../theme';
import { useResponsive } from '../utils/responsive';

const SignupScreen = ({ navigation }: any) => {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errorMessage, setErrorMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const { signup } = useContext(AuthContext);
  const { isDesktop } = useResponsive();

  const handleSignup = async () => {
    setErrorMessage('');
    if (!name.trim()) {
      setErrorMessage('Please enter your full name.');
      return;
    }
    if (!email.trim() || !email.includes('@')) {
      setErrorMessage('Please enter a valid email address.');
      return;
    }
    if (password.length < 6) {
      setErrorMessage('Password must be at least 6 characters.');
      return;
    }

    try {
      setSubmitting(true);
      await signup(name.trim(), email.trim(), password);
      if (Platform.OS === 'web') {
        navigation.navigate('Login', {
          message: 'Account created successfully! Please sign in.',
        });
      } else {
        Alert.alert('Success', 'Account created successfully! Please login.', [
          { text: 'OK', onPress: () => navigation.navigate('Login') },
        ]);
      }
    } catch (error: any) {
      const msg =
        error?.response?.data?.message ||
        error?.response?.data?.errors?.[0]?.msg ||
        'Please check your details and try again.';
      setErrorMessage(msg);
      if (Platform.OS !== 'web') {
        Alert.alert('Signup Failed', msg);
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={{ flex: 1 }}
      >
        <View style={[styles.splitRoot, !isDesktop && { flexDirection: 'column' }]}>
          {isDesktop ? (
            <GradientBanner
              id="signupSplitGrad"
              startColor="#4338CA"
              midColor={colors.secondary}
              endColor="#0891B2"
              style={styles.leftPanel}
            >
              <View style={styles.leftInner}>
                <View style={styles.brandRow}>
                  <View style={styles.brandIcon}>
                    <Ionicons name="school" size={22} color={colors.primary} />
                  </View>
                  <Text style={styles.brandName}>EduPath</Text>
                </View>

                <Text style={styles.heroHeading}>
                  Build skills that land your dream tech role.
                </Text>
                <Text style={styles.heroSub}>
                  Join EduPath to get personalized AI quizzes, interactive career roadmaps, and real-time voice interview feedback.
                </Text>

                <View style={styles.illustrationWrap}>
                  <AuthIllustration width={340} height={240} />
                </View>

                <View style={styles.featureList}>
                  {[
                    { icon: 'compass' as const, text: 'Step-by-step roadmaps & weekly planner' },
                    { icon: 'code-slash' as const, text: 'Technical, HR & coding challenge prep' },
                    { icon: 'shield-checkmark' as const, text: 'Secure cloud sync with MongoDB Atlas' },
                  ].map((f) => (
                    <View key={f.text} style={styles.featureItem}>
                      <View style={styles.featureIcon}>
                        <Ionicons name={f.icon} size={15} color="#22D3EE" />
                      </View>
                      <Text style={styles.featureText}>{f.text}</Text>
                    </View>
                  ))}
                </View>
              </View>
            </GradientBanner>
          ) : null}

          <ScrollView
            style={{ flex: 1, minHeight: 0 }}
            contentContainerStyle={[
              styles.rightPanel,
              !isDesktop && { paddingVertical: spacing.xxxl },
            ]}
            keyboardShouldPersistTaps="handled"
          >
            <FadeInView style={styles.formCard}>
              {!isDesktop ? (
                <View style={styles.mobileBrand}>
                  <View style={styles.mobileBrandBadge}>
                    <Ionicons name="school" size={22} color={colors.white} />
                  </View>
                  <Text style={styles.mobileBrandText}>EduPath</Text>
                </View>
              ) : null}

              <Text style={styles.title}>Create your account</Text>
              <Text style={styles.subtitle}>
                Start preparing smarter in less than a minute
              </Text>

              {errorMessage ? (
                <View style={styles.errorBanner}>
                  <Ionicons name="alert-circle" size={18} color={colors.error} />
                  <Text style={styles.errorText}>{errorMessage}</Text>
                </View>
              ) : null}

              <AppInput
                label="Full name"
                icon="person-outline"
                placeholder="Jane Doe"
                value={name}
                onChangeText={setName}
              />

              <AppInput
                label="Email address"
                icon="mail-outline"
                placeholder="you@example.com"
                value={email}
                onChangeText={setEmail}
                keyboardType="email-address"
                autoCapitalize="none"
                autoComplete="email"
              />

              <AppInput
                label="Password"
                icon="lock-closed-outline"
                placeholder="Minimum 6 characters"
                value={password}
                onChangeText={setPassword}
                isPassword
                onSubmitEditing={handleSignup}
              />

              <AppButton
                title="Create Account"
                iconRight="arrow-forward"
                size="lg"
                fullWidth
                loading={submitting}
                onPress={handleSignup}
                style={{ marginTop: spacing.xs }}
              />

              <View style={styles.switchRow}>
                <Text style={styles.switchLabel}>Already have an account?</Text>
                <TouchableOpacity onPress={() => navigation.navigate('Login')}>
                  <Text style={styles.switchLink}> Sign in</Text>
                </TouchableOpacity>
              </View>
            </FadeInView>
          </ScrollView>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.background,
  },
  splitRoot: {
    flex: 1,
    flexDirection: 'row',
  },
  leftPanel: {
    flex: 1.05,
    borderRadius: 0,
    justifyContent: 'center',
  },
  leftInner: {
    maxWidth: 460,
    alignSelf: 'center',
    paddingVertical: spacing.xxxl,
    paddingHorizontal: spacing.xl,
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    marginBottom: spacing.xxl,
  },
  brandIcon: {
    width: 40,
    height: 40,
    borderRadius: radii.md,
    backgroundColor: colors.white,
    justifyContent: 'center',
    alignItems: 'center',
  },
  brandName: {
    fontSize: 22,
    fontWeight: '800',
    color: colors.white,
    letterSpacing: -0.3,
    fontFamily: typography.h1.fontFamily,
  },
  heroHeading: {
    fontSize: 32,
    lineHeight: 40,
    fontWeight: '800',
    color: colors.white,
    letterSpacing: -0.6,
    fontFamily: typography.display.fontFamily,
  },
  heroSub: {
    fontSize: 15,
    lineHeight: 23,
    color: 'rgba(255,255,255,0.85)',
    marginTop: spacing.md,
    fontFamily: typography.body.fontFamily,
  },
  illustrationWrap: {
    marginVertical: spacing.xxl,
    alignItems: 'center',
  },
  featureList: {
    gap: spacing.md,
  },
  featureItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  featureIcon: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: 'rgba(255,255,255,0.14)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  featureText: {
    color: 'rgba(255,255,255,0.92)',
    fontSize: 14,
    fontWeight: '500',
    fontFamily: typography.bodyMedium.fontFamily,
  },
  rightPanel: {
    flex: 1,
    flexGrow: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: spacing.xl,
    backgroundColor: colors.background,
  },
  formCard: {
    width: '100%',
    maxWidth: 440,
    backgroundColor: colors.surface,
    borderRadius: radii.xl,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.xxxl,
    ...shadows.sm,
  },
  mobileBrand: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    marginBottom: spacing.xxl,
  },
  mobileBrandBadge: {
    width: 40,
    height: 40,
    borderRadius: radii.md,
    backgroundColor: colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
  },
  mobileBrandText: {
    fontSize: 22,
    fontWeight: '800',
    color: colors.text,
    fontFamily: typography.h1.fontFamily,
  },
  title: {
    ...typography.h1,
    color: colors.text,
  },
  subtitle: {
    ...typography.body,
    color: colors.textSecondary,
    marginTop: 6,
    marginBottom: spacing.xxl,
  },
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    backgroundColor: colors.errorLight,
    borderRadius: radii.md,
    padding: spacing.md,
    marginBottom: spacing.lg,
  },
  errorText: {
    flex: 1,
    fontSize: 13,
    color: '#B91C1C',
    fontWeight: '500',
    fontFamily: typography.caption.fontFamily,
  },
  switchRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: spacing.xxl,
  },
  switchLabel: {
    ...typography.caption,
    color: colors.textSecondary,
  },
  switchLink: {
    ...typography.caption,
    color: colors.primary,
    fontWeight: '700',
  },
});

export default SignupScreen;
