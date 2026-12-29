import React, { useState, useEffect, useContext } from 'react';
import {
  Alert,
  Linking,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { guidanceAPI, studyPlanAPI } from '../api/apiService';
import { AuthContext } from '../context/AuthContext';
import PageShell from '../components/PageShell';
import {
  AnimatedProgressBar,
  AppButton,
  Badge,
  FadeInView,
  GradientBanner,
  SectionHeader,
  SkeletonBlock,
  SurfaceCard,
} from '../components/ui';
import { colors, radii, shadows, spacing, typography } from '../theme';
import { useResponsive } from '../utils/responsive';

interface Resource {
  name: string;
  url: string;
  type: 'documentation' | 'course' | 'roadmap' | 'article';
}

interface IStudySession {
  day: 'Monday' | 'Tuesday' | 'Wednesday' | 'Thursday' | 'Friday' | 'Saturday' | 'Sunday';
  startTime: string;
  endTime: string;
}

interface IStudyPlan {
  _id: string;
  userId: string;
  domain: string;
  studySchedule: IStudySession[];
}

interface Roadmap {
  _id: string;
  title: string;
  description: string;
  category: 'frontend' | 'backend' | 'fullstack' | 'datascience';
  steps: string[];
  resources: Resource[];
  difficulty: 'beginner' | 'intermediate' | 'advanced';
  estimatedDuration: string;
}

const mockRoadmaps: Roadmap[] = [
  {
    _id: '1',
    title: 'Frontend Developer',
    description: 'Build beautiful and responsive user interfaces.',
    category: 'frontend',
    steps: [
      'HTML & CSS',
      'JavaScript (ES6+)',
      'React.js',
      'State Management (Redux/Context)',
      'TypeScript',
      'Build Tools (Webpack/Vite)',
    ],
    resources: [
      { name: 'MDN Web Docs', url: 'https://developer.mozilla.org', type: 'documentation' },
      { name: 'The Odin Project', url: 'https://www.theodinproject.com/', type: 'course' },
      { name: 'Frontend Masters', url: 'https://frontendmasters.com/', type: 'course' },
    ],
    difficulty: 'beginner',
    estimatedDuration: '6-8 months',
  },
  {
    _id: '2',
    title: 'Backend Developer',
    description: 'Power applications with robust server-side logic.',
    category: 'backend',
    steps: [
      'Choose a Language (Node.js/Python/Go)',
      'Database Fundamentals (SQL/NoSQL)',
      'API Design (REST/GraphQL)',
      'Authentication & Security',
      'Docker & Containers',
    ],
    resources: [
      { name: 'Node.js Docs', url: 'https://nodejs.org/en/docs/', type: 'documentation' },
      { name: 'PostgreSQL Tutorial', url: 'https://www.postgresqltutorial.com/', type: 'course' },
      { name: 'The Twelve-Factor App', url: 'https://12factor.net/', type: 'article' },
    ],
    difficulty: 'intermediate',
    estimatedDuration: '8-10 months',
  },
  {
    _id: '3',
    title: 'Full-Stack Developer',
    description: 'Master both the frontend and backend.',
    category: 'fullstack',
    steps: [
      'Complete Frontend Path',
      'Complete Backend Path',
      'CI/CD Pipelines',
      'Cloud Deployment (AWS/Azure/GCP)',
      'System Design Basics',
    ],
    resources: [
      { name: 'Full Stack Open', url: 'https://fullstackopen.com/en/', type: 'course' },
      { name: 'roadmap.sh', url: 'https://roadmap.sh/full-stack', type: 'roadmap' },
    ],
    difficulty: 'advanced',
    estimatedDuration: '12-18 months',
  },
  {
    _id: '4',
    title: 'Data Scientist',
    description: 'Extract insights and build models from data.',
    category: 'datascience',
    steps: [
      'Python for Data Science (Pandas, NumPy)',
      'Data Visualization (Matplotlib, Seaborn)',
      'Machine Learning Fundamentals',
      'SQL for Data Analysis',
      'Big Data Technologies (Spark)',
    ],
    resources: [
      { name: 'Kaggle Courses', url: 'https://www.kaggle.com/learn', type: 'course' },
      { name: 'DataCamp', url: 'https://www.datacamp.com/', type: 'course' },
      { name: 'Towards Data Science', url: 'https://towardsdatascience.com/', type: 'article' },
    ],
    difficulty: 'intermediate',
    estimatedDuration: '9-12 months',
  },
];

const motivationalQuotes = [
  'The secret of getting ahead is getting started. — Mark Twain',
  'The best way to predict the future is to create it. — Peter Drucker',
  "Your limitation — it's only your imagination.",
  'Push yourself, because no one else is going to do it for you.',
  'Great things never come from comfort zones.',
];

const careerTips = [
  { title: 'Build in Public', description: 'Share your learning journey online to build accountability and a personal brand.', icon: 'megaphone-outline' as const },
  { title: 'Network Actively', description: 'Attend meetups and connect with developers. Opportunities often come from people.', icon: 'people-outline' as const },
  { title: 'Contribute to Open Source', description: 'Gain real-world experience collaborating on production codebases.', icon: 'git-branch-outline' as const },
  { title: 'Never Stop Learning', description: 'Dedicate focused time each week to stay sharp as the tech landscape evolves.', icon: 'book-outline' as const },
];

const DAYS: IStudySession['day'][] = [
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
  'Sunday',
];

const pathMeta: Record<string, { icon: keyof typeof Ionicons.glyphMap; tint: string; bg: string }> = {
  frontend: { icon: 'browsers-outline', tint: colors.primary, bg: colors.primaryLight },
  backend: { icon: 'server-outline', tint: colors.secondary, bg: colors.secondaryLight },
  fullstack: { icon: 'layers-outline', tint: '#0E7490', bg: colors.accentLight },
  datascience: { icon: 'analytics-outline', tint: colors.success, bg: colors.successLight },
};

const GuidanceScreen = () => {
  const [selectedPath, setSelectedPath] = useState<Roadmap['category']>('frontend');
  const [roadmaps, setRoadmaps] = useState<Roadmap[]>([]);
  const [loading, setLoading] = useState(true);
  const [userProgress, setUserProgress] = useState<any>(null);
  const [studyPlan, setStudyPlan] = useState<IStudyPlan | null>(null);
  const [isModalVisible, setModalVisible] = useState(false);
  const [tempSchedule, setTempSchedule] = useState<IStudySession[]>([]);
  const [statusMessage, setStatusMessage] = useState('');
  const [quote, setQuote] = useState('');
  const { user } = useContext(AuthContext);
  const { isDesktop } = useResponsive();

  useEffect(() => {
    fetchRoadmaps();
    if (user?._id) {
      fetchUserProgress();
      fetchStudyPlan(user._id, selectedPath);
    }
    setQuote(motivationalQuotes[Math.floor(Math.random() * motivationalQuotes.length)]);
  }, [user, selectedPath]);

  const fetchRoadmaps = async () => {
    try {
      setLoading(true);
      const response = await guidanceAPI.getRoadmaps();
      setRoadmaps(response.data.length > 0 ? response.data : mockRoadmaps);
    } catch (error) {
      console.error('Error fetching roadmaps:', error);
      setRoadmaps(mockRoadmaps);
    } finally {
      setLoading(false);
    }
  };

  const fetchUserProgress = async () => {
    try {
      if (user?._id) {
        const response = await guidanceAPI.getUserProgress(user._id);
        setUserProgress(response.data);
      }
    } catch (error) {
      console.error('Error fetching user progress:', error);
    }
  };

  const handlePathSelection = async (category: Roadmap['category']) => {
    setSelectedPath(category);
    setStatusMessage('');
    if (user?._id) {
      try {
        await guidanceAPI.selectPath(user._id, category);
        fetchUserProgress();
        fetchStudyPlan(user._id, category);
      } catch (error) {
        console.error('Error selecting path:', error);
      }
    }
  };

  const handleStepComplete = async (stepIndex: number) => {
    if (user?._id) {
      try {
        await guidanceAPI.completeStep(user._id, stepIndex);
        fetchUserProgress();
        setStatusMessage('Step marked as completed!');
        if (Platform.OS !== 'web') Alert.alert('Great!', 'Step marked as completed!');
      } catch (error) {
        console.error('Error completing step:', error);
      }
    }
  };

  const fetchStudyPlan = async (userId: string, domain: Roadmap['category']) => {
    try {
      const response = await studyPlanAPI.getStudyPlan({ userId, domain });
      setStudyPlan(response.data);
    } catch (err) {
      const error = err as any;
      if (error.response?.status !== 404) {
        console.error('Error fetching study plan:', error);
      }
      setStudyPlan(null);
    }
  };

  const openLink = (url: string) => Linking.openURL(url);

  const handleOpenModal = () => {
    setTempSchedule(studyPlan?.studySchedule || []);
    setModalVisible(true);
  };

  const handleSaveSchedule = async () => {
    if (!user?._id) return;
    try {
      if (studyPlan) {
        await studyPlanAPI.updateStudySchedule(studyPlan._id, tempSchedule);
      } else {
        const targetDate = new Date();
        targetDate.setMonth(targetDate.getMonth() + 6);
        await studyPlanAPI.createOrUpdateStudyPlan({
          userId: user._id,
          domain: selectedPath,
          studySchedule: tempSchedule,
          targetCompletionDate: targetDate,
        });
      }
      fetchStudyPlan(user._id, selectedPath);
      setModalVisible(false);
      setStatusMessage('Your weekly study schedule has been saved!');
      if (Platform.OS !== 'web') Alert.alert('Success', 'Your schedule has been saved!');
    } catch (error) {
      console.error('Error saving schedule:', error);
      if (Platform.OS !== 'web') Alert.alert('Error', 'Could not save your schedule.');
    }
  };

  const toggleDay = (day: IStudySession['day']) => {
    const existing = tempSchedule.find((s) => s.day === day);
    if (existing) {
      setTempSchedule(tempSchedule.filter((s) => s.day !== day));
    } else {
      setTempSchedule([...tempSchedule, { day, startTime: '09:00', endTime: '10:00' }]);
    }
  };

  if (loading) {
    return (
      <PageShell>
        <SkeletonBlock height={140} radius={radii.xl} style={{ marginBottom: spacing.xl }} />
        <View style={{ flexDirection: 'row', gap: spacing.md, marginBottom: spacing.xl }}>
          {[0, 1, 2, 3].map((i) => (
            <SkeletonBlock key={i} height={90} style={{ flex: 1 }} />
          ))}
        </View>
        <SkeletonBlock height={320} radius={radii.lg} />
      </PageShell>
    );
  }

  const selectedRoadmap = roadmaps.find((r) => r.category === selectedPath) || roadmaps[0];
  const categories = [...new Set(roadmaps.map((r) => r.category))];
  const completedSet: number[] = userProgress?.completedSteps || [];
  const totalSteps = selectedRoadmap?.steps?.length || 0;
  const completedCount = selectedRoadmap
    ? selectedRoadmap.steps.filter((_, i) => completedSet.includes(i)).length
    : 0;
  const pct = totalSteps > 0 ? Math.round((completedCount / totalSteps) * 100) : 0;

  return (
    <PageShell>
      {/* Schedule Modal */}
      <Modal
        animationType="fade"
        transparent
        visible={isModalVisible}
        onRequestClose={() => setModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Weekly Study Schedule</Text>
              <TouchableOpacity onPress={() => setModalVisible(false)}>
                <Ionicons name="close" size={22} color={colors.textSecondary} />
              </TouchableOpacity>
            </View>
            <Text style={styles.modalSub}>Select days you want to study (default 09:00 – 10:00)</Text>
            <ScrollView style={{ maxHeight: 340, marginTop: spacing.md }}>
              {DAYS.map((day) => {
                const active = tempSchedule.some((s) => s.day === day);
                return (
                  <Pressable
                    key={day}
                    onPress={() => toggleDay(day)}
                    style={[styles.dayRow, active && styles.dayRowActive]}
                  >
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.md }}>
                      <View style={[styles.checkbox, active && styles.checkboxActive]}>
                        {active ? <Ionicons name="checkmark" size={14} color={colors.white} /> : null}
                      </View>
                      <Text style={[styles.dayText, active && { color: colors.primary, fontWeight: '700' }]}>
                        {day}
                      </Text>
                    </View>
                    {active ? <Badge label="09:00 - 10:00" variant="primary" /> : null}
                  </Pressable>
                );
              })}
            </ScrollView>
            <View style={styles.modalActions}>
              <AppButton title="Cancel" variant="outline" onPress={() => setModalVisible(false)} style={{ flex: 1 }} />
              <AppButton title="Save Schedule" onPress={handleSaveSchedule} style={{ flex: 1 }} />
            </View>
          </View>
        </View>
      </Modal>

      {/* Hero Banner */}
      <FadeInView>
        <GradientBanner
          id="guidanceGrad"
          startColor={colors.secondary}
          midColor={colors.primary}
          endColor="#0891B2"
          style={{ marginBottom: spacing.xxl }}
        >
          <Badge label="Learning Roadmaps" variant="cyan" icon="compass-outline" />
          <Text style={styles.heroTitle}>Your Career Learning Path</Text>
          <Text style={styles.heroQuote}>"{quote}"</Text>
        </GradientBanner>
      </FadeInView>

      {statusMessage ? (
        <View style={styles.statusBanner}>
          <Ionicons name="checkmark-circle" size={18} color={colors.success} />
          <Text style={styles.statusText}>{statusMessage}</Text>
        </View>
      ) : null}

      {/* Path Selection Cards */}
      <FadeInView delay={60}>
        <SectionHeader
          title="Choose Your Track"
          subtitle="Switch tracks anytime to view curated steps and study plans"
        />
        <View style={styles.pathGrid}>
          {categories.map((category) => {
            const active = selectedPath === category;
            const meta = pathMeta[category] || pathMeta.frontend;
            const rm = roadmaps.find((r) => r.category === category);
            return (
              <Pressable
                key={category}
                onPress={() => handlePathSelection(category)}
                style={(state) => [
                  styles.pathCard,
                  isDesktop ? styles.pathQuarter : styles.pathHalf,
                  active && styles.pathCardActive,
                  (state as { hovered?: boolean }).hovered && !active && Platform.OS === 'web' && { borderColor: colors.primarySoft },
                ]}
              >
                <View style={[styles.pathIcon, { backgroundColor: active ? colors.primary : meta.bg }]}>
                  <Ionicons name={meta.icon} size={20} color={active ? colors.white : meta.tint} />
                </View>
                <Text style={[styles.pathCardTitle, active && { color: colors.primary }]}>
                  {rm?.title || category.charAt(0).toUpperCase() + category.slice(1)}
                </Text>
                <Text style={styles.pathCardMeta}>
                  {rm?.estimatedDuration || 'Self-paced'} · {rm?.difficulty || 'beginner'}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </FadeInView>

      {/* Main Content Split */}
      <FadeInView delay={110} style={{ marginTop: spacing.xxl }}>
        <View style={[styles.mainSplit, !isDesktop && { flexDirection: 'column' }]}>
          {/* Roadmap Timeline */}
          {selectedRoadmap ? (
            <SurfaceCard style={{ flex: 1.6 }}>
              <View style={styles.rmHeader}>
                <View style={{ flex: 1, paddingRight: 12 }}>
                  <View style={{ flexDirection: 'row', gap: spacing.sm, flexWrap: 'wrap', marginBottom: spacing.sm }}>
                    <Badge
                      label={selectedRoadmap.difficulty.toUpperCase()}
                      variant={
                        selectedRoadmap.difficulty === 'beginner'
                          ? 'success'
                          : selectedRoadmap.difficulty === 'advanced'
                          ? 'error'
                          : 'warning'
                      }
                    />
                    <Badge label={selectedRoadmap.estimatedDuration} variant="neutral" icon="time-outline" />
                  </View>
                  <Text style={styles.rmTitle}>{selectedRoadmap.title}</Text>
                  <Text style={styles.rmDesc}>{selectedRoadmap.description}</Text>
                </View>
                <Text style={styles.rmPct}>{pct}%</Text>
              </View>

              <AnimatedProgressBar progress={pct} color={colors.primary} height={9} style={{ marginVertical: spacing.lg }} />
              <Text style={styles.progressCaption}>
                {completedCount} of {totalSteps} milestones completed — tap any step to mark complete
              </Text>

              <View style={{ marginTop: spacing.lg }}>
                {selectedRoadmap.steps.map((step, index) => {
                  const isCompleted = completedSet.includes(index);
                  const isLast = index === selectedRoadmap.steps.length - 1;
                  return (
                    <Pressable
                      key={index}
                      onPress={() => handleStepComplete(index)}
                      style={(state) => [
                        styles.stepRow,
                        (state as { hovered?: boolean }).hovered && Platform.OS === 'web' && { backgroundColor: colors.background },
                      ]}
                    >
                      <View style={styles.timelineCol}>
                        <View style={[styles.stepDot, isCompleted && styles.stepDotDone]}>
                          {isCompleted ? (
                            <Ionicons name="checkmark" size={14} color={colors.white} />
                          ) : (
                            <Text style={styles.stepDotNum}>{index + 1}</Text>
                          )}
                        </View>
                        {!isLast ? (
                          <View style={[styles.timelineLine, isCompleted && { backgroundColor: colors.success }]} />
                        ) : null}
                      </View>
                      <View style={styles.stepBody}>
                        <Text style={[styles.stepText, isCompleted && styles.stepTextDone]}>
                          {step}
                        </Text>
                        <Text style={styles.stepHint}>
                          {isCompleted ? 'Completed' : 'Tap to mark complete'}
                        </Text>
                      </View>
                    </Pressable>
                  );
                })}
              </View>

              <Text style={[styles.subTitle, { marginTop: spacing.xl }]}>Recommended Resources</Text>
              <View style={{ gap: spacing.sm }}>
                {selectedRoadmap.resources.map((resource, idx) => (
                  <Pressable
                    key={idx}
                    onPress={() => openLink(resource.url)}
                    style={(state) => [
                      styles.resourceRow,
                      (state as { hovered?: boolean }).hovered && Platform.OS === 'web' && { borderColor: colors.primary, backgroundColor: colors.primaryLight },
                    ]}
                  >
                    <View style={styles.resourceIcon}>
                      <Ionicons
                        name={
                          resource.type === 'documentation'
                            ? 'document-text-outline'
                            : resource.type === 'course'
                            ? 'school-outline'
                            : 'map-outline'
                        }
                        size={17}
                        color={colors.primary}
                      />
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.resourceName}>{resource.name}</Text>
                      <Text style={styles.resourceType}>{resource.type}</Text>
                    </View>
                    <Ionicons name="open-outline" size={16} color={colors.textMuted} />
                  </Pressable>
                ))}
              </View>
            </SurfaceCard>
          ) : null}

          {/* Side Column: Weekly Schedule + Career Tips */}
          <View style={{ flex: 1, gap: spacing.xl }}>
            <SurfaceCard>
              <View style={styles.rmHeader}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm }}>
                  <View style={[styles.smallIcon, { backgroundColor: colors.accentLight }]}>
                    <Ionicons name="calendar-outline" size={18} color="#0E7490" />
                  </View>
                  <Text style={styles.subTitle}>Weekly Schedule</Text>
                </View>
              </View>

              {studyPlan && studyPlan.studySchedule.length > 0 ? (
                <View style={{ gap: spacing.sm, marginTop: spacing.md }}>
                  {studyPlan.studySchedule.map((session, index) => (
                    <View key={index} style={styles.scheduleRow}>
                      <Text style={styles.scheduleDay}>{session.day}</Text>
                      <Badge label={`${session.startTime} - ${session.endTime}`} variant="cyan" />
                    </View>
                  ))}
                </View>
              ) : (
                <View style={styles.emptySchedule}>
                  <Ionicons name="calendar-clear-outline" size={28} color={colors.textMuted} />
                  <Text style={styles.emptyScheduleText}>
                    No study sessions scheduled yet for this track.
                  </Text>
                </View>
              )}

              <AppButton
                title={studyPlan ? 'Edit Schedule' : 'Set Schedule'}
                icon="create-outline"
                variant="secondary"
                fullWidth
                onPress={handleOpenModal}
                style={{ marginTop: spacing.lg }}
              />
            </SurfaceCard>

            <SurfaceCard>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm, marginBottom: spacing.md }}>
                <View style={[styles.smallIcon, { backgroundColor: colors.warningLight }]}>
                  <Ionicons name="bulb-outline" size={18} color="#B45309" />
                </View>
                <Text style={styles.subTitle}>Career Tips</Text>
              </View>
              <View style={{ gap: spacing.md }}>
                {careerTips.map((tip, index) => (
                  <View key={index} style={styles.tipRow}>
                    <Ionicons name={tip.icon} size={18} color={colors.primary} style={{ marginTop: 2 }} />
                    <View style={{ flex: 1 }}>
                      <Text style={styles.tipTitle}>{tip.title}</Text>
                      <Text style={styles.tipDesc}>{tip.description}</Text>
                    </View>
                  </View>
                ))}
              </View>
            </SurfaceCard>
          </View>
        </View>
      </FadeInView>
    </PageShell>
  );
};

const styles = StyleSheet.create({
  heroTitle: {
    fontSize: 28,
    fontWeight: '800',
    color: colors.white,
    marginTop: spacing.md,
    letterSpacing: -0.4,
    fontFamily: typography.display.fontFamily,
  },
  heroQuote: {
    fontSize: 15,
    lineHeight: 22,
    fontStyle: 'italic',
    color: 'rgba(255,255,255,0.88)',
    marginTop: spacing.sm,
    maxWidth: 600,
    fontFamily: typography.body.fontFamily,
  },
  statusBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    backgroundColor: colors.successLight,
    borderRadius: radii.md,
    padding: spacing.md,
    marginBottom: spacing.lg,
  },
  statusText: {
    fontSize: 13,
    color: '#15803D',
    fontWeight: '600',
  },
  pathGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.md,
  },
  pathCard: {
    backgroundColor: colors.surface,
    borderWidth: 1.5,
    borderColor: colors.border,
    borderRadius: radii.lg,
    padding: spacing.lg,
  },
  pathQuarter: {
    flexBasis: '22%',
    flexGrow: 1,
    minWidth: 185,
  },
  pathHalf: {
    flexBasis: '46%',
    flexGrow: 1,
    minWidth: 150,
  },
  pathCardActive: {
    borderColor: colors.primary,
    backgroundColor: colors.primaryLight,
  },
  pathIcon: {
    width: 40,
    height: 40,
    borderRadius: radii.md,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: spacing.md,
  },
  pathCardTitle: {
    ...typography.bodySemibold,
    color: colors.text,
  },
  pathCardMeta: {
    ...typography.micro,
    color: colors.textSecondary,
    marginTop: 4,
    textTransform: 'capitalize',
  },
  mainSplit: {
    flexDirection: 'row',
    gap: spacing.xl,
    alignItems: 'flex-start',
  },
  rmHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  rmTitle: {
    ...typography.h1,
    color: colors.text,
  },
  rmDesc: {
    ...typography.body,
    color: colors.textSecondary,
    marginTop: 4,
  },
  rmPct: {
    fontSize: 28,
    fontWeight: '800',
    color: colors.primary,
    fontFamily: typography.display.fontFamily,
  },
  progressCaption: {
    ...typography.caption,
    color: colors.textSecondary,
  },
  stepRow: {
    flexDirection: 'row',
    borderRadius: radii.md,
    paddingHorizontal: spacing.xs,
    paddingTop: spacing.xs,
  },
  timelineCol: {
    alignItems: 'center',
    width: 34,
    marginRight: spacing.md,
  },
  stepDot: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: colors.surfaceMuted,
    borderWidth: 2,
    borderColor: colors.border,
    justifyContent: 'center',
    alignItems: 'center',
  },
  stepDotDone: {
    backgroundColor: colors.success,
    borderColor: colors.success,
  },
  stepDotNum: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.textSecondary,
  },
  timelineLine: {
    width: 2,
    flex: 1,
    minHeight: 24,
    backgroundColor: colors.border,
    marginVertical: 2,
  },
  stepBody: {
    flex: 1,
    paddingBottom: spacing.lg,
    paddingTop: 2,
  },
  stepText: {
    ...typography.bodySemibold,
    color: colors.text,
  },
  stepTextDone: {
    textDecorationLine: 'line-through',
    color: colors.textMuted,
  },
  stepHint: {
    ...typography.micro,
    color: colors.textMuted,
    marginTop: 2,
    fontWeight: '400',
  },
  subTitle: {
    ...typography.h3,
    color: colors.text,
    marginBottom: spacing.sm,
  },
  resourceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radii.md,
    padding: spacing.md,
  },
  resourceIcon: {
    width: 36,
    height: 36,
    borderRadius: radii.sm,
    backgroundColor: colors.primaryLight,
    justifyContent: 'center',
    alignItems: 'center',
  },
  resourceName: {
    ...typography.bodySemibold,
    fontSize: 14,
    color: colors.text,
  },
  resourceType: {
    ...typography.micro,
    color: colors.textMuted,
    textTransform: 'capitalize',
    marginTop: 1,
  },
  smallIcon: {
    width: 34,
    height: 34,
    borderRadius: radii.sm,
    justifyContent: 'center',
    alignItems: 'center',
  },
  scheduleRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: colors.borderLight,
  },
  scheduleDay: {
    ...typography.bodyMedium,
    color: colors.text,
    fontSize: 14,
  },
  emptySchedule: {
    alignItems: 'center',
    paddingVertical: spacing.xl,
    gap: spacing.sm,
  },
  emptyScheduleText: {
    ...typography.caption,
    color: colors.textSecondary,
    textAlign: 'center',
  },
  tipRow: {
    flexDirection: 'row',
    gap: spacing.md,
    alignItems: 'flex-start',
  },
  tipTitle: {
    ...typography.bodySemibold,
    fontSize: 14,
    color: colors.text,
  },
  tipDesc: {
    ...typography.caption,
    color: colors.textSecondary,
    marginTop: 2,
    fontWeight: '400',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: colors.overlay,
    justifyContent: 'center',
    alignItems: 'center',
    padding: spacing.xl,
  },
  modalCard: {
    width: '100%',
    maxWidth: 480,
    backgroundColor: colors.surface,
    borderRadius: radii.xl,
    padding: spacing.xxl,
    ...shadows.md,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  modalTitle: {
    ...typography.h2,
    color: colors.text,
  },
  modalSub: {
    ...typography.caption,
    color: colors.textSecondary,
    marginTop: 4,
  },
  dayRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 12,
    borderRadius: radii.md,
    marginBottom: 6,
    borderWidth: 1,
    borderColor: colors.borderLight,
  },
  dayRowActive: {
    borderColor: colors.primarySoft,
    backgroundColor: colors.primaryLight,
  },
  checkbox: {
    width: 22,
    height: 22,
    borderRadius: 6,
    borderWidth: 2,
    borderColor: colors.border,
    justifyContent: 'center',
    alignItems: 'center',
  },
  checkboxActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  dayText: {
    ...typography.bodyMedium,
    color: colors.text,
  },
  modalActions: {
    flexDirection: 'row',
    gap: spacing.md,
    marginTop: spacing.xl,
  },
});

export default GuidanceScreen;
