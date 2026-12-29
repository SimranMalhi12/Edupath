import React, { useState } from 'react';
import { Platform, Pressable, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import PageShell from '../components/PageShell';
import {
  Badge,
  FadeInView,
  GradientBanner,
  SectionHeader,
  SurfaceCard,
} from '../components/ui';
import { colors, radii, spacing, typography } from '../theme';
import { useResponsive } from '../utils/responsive';

const hrQuestions = [
  {
    id: 1,
    question: 'Tell me about yourself.',
    answer:
      "This is your elevator pitch. Keep it concise (2–3 minutes), focus on your professional background, key achievements, and why you're interested in this role. Structure: Present situation → Past experiences → Future goals.",
    tips: 'Practice beforehand, tailor it to the job, and avoid overly personal details.',
  },
  {
    id: 2,
    question: 'Why do you want to work here?',
    answer:
      'Research the company thoroughly. Mention specific things you admire about the culture, products, mission, or recent achievements, and connect them directly to your career goals.',
    tips: "Show genuine interest and avoid generic answers like 'it's a good company'.",
  },
  {
    id: 3,
    question: 'What are your strengths and weaknesses?',
    answer:
      "For strengths, pick 2–3 relevant traits backed by concrete examples. For weaknesses, share a real area you're actively improving and demonstrate self-awareness.",
    tips: "Skip cliché answers like 'I'm a perfectionist'. Be authentic and growth-focused.",
  },
  {
    id: 4,
    question: 'Where do you see yourself in 5 years?',
    answer:
      'Show ambition while staying realistic. Align your goals with growth paths in the company, highlighting skills you want to master and impact you want to deliver.',
    tips: "Keep focus on contribution and growth rather than replacing your interviewer.",
  },
];

const technicalQuestions = [
  {
    id: 1,
    question: 'Explain the difference between var, let, and const in JavaScript.',
    answer:
      'var is function-scoped, redeclarable, and hoisted with undefined. let is block-scoped and reassignable. const is block-scoped and cannot be reassigned. Prefer const by default, let when reassigning.',
    tips: 'Mention the Temporal Dead Zone (TDZ) for let and const.',
  },
  {
    id: 2,
    question: 'What is the difference between == and === in JavaScript?',
    answer:
      '== performs type coercion before comparing values. === checks both value and type strictly without coercion. Prefer === for predictable logic.',
    tips: "Give a crisp example: '5' == 5 is true, while '5' === 5 is false.",
  },
  {
    id: 3,
    question: 'Explain React hooks and their benefits.',
    answer:
      'Hooks enable state and lifecycle behavior inside functional components. They simplify logic sharing, improve readability, and make components easier to test (e.g., useState, useEffect, useContext).',
    tips: 'Briefly mention the Rules of Hooks.',
  },
  {
    id: 4,
    question: 'What is the difference between SQL and NoSQL databases?',
    answer:
      'SQL databases use structured schemas, ACID transactions, and relational joins. NoSQL databases offer flexible schemas and horizontal scalability for unstructured or fast-changing data.',
    tips: 'Compare concrete examples like PostgreSQL vs MongoDB.',
  },
];

const codingChallenges = [
  {
    id: 1,
    title: 'Two Sum Problem',
    difficulty: 'Easy' as const,
    description:
      'Given an array of integers and a target sum, return indices of two numbers that add up to the target.',
    approach: 'Use a hash map to store complements. Time: O(n), Space: O(n).',
  },
  {
    id: 2,
    title: 'Reverse a String',
    difficulty: 'Easy' as const,
    description: 'Write a function to reverse a string without using built-in reverse methods.',
    approach: 'Use two pointers swapping characters from both ends inward. Time: O(n).',
  },
  {
    id: 3,
    title: 'Find Maximum Subarray',
    difficulty: 'Medium' as const,
    description: "Find the contiguous subarray with the largest sum (Kadane's Algorithm).",
    approach: 'Track current subarray sum and global maximum in a single pass.',
  },
  {
    id: 4,
    title: 'Binary Tree Traversal',
    difficulty: 'Medium' as const,
    description: 'Implement inorder, preorder, and postorder traversal of a binary tree.',
    approach: 'Use recursion or an explicit stack for iterative traversal.',
  },
];

const resumeTips = [
  'Keep it to 1–2 pages maximum',
  'Start bullets with strong action verbs (Built, Developed, Implemented)',
  'Quantify achievements with concrete metrics and impact',
  'Tailor keywords to each job description',
  'Proofread carefully for grammar and formatting consistency',
  'Include clickable links to GitHub, LinkedIn, and live portfolio',
];

const InterviewsScreen = ({ navigation }: any) => {
  const [selectedTab, setSelectedTab] = useState<'hr' | 'technical' | 'coding'>('hr');
  const [expandedId, setExpandedId] = useState<number | null>(1);
  const [checkedTips, setCheckedTips] = useState<number[]>([]);
  const { isDesktop } = useResponsive();

  const currentQuestions = selectedTab === 'hr' ? hrQuestions : technicalQuestions;

  const toggleTip = (index: number) => {
    setCheckedTips((prev) =>
      prev.includes(index) ? prev.filter((i) => i !== index) : [...prev, index]
    );
  };

  return (
    <PageShell>
      {/* Prominent AI Mock Interview CTA Banner */}
      <FadeInView>
        <GradientBanner
          id="interviewHero"
          startColor="#0E7490"
          midColor={colors.primary}
          endColor={colors.secondary}
          style={{ marginBottom: spacing.xxl }}
        >
          <View style={[styles.heroRow, !isDesktop && { flexDirection: 'column', alignItems: 'flex-start' }]}>
            <View style={{ flex: 1 }}>
              <Badge label="Voice + AI Powered" variant="cyan" icon="mic" />
              <Text style={styles.heroTitle}>AI Mock Interview Studio</Text>
              <Text style={styles.heroSub}>
                Practice realistic HR, Technical, and Coding interviews with live voice transcription and instant structured feedback.
              </Text>
            </View>
            <TouchableOpacity
              style={styles.heroBtn}
              onPress={() => navigation.navigate('MockInterview')}
            >
              <Ionicons name="mic" size={18} color={colors.primary} />
              <Text style={styles.heroBtnText}>Start Mock Interview</Text>
              <Ionicons name="arrow-forward" size={16} color={colors.primary} />
            </TouchableOpacity>
          </View>
        </GradientBanner>
      </FadeInView>

      {/* Segmented Tabs */}
      <FadeInView delay={60}>
        <View style={styles.tabBar}>
          {[
            { key: 'hr' as const, label: 'HR Questions', icon: 'people-outline' as const },
            { key: 'technical' as const, label: 'Technical', icon: 'code-slash-outline' as const },
            { key: 'coding' as const, label: 'Coding', icon: 'terminal-outline' as const },
          ].map((tab) => {
            const active = selectedTab === tab.key;
            return (
              <Pressable
                key={tab.key}
                onPress={() => {
                  setSelectedTab(tab.key);
                  setExpandedId(1);
                }}
                style={[styles.tabBtn, active && styles.tabBtnActive]}
              >
                <Ionicons
                  name={tab.icon}
                  size={16}
                  color={active ? colors.white : colors.textSecondary}
                />
                <Text style={[styles.tabText, active && styles.tabTextActive]}>
                  {tab.label}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </FadeInView>

      {/* Main Split */}
      <FadeInView delay={100} style={{ marginTop: spacing.xl }}>
        <View style={[styles.mainSplit, !isDesktop && { flexDirection: 'column' }]}>
          {/* Question Bank / Coding Challenges */}
          <View style={{ flex: 1.6 }}>
            <SectionHeader
              title={
                selectedTab === 'hr'
                  ? 'HR Interview Questions'
                  : selectedTab === 'technical'
                  ? 'Technical Questions'
                  : 'Coding Challenges'
              }
              subtitle={
                selectedTab === 'coding'
                  ? 'Review classic algorithmic problems and optimal approaches'
                  : 'Tap any card to expand the sample answer and interview tips'
              }
            />

            {selectedTab !== 'coding' ? (
              <View style={{ gap: spacing.md }}>
                {currentQuestions.map((item) => {
                  const isOpen = expandedId === item.id;
                  return (
                    <SurfaceCard key={item.id} padding={0}>
                      <Pressable
                        onPress={() => setExpandedId(isOpen ? null : item.id)}
                        style={(state) => [
                          styles.qHeader,
                          (state as { hovered?: boolean }).hovered && Platform.OS === 'web' && { backgroundColor: colors.background },
                        ]}
                      >
                        <View style={styles.qIndex}>
                          <Text style={styles.qIndexText}>{item.id}</Text>
                        </View>
                        <Text style={styles.qTitle}>{item.question}</Text>
                        <Ionicons
                          name={isOpen ? 'chevron-up' : 'chevron-down'}
                          size={20}
                          color={colors.textSecondary}
                        />
                      </Pressable>

                      {isOpen ? (
                        <View style={styles.qBody}>
                          <Text style={styles.answerLabel}>Sample Answer</Text>
                          <Text style={styles.answerText}>{item.answer}</Text>

                          <View style={styles.tipBox}>
                            <Ionicons name="bulb-outline" size={16} color={colors.primary} style={{ marginTop: 2 }} />
                            <View style={{ flex: 1 }}>
                              <Text style={styles.tipBoxLabel}>Pro Tip</Text>
                              <Text style={styles.tipBoxText}>{item.tips}</Text>
                            </View>
                          </View>
                        </View>
                      ) : null}
                    </SurfaceCard>
                  );
                })}
              </View>
            ) : (
              <View style={styles.challengeGrid}>
                {codingChallenges.map((c) => (
                  <SurfaceCard
                    key={c.id}
                    hoverable
                    style={isDesktop ? styles.challengeHalf : { width: '100%' }}
                  >
                    <View style={styles.challengeTop}>
                      <Text style={styles.challengeTitle}>{c.title}</Text>
                      <Badge
                        label={c.difficulty}
                        variant={c.difficulty === 'Easy' ? 'success' : 'warning'}
                      />
                    </View>
                    <Text style={styles.challengeDesc}>{c.description}</Text>
                    <View style={styles.approachBox}>
                      <Ionicons name="git-network-outline" size={15} color={colors.primary} />
                      <Text style={styles.approachText}>{c.approach}</Text>
                    </View>
                  </SurfaceCard>
                ))}
              </View>
            )}
          </View>

          {/* Resume Checklist Sidebar */}
          <SurfaceCard style={{ flex: 1 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: spacing.md }}>
              <Text style={styles.sideTitle}>Resume Checklist</Text>
              <Badge label={`${checkedTips.length}/${resumeTips.length}`} variant="primary" />
            </View>
            <Text style={styles.sideSub}>Tap items to track your preparation progress.</Text>
            <View style={{ marginTop: spacing.md, gap: spacing.sm }}>
              {resumeTips.map((tip, idx) => {
                const done = checkedTips.includes(idx);
                return (
                  <Pressable
                    key={idx}
                    onPress={() => toggleTip(idx)}
                    style={[styles.checkRow, done && styles.checkRowDone]}
                  >
                    <View style={[styles.checkBox, done && styles.checkBoxDone]}>
                      {done ? <Ionicons name="checkmark" size={13} color={colors.white} /> : null}
                    </View>
                    <Text style={[styles.checkText, done && styles.checkTextDone]}>
                      {tip}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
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
  heroTitle: {
    fontSize: 28,
    fontWeight: '800',
    color: colors.white,
    marginTop: spacing.md,
    letterSpacing: -0.4,
    fontFamily: typography.display.fontFamily,
  },
  heroSub: {
    fontSize: 15,
    lineHeight: 22,
    color: 'rgba(255,255,255,0.88)',
    marginTop: 6,
    maxWidth: 540,
    fontFamily: typography.body.fontFamily,
  },
  heroBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    backgroundColor: colors.white,
    paddingVertical: 14,
    paddingHorizontal: 22,
    borderRadius: radii.md,
  },
  heroBtnText: {
    color: colors.primary,
    fontSize: 15,
    fontWeight: '700',
    fontFamily: typography.bodySemibold.fontFamily,
  },
  tabBar: {
    flexDirection: 'row',
    backgroundColor: colors.surface,
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 5,
    gap: 6,
    alignSelf: 'flex-start',
    flexWrap: 'wrap',
  },
  tabBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: radii.md,
  },
  tabBtnActive: {
    backgroundColor: colors.primary,
  },
  tabText: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.textSecondary,
    fontFamily: typography.caption.fontFamily,
  },
  tabTextActive: {
    color: colors.white,
  },
  mainSplit: {
    flexDirection: 'row',
    gap: spacing.xl,
    alignItems: 'flex-start',
  },
  qHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    padding: spacing.lg,
    borderRadius: radii.lg,
  },
  qIndex: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: colors.primaryLight,
    justifyContent: 'center',
    alignItems: 'center',
  },
  qIndexText: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.primary,
  },
  qTitle: {
    flex: 1,
    ...typography.bodySemibold,
    color: colors.text,
  },
  qBody: {
    borderTopWidth: 1,
    borderTopColor: colors.borderLight,
    padding: spacing.lg,
    backgroundColor: '#FAFBFF',
    borderBottomLeftRadius: radii.lg,
    borderBottomRightRadius: radii.lg,
  },
  answerLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.primary,
    textTransform: 'uppercase',
    letterSpacing: 0.4,
    marginBottom: 6,
  },
  answerText: {
    ...typography.body,
    color: colors.text,
    fontSize: 14,
    lineHeight: 22,
  },
  tipBox: {
    flexDirection: 'row',
    gap: spacing.sm,
    backgroundColor: colors.primaryLight,
    borderRadius: radii.md,
    padding: spacing.md,
    marginTop: spacing.md,
  },
  tipBoxLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.primary,
    marginBottom: 2,
  },
  tipBoxText: {
    fontSize: 13,
    color: colors.text,
    lineHeight: 19,
  },
  challengeGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.md,
  },
  challengeHalf: {
    flexBasis: '47%',
    flexGrow: 1,
    minWidth: 240,
  },
  challengeTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: spacing.sm,
    marginBottom: spacing.sm,
  },
  challengeTitle: {
    ...typography.h3,
    color: colors.text,
    flex: 1,
  },
  challengeDesc: {
    ...typography.body,
    fontSize: 14,
    color: colors.textSecondary,
    lineHeight: 21,
  },
  approachBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.sm,
    backgroundColor: colors.primaryLight,
    padding: spacing.md,
    borderRadius: radii.md,
    marginTop: spacing.md,
  },
  approachText: {
    flex: 1,
    fontSize: 13,
    color: colors.primaryDark,
    fontWeight: '500',
    lineHeight: 18,
  },
  sideTitle: {
    ...typography.h3,
    color: colors.text,
  },
  sideSub: {
    ...typography.caption,
    color: colors.textSecondary,
  },
  checkRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.md,
    padding: spacing.md,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.borderLight,
    backgroundColor: colors.background,
  },
  checkRowDone: {
    borderColor: '#BBF7D0',
    backgroundColor: colors.successLight,
  },
  checkBox: {
    width: 20,
    height: 20,
    borderRadius: 6,
    borderWidth: 2,
    borderColor: colors.border,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 1,
  },
  checkBoxDone: {
    backgroundColor: colors.success,
    borderColor: colors.success,
  },
  checkText: {
    flex: 1,
    fontSize: 13,
    lineHeight: 19,
    color: colors.text,
  },
  checkTextDone: {
    textDecorationLine: 'line-through',
    color: '#15803D',
  },
});

export default InterviewsScreen;
