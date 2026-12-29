import React, { useContext, useState, useEffect } from 'react';
import {
  Alert,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { AuthContext } from '../context/AuthContext';
import { authAPI, quizAPI } from '../api/apiService';
import PageShell from '../components/PageShell';
import {
  AppButton,
  Badge,
  ConfirmModal,
  FadeInView,
  GradientBanner,
  SkeletonBlock,
  StatCard,
  SurfaceCard,
} from '../components/ui';
import { colors, radii, spacing, typography } from '../theme';
import { useResponsive } from '../utils/responsive';

interface UserProfile {
  _id: string;
  name: string;
  email: string;
  domain?: string;
}

const ProfileScreen = () => {
  const { logout } = useContext(AuthContext);
  const { isDesktop } = useResponsive();
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [quizCount, setQuizCount] = useState(0);
  const [avgScore, setAvgScore] = useState(0);
  const [settingsNotice, setSettingsNotice] = useState('');
  const [showLogoutConfirm, setShowLogoutConfirm] = useState(false);

  useEffect(() => {
    const fetchProfile = async () => {
      try {
        const [profileRes, progressRes] = await Promise.allSettled([
          authAPI.getProfile(),
          quizAPI.getProgressData(),
        ]);
        if (profileRes.status === 'fulfilled') {
          setProfile(profileRes.value.data);
        } else if (Platform.OS !== 'web') {
          Alert.alert('Error', 'Failed to fetch profile data.');
        }

        if (progressRes.status === 'fulfilled' && progressRes.value?.data) {
          const d = progressRes.value.data;
          const hist = d.quizHistory || [];
          const perf = d.performanceOverTime || [];
          setQuizCount(hist.length);
          if (perf.length > 0) {
            setAvgScore(
              Math.round(
                perf.reduce((acc: number, p: any) => acc + (Number.isFinite(p.score) ? p.score : 0), 0) /
                  perf.length
              )
            );
          }
        }
      } catch (error) {
        console.error('Profile fetch error:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchProfile();
  }, []);

  const handleSettingsTap = (label: string) => {
    setSettingsNotice(`${label} preferences are UI previews and will be connected in a future update.`);
  };

  if (loading) {
    return (
      <PageShell maxWidth={860}>
        <SkeletonBlock height={170} radius={radii.xl} style={{ marginBottom: spacing.xl }} />
        <View style={{ flexDirection: 'row', gap: spacing.md, marginBottom: spacing.xl }}>
          <SkeletonBlock height={100} style={{ flex: 1 }} />
          <SkeletonBlock height={100} style={{ flex: 1 }} />
        </View>
        <SkeletonBlock height={200} radius={radii.lg} />
      </PageShell>
    );
  }

  return (
    <PageShell maxWidth={880}>
      <ConfirmModal
        visible={showLogoutConfirm}
        title="Sign Out?"
        message="Are you sure you want to log out of your EduPath account?"
        confirmLabel="Logout"
        variant="danger"
        onConfirm={() => {
          setShowLogoutConfirm(false);
          logout();
        }}
        onCancel={() => setShowLogoutConfirm(false)}
      />

      {/* Profile Header */}
      <FadeInView>
        <GradientBanner id="profileGrad" style={{ marginBottom: spacing.xxl }}>
          <View style={[styles.headerRow, !isDesktop && { flexDirection: 'column', alignItems: 'flex-start' }]}>
            <View style={styles.avatar}>
              <Text style={styles.avatarText}>
                {profile?.name?.charAt(0).toUpperCase() || 'U'}
              </Text>
            </View>
            <View style={{ flex: 1 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm, flexWrap: 'wrap' }}>
                <Text style={styles.userName}>{profile?.name || 'Learner'}</Text>
                <Badge label="Student" variant="cyan" />
              </View>
              <Text style={styles.userEmail}>{profile?.email || ''}</Text>
              <Text style={styles.userMeta}>
                Track: {profile?.domain ? profile.domain.charAt(0).toUpperCase() + profile.domain.slice(1) : 'Not selected yet'}
              </Text>
            </View>
            <AppButton
              title="Logout"
              icon="log-out-outline"
              variant="outline"
              size="sm"
              onPress={() => setShowLogoutConfirm(true)}
            />
          </View>
        </GradientBanner>
      </FadeInView>

      {/* Learning Stats */}
      <FadeInView delay={60}>
        <View style={styles.statsRow}>
          <StatCard
            label="Quizzes Completed"
            value={quizCount}
            icon="checkmark-done-circle"
            tint={colors.primary}
            bgTint={colors.primaryLight}
          />
          <StatCard
            label="Average Score"
            value={`${avgScore}%`}
            icon="trophy"
            tint={colors.warning}
            bgTint={colors.warningLight}
          />
          <StatCard
            label="Account Status"
            value="Active"
            icon="shield-checkmark"
            tint={colors.success}
            bgTint={colors.successLight}
          />
        </View>
      </FadeInView>

      {settingsNotice ? (
        <View style={styles.noticeBanner}>
          <Ionicons name="information-circle-outline" size={18} color={colors.primary} />
          <Text style={styles.noticeText}>{settingsNotice}</Text>
        </View>
      ) : null}

      {/* Account Info & Settings */}
      <FadeInView delay={110} style={{ marginTop: spacing.xxl }}>
        <View style={[styles.twoCol, !isDesktop && { flexDirection: 'column' }]}>
          <SurfaceCard style={{ flex: 1 }}>
            <Text style={styles.cardTitle}>Account Information</Text>
            <View style={{ marginTop: spacing.md }}>
              {[
                { icon: 'person-outline' as const, label: 'Full Name', value: profile?.name || '—' },
                { icon: 'mail-outline' as const, label: 'Email Address', value: profile?.email || '—' },
                { icon: 'school-outline' as const, label: 'Domain', value: profile?.domain || 'Not Selected' },
              ].map((row, idx) => (
                <View key={row.label} style={[styles.infoRow, idx > 0 && styles.borderTop]}>
                  <View style={styles.infoIcon}>
                    <Ionicons name={row.icon} size={18} color={colors.primary} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.infoLabel}>{row.label}</Text>
                    <Text style={styles.infoValue}>{row.value}</Text>
                  </View>
                </View>
              ))}
            </View>
          </SurfaceCard>

          <SurfaceCard style={{ flex: 1 }}>
            <Text style={styles.cardTitle}>Settings</Text>
            <View style={{ marginTop: spacing.md }}>
              {[
                { icon: 'notifications-outline' as const, label: 'Notifications', sub: 'Reminders & study alerts' },
                { icon: 'lock-closed-outline' as const, label: 'Privacy & Security', sub: 'Password & session preferences' },
                { icon: 'help-circle-outline' as const, label: 'Help & Support', sub: 'Guides & contact info' },
              ].map((item, idx) => (
                <Pressable
                  key={item.label}
                  onPress={() => handleSettingsTap(item.label)}
                  style={(state) => [
                    styles.settingsRow,
                    idx > 0 && styles.borderTop,
                    (state as { hovered?: boolean }).hovered && Platform.OS === 'web' && { backgroundColor: colors.background },
                  ]}
                >
                  <View style={styles.settingsIcon}>
                    <Ionicons name={item.icon} size={18} color={colors.textSecondary} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.settingsLabel}>{item.label}</Text>
                    <Text style={styles.settingsSub}>{item.sub}</Text>
                  </View>
                  <Ionicons name="chevron-forward" size={18} color={colors.textMuted} />
                </Pressable>
              ))}
            </View>
          </SurfaceCard>
        </View>
      </FadeInView>

      <Text style={styles.versionText}>EduPath v1.0.0 · Powered by React Native, MongoDB Atlas & Groq AI</Text>
    </PageShell>
  );
};

const styles = StyleSheet.create({
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xl,
  },
  avatar: {
    width: 82,
    height: 82,
    borderRadius: 41,
    backgroundColor: 'rgba(255,255,255,0.22)',
    borderWidth: 3,
    borderColor: 'rgba(255,255,255,0.55)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  avatarText: {
    fontSize: 34,
    fontWeight: '800',
    color: colors.white,
    fontFamily: typography.display.fontFamily,
  },
  userName: {
    fontSize: 26,
    fontWeight: '800',
    color: colors.white,
    fontFamily: typography.h1.fontFamily,
  },
  userEmail: {
    fontSize: 15,
    color: 'rgba(255,255,255,0.88)',
    marginTop: 4,
  },
  userMeta: {
    fontSize: 13,
    color: 'rgba(255,255,255,0.75)',
    marginTop: 4,
  },
  statsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.lg,
  },
  noticeBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    backgroundColor: colors.primaryLight,
    borderRadius: radii.md,
    padding: spacing.md,
    marginTop: spacing.lg,
  },
  noticeText: {
    flex: 1,
    fontSize: 13,
    color: colors.primaryDark,
    fontWeight: '500',
  },
  twoCol: {
    flexDirection: 'row',
    gap: spacing.xl,
    alignItems: 'stretch',
  },
  cardTitle: {
    ...typography.h3,
    color: colors.text,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingVertical: spacing.md,
  },
  infoIcon: {
    width: 38,
    height: 38,
    borderRadius: radii.sm,
    backgroundColor: colors.primaryLight,
    justifyContent: 'center',
    alignItems: 'center',
  },
  infoLabel: {
    fontSize: 11,
    fontWeight: '600',
    color: colors.textMuted,
    textTransform: 'uppercase',
    letterSpacing: 0.4,
  },
  infoValue: {
    ...typography.bodySemibold,
    fontSize: 15,
    color: colors.text,
    marginTop: 2,
  },
  borderTop: {
    borderTopWidth: 1,
    borderTopColor: colors.borderLight,
  },
  settingsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.xs,
    borderRadius: radii.md,
  },
  settingsIcon: {
    width: 38,
    height: 38,
    borderRadius: radii.sm,
    backgroundColor: colors.surfaceMuted,
    justifyContent: 'center',
    alignItems: 'center',
  },
  settingsLabel: {
    ...typography.bodySemibold,
    fontSize: 14,
    color: colors.text,
  },
  settingsSub: {
    ...typography.micro,
    color: colors.textMuted,
    marginTop: 1,
    fontWeight: '400',
  },
  versionText: {
    ...typography.micro,
    color: colors.textMuted,
    textAlign: 'center',
    marginTop: spacing.xxl,
  },
});

export default ProfileScreen;
