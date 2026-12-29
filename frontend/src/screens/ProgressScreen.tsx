import React, { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';
import { LineChart } from 'react-native-chart-kit';
import { quizAPI } from '../api/apiService';
import PageShell from '../components/PageShell';
import {
  AnimatedProgressBar,
  Badge,
  CircularProgress,
  FadeInView,
  SectionHeader,
  SkeletonBlock,
  StatCard,
  SurfaceCard,
} from '../components/ui';
import { colors, radii, spacing, typography } from '../theme';
import { SIDEBAR_WIDTH, useResponsive } from '../utils/responsive';

interface ProgressData {
  overallScore: number;
  performanceOverTime: { date: string; score: number }[];
  strengths: string[];
  weaknesses: string[];
  quizHistory: {
    subject: string;
    score: number;
    totalQuestions: number;
    date: string;
  }[];
}

const ProgressScreen = () => {
  const { width: windowWidth, isDesktop } = useResponsive();
  const [loading, setLoading] = useState(true);
  const [progressData, setProgressData] = useState<ProgressData | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Dynamic chart width fitting cleanly inside PageShell + card padding
  const containerWidth = isDesktop
    ? Math.min(windowWidth - SIDEBAR_WIDTH, 1120) - 64
    : windowWidth - 32;
  const chartWidth = Math.max(240, containerWidth - 48);

  const fetchProgressData = async () => {
    try {
      setLoading(true);
      setError(null);
      const response = await quizAPI.getProgressData();
      const data = response.data;
      setProgressData({
        overallScore: data.overallScore || 0,
        performanceOverTime: data.performanceOverTime || [],
        strengths: data.strengths || [],
        weaknesses: data.weaknesses || [],
        quizHistory: data.quizHistory || [],
      });
    } catch (err) {
      console.error('Error fetching progress data:', err);
      setError('Failed to load progress data. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  useFocusEffect(
    React.useCallback(() => {
      fetchProgressData();
    }, [])
  );

  if (loading) {
    return (
      <PageShell>
        <SkeletonBlock height={34} width="45%" style={{ marginBottom: spacing.xl }} />
        <View style={{ flexDirection: 'row', gap: spacing.md, flexWrap: 'wrap', marginBottom: spacing.xl }}>
          {[0, 1, 2].map((i) => (
            <SkeletonBlock key={i} height={110} style={{ flex: 1, minWidth: 160 }} />
          ))}
        </View>
        <SkeletonBlock height={260} radius={radii.lg} style={{ marginBottom: spacing.xl }} />
        <SkeletonBlock height={180} radius={radii.lg} />
      </PageShell>
    );
  }

  if (error || !progressData) {
    return (
      <PageShell maxWidth={640}>
        <SurfaceCard style={{ alignItems: 'center', padding: spacing.xxxl }}>
          <Ionicons name="alert-circle-outline" size={40} color={colors.error} />
          <Text style={styles.errorText}>{error || 'No progress data available.'}</Text>
        </SurfaceCard>
      </PageShell>
    );
  }

  const totalQuizzes = progressData.quizHistory.length;
  const avgPercent =
    progressData.performanceOverTime.length > 0
      ? Math.round(
          progressData.performanceOverTime.reduce(
            (acc, d) => acc + (Number.isFinite(d.score) ? d.score : 0),
            0
          ) / progressData.performanceOverTime.length
        )
      : 0;
  const bestPercent =
    progressData.performanceOverTime.length > 0
      ? Math.max(...progressData.performanceOverTime.map((d) => (Number.isFinite(d.score) ? d.score : 0)))
      : 0;

  // Subject-wise breakdown derived from real quizHistory
  const subjectMap: Record<string, { earned: number; total: number; attempts: number }> = {};
  progressData.quizHistory.forEach((h) => {
    if (!subjectMap[h.subject]) {
      subjectMap[h.subject] = { earned: 0, total: 0, attempts: 0 };
    }
    subjectMap[h.subject].earned += h.score;
    subjectMap[h.subject].total += h.totalQuestions;
    subjectMap[h.subject].attempts += 1;
  });
  const subjectStats = Object.entries(subjectMap)
    .map(([subject, s]) => ({
      subject,
      avg: s.total > 0 ? Math.round((s.earned / s.total) * 100) : 0,
      attempts: s.attempts,
    }))
    .sort((a, b) => b.avg - a.avg);

  const chartData = {
    labels: progressData.performanceOverTime.map((d) =>
      new Date(d.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
    ),
    datasets: [
      {
        data: progressData.performanceOverTime.map((d) => (Number.isFinite(d.score) ? d.score : 0)),
      },
    ],
  };

  const growthInfo = (() => {
    const perf = progressData.performanceOverTime;
    if (perf.length < 2) {
      return {
        label: 'Baseline',
        variant: 'neutral' as const,
        icon: 'information-circle-outline' as const,
        message: 'Complete at least 2 quizzes to unlock score-over-score growth insights.',
      };
    }
    const latest = perf[perf.length - 1].score;
    const prev = perf[perf.length - 2].score;
    const diff = latest - prev;
    if (diff > 0) {
      return {
        label: `+${diff}% improvement`,
        variant: 'success' as const,
        icon: 'trending-up' as const,
        message: 'You are on an upward trend compared to your previous quiz. Keep it up!',
      };
    }
    if (diff < 0) {
      return {
        label: `${diff}% change`,
        variant: 'warning' as const,
        icon: 'trending-down' as const,
        message: 'A small dip from your last attempt — review explanations to bounce back stronger.',
      };
    }
    return {
      label: 'Steady',
      variant: 'primary' as const,
      icon: 'remove-outline' as const,
      message: 'Consistency is key — you matched your previous quiz score.',
    };
  })();

  return (
    <PageShell>
      <FadeInView>
        <SectionHeader
          title="Progress Analytics"
          subtitle="Track your quiz accuracy, subject mastery, and learning momentum"
        />
      </FadeInView>

      {/* Top KPI Cards */}
      <FadeInView delay={50}>
        <View style={styles.kpiRow}>
          <StatCard
            label="Average Score"
            value={`${avgPercent}%`}
            icon="analytics"
            tint={colors.primary}
            bgTint={colors.primaryLight}
            subtitle={`Raw avg: ${progressData.overallScore} pts`}
          />
          <StatCard
            label="Quizzes Completed"
            value={totalQuizzes}
            icon="checkmark-done-circle"
            tint={colors.secondary}
            bgTint={colors.secondaryLight}
            subtitle={`${subjectStats.length} subjects practiced`}
          />
          <StatCard
            label="Best Score"
            value={`${bestPercent}%`}
            icon="trophy"
            tint={colors.warning}
            bgTint={colors.warningLight}
            subtitle={totalQuizzes > 0 ? 'Personal record' : 'Take a quiz yet'}
          />
        </View>
      </FadeInView>

      {/* Performance Over Time Chart */}
      <FadeInView delay={100} style={{ marginTop: spacing.xxl }}>
        <SurfaceCard>
          <View style={styles.cardTopRow}>
            <View>
              <Text style={styles.cardTitle}>Performance Over Time</Text>
              <Text style={styles.cardSub}>Percentage score trend across completed quizzes</Text>
            </View>
            <Badge label={growthInfo.label} variant={growthInfo.variant} icon={growthInfo.icon} />
          </View>

          {progressData.performanceOverTime.length > 1 ? (
            <View style={{ alignItems: 'center', marginTop: spacing.lg }}>
              <LineChart
                data={chartData}
                width={chartWidth}
                height={240}
                yAxisSuffix="%"
                fromZero
                chartConfig={{
                  backgroundColor: colors.surface,
                  backgroundGradientFrom: colors.primary,
                  backgroundGradientTo: colors.secondary,
                  decimalPlaces: 0,
                  color: (opacity = 1) => `rgba(255, 255, 255, ${opacity})`,
                  labelColor: (opacity = 1) => `rgba(255, 255, 255, ${opacity})`,
                  style: { borderRadius: radii.lg },
                  propsForDots: { r: '5', strokeWidth: '2', stroke: colors.white },
                  propsForBackgroundLines: { strokeDasharray: '4', stroke: 'rgba(255,255,255,0.2)' },
                }}
                bezier
                style={{ borderRadius: radii.lg }}
              />
            </View>
          ) : (
            <View style={styles.emptyBox}>
              <Ionicons name="stats-chart-outline" size={32} color={colors.textMuted} />
              <Text style={styles.emptyText}>
                Complete at least 2 quizzes to visualize your performance trend chart.
              </Text>
            </View>
          )}
        </SurfaceCard>
      </FadeInView>

      {/* Middle Split: Growth & Subject Breakdown */}
      <FadeInView delay={140} style={{ marginTop: spacing.xxl }}>
        <View style={[styles.twoCol, !isDesktop && { flexDirection: 'column' }]}>
          <SurfaceCard style={{ flex: 1 }}>
            <Text style={styles.cardTitle}>Subject-Wise Mastery</Text>
            <Text style={[styles.cardSub, { marginBottom: spacing.lg }]}>
              Calculated directly from your saved quiz attempts
            </Text>
            {subjectStats.length > 0 ? (
              <View style={{ gap: spacing.lg }}>
                {subjectStats.map((item) => {
                  const barColor =
                    item.avg >= 75 ? colors.success : item.avg >= 50 ? colors.warning : colors.error;
                  return (
                    <View key={item.subject}>
                      <View style={styles.subjectRow}>
                        <Text style={styles.subjectLabel}>{item.subject}</Text>
                        <Text style={[styles.subjectPct, { color: barColor }]}>
                          {item.avg}% ({item.attempts}x)
                        </Text>
                      </View>
                      <AnimatedProgressBar progress={item.avg} color={barColor} height={8} />
                    </View>
                  );
                })}
              </View>
            ) : (
              <Text style={styles.mutedText}>No subject breakdown available yet.</Text>
            )}
          </SurfaceCard>

          <View style={{ flex: 1, gap: spacing.xl }}>
            <SurfaceCard>
              <View style={styles.growthCardRow}>
                <CircularProgress
                  size={84}
                  strokeWidth={8}
                  progress={avgPercent}
                  color={avgPercent >= 75 ? colors.success : colors.primary}
                  label={`${avgPercent}%`}
                />
                <View style={{ flex: 1 }}>
                  <Badge label={growthInfo.label} variant={growthInfo.variant} icon={growthInfo.icon} />
                  <Text style={styles.growthTitle}>Latest Comparison</Text>
                  <Text style={styles.growthMessage}>{growthInfo.message}</Text>
                </View>
              </View>
            </SurfaceCard>

            <SurfaceCard>
              <Text style={styles.cardTitle}>Strengths & Weaknesses</Text>
              <Text style={styles.subLabel}>Strengths (Avg. &gt; 75%)</Text>
              <View style={styles.tagWrap}>
                {progressData.strengths.length > 0 ? (
                  progressData.strengths.map((s) => (
                    <Badge key={s} label={s} variant="success" icon="checkmark-circle" />
                  ))
                ) : (
                  <Text style={styles.mutedText}>No strengths identified yet.</Text>
                )}
              </View>

              <Text style={[styles.subLabel, { marginTop: spacing.lg }]}>Areas to Improve (Avg. &lt; 75%)</Text>
              <View style={styles.tagWrap}>
                {progressData.weaknesses.length > 0 ? (
                  progressData.weaknesses.map((w) => (
                    <Badge key={w} label={w} variant="error" icon="alert-circle" />
                  ))
                ) : (
                  <Text style={styles.mutedText}>No specific weaknesses found yet.</Text>
                )}
              </View>
            </SurfaceCard>
          </View>
        </View>
      </FadeInView>

      {/* Quiz History */}
      <FadeInView delay={180} style={{ marginTop: spacing.xxl }}>
        <SurfaceCard>
          <Text style={[styles.cardTitle, { marginBottom: spacing.md }]}>Quiz History</Text>
          {progressData.quizHistory.length > 0 ? (
            progressData.quizHistory.map((result, index) => {
              const pct =
                result.totalQuestions > 0
                  ? Math.round((result.score / result.totalQuestions) * 100)
                  : 0;
              return (
                <View
                  key={index}
                  style={[styles.historyRow, index > 0 && styles.historyBorder]}
                >
                  <View style={styles.historyIcon}>
                    <Ionicons name="document-text-outline" size={18} color={colors.primary} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.historySubject}>{result.subject}</Text>
                    <Text style={styles.historyDate}>
                      {new Date(result.date).toLocaleDateString('en-US', {
                        month: 'short',
                        day: 'numeric',
                        year: 'numeric',
                      })}
                    </Text>
                  </View>
                  <Badge
                    label={`${result.score}/${result.totalQuestions} (${pct}%)`}
                    variant={pct >= 75 ? 'success' : pct >= 50 ? 'warning' : 'error'}
                  />
                </View>
              );
            })
          ) : (
            <Text style={styles.mutedText}>No quiz history found yet.</Text>
          )}
        </SurfaceCard>
      </FadeInView>
    </PageShell>
  );
};

const styles = StyleSheet.create({
  errorText: {
    ...typography.body,
    color: colors.error,
    marginTop: spacing.md,
    textAlign: 'center',
  },
  kpiRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.lg,
  },
  cardTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    flexWrap: 'wrap',
    gap: spacing.md,
  },
  cardTitle: {
    ...typography.h3,
    color: colors.text,
  },
  cardSub: {
    ...typography.caption,
    color: colors.textSecondary,
    marginTop: 2,
  },
  emptyBox: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: spacing.xxxl,
    gap: spacing.sm,
  },
  emptyText: {
    ...typography.caption,
    color: colors.textSecondary,
    textAlign: 'center',
    maxWidth: 320,
  },
  twoCol: {
    flexDirection: 'row',
    gap: spacing.xl,
    alignItems: 'flex-start',
  },
  subjectRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 6,
  },
  subjectLabel: {
    ...typography.bodyMedium,
    fontSize: 14,
    color: colors.text,
  },
  subjectPct: {
    fontSize: 13,
    fontWeight: '700',
  },
  growthCardRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.lg,
  },
  growthTitle: {
    ...typography.h3,
    color: colors.text,
    marginTop: spacing.xs,
  },
  growthMessage: {
    ...typography.caption,
    color: colors.textSecondary,
    marginTop: 2,
    fontWeight: '400',
  },
  subLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.textSecondary,
    marginTop: spacing.md,
    marginBottom: spacing.sm,
    textTransform: 'uppercase',
    letterSpacing: 0.4,
  },
  tagWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  mutedText: {
    ...typography.caption,
    color: colors.textMuted,
    fontStyle: 'italic',
  },
  historyRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingVertical: spacing.md,
  },
  historyBorder: {
    borderTopWidth: 1,
    borderTopColor: colors.borderLight,
  },
  historyIcon: {
    width: 38,
    height: 38,
    borderRadius: radii.sm,
    backgroundColor: colors.primaryLight,
    justifyContent: 'center',
    alignItems: 'center',
  },
  historySubject: {
    ...typography.bodySemibold,
    fontSize: 14,
    color: colors.text,
  },
  historyDate: {
    ...typography.micro,
    color: colors.textMuted,
    marginTop: 2,
  },
});

export default ProgressScreen;
