import React, { useContext, useState } from 'react';
import {
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';
import { AuthContext } from '../context/AuthContext';
import { authAPI, guidanceAPI, quizAPI } from '../api/apiService';
import PageShell from '../components/PageShell';
import {
  AnimatedProgressBar,
  AppButton,
  Badge,
  CircularProgress,
  FadeInView,
  GradientBanner,
  SectionHeader,
  SkeletonBlock,
  StatCard,
  SurfaceCard,
} from '../components/ui';
import { colors, radii, spacing, typography } from '../theme';
import { useResponsive } from '../utils/responsive';

interface QuizHistoryItem {
  subject: string;
  score: number;
  totalQuestions: number;
  date: string;
}

interface ProgressSummary {
  overallScore: number;
  performanceOverTime: { date: string; score: number }[];
  strengths: string[];
  weaknesses: string[];
  quizHistory: QuizHistoryItem[];
}

const DAILY_QUOTES = [
  'Consistency turns small daily progress into lasting mastery.',
  'The best way to predict your career is to build it one skill at a time.',
  'Every quiz and interview rep makes the real thing feel effortless.',
  'Focus on understanding why, not just memorizing what.',
];

const computeStreak = (dates: string[]): number => {
  if (!dates || dates.length === 0) return 0;
  const uniqueDays = Array.from(
    new Set(
      dates
        .map((d) => {
          const dt = new Date(d);
          if (Number.isNaN(dt.getTime())) return null;
          return `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(
            dt.getDate()
          ).padStart(2, '0')}`;
        })
        .filter((x): x is string => Boolean(x))
    )
  ).sort((a, b) => (a > b ? -1 : 1));

  if (uniqueDays.length === 0) return 0;
  const today = new Date();
  const toKey = (dt: Date) =>
    `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(
      dt.getDate()
    ).padStart(2, '0')}`;

  const yesterday = new Date(today);
  yesterday.setDate(today.getDate() - 1);

  if (uniqueDays[0] !== toKey(today) && uniqueDays[0] !== toKey(yesterday)) {
    return 0;
  }

  let streak = 1;
  let current = new Date(uniqueDays[0] + 'T00:00:00');
  for (let i = 1; i < uniqueDays.length; i++) {
    const prev = new Date(current);
    prev.setDate(current.getDate() - 1);
    if (uniqueDays[i] === toKey(prev)) {
      streak++;
      current = prev;
    } else {
      break;
    }
  }
  return streak;
};

const formatPathName = (path?: string): string => {
  if (!path) return 'Frontend Developer';
  const map: Record<string, string> = {
    frontend: 'Frontend Developer',
    backend: 'Backend Developer',
    fullstack: 'Full-Stack Developer',
    datascience: 'Data Scientist',
  };
  return map[path] || path.charAt(0).toUpperCase() + path.slice(1);
};

const DashboardScreen = ({ navigation }: any) => {
  const { user } = useContext(AuthContext);
  const { isDesktop, isTablet } = useResponsive();
  const [loading, setLoading] = useState(true);
  const [profileName, setProfileName] = useState<string>(user?.name || 'Learner');
  const [progress, setProgress] = useState<ProgressSummary>({
    overallScore: 0,
    performanceOverTime: [],
    strengths: [],
    weaknesses: [],
    quizHistory: [],
  });
  const [selectedPath, setSelectedPath] = useState<string | undefined>(user?.domain);
  const [completedSteps, setCompletedSteps] = useState<number>(0);

  const quote = DAILY_QUOTES[new Date().getDay() % DAILY_QUOTES.length];

  const loadDashboard = async () => {
    try {
      setLoading(true);
      const [profileRes, progressRes] = await Promise.allSettled([
        authAPI.getProfile(),
        quizAPI.getProgressData(),
      ]);

      let userId = user?._id;
      if (profileRes.status === 'fulfilled' && profileRes.value?.data) {
        setProfileName(profileRes.value.data.name || 'Learner');
        userId = profileRes.value.data._id || userId;
        if (profileRes.value.data.domain) {
          setSelectedPath(profileRes.value.data.domain);
        }
      }

      if (progressRes.status === 'fulfilled' && progressRes.value?.data) {
        const d = progressRes.value.data;
        setProgress({
          overallScore: d.overallScore || 0,
          performanceOverTime: d.performanceOverTime || [],
          strengths: d.strengths || [],
          weaknesses: d.weaknesses || [],
          quizHistory: d.quizHistory || [],
        });
      }

      if (userId) {
        try {
          const gRes = await guidanceAPI.getUserProgress(userId);
          if (gRes.data) {
            if (gRes.data.selectedPath) setSelectedPath(gRes.data.selectedPath);
            setCompletedSteps(Array.isArray(gRes.data.completedSteps) ? gRes.data.completedSteps.length : 0);
          }
        } catch {
          // Optional guidance progress not created yet
        }
      }
    } finally {
      setLoading(false);
    }
  };

  useFocusEffect(
    React.useCallback(() => {
      loadDashboard();
    }, [])
  );

  const totalQuizzes = progress.quizHistory.length;
  const avgPercent =
    progress.performanceOverTime.length > 0
      ? Math.round(
          progress.performanceOverTime.reduce((acc, p) => acc + (Number.isFinite(p.score) ? p.score : 0), 0) /
            progress.performanceOverTime.length
        )
      : 0;
  const streak = computeStreak(progress.quizHistory.map((h) => h.date));
  const firstName = profileName.split(' ')[0] || 'Learner';
  const greeting = (() => {
    const hr = new Date().getHours();
    if (hr < 12) return 'Good morning';
    if (hr < 17) return 'Good afternoon';
    return 'Good evening';
  })();

  const quickActions = [
    {
      title: 'AI Quiz',
      desc: 'Test knowledge with dynamic AI questions',
      icon: 'sparkles' as const,
      tint: colors.primary,
      bg: colors.primaryLight,
      route: 'Quiz',
    },
    {
      title: 'Guidance',
      desc: 'Roadmaps & weekly study schedule',
      icon: 'compass' as const,
      tint: colors.secondary,
      bg: colors.secondaryLight,
      route: 'Guidance',
    },
    {
      title: 'Interviews',
      desc: 'HR, tech Q&A & voice mock interviews',
      icon: 'mic' as const,
      tint: colors.accent,
      bg: colors.accentLight,
      route: 'Interviews',
    },
    {
      title: 'Progress',
      desc: 'Charts, strengths & quiz history',
      icon: 'stats-chart' as const,
      tint: colors.success,
      bg: colors.successLight,
      route: 'Progress',
    },
  ];

  const roadmapProgress = Math.min(100, Math.round((completedSteps / 5) * 100));

  return (
    <PageShell>
      {/* Hero Banner */}
      <FadeInView>
        <GradientBanner id="dashHero" style={{ marginBottom: spacing.xxl }}>
          <View style={[styles.heroRow, !isDesktop && styles.heroStack]}>
            <View style={{ flex: 1 }}>
              <View style={styles.heroBadgeRow}>
                <View style={styles.heroPill}>
                  <Ionicons name="sparkles" size={12} color="#E0E7FF" />
                  <Text style={styles.heroPillText}>EduPath AI Workspace</Text>
                </View>
              </View>
              <Text style={styles.heroTitle}>
                {greeting}, {firstName}
              </Text>
              <Text style={styles.heroQuote}>"{quote}"</Text>
              <View style={styles.heroActions}>
                <TouchableOpacity
                  style={styles.heroPrimaryBtn}
                  onPress={() => navigation.navigate('Quiz')}
                >
                  <Ionicons name="play" size={16} color={colors.primary} />
                  <Text style={styles.heroPrimaryBtnText}>Start AI Quiz</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.heroSecondaryBtn}
                  onPress={() => navigation.navigate('MockInterview')}
                >
                  <Ionicons name="mic-outline" size={16} color={colors.white} />
                  <Text style={styles.heroSecondaryBtnText}>Mock Interview</Text>
                </TouchableOpacity>
              </View>
            </View>

            <View style={[styles.heroRingCard, !isDesktop && { marginTop: spacing.xl, alignSelf: 'flex-start' }]}>
              <CircularProgress
                size={isDesktop ? 116 : 96}
                strokeWidth={9}
                progress={avgPercent}
                color="#22D3EE"
                trackColor="rgba(255,255,255,0.22)"
                textColor={colors.white}
                label={`${avgPercent}%`}
              />
              <View style={{ marginLeft: spacing.lg }}>
                <Text style={styles.heroRingTitle}>Avg. Quiz Score</Text>
                <Text style={styles.heroRingSub}>
                  {totalQuizzes} {totalQuizzes === 1 ? 'quiz' : 'quizzes'} completed
                </Text>
                <Text style={styles.heroRingSub}>
                  {streak} day learning streak
                </Text>
              </View>
            </View>
          </View>
        </GradientBanner>
      </FadeInView>

      {/* Stat Cards */}
      {loading ? (
        <View style={styles.statsGrid}>
          {[0, 1, 2, 3].map((i) => (
            <SurfaceCard key={i} padding={spacing.lg} style={styles.statSkeleton}>
              <SkeletonBlock width={40} height={40} radius={radii.md} />
              <SkeletonBlock width="45%" height={28} style={{ marginTop: 12 }} />
              <SkeletonBlock width="70%" height={14} style={{ marginTop: 8 }} />
            </SurfaceCard>
          ))}
        </View>
      ) : (
        <FadeInView delay={60}>
          <View style={styles.statsGrid}>
            <StatCard
              label="Quizzes Completed"
              value={totalQuizzes}
              icon="checkmark-done-circle"
              tint={colors.primary}
              bgTint={colors.primaryLight}
              subtitle="Saved in MongoDB"
              style={isDesktop ? styles.statQuarter : isTablet ? styles.statHalf : styles.statHalf}
            />
            <StatCard
              label="Average Score"
              value={`${avgPercent}%`}
              icon="trophy"
              tint={colors.warning}
              bgTint={colors.warningLight}
              subtitle={totalQuizzes > 0 ? 'Across all attempts' : 'Take your first quiz'}
              style={isDesktop ? styles.statQuarter : isTablet ? styles.statHalf : styles.statHalf}
            />
            <StatCard
              label="Learning Streak"
              value={`${streak}d`}
              icon="flame"
              tint={colors.error}
              bgTint={colors.errorLight}
              subtitle={streak > 0 ? 'Keep the momentum!' : 'Complete a quiz today'}
              style={isDesktop ? styles.statQuarter : isTablet ? styles.statHalf : styles.statHalf}
            />
            <StatCard
              label="Steps Completed"
              value={completedSteps}
              icon="map"
              tint={colors.success}
              bgTint={colors.successLight}
              subtitle={formatPathName(selectedPath)}
              style={isDesktop ? styles.statQuarter : isTablet ? styles.statHalf : styles.statHalf}
            />
          </View>
        </FadeInView>
      )}

      {/* Quick Actions */}
      <FadeInView delay={110} style={{ marginTop: spacing.xxl }}>
        <SectionHeader
          title="Quick Actions"
          subtitle="Jump straight into your next learning session"
        />
        <View style={styles.actionsGrid}>
          {quickActions.map((item) => (
            <Pressable
              key={item.title}
              onPress={() => navigation.navigate(item.route)}
              style={(state) => [
                styles.actionCard,
                isDesktop ? styles.statQuarter : styles.statHalf,
                (state as { hovered?: boolean }).hovered && Platform.OS === 'web' && styles.actionCardHover,
                state.pressed && { opacity: 0.94 },
              ]}
            >
              <View style={[styles.actionIcon, { backgroundColor: item.bg }]}>
                <Ionicons name={item.icon} size={22} color={item.tint} />
              </View>
              <Text style={styles.actionTitle}>{item.title}</Text>
              <Text style={styles.actionDesc}>{item.desc}</Text>
              <View style={styles.actionLinkRow}>
                <Text style={[styles.actionLink, { color: item.tint }]}>Open</Text>
                <Ionicons name="arrow-forward" size={14} color={item.tint} />
              </View>
            </Pressable>
          ))}
        </View>
      </FadeInView>

      {/* Two-column lower section */}
      <FadeInView delay={160} style={{ marginTop: spacing.xxl }}>
        <View style={[styles.twoCol, !isDesktop && { flexDirection: 'column' }]}>
          {/* Recommended Career Path */}
          <SurfaceCard style={{ flex: 1 }}>
            <View style={styles.cardHeaderRow}>
              <Badge label="Recommended Path" variant="violet" icon="compass-outline" />
              <Text style={styles.metaText}>{roadmapProgress}%</Text>
            </View>
            <Text style={styles.pathTitle}>{formatPathName(selectedPath)}</Text>
            <Text style={styles.pathDesc}>
              Follow curated learning milestones, track completed steps, and maintain a weekly study schedule tailored to your goal.
            </Text>
            <AnimatedProgressBar
              progress={roadmapProgress}
              color={colors.secondary}
              height={10}
              style={{ marginTop: spacing.lg, marginBottom: spacing.sm }}
            />
            <Text style={styles.metaText}>
              {completedSteps} roadmap {completedSteps === 1 ? 'step' : 'steps'} marked complete
            </Text>
            <View style={{ marginTop: spacing.xl }}>
              <AppButton
                title="Open Roadmap"
                icon="arrow-forward"
                variant="secondary"
                onPress={() => navigation.navigate('Guidance')}
              />
            </View>
          </SurfaceCard>

          {/* Recent Activity */}
          <SurfaceCard style={{ flex: 1 }}>
            <SectionHeader
              title="Recent Activity"
              actionLabel="View all"
              onAction={() => navigation.navigate('Progress')}
              style={{ marginBottom: spacing.sm }}
            />
            {progress.quizHistory.length > 0 ? (
              progress.quizHistory.slice(0, 4).map((item, idx) => {
                const pct =
                  item.totalQuestions > 0
                    ? Math.round((item.score / item.totalQuestions) * 100)
                    : 0;
                const badgeVar = pct >= 75 ? 'success' : pct >= 50 ? 'warning' : 'error';
                return (
                  <View
                    key={`${item.subject}-${item.date}-${idx}`}
                    style={[
                      styles.activityRow,
                      idx > 0 && styles.activityBorder,
                    ]}
                  >
                    <View style={styles.activityIcon}>
                      <Ionicons name="help-circle" size={18} color={colors.primary} />
                    </View>
                    <View style={{ flex: 1, minWidth: 0 }}>
                      <Text style={styles.activityTitle} numberOfLines={1}>
                        {item.subject} Quiz
                      </Text>
                      <Text style={styles.activityDate}>
                        {new Date(item.date).toLocaleDateString('en-US', {
                          month: 'short',
                          day: 'numeric',
                          year: 'numeric',
                        })}
                      </Text>
                    </View>
                    <Badge label={`${item.score}/${item.totalQuestions} (${pct}%)`} variant={badgeVar} />
                  </View>
                );
              })
            ) : (
              <View style={styles.emptyActivity}>
                <View style={styles.emptyIcon}>
                  <Ionicons name="rocket-outline" size={26} color={colors.primary} />
                </View>
                <Text style={styles.emptyTitle}>No quizzes taken yet</Text>
                <Text style={styles.emptyDesc}>
                  Start an AI-generated quiz to track your scores, strengths, and streak here.
                </Text>
                <AppButton
                  title="Take First Quiz"
                  size="sm"
                  onPress={() => navigation.navigate('Quiz')}
                  style={{ marginTop: spacing.md }}
                />
              </View>
            )}
          </SurfaceCard>
        </View>
      </FadeInView>
    </PageShell>
  );
};

const styles = StyleSheet.create({
  heroRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.xl,
  },
  heroStack: {
    flexDirection: 'column',
    alignItems: 'flex-start',
  },
  heroBadgeRow: {
    flexDirection: 'row',
    marginBottom: spacing.md,
  },
  heroPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'rgba(255,255,255,0.16)',
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: radii.pill,
  },
  heroPillText: {
    color: colors.white,
    fontSize: 12,
    fontWeight: '600',
    fontFamily: typography.caption.fontFamily,
  },
  heroTitle: {
    fontSize: 30,
    lineHeight: 36,
    fontWeight: '800',
    color: colors.white,
    letterSpacing: -0.5,
    fontFamily: typography.display.fontFamily,
  },
  heroQuote: {
    fontSize: 15,
    lineHeight: 22,
    color: 'rgba(255,255,255,0.88)',
    marginTop: spacing.sm,
    maxWidth: 520,
    fontFamily: typography.body.fontFamily,
  },
  heroActions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.md,
    marginTop: spacing.xl,
  },
  heroPrimaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: colors.white,
    paddingVertical: 11,
    paddingHorizontal: 18,
    borderRadius: radii.md,
  },
  heroPrimaryBtnText: {
    color: colors.primary,
    fontWeight: '700',
    fontSize: 14,
    fontFamily: typography.bodySemibold.fontFamily,
  },
  heroSecondaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: 'rgba(255,255,255,0.16)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.32)',
    paddingVertical: 11,
    paddingHorizontal: 18,
    borderRadius: radii.md,
  },
  heroSecondaryBtnText: {
    color: colors.white,
    fontWeight: '600',
    fontSize: 14,
    fontFamily: typography.bodySemibold.fontFamily,
  },
  heroRingCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.12)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.2)',
    borderRadius: radii.xl,
    padding: spacing.lg,
  },
  heroRingTitle: {
    color: colors.white,
    fontSize: 15,
    fontWeight: '700',
    marginBottom: 4,
    fontFamily: typography.h3.fontFamily,
  },
  heroRingSub: {
    color: 'rgba(255,255,255,0.82)',
    fontSize: 13,
    marginTop: 2,
    fontFamily: typography.caption.fontFamily,
  },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.lg,
  },
  statSkeleton: {
    flex: 1,
    minWidth: 160,
  },
  statQuarter: {
    flexBasis: '22%',
    flexGrow: 1,
    minWidth: 180,
  },
  statHalf: {
    flexBasis: '46%',
    flexGrow: 1,
    minWidth: 145,
  },
  actionsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.lg,
  },
  actionCard: {
    backgroundColor: colors.surface,
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.lg,
  },
  actionCardHover: {
    borderColor: colors.primarySoft,
    shadowColor: '#4F46E5',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.1,
    shadowRadius: 16,
    elevation: 4,
  },
  actionIcon: {
    width: 44,
    height: 44,
    borderRadius: radii.md,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: spacing.md,
  },
  actionTitle: {
    ...typography.h3,
    color: colors.text,
  },
  actionDesc: {
    ...typography.caption,
    color: colors.textSecondary,
    marginTop: 4,
    lineHeight: 18,
  },
  actionLinkRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: spacing.md,
  },
  actionLink: {
    fontSize: 13,
    fontWeight: '600',
    fontFamily: typography.caption.fontFamily,
  },
  twoCol: {
    flexDirection: 'row',
    gap: spacing.xl,
  },
  cardHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.md,
  },
  pathTitle: {
    ...typography.h2,
    color: colors.text,
    marginBottom: spacing.sm,
  },
  pathDesc: {
    ...typography.body,
    color: colors.textSecondary,
  },
  metaText: {
    ...typography.caption,
    color: colors.textSecondary,
  },
  activityRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: spacing.md,
    gap: spacing.md,
  },
  activityBorder: {
    borderTopWidth: 1,
    borderTopColor: colors.borderLight,
  },
  activityIcon: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: colors.primaryLight,
    justifyContent: 'center',
    alignItems: 'center',
  },
  activityTitle: {
    ...typography.bodySemibold,
    color: colors.text,
    fontSize: 14,
  },
  activityDate: {
    ...typography.micro,
    color: colors.textMuted,
    marginTop: 2,
  },
  emptyActivity: {
    alignItems: 'center',
    paddingVertical: spacing.xl,
  },
  emptyIcon: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: colors.primaryLight,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: spacing.md,
  },
  emptyTitle: {
    ...typography.h3,
    color: colors.text,
    marginBottom: 4,
  },
  emptyDesc: {
    ...typography.caption,
    color: colors.textSecondary,
    textAlign: 'center',
    maxWidth: 280,
  },
});

export default DashboardScreen;
