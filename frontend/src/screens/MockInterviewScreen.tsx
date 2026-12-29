import React, { useState, useRef, useContext, useEffect } from 'react';
import {
  ActivityIndicator,
  Alert,
  Animated,
  Platform,
  Pressable,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Audio } from 'expo-av';
import * as Speech from 'expo-speech';
import { AuthContext } from '../context/AuthContext';
import api from '../api/apiService';
import {
  AppButton,
  Badge,
  CircularProgress,
  ConfirmModal,
  FadeInView,
  GradientBanner,
  SurfaceCard,
} from '../components/ui';
import { colors, radii, shadows, spacing, typography } from '../theme';
import { useResponsive } from '../utils/responsive';

const INTERVIEW_TYPES: {
  key: 'hr' | 'technical' | 'coding';
  title: string;
  desc: string;
  icon: keyof typeof Ionicons.glyphMap;
  tint: string;
  bg: string;
}[] = [
  {
    key: 'hr',
    title: 'HR & Behavioral',
    desc: 'Culture fit, leadership stories, communication & motivation.',
    icon: 'people-outline',
    tint: colors.accent,
    bg: colors.accentLight,
  },
  {
    key: 'technical',
    title: 'Technical Round',
    desc: 'Core CS, JavaScript, React, APIs & system design concepts.',
    icon: 'hardware-chip-outline',
    tint: colors.primary,
    bg: colors.primaryLight,
  },
  {
    key: 'coding',
    title: 'Coding Challenge',
    desc: 'Solve algorithmic prompts in the integrated code editor.',
    icon: 'code-slash-outline',
    tint: colors.secondary,
    bg: colors.secondaryLight,
  },
];

const formatTimer = (totalSeconds: number) => {
  const mins = Math.floor(totalSeconds / 60);
  const secs = totalSeconds % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
};

const MockInterviewScreen = ({ navigation }: any) => {
  const { userToken } = useContext(AuthContext);
  const { isDesktop } = useResponsive();
  const [interviewStarted, setInterviewStarted] = useState(false);
  const [interviewType, setInterviewType] = useState<'hr' | 'technical' | 'coding'>('technical');
  const [isLoading, setIsLoading] = useState(false);
  const [conversation, setConversation] = useState<{ role: 'user' | 'ai'; content: string }[]>([]);
  const [currentAnswer, setCurrentAnswer] = useState('');
  const [currentCodingChallenge, setCurrentCodingChallenge] = useState<any>(null);
  const [userCode, setUserCode] = useState('');
  const [selectedLanguage, setSelectedLanguage] = useState('javascript');
  const [stdin, setStdin] = useState('');
  const [runResult, setRunResult] = useState<any>(null);
  const [finalReport, setFinalReport] = useState<any>(null);
  const [recording, setRecording] = useState<Audio.Recording | null>(null);
  const [isRecording, setIsRecording] = useState(false);
  const [voiceError, setVoiceError] = useState('');
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [showEndConfirm, setShowEndConfirm] = useState(false);
  const scrollViewRef = useRef<ScrollView>(null);
  const pulseAnim = useRef(new Animated.Value(1)).current;

  // Live session timer
  useEffect(() => {
    if (!interviewStarted) return;
    const id = setInterval(() => setElapsedSeconds((s) => s + 1), 1000);
    return () => clearInterval(id);
  }, [interviewStarted]);

  // Pulsing recording indicator
  useEffect(() => {
    if (!isRecording) {
      pulseAnim.setValue(1);
      return;
    }
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, { toValue: 1.35, duration: 550, useNativeDriver: Platform.OS !== 'web' }),
        Animated.timing(pulseAnim, { toValue: 1, duration: 550, useNativeDriver: Platform.OS !== 'web' }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [isRecording]);

  const handleApiCall = async (history: any[], isFinished = false, type = interviewType) => {
    setIsLoading(true);
    try {
      const res = await api.post(
        '/interviews/mock-interview/chat',
        { history, isFinished, interviewType: type },
        { headers: { Authorization: `Bearer ${userToken}` } }
      );

      if (isFinished) {
        setFinalReport(res.data.finalFeedback);
        setInterviewStarted(false);
      } else if (res.data.type === 'coding') {
        setCurrentCodingChallenge(res.data);
        setUserCode('');
        setStdin(res.data.testCases?.[0]?.input || '');
        setRunResult(null);
      } else {
        const feedback = res.data.feedback || '';
        const nextQuestion = res.data.nextQuestion || '';
        const aiContent = feedback && nextQuestion ? `${feedback}\n\n${nextQuestion}` : feedback || nextQuestion;
        setConversation((prev) => [...prev, { role: 'ai' as const, content: aiContent }]);
        if (aiContent) {
          Speech.speak(aiContent, { language: 'en-US' });
        }
      }
    } catch (error) {
      const msg = 'Failed to communicate with the AI. Please check your connection or try again.';
      setVoiceError(msg);
      if (Platform.OS !== 'web') Alert.alert('Error', msg);
      console.error('API call error:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const startInterview = async () => {
    setConversation([]);
    setFinalReport(null);
    setVoiceError('');
    setElapsedSeconds(0);
    setInterviewStarted(true);
    await handleApiCall([], false, interviewType);
  };

  const startRecording = async () => {
    setVoiceError('');
    try {
      const { status } = await Audio.requestPermissionsAsync();
      if (status !== 'granted') {
        const msg = 'Microphone access is required for voice input.';
        setVoiceError(msg);
        if (Platform.OS !== 'web') Alert.alert('Permission Denied', msg);
        return;
      }

      await Audio.setAudioModeAsync({
        allowsRecordingIOS: true,
        playsInSilentModeIOS: true,
      });

      const { recording: rec } = await Audio.Recording.createAsync(
        Audio.RecordingOptionsPresets.HIGH_QUALITY
      );
      setRecording(rec);
      setIsRecording(true);
    } catch (err) {
      console.error('Failed to start recording', err);
      const msg = 'Could not start microphone recording. Check browser microphone permissions.';
      setVoiceError(msg);
      if (Platform.OS !== 'web') Alert.alert('Recording Error', msg);
    }
  };

  const stopRecording = async () => {
    if (!recording) return;

    setIsRecording(false);
    setIsLoading(true);
    setVoiceError('');
    try {
      await recording.stopAndUnloadAsync();
      const uri = recording.getURI();
      setRecording(null);

      if (!uri) {
        throw new Error('No audio recording captured.');
      }

      const formData = new FormData();
      if (Platform.OS === 'web') {
        const audioResponse = await fetch(uri);
        const audioBlob = await audioResponse.blob();
        const ext = audioBlob.type.includes('mp4')
          ? 'm4a'
          : audioBlob.type.includes('ogg')
          ? 'ogg'
          : audioBlob.type.includes('wav')
          ? 'wav'
          : 'webm';
        (formData as any).append('audio', audioBlob, `recording.${ext}`);
      } else {
        formData.append('audio', {
          uri,
          name: 'recording.m4a',
          type: 'audio/m4a',
        } as any);
      }

      const transcribeRes = await api.post('/interviews/transcribe', formData);
      const transcribedText = (transcribeRes.data?.text || '').trim();
      if (!transcribedText) {
        const msg = 'No speech detected. Please speak clearly and try again.';
        setVoiceError(msg);
        if (Platform.OS !== 'web') Alert.alert('No Speech Detected', msg);
        setIsLoading(false);
        return;
      }

      const newUserMessage = { role: 'user' as const, content: transcribedText };
      const newConversation = [...conversation, newUserMessage];
      setConversation(newConversation);
      await handleApiCall(newConversation);
    } catch (err: any) {
      console.error('Transcription error:', err);
      const msg =
        err?.response?.data?.message ||
        err?.message ||
        'Failed to transcribe your voice recording.';
      setVoiceError(msg);
      if (Platform.OS !== 'web') Alert.alert('Error', msg);
      setRecording(null);
      setIsLoading(false);
    }
  };

  const handleSendAnswer = async () => {
    if (!currentAnswer.trim()) return;
    setVoiceError('');
    const newUserMessage = { role: 'user' as const, content: currentAnswer.trim() };
    const newConversation = [...conversation, newUserMessage];
    setConversation(newConversation);
    setCurrentAnswer('');
    await handleApiCall(newConversation);
  };

  const endInterview = async () => {
    setShowEndConfirm(false);
    await handleApiCall(conversation, true);
  };

  const handleRunCode = async () => {
    if (!userCode.trim()) {
      setVoiceError('Please write some code before running.');
      return;
    }
    setVoiceError('');
    setIsLoading(true);
    setRunResult(null);
    try {
      const res = await api.post('/code/run', {
        code: userCode,
        language: selectedLanguage,
        input: stdin,
      });
      setRunResult(res.data);
    } catch (error: any) {
      console.error('Run code error:', error);
      const msg = error?.response?.data?.message || 'Failed to run code. Check JUDGE0_API_KEY configuration.';
      setVoiceError(msg);
      if (Platform.OS !== 'web') Alert.alert('Error', msg);
    } finally {
      setIsLoading(false);
    }
  };

  const renderConversationView = () => (
    <View style={{ flex: 1, minHeight: 0 }}>
      <SurfaceCard padding={0} style={{ flex: 1, minHeight: 0, overflow: 'hidden' }}>
        <ScrollView
          style={{ flex: 1, minHeight: 0 }}
          contentContainerStyle={styles.chatScroll}
          ref={scrollViewRef}
          onContentSizeChange={() => scrollViewRef.current?.scrollToEnd({ animated: true })}
        >
          {conversation.map((msg, index) => {
            const isAI = msg.role === 'ai';
            return (
              <FadeInView key={index} style={[styles.msgRow, !isAI && styles.msgRowUser]}>
                {isAI ? (
                  <View style={styles.aiAvatar}>
                    <Ionicons name="sparkles" size={16} color={colors.white} />
                  </View>
                ) : null}
                <View style={[styles.bubble, isAI ? styles.aiBubble : styles.userBubble]}>
                  <Text style={[styles.bubbleRole, isAI ? { color: colors.primary } : { color: '#E0E7FF' }]}>
                    {isAI ? 'EduPath AI Interviewer' : 'Your Answer'}
                  </Text>
                  <Text style={[styles.bubbleText, !isAI && { color: colors.white }]}>
                    {msg.content}
                  </Text>
                </View>
              </FadeInView>
            );
          })}
          {isLoading ? (
            <View style={styles.thinkingRow}>
              <View style={styles.aiAvatar}>
                <Ionicons name="sparkles" size={16} color={colors.white} />
              </View>
              <View style={styles.thinkingBubble}>
                <ActivityIndicator size="small" color={colors.primary} />
                <Text style={styles.thinkingText}>
                  {isRecording ? 'Listening...' : 'Processing response...'}
                </Text>
              </View>
            </View>
          ) : null}
        </ScrollView>

        {voiceError ? (
          <View style={styles.errorBanner}>
            <Ionicons name="alert-circle" size={16} color={colors.error} />
            <Text style={styles.errorText}>{voiceError}</Text>
          </View>
        ) : null}

        {/* Voice + Text Input Bar */}
        <View style={styles.composer}>
          <View style={styles.voiceRow}>
            <TouchableOpacity
              onPress={isRecording ? stopRecording : startRecording}
              disabled={isLoading}
              style={[styles.recordBtn, isRecording && styles.recordBtnActive]}
            >
              {isRecording ? (
                <Animated.View
                  style={[styles.pulseDot, { transform: [{ scale: pulseAnim }] }]}
                />
              ) : (
                <Ionicons name="mic" size={18} color={colors.white} />
              )}
              <Text style={styles.recordBtnText}>
                {isRecording ? 'Stop & Transcribe' : 'Record Answer'}
              </Text>
            </TouchableOpacity>
          </View>

          <View style={styles.textInputRow}>
            <TextInput
              style={styles.textInput}
              placeholder="Or type your answer here..."
              placeholderTextColor={colors.textMuted}
              value={currentAnswer}
              onChangeText={setCurrentAnswer}
              multiline
            />
            <TouchableOpacity
              style={[styles.sendBtn, (!currentAnswer.trim() || isLoading) && { opacity: 0.45 }]}
              onPress={handleSendAnswer}
              disabled={!currentAnswer.trim() || isLoading}
            >
              <Ionicons name="send" size={18} color={colors.white} />
            </TouchableOpacity>
          </View>
        </View>
      </SurfaceCard>
    </View>
  );

  const renderCodingView = () => (
    <ScrollView
      style={[
        { flex: 1, minHeight: 0 },
        Platform.OS === 'web' ? ({ overflowY: 'auto', WebkitOverflowScrolling: 'touch' } as any) : null,
      ]}
      showsVerticalScrollIndicator={Platform.OS === 'web'}
      contentContainerStyle={{ paddingBottom: spacing.huge }}
    >
      {isLoading && !runResult ? (
        <ActivityIndicator size="large" color={colors.primary} style={{ marginVertical: spacing.lg }} />
      ) : null}

      {currentCodingChallenge ? (
        <SurfaceCard style={{ marginBottom: spacing.lg }}>
          <Badge label="Coding Challenge" variant="violet" icon="code-slash-outline" />
          <Text style={[styles.sectionTitle, { marginTop: spacing.sm }]}>
            {currentCodingChallenge.question}
          </Text>
        </SurfaceCard>
      ) : null}

      <View style={[styles.codingSplit, !isDesktop && { flexDirection: 'column' }]}>
        <SurfaceCard padding={0} style={{ flex: 1.5, minWidth: 0, overflow: 'hidden' }}>
          <View style={styles.editorHeader}>
            <Text style={styles.editorHeaderText}>Code Editor</Text>
            <View style={{ flexDirection: 'row', gap: 6 }}>
              {['javascript', 'python', 'java'].map((lang) => (
                <TouchableOpacity
                  key={lang}
                  onPress={() => setSelectedLanguage(lang)}
                  style={[styles.langChip, selectedLanguage === lang && styles.langChipActive]}
                >
                  <Text style={[styles.langChipText, selectedLanguage === lang && { color: colors.white }]}>
                    {lang}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>
          <TextInput
            style={styles.codeEditor}
            multiline
            value={userCode}
            onChangeText={setUserCode}
            placeholder="// Write your solution here..."
            placeholderTextColor="#64748B"
            autoCapitalize="none"
            autoCorrect={false}
          />
        </SurfaceCard>

        <View style={{ flex: 1, minWidth: 0, gap: spacing.lg }}>
          <SurfaceCard>
            <Text style={styles.ioTitle}>Input (stdin)</Text>
            <TextInput
              style={styles.stdinBox}
              multiline
              value={stdin}
              onChangeText={setStdin}
              placeholder="Enter test input..."
              placeholderTextColor={colors.textMuted}
            />
            <AppButton
              title="Run Code"
              icon="play"
              loading={isLoading}
              fullWidth
              onPress={handleRunCode}
              style={{ marginTop: spacing.md }}
            />
          </SurfaceCard>

          <SurfaceCard>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: spacing.sm }}>
              <Text style={styles.ioTitle}>Output</Text>
              {runResult?.status?.description ? (
                <Badge label={runResult.status.description} variant="cyan" />
              ) : null}
            </View>
            <ScrollView style={styles.outputConsole}>
              <Text style={styles.outputText}>
                {runResult
                  ? runResult.stdout || runResult.stderr || runResult.compile_output || 'No output.'
                  : 'Run your code to inspect output here.'}
              </Text>
            </ScrollView>
          </SurfaceCard>
        </View>
      </View>

      {voiceError ? (
        <View style={[styles.errorBanner, { marginTop: spacing.md }]}>
          <Ionicons name="alert-circle" size={16} color={colors.error} />
          <Text style={styles.errorText}>{voiceError}</Text>
        </View>
      ) : null}
    </ScrollView>
  );

  const renderFinalReport = () => {
    const scoreNum = Number(finalReport?.overallScore) || 0;
    const scorePct = Math.max(0, Math.min(100, scoreNum * 10));
    return (
      <ScrollView
        style={[
          { flex: 1, minHeight: 0 },
          Platform.OS === 'web' ? ({ overflowY: 'auto', WebkitOverflowScrolling: 'touch' } as any) : null,
        ]}
        showsVerticalScrollIndicator={Platform.OS === 'web'}
        contentContainerStyle={{ paddingBottom: spacing.huge }}
      >
        <FadeInView>
          <SurfaceCard style={styles.reportHero}>
            <CircularProgress
              size={128}
              strokeWidth={11}
              progress={scorePct}
              color={scoreNum >= 7 ? colors.success : scoreNum >= 5 ? colors.warning : colors.error}
              label={`${scoreNum}/10`}
              sublabel="Overall Score"
            />
            <View style={{ flex: 1, minWidth: 220 }}>
              <Badge label="Interview Complete" variant="success" icon="checkmark-circle" />
              <Text style={styles.reportTitle}>AI Feedback Report</Text>
              <Text style={styles.reportSub}>
                Review your strengths, weak spots, and actionable recommendations from this session.
              </Text>
            </View>
          </SurfaceCard>
        </FadeInView>

        <View style={[styles.reportGrid, !isDesktop && { flexDirection: 'column' }]}>
          <SurfaceCard style={{ flex: 1 }}>
            <Badge label="Strengths" variant="success" icon="thumbs-up-outline" />
            <Text style={styles.reportText}>{finalReport?.strengths || 'N/A'}</Text>
          </SurfaceCard>
          <SurfaceCard style={{ flex: 1 }}>
            <Badge label="Weaknesses" variant="warning" icon="alert-circle-outline" />
            <Text style={styles.reportText}>{finalReport?.weaknesses || 'N/A'}</Text>
          </SurfaceCard>
        </View>

        <SurfaceCard style={{ marginTop: spacing.lg }}>
          <Badge label="Areas for Improvement" variant="primary" icon="trending-up-outline" />
          <Text style={styles.reportText}>{finalReport?.areasForImprovement || 'N/A'}</Text>
        </SurfaceCard>

        <View style={{ flexDirection: 'row', gap: spacing.md, marginTop: spacing.xl, flexWrap: 'wrap' }}>
          <AppButton title="Start New Interview" icon="refresh" onPress={() => setFinalReport(null)} />
          <AppButton title="Back to Interviews" variant="outline" onPress={() => navigation.goBack()} />
        </View>
      </ScrollView>
    );
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <ConfirmModal
        visible={showEndConfirm}
        title="End Interview?"
        message="Are you ready to wrap up this session and generate your AI feedback report?"
        confirmLabel="End & Get Report"
        variant="danger"
        onConfirm={endInterview}
        onCancel={() => setShowEndConfirm(false)}
      />

      <View style={styles.wrapper}>
        {/* Top Studio Bar */}
        <View style={styles.header}>
          <TouchableOpacity style={styles.backBtn} onPress={() => navigation.goBack()}>
            <Ionicons name="arrow-back" size={20} color={colors.text} />
          </TouchableOpacity>
          <View style={{ flex: 1, marginLeft: spacing.md }}>
            <Text style={styles.headerTitle}>AI Mock Interview</Text>
            <Text style={styles.headerSub}>
              {interviewStarted
                ? `${interviewType.toUpperCase()} Round · Live`
                : 'Voice & Coding Practice Studio'}
            </Text>
          </View>
          {interviewStarted ? (
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm }}>
              <Badge label={formatTimer(elapsedSeconds)} variant="primary" icon="time-outline" />
              <AppButton
                title="End"
                variant="danger"
                size="sm"
                icon="stop-circle-outline"
                disabled={isLoading}
                onPress={() => setShowEndConfirm(true)}
              />
            </View>
          ) : null}
        </View>

        {/* Selection State */}
        {!interviewStarted && !finalReport ? (
          <ScrollView
            style={[
              { flex: 1, minHeight: 0 },
              Platform.OS === 'web' ? ({ overflowY: 'auto', WebkitOverflowScrolling: 'touch' } as any) : null,
            ]}
            showsVerticalScrollIndicator={Platform.OS === 'web'}
            contentContainerStyle={{ paddingBottom: 80 }}
          >
            <FadeInView>
              <GradientBanner id="mockSetupGrad" style={{ marginBottom: spacing.xxl }}>
                <Badge label="Groq AI + Whisper STT" variant="cyan" icon="mic" />
                <Text style={styles.heroTitle}>Choose Your Interview Format</Text>
                <Text style={styles.heroSub}>
                  Speak naturally using your microphone or type your answers. At the end, you'll receive a scored feedback report.
                </Text>
              </GradientBanner>
            </FadeInView>

            <View style={[styles.typeGrid, !isDesktop && { flexDirection: 'column' }]}>
              {INTERVIEW_TYPES.map((t) => {
                const active = interviewType === t.key;
                return (
                  <Pressable
                    key={t.key}
                    onPress={() => setInterviewType(t.key)}
                    style={(state) => [
                      styles.typeCard,
                      isDesktop ? styles.typeCardRow : styles.typeCardStacked,
                      active && styles.typeCardActive,
                      (state as { hovered?: boolean }).hovered && !active && Platform.OS === 'web' && { borderColor: colors.primarySoft },
                    ]}
                  >
                    <View style={[styles.typeIcon, { backgroundColor: active ? colors.primary : t.bg }]}>
                      <Ionicons name={t.icon} size={22} color={active ? colors.white : t.tint} />
                    </View>
                    <Text style={[styles.typeTitle, active && { color: colors.primary }]}>
                      {t.title}
                    </Text>
                    <Text style={styles.typeDesc}>{t.desc}</Text>
                  </Pressable>
                );
              })}
            </View>

            <View style={{ marginTop: spacing.xxl, alignItems: 'center' }}>
              <AppButton
                title="Start Interview Session"
                icon="play"
                size="lg"
                onPress={startInterview}
                style={{ minWidth: 260 }}
              />
            </View>
          </ScrollView>
        ) : null}

        {finalReport
          ? renderFinalReport()
          : interviewStarted
          ? interviewType === 'coding'
            ? renderCodingView()
            : renderConversationView()
          : null}
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    minHeight: 0,
    backgroundColor: colors.background,
    ...(Platform.OS === 'web'
      ? ({ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, overflow: 'hidden' } as any)
      : null),
  },
  wrapper: {
    flex: 1,
    minHeight: 0,
    width: '100%',
    maxWidth: 1080,
    alignSelf: 'center',
    paddingHorizontal: spacing.xl,
    paddingBottom: spacing.lg,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: spacing.lg,
  },
  backBtn: {
    width: 40,
    height: 40,
    borderRadius: radii.md,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerTitle: {
    ...typography.h2,
    color: colors.text,
  },
  headerSub: {
    ...typography.micro,
    color: colors.textSecondary,
    marginTop: 1,
  },
  heroTitle: {
    fontSize: 28,
    fontWeight: '800',
    color: colors.white,
    marginTop: spacing.md,
    fontFamily: typography.display.fontFamily,
  },
  heroSub: {
    fontSize: 15,
    lineHeight: 22,
    color: 'rgba(255,255,255,0.88)',
    marginTop: 6,
    maxWidth: 560,
  },
  typeGrid: {
    flexDirection: 'row',
    gap: spacing.lg,
  },
  typeCard: {
    backgroundColor: colors.surface,
    borderRadius: radii.lg,
    borderWidth: 1.5,
    borderColor: colors.border,
    padding: spacing.xl,
    ...shadows.xs,
  },
  typeCardRow: {
    flex: 1,
  },
  typeCardStacked: {
    width: '100%',
  },
  typeCardActive: {
    borderColor: colors.primary,
    backgroundColor: colors.primaryLight,
  },
  typeIcon: {
    width: 46,
    height: 46,
    borderRadius: radii.md,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: spacing.md,
  },
  typeTitle: {
    ...typography.h3,
    color: colors.text,
  },
  typeDesc: {
    ...typography.caption,
    color: colors.textSecondary,
    marginTop: 6,
    lineHeight: 19,
  },
  chatScroll: {
    padding: spacing.xl,
    gap: spacing.md,
  },
  msgRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.sm,
    maxWidth: '88%',
  },
  msgRowUser: {
    alignSelf: 'flex-end',
    flexDirection: 'row-reverse',
  },
  aiAvatar: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
  },
  bubble: {
    borderRadius: radii.lg,
    padding: spacing.lg,
    flexShrink: 1,
  },
  aiBubble: {
    backgroundColor: colors.surfaceMuted,
    borderTopLeftRadius: 4,
  },
  userBubble: {
    backgroundColor: colors.primary,
    borderTopRightRadius: 4,
  },
  bubbleRole: {
    fontSize: 11,
    fontWeight: '700',
    marginBottom: 4,
    letterSpacing: 0.2,
  },
  bubbleText: {
    ...typography.body,
    color: colors.text,
    lineHeight: 22,
  },
  thinkingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  thinkingBubble: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    backgroundColor: colors.primaryLight,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    borderRadius: radii.lg,
  },
  thinkingText: {
    ...typography.caption,
    color: colors.primary,
  },
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    backgroundColor: colors.errorLight,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
  },
  errorText: {
    flex: 1,
    fontSize: 13,
    color: '#B91C1C',
    fontWeight: '500',
  },
  composer: {
    borderTopWidth: 1,
    borderTopColor: colors.border,
    padding: spacing.md,
    backgroundColor: colors.surface,
    gap: spacing.sm,
  },
  voiceRow: {
    flexDirection: 'row',
  },
  recordBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    backgroundColor: colors.primary,
    paddingVertical: 12,
    borderRadius: radii.md,
    ...shadows.primaryGlow,
  },
  recordBtnActive: {
    backgroundColor: colors.error,
  },
  pulseDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: colors.white,
  },
  recordBtnText: {
    color: colors.white,
    fontWeight: '700',
    fontSize: 14,
  },
  textInputRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: spacing.sm,
  },
  textInput: {
    flex: 1,
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radii.md,
    paddingHorizontal: spacing.md,
    paddingVertical: 10,
    fontSize: 14,
    color: colors.text,
    maxHeight: 100,
  },
  sendBtn: {
    width: 42,
    height: 42,
    borderRadius: radii.md,
    backgroundColor: colors.secondary,
    justifyContent: 'center',
    alignItems: 'center',
  },
  sectionTitle: {
    ...typography.h3,
    color: colors.text,
    lineHeight: 24,
  },
  codingSplit: {
    flexDirection: 'row',
    gap: spacing.lg,
    alignItems: 'stretch',
  },
  editorHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#0F172A',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
  },
  editorHeaderText: {
    color: '#E2E8F0',
    fontWeight: '600',
    fontSize: 13,
  },
  langChip: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: radii.pill,
    backgroundColor: '#1E293B',
  },
  langChipActive: {
    backgroundColor: colors.primary,
  },
  langChipText: {
    color: '#94A3B8',
    fontSize: 11,
    fontWeight: '600',
    textTransform: 'capitalize',
  },
  codeEditor: {
    backgroundColor: '#1E293B',
    color: '#F8FAFC',
    fontFamily: Platform.select({ ios: 'Menlo', android: 'monospace', web: 'monospace' }),
    fontSize: 14,
    padding: spacing.lg,
    minHeight: 300,
    textAlignVertical: 'top',
  },
  ioTitle: {
    ...typography.caption,
    color: colors.text,
    fontWeight: '700',
    marginBottom: spacing.sm,
  },
  stdinBox: {
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radii.md,
    padding: spacing.md,
    fontFamily: Platform.select({ ios: 'Menlo', android: 'monospace', web: 'monospace' }),
    minHeight: 80,
    textAlignVertical: 'top',
    color: colors.text,
  },
  outputConsole: {
    backgroundColor: '#0F172A',
    borderRadius: radii.md,
    padding: spacing.md,
    minHeight: 120,
    maxHeight: 180,
  },
  outputText: {
    color: '#E2E8F0',
    fontFamily: Platform.select({ ios: 'Menlo', android: 'monospace', web: 'monospace' }),
    fontSize: 13,
  },
  reportHero: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: spacing.xxl,
    marginBottom: spacing.lg,
  },
  reportTitle: {
    ...typography.h1,
    color: colors.text,
    marginTop: spacing.sm,
  },
  reportSub: {
    ...typography.body,
    color: colors.textSecondary,
    marginTop: 4,
  },
  reportGrid: {
    flexDirection: 'row',
    gap: spacing.lg,
  },
  reportText: {
    ...typography.body,
    color: colors.text,
    marginTop: spacing.md,
    lineHeight: 22,
  },
});

export default MockInterviewScreen;
