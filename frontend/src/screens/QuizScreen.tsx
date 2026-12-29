import React, { useState, useEffect, useContext } from 'react';
import {
  Alert,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { quizAPI } from '../api/apiService';
import { AuthContext } from '../context/AuthContext';
import PageShell from '../components/PageShell';
import {
  AnimatedProgressBar,
  AppButton,
  Badge,
  CircularProgress,
  ConfirmModal,
  FadeInView,
  GradientBanner,
  SkeletonBlock,
  SurfaceCard,
} from '../components/ui';
import { colors, radii, spacing, typography } from '../theme';
import { useResponsive } from '../utils/responsive';

interface Question {
  id: string;
  question: string;
  options: string[];
  correctIndex: number;
  explanation?: string;
}

interface DetailedResults {
  quiz: QuizData;
  userAnswers: number[];
}

interface QuizData {
  quizId: string;
  subject: string;
  level: string;
  questions: Question[];
}

const SUBJECTS: {
  name: string;
  icon: keyof typeof Ionicons.glyphMap;
  tint: string;
  bg: string;
  desc: string;
}[] = [
  { name: 'React Native', icon: 'phone-portrait-outline', tint: colors.primary, bg: colors.primaryLight, desc: 'Components, navigation & mobile UI' },
  { name: 'JavaScript', icon: 'logo-javascript', tint: '#B45309', bg: colors.warningLight, desc: 'ES6+, async, closures & DOM' },
  { name: 'Node.js', icon: 'server-outline', tint: colors.success, bg: colors.successLight, desc: 'APIs, event loop & Express' },
  { name: 'MongoDB', icon: 'layers-outline', tint: '#15803D', bg: colors.successLight, desc: 'Documents, indexes & queries' },
  { name: 'Computer Science', icon: 'hardware-chip-outline', tint: colors.secondary, bg: colors.secondaryLight, desc: 'DSA, OS, DBMS & networks' },
  { name: 'Web Development', icon: 'globe-outline', tint: '#0E7490', bg: colors.accentLight, desc: 'HTML, CSS, HTTP & modern web' },
  { name: 'Mobile Development', icon: 'apps-outline', tint: colors.primaryDark, bg: colors.primaryLight, desc: 'iOS, Android & cross-platform' },
];

const LEVELS: {
  key: 'easy' | 'medium' | 'hard';
  label: string;
  desc: string;
  badgeVariant: 'success' | 'warning' | 'error';
  icon: keyof typeof Ionicons.glyphMap;
}[] = [
  { key: 'easy', label: 'Easy', desc: 'Core fundamentals', badgeVariant: 'success', icon: 'leaf-outline' },
  { key: 'medium', label: 'Medium', desc: 'Applied concepts', badgeVariant: 'warning', icon: 'flame-outline' },
  { key: 'hard', label: 'Hard', desc: 'Deep interview level', badgeVariant: 'error', icon: 'flash-outline' },
];

const OPTION_LETTERS = ['A', 'B', 'C', 'D', 'E', 'F'];

const QuizScreen = () => {
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [selectedAnswers, setSelectedAnswers] = useState<{ [key: number]: number }>({});
  const [quizCompleted, setQuizCompleted] = useState(false);
  const [quizResults, setQuizResults] = useState<DetailedResults | null>(null);
  const [submitError, setSubmitError] = useState('');
  const [quiz, setQuiz] = useState<QuizData | null>(null);
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [quizStarted, setQuizStarted] = useState(false);
  const [showConfirmSubmit, setShowConfirmSubmit] = useState(false);
  const [selectedSubject, setSelectedSubject] = useState('React Native');
  const [selectedLevel, setSelectedLevel] = useState<'easy' | 'medium' | 'hard'>('medium');
  const { userToken } = useContext(AuthContext);
  const { isDesktop, isTablet } = useResponsive();

  useEffect(() => {
    if (quizStarted) {
      startNewQuiz();
    }
  }, [quizStarted]);

  const startNewQuiz = async () => {
    try {
      setLoading(true);
      setSubmitError('');
      const response = await quizAPI.startQuiz({
        subject: selectedSubject,
        level: selectedLevel,
        count: 6,
      });

      if (response.data.ok) {
        setQuiz(response.data.quiz);
        setCurrentQuestionIndex(0);
        setSelectedAnswers({});
      } else {
        throw new Error(response.data.error);
      }
    } catch (error) {
      console.error('Error generating quiz:', error);
      const msg = 'AI quiz unavailable — loaded sample questions instead.';
      setSubmitError(msg);
      if (Platform.OS !== 'web') {
        Alert.alert('Error', 'Failed to generate quiz. Please try again later.');
      }
      setQuiz({
        quizId: 'fallback-1',
        subject: selectedSubject,
        level: selectedLevel,
        questions: [
          {
            id: 'q1',
            question: 'What is React Native primarily used for?',
            options: [
              'Web development',
              'Mobile app development',
              'Desktop applications',
              'Game development',
            ],
            correctIndex: 1,
            explanation: 'React Native is a framework for building mobile applications.',
          },
          {
            id: 'q2',
            question: 'Which programming language is primarily used in React Native?',
            options: ['Java', 'Swift', 'JavaScript', 'Python'],
            correctIndex: 2,
            explanation: 'React Native uses JavaScript as its primary programming language.',
          },
        ],
      });
    } finally {
      setLoading(false);
    }
  };

  const handleAnswer = (optionIndex: number) => {
    setSelectedAnswers({ ...selectedAnswers, [currentQuestionIndex]: optionIndex });
  };

  const nextQuestion = () => {
    if (quiz && currentQuestionIndex < quiz.questions.length - 1) {
      setCurrentQuestionIndex(currentQuestionIndex + 1);
    } else {
      setShowConfirmSubmit(true);
    }
  };

  const prevQuestion = () => {
    if (currentQuestionIndex > 0) {
      setCurrentQuestionIndex(currentQuestionIndex - 1);
    }
  };

  const submitQuiz = async () => {
    setShowConfirmSubmit(false);
    setSubmitError('');
    setSubmitting(true);
    try {
      if (quiz) {
        const answers = quiz.questions.map((_, index) => selectedAnswers[index] ?? -1);

        if (!userToken) {
          const msg = 'You must be logged in to submit a quiz.';
          setSubmitError(msg);
          if (Platform.OS !== 'web') Alert.alert('Error', msg);
          return;
        }
        const response = await quizAPI.submitQuiz({ quiz, answers });

        if (response.data.ok) {
          setQuizResults(response.data.detailedResults);
          setQuizCompleted(true);
        }
      }
    } catch (error: any) {
      console.error('Error submitting quiz:', error);
      const status = error?.response?.status;
      const msg =
        status === 401
          ? 'Your session is invalid or expired. Please refresh the page and log in again.'
          : error?.response?.data?.error ||
            error?.response?.data?.message ||
            'Failed to submit quiz. Your answers were not saved.';
      setSubmitError(msg);
      if (Platform.OS !== 'web') Alert.alert('Error', msg);
    } finally {
      setSubmitting(false);
    }
  };

  const restartQuiz = () => {
    setQuizCompleted(false);
    setQuizStarted(false);
    setQuiz(null);
    setCurrentQuestionIndex(0);
    setSelectedAnswers({});
    setSubmitError('');
    setLoading(false);
    setQuizResults(null);
    setShowConfirmSubmit(false);
  };

  if (loading) {
    return (
      <PageShell maxWidth={880}>
        <SurfaceCard padding={spacing.xxxl}>
          <View style={{ alignItems: 'center', marginBottom: spacing.xxl }}>
            <Badge label="Generating with Groq AI" variant="violet" icon="sparkles" />
            <Text style={[styles.setupTitle, { marginTop: spacing.md }]}>
              Crafting your {selectedSubject} quiz...
            </Text>
            <Text style={styles.setupSub}>
              Preparing fresh {selectedLevel} questions tailored for you.
            </Text>
          </View>
          <SkeletonBlock height={10} radius={5} style={{ marginBottom: spacing.xxl }} />
          <SkeletonBlock height={28} width="82%" style={{ marginBottom: spacing.xl }} />
          {[0, 1, 2, 3].map((i) => (
            <SkeletonBlock key={i} height={54} radius={radii.md} style={{ marginBottom: spacing.md }} />
          ))}
        </SurfaceCard>
      </PageShell>
    );
  }

  // Setup Screen
  if (!quizStarted) {
    return (
      <PageShell maxWidth={1020}>
        <FadeInView>
          <GradientBanner id="quizSetupGrad" style={{ marginBottom: spacing.xxl }}>
            <View style={styles.bannerInnerRow}>
              <View style={{ flex: 1 }}>
                <Badge label="Powered by Groq AI" variant="cyan" icon="sparkles" />
                <Text style={styles.bannerTitle}>AI-Powered Skill Quiz</Text>
                <Text style={styles.bannerSub}>
                  Pick a topic and difficulty level to generate fresh multiple-choice questions with instant explanations.
                </Text>
              </View>
            </View>
          </GradientBanner>
        </FadeInView>

        <FadeInView delay={60}>
          <Text style={styles.sectionLabel}>1. Choose Subject</Text>
          <View style={styles.subjectGrid}>
            {SUBJECTS.map((sub) => {
              const selected = selectedSubject === sub.name;
              return (
                <Pressable
                  key={sub.name}
                  onPress={() => setSelectedSubject(sub.name)}
                  style={(state) => [
                    styles.subjectCard,
                    isDesktop ? styles.subjectCardDesktop : isTablet ? styles.subjectCardTablet : styles.subjectCardMobile,
                    selected && styles.subjectCardActive,
                    (state as { hovered?: boolean }).hovered && !selected && Platform.OS === 'web' && styles.subjectCardHover,
                  ]}
                >
                  <View style={[styles.subjectIcon, { backgroundColor: selected ? colors.primary : sub.bg }]}>
                    <Ionicons
                      name={sub.icon}
                      size={20}
                      color={selected ? colors.white : sub.tint}
                    />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.subjectName, selected && { color: colors.primary }]}>
                      {sub.name}
                    </Text>
                    <Text style={styles.subjectDesc} numberOfLines={2}>
                      {sub.desc}
                    </Text>
                  </View>
                  {selected ? (
                    <Ionicons name="checkmark-circle" size={22} color={colors.primary} />
                  ) : null}
                </Pressable>
              );
            })}
          </View>
        </FadeInView>

        <FadeInView delay={110} style={{ marginTop: spacing.xxl }}>
          <Text style={styles.sectionLabel}>2. Select Difficulty</Text>
          <View style={[styles.levelRow, !isDesktop && !isTablet && { flexDirection: 'column' }]}>
            {LEVELS.map((lvl) => {
              const selected = selectedLevel === lvl.key;
              return (
                <Pressable
                  key={lvl.key}
                  onPress={() => setSelectedLevel(lvl.key)}
                  style={(state) => [
                    styles.levelCard,
                    selected && styles.levelCardActive,
                    (state as { hovered?: boolean }).hovered && !selected && Platform.OS === 'web' && styles.subjectCardHover,
                  ]}
                >
                  <View style={styles.levelTop}>
                    <Badge label={lvl.label} variant={lvl.badgeVariant} icon={lvl.icon} />
                    {selected ? (
                      <Ionicons name="checkmark-circle" size={20} color={colors.primary} />
                    ) : null}
                  </View>
                  <Text style={styles.levelDesc}>{lvl.desc}</Text>
                </Pressable>
              );
            })}
          </View>
        </FadeInView>

        <FadeInView delay={150} style={{ marginTop: spacing.xxl }}>
          <SurfaceCard style={styles.startBar}>
            <View style={{ flex: 1 }}>
              <Text style={styles.startSummaryTitle}>Ready to start?</Text>
              <Text style={styles.startSummarySub}>
                {selectedSubject} · {selectedLevel.charAt(0).toUpperCase() + selectedLevel.slice(1)} · 6 AI questions
              </Text>
            </View>
            <AppButton
              title="Generate Quiz"
              icon="sparkles"
              size="lg"
              onPress={() => {
                if (!userToken) {
                  Alert.alert('Login Required', 'You need to be logged in to start a quiz.');
                  return;
                }
                setQuizStarted(true);
              }}
            />
          </SurfaceCard>
        </FadeInView>
      </PageShell>
    );
  }

  // Results Screen
  if (quizCompleted && quizResults) {
    const { quiz: doneQuiz, userAnswers } = quizResults;
    const score = userAnswers.reduce(
      (acc, answer, index) => (answer === doneQuiz.questions[index].correctIndex ? acc + 1 : acc),
      0
    );
    const percent = Math.round((score / doneQuiz.questions.length) * 100);
    const ringColor = percent >= 75 ? colors.success : percent >= 50 ? colors.warning : colors.error;
    const verdict =
      percent >= 80
        ? 'Outstanding work!'
        : percent >= 50
        ? 'Good progress — keep practicing!'
        : 'Great learning opportunity — review explanations below.';

    return (
      <PageShell maxWidth={920}>
        <FadeInView>
          <SurfaceCard style={styles.resultsHero}>
            <CircularProgress
              size={132}
              strokeWidth={12}
              progress={percent}
              color={ringColor}
              label={`${percent}%`}
              sublabel={`${score}/${doneQuiz.questions.length}`}
            />
            <View style={styles.resultsHeroText}>
              <Badge
                label={`${doneQuiz.subject} · ${doneQuiz.level}`}
                variant={percent >= 75 ? 'success' : percent >= 50 ? 'warning' : 'error'}
              />
              <Text style={styles.resultsTitle}>{verdict}</Text>
              <Text style={styles.resultsSub}>
                You answered {score} out of {doneQuiz.questions.length} questions correctly. Your score has been saved to your Progress Dashboard.
              </Text>
              <View style={{ marginTop: spacing.lg, flexDirection: 'row', flexWrap: 'wrap', gap: spacing.md }}>
                <AppButton title="Take Another Quiz" icon="refresh" onPress={restartQuiz} />
              </View>
            </View>
          </SurfaceCard>
        </FadeInView>

        <Text style={[styles.sectionLabel, { marginTop: spacing.xxl }]}>Detailed Answer Review</Text>

        {doneQuiz.questions.map((q, index) => {
          const userAnswer = userAnswers[index];
          const isCorrect = userAnswer === q.correctIndex;
          return (
            <FadeInView key={q.id} delay={Math.min(index * 50, 250)}>
              <SurfaceCard style={{ marginBottom: spacing.lg }}>
                <View style={styles.reviewHeader}>
                  <Badge
                    label={isCorrect ? 'Correct' : 'Incorrect'}
                    variant={isCorrect ? 'success' : 'error'}
                    icon={isCorrect ? 'checkmark-circle' : 'close-circle'}
                  />
                  <Text style={styles.reviewNum}>Question {index + 1}</Text>
                </View>
                <Text style={styles.reviewQuestion}>{q.question}</Text>

                <View style={{ gap: spacing.sm, marginTop: spacing.md }}>
                  {q.options.map((option, optIndex) => {
                    const isUserAnswer = userAnswer === optIndex;
                    const isCorrectAnswer = q.correctIndex === optIndex;
                    return (
                      <View
                        key={optIndex}
                        style={[
                          styles.reviewOption,
                          isCorrectAnswer && styles.reviewOptionCorrect,
                          isUserAnswer && !isCorrect && styles.reviewOptionWrong,
                        ]}
                      >
                        <View
                          style={[
                            styles.optLetter,
                            isCorrectAnswer && { backgroundColor: colors.success },
                            isUserAnswer && !isCorrect && { backgroundColor: colors.error },
                          ]}
                        >
                          <Text
                            style={[
                              styles.optLetterText,
                              (isCorrectAnswer || (isUserAnswer && !isCorrect)) && { color: colors.white },
                            ]}
                          >
                            {OPTION_LETTERS[optIndex] || optIndex + 1}
                          </Text>
                        </View>
                        <Text style={styles.reviewOptionText}>{option}</Text>
                        {isCorrectAnswer ? (
                          <Ionicons name="checkmark-circle" size={18} color={colors.success} />
                        ) : isUserAnswer ? (
                          <Ionicons name="close-circle" size={18} color={colors.error} />
                        ) : null}
                      </View>
                    );
                  })}
                </View>

                {q.explanation ? (
                  <View style={styles.explanationBox}>
                    <Ionicons name="bulb-outline" size={17} color={colors.primary} style={{ marginTop: 2 }} />
                    <View style={{ flex: 1 }}>
                      <Text style={styles.explanationTitle}>Explanation</Text>
                      <Text style={styles.explanationText}>{q.explanation}</Text>
                    </View>
                  </View>
                ) : null}
              </SurfaceCard>
            </FadeInView>
          );
        })}
      </PageShell>
    );
  }

  if (!quiz) {
    return (
      <PageShell maxWidth={680}>
        <SurfaceCard style={{ alignItems: 'center', padding: spacing.xxxl }}>
          <Ionicons name="alert-circle-outline" size={40} color={colors.error} />
          <Text style={[styles.resultsTitle, { marginTop: spacing.md }]}>No quiz available</Text>
          <AppButton title="Go Back" onPress={restartQuiz} style={{ marginTop: spacing.lg }} />
        </SurfaceCard>
      </PageShell>
    );
  }

  const currentQuestion = quiz.questions[currentQuestionIndex];
  const progressPct = ((currentQuestionIndex + 1) / quiz.questions.length) * 100;
  const isLast = currentQuestionIndex === quiz.questions.length - 1;
  const answeredCurrent = selectedAnswers[currentQuestionIndex] !== undefined;

  return (
    <PageShell maxWidth={860}>
      <ConfirmModal
        visible={showConfirmSubmit}
        title="Submit Quiz?"
        message={`You have answered ${Object.keys(selectedAnswers).length} of ${quiz.questions.length} questions. Ready to see your score and explanations?`}
        confirmLabel="Submit Quiz"
        onConfirm={submitQuiz}
        onCancel={() => setShowConfirmSubmit(false)}
      />

      {/* Top Meta Bar */}
      <View style={styles.quizTopBar}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm, flexWrap: 'wrap' }}>
          <Badge label={quiz.subject} variant="primary" />
          <Badge
            label={quiz.level.charAt(0).toUpperCase() + quiz.level.slice(1)}
            variant={quiz.level === 'easy' ? 'success' : quiz.level === 'hard' ? 'error' : 'warning'}
          />
        </View>
        <Text style={styles.counterText}>
          Question {currentQuestionIndex + 1} of {quiz.questions.length}
        </Text>
      </View>

      <AnimatedProgressBar progress={progressPct} height={10} style={{ marginBottom: spacing.xl }} />

      {submitError ? (
        <View style={styles.errorBanner}>
          <Ionicons name="information-circle" size={18} color={colors.warning} />
          <Text style={styles.errorBannerText}>{submitError}</Text>
        </View>
      ) : null}

      <FadeInView key={currentQuestion.id}>
        <SurfaceCard padding={isDesktop ? spacing.xxxl : spacing.xl}>
          <Text style={styles.questionText}>{currentQuestion.question}</Text>

          <View style={{ gap: spacing.md, marginTop: spacing.xl }}>
            {currentQuestion.options.map((option: string, index: number) => {
              const selected = selectedAnswers[currentQuestionIndex] === index;
              return (
                <Pressable
                  key={index}
                  onPress={() => handleAnswer(index)}
                  style={(state) => [
                    styles.optionCard,
                    selected && styles.optionCardSelected,
                    (state as { hovered?: boolean }).hovered && !selected && Platform.OS === 'web' && styles.optionCardHover,
                  ]}
                >
                  <View style={[styles.optLetter, selected && { backgroundColor: colors.primary }]}>
                    <Text style={[styles.optLetterText, selected && { color: colors.white }]}>
                      {OPTION_LETTERS[index] || index + 1}
                    </Text>
                  </View>
                  <Text style={[styles.optionText, selected && styles.optionTextSelected]}>
                    {option}
                  </Text>
                  {selected ? (
                    <Ionicons name="checkmark-circle" size={20} color={colors.primary} />
                  ) : null}
                </Pressable>
              );
            })}
          </View>
        </SurfaceCard>
      </FadeInView>

      <View style={styles.navButtons}>
        <AppButton
          title="Previous"
          variant="outline"
          icon="arrow-back"
          disabled={currentQuestionIndex === 0}
          onPress={prevQuestion}
        />
        <AppButton
          title={isLast ? 'Submit Quiz' : 'Next Question'}
          iconRight={isLast ? 'checkmark-done' : 'arrow-forward'}
          loading={submitting}
          disabled={!answeredCurrent}
          onPress={nextQuestion}
        />
      </View>

      <TouchableOpacity style={styles.cancelLink} onPress={restartQuiz}>
        <Text style={styles.cancelLinkText}>Quit and choose another topic</Text>
      </TouchableOpacity>
    </PageShell>
  );
};

const styles = StyleSheet.create({
  bannerInnerRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  bannerTitle: {
    fontSize: 28,
    fontWeight: '800',
    color: colors.white,
    marginTop: spacing.md,
    letterSpacing: -0.4,
    fontFamily: typography.display.fontFamily,
  },
  bannerSub: {
    fontSize: 15,
    lineHeight: 22,
    color: 'rgba(255,255,255,0.86)',
    marginTop: 6,
    maxWidth: 560,
    fontFamily: typography.body.fontFamily,
  },
  setupTitle: {
    ...typography.h2,
    color: colors.text,
    textAlign: 'center',
  },
  setupSub: {
    ...typography.body,
    color: colors.textSecondary,
    textAlign: 'center',
    marginTop: 4,
  },
  sectionLabel: {
    ...typography.h3,
    color: colors.text,
    marginBottom: spacing.md,
  },
  subjectGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.md,
  },
  subjectCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    backgroundColor: colors.surface,
    borderWidth: 1.5,
    borderColor: colors.border,
    borderRadius: radii.lg,
    padding: spacing.lg,
  },
  subjectCardDesktop: {
    flexBasis: '31.5%',
    flexGrow: 1,
    minWidth: 230,
  },
  subjectCardTablet: {
    flexBasis: '47%',
    flexGrow: 1,
    minWidth: 200,
  },
  subjectCardMobile: {
    width: '100%',
  },
  subjectCardActive: {
    borderColor: colors.primary,
    backgroundColor: colors.primaryLight,
  },
  subjectCardHover: {
    borderColor: colors.primarySoft,
    backgroundColor: '#FAFBFF',
  },
  subjectIcon: {
    width: 42,
    height: 42,
    borderRadius: radii.md,
    justifyContent: 'center',
    alignItems: 'center',
  },
  subjectName: {
    ...typography.bodySemibold,
    color: colors.text,
  },
  subjectDesc: {
    ...typography.micro,
    color: colors.textSecondary,
    marginTop: 2,
    fontWeight: '400',
  },
  levelRow: {
    flexDirection: 'row',
    gap: spacing.md,
  },
  levelCard: {
    flex: 1,
    backgroundColor: colors.surface,
    borderWidth: 1.5,
    borderColor: colors.border,
    borderRadius: radii.lg,
    padding: spacing.lg,
  },
  levelCardActive: {
    borderColor: colors.primary,
    backgroundColor: colors.primaryLight,
  },
  levelTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.sm,
  },
  levelDesc: {
    ...typography.caption,
    color: colors.textSecondary,
  },
  startBar: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.lg,
  },
  startSummaryTitle: {
    ...typography.h3,
    color: colors.text,
  },
  startSummarySub: {
    ...typography.caption,
    color: colors.textSecondary,
    marginTop: 2,
  },
  quizTopBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: spacing.sm,
    marginBottom: spacing.md,
  },
  counterText: {
    ...typography.caption,
    color: colors.textSecondary,
    fontWeight: '700',
  },
  questionText: {
    fontSize: 21,
    lineHeight: 30,
    fontWeight: '700',
    color: colors.text,
    fontFamily: typography.h2.fontFamily,
  },
  optionCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    backgroundColor: colors.surface,
    borderWidth: 1.5,
    borderColor: colors.border,
    borderRadius: radii.md,
    padding: spacing.lg,
  },
  optionCardSelected: {
    borderColor: colors.primary,
    backgroundColor: colors.primaryLight,
  },
  optionCardHover: {
    borderColor: colors.primarySoft,
    backgroundColor: colors.background,
  },
  optLetter: {
    width: 32,
    height: 32,
    borderRadius: radii.sm,
    backgroundColor: colors.surfaceMuted,
    justifyContent: 'center',
    alignItems: 'center',
  },
  optLetterText: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.textSecondary,
  },
  optionText: {
    flex: 1,
    ...typography.bodyMedium,
    color: colors.text,
  },
  optionTextSelected: {
    color: colors.primaryDark,
    fontWeight: '600',
  },
  navButtons: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: spacing.xl,
    gap: spacing.md,
  },
  cancelLink: {
    alignSelf: 'center',
    marginTop: spacing.xl,
    padding: spacing.sm,
  },
  cancelLinkText: {
    ...typography.caption,
    color: colors.textMuted,
  },
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    backgroundColor: colors.warningLight,
    borderRadius: radii.md,
    padding: spacing.md,
    marginBottom: spacing.lg,
  },
  errorBannerText: {
    flex: 1,
    fontSize: 13,
    color: '#92400E',
    fontWeight: '500',
  },
  resultsHero: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: spacing.xxl,
    padding: spacing.xxl,
  },
  resultsHeroText: {
    flex: 1,
    minWidth: 220,
  },
  resultsTitle: {
    ...typography.h1,
    color: colors.text,
    marginTop: spacing.sm,
  },
  resultsSub: {
    ...typography.body,
    color: colors.textSecondary,
    marginTop: 6,
  },
  reviewHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.sm,
  },
  reviewNum: {
    ...typography.caption,
    color: colors.textMuted,
  },
  reviewQuestion: {
    ...typography.h3,
    color: colors.text,
    lineHeight: 24,
  },
  reviewOption: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    padding: spacing.md,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.background,
  },
  reviewOptionCorrect: {
    borderColor: '#86EFAC',
    backgroundColor: colors.successLight,
  },
  reviewOptionWrong: {
    borderColor: '#FCA5A5',
    backgroundColor: colors.errorLight,
  },
  reviewOptionText: {
    flex: 1,
    ...typography.body,
    fontSize: 14,
    color: colors.text,
  },
  explanationBox: {
    flexDirection: 'row',
    gap: spacing.sm,
    backgroundColor: colors.primaryLight,
    borderRadius: radii.md,
    padding: spacing.md,
    marginTop: spacing.md,
  },
  explanationTitle: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.primary,
    marginBottom: 2,
  },
  explanationText: {
    fontSize: 13,
    lineHeight: 19,
    color: colors.text,
  },
});

export default QuizScreen;
