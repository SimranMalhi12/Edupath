import React, { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Animated,
  Modal,
  Platform,
  Pressable,
  StyleProp,
  StyleSheet,
  Text,
  TextInput,
  TextInputProps,
  TouchableOpacity,
  View,
  ViewStyle,
} from 'react-native';
import Svg, {
  Circle,
  Defs,
  LinearGradient as SvgLinearGradient,
  Path,
  Rect,
  Stop,
} from 'react-native-svg';
import { Ionicons } from '@expo/vector-icons';
import { colors, radii, shadows, spacing, typography } from '../../theme';

// --- Surface Card ---
interface SurfaceCardProps {
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  onPress?: () => void;
  padding?: number;
  hoverable?: boolean;
}

export const SurfaceCard: React.FC<SurfaceCardProps> = ({
  children,
  style,
  onPress,
  padding = spacing.xl,
  hoverable = false,
}) => {
  const [hovered, setHovered] = useState(false);

  if (onPress) {
    return (
      <Pressable
        onPress={onPress}
        onHoverIn={Platform.OS === 'web' ? () => setHovered(true) : undefined}
        onHoverOut={Platform.OS === 'web' ? () => setHovered(false) : undefined}
        style={({ pressed }) => [
          uiStyles.card,
          { padding },
          hovered && uiStyles.cardHover,
          pressed && uiStyles.cardPressed,
          style,
        ]}
      >
        {children}
      </Pressable>
    );
  }

  return (
    <View
      onPointerEnter={Platform.OS === 'web' && hoverable ? () => setHovered(true) : undefined}
      onPointerLeave={Platform.OS === 'web' && hoverable ? () => setHovered(false) : undefined}
      style={[uiStyles.card, { padding }, hoverable && hovered && uiStyles.cardHover, style]}
    >
      {children}
    </View>
  );
};

// --- Gradient Banner ---
interface GradientBannerProps {
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  startColor?: string;
  midColor?: string;
  endColor?: string;
  id?: string;
}

export const GradientBanner: React.FC<GradientBannerProps> = ({
  children,
  style,
  startColor = colors.primary,
  midColor = colors.secondary,
  endColor = '#6366F1',
  id = 'eduGrad',
}) => (
  <View style={[uiStyles.gradientWrap, style]}>
    <Svg
      width="100%"
      height="100%"
      preserveAspectRatio="none"
      style={StyleSheet.absoluteFillObject}
    >
      <Defs>
        <SvgLinearGradient id={id} x1="0%" y1="0%" x2="100%" y2="100%">
          <Stop offset="0%" stopColor={startColor} />
          <Stop offset="55%" stopColor={midColor} />
          <Stop offset="100%" stopColor={endColor} />
        </SvgLinearGradient>
      </Defs>
      <Rect x="0" y="0" width="100%" height="100%" fill={`url(#${id})`} />
      <Circle cx="92%" cy="18%" r="90" fill="rgba(255,255,255,0.08)" />
      <Circle cx="82%" cy="88%" r="60" fill="rgba(6,182,212,0.18)" />
    </Svg>
    <View style={uiStyles.gradientInner}>{children}</View>
  </View>
);

// --- Primary / Secondary Button ---
interface AppButtonProps {
  title: string;
  onPress: () => void;
  variant?: 'primary' | 'secondary' | 'outline' | 'danger' | 'ghost';
  size?: 'sm' | 'md' | 'lg';
  icon?: keyof typeof Ionicons.glyphMap;
  iconRight?: keyof typeof Ionicons.glyphMap;
  loading?: boolean;
  disabled?: boolean;
  fullWidth?: boolean;
  style?: StyleProp<ViewStyle>;
}

export const AppButton: React.FC<AppButtonProps> = ({
  title,
  onPress,
  variant = 'primary',
  size = 'md',
  icon,
  iconRight,
  loading = false,
  disabled = false,
  fullWidth = false,
  style,
}) => {
  const scale = useRef(new Animated.Value(1)).current;
  const isDisabled = disabled || loading;

  const animateTo = (value: number) => {
    Animated.spring(scale, {
      toValue: value,
      useNativeDriver: Platform.OS !== 'web',
      speed: 50,
      bounciness: 4,
    }).start();
  };

  const bgStyle =
    variant === 'primary'
      ? uiStyles.btnPrimary
      : variant === 'secondary'
      ? uiStyles.btnSecondary
      : variant === 'outline'
      ? uiStyles.btnOutline
      : variant === 'danger'
      ? uiStyles.btnDanger
      : uiStyles.btnGhost;

  const textColor =
    variant === 'primary' || variant === 'danger'
      ? colors.white
      : variant === 'secondary'
      ? colors.primary
      : variant === 'outline'
      ? colors.text
      : colors.primary;

  const padStyle =
    size === 'sm'
      ? { paddingVertical: 8, paddingHorizontal: 14 }
      : size === 'lg'
      ? { paddingVertical: 15, paddingHorizontal: 24 }
      : { paddingVertical: 12, paddingHorizontal: 18 };

  const iconSize = size === 'sm' ? 16 : 18;

  return (
    <Animated.View style={[{ transform: [{ scale }] }, fullWidth && { width: '100%' }, style]}>
      <Pressable
        onPress={onPress}
        disabled={isDisabled}
        onPressIn={() => animateTo(0.97)}
        onPressOut={() => animateTo(1)}
        style={(state) => {
          const hovered = (state as { hovered?: boolean }).hovered;
          return [
            uiStyles.btnBase,
            bgStyle,
            padStyle,
            hovered && !isDisabled && { opacity: 0.92 },
            isDisabled && uiStyles.btnDisabled,
            fullWidth && { width: '100%' },
          ];
        }}
      >
        {loading ? (
          <ActivityIndicator size="small" color={textColor} />
        ) : (
          <View style={uiStyles.btnContent}>
            {icon && <Ionicons name={icon} size={iconSize} color={textColor} style={{ marginRight: 8 }} />}
            <Text style={[uiStyles.btnText, { color: textColor, fontSize: size === 'sm' ? 13 : 15 }]}>
              {title}
            </Text>
            {iconRight && (
              <Ionicons name={iconRight} size={iconSize} color={textColor} style={{ marginLeft: 8 }} />
            )}
          </View>
        )}
      </Pressable>
    </Animated.View>
  );
};

// --- Input with Icon & Password Toggle ---
interface AppInputProps extends TextInputProps {
  label?: string;
  icon?: keyof typeof Ionicons.glyphMap;
  error?: string;
  isPassword?: boolean;
  containerStyle?: StyleProp<ViewStyle>;
}

export const AppInput: React.FC<AppInputProps> = ({
  label,
  icon,
  error,
  isPassword = false,
  containerStyle,
  style,
  onFocus,
  onBlur,
  ...rest
}) => {
  const [focused, setFocused] = useState(false);
  const [hidden, setHidden] = useState(isPassword);

  return (
    <View style={[{ width: '100%', marginBottom: spacing.lg }, containerStyle]}>
      {label ? <Text style={uiStyles.inputLabel}>{label}</Text> : null}
      <View
        style={[
          uiStyles.inputWrap,
          focused && uiStyles.inputWrapFocused,
          error ? uiStyles.inputWrapError : null,
        ]}
      >
        {icon ? (
          <Ionicons
            name={icon}
            size={18}
            color={focused ? colors.primary : colors.textMuted}
            style={{ marginRight: 10 }}
          />
        ) : null}
        <TextInput
          placeholderTextColor={colors.textMuted}
          secureTextEntry={isPassword ? hidden : rest.secureTextEntry}
          onFocus={(e) => {
            setFocused(true);
            onFocus?.(e);
          }}
          onBlur={(e) => {
            setFocused(false);
            onBlur?.(e);
          }}
          style={[uiStyles.inputField, style]}
          {...rest}
        />
        {isPassword ? (
          <TouchableOpacity
            onPress={() => setHidden((h) => !h)}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
          >
            <Ionicons
              name={hidden ? 'eye-outline' : 'eye-off-outline'}
              size={19}
              color={colors.textMuted}
            />
          </TouchableOpacity>
        ) : null}
      </View>
      {error ? <Text style={uiStyles.inputError}>{error}</Text> : null}
    </View>
  );
};

// --- Semantic Badge ---
export type BadgeVariant = 'primary' | 'violet' | 'cyan' | 'success' | 'warning' | 'error' | 'neutral';

interface BadgeProps {
  label: string;
  variant?: BadgeVariant;
  icon?: keyof typeof Ionicons.glyphMap;
  style?: StyleProp<ViewStyle>;
}

const badgePalette: Record<BadgeVariant, { bg: string; fg: string }> = {
  primary: { bg: colors.primaryLight, fg: colors.primary },
  violet: { bg: colors.secondaryLight, fg: colors.secondary },
  cyan: { bg: colors.accentLight, fg: '#0E7490' },
  success: { bg: colors.successLight, fg: '#15803D' },
  warning: { bg: colors.warningLight, fg: '#B45309' },
  error: { bg: colors.errorLight, fg: '#B91C1C' },
  neutral: { bg: colors.surfaceMuted, fg: colors.textSecondary },
};

export const Badge: React.FC<BadgeProps> = ({ label, variant = 'primary', icon, style }) => {
  const palette = badgePalette[variant];
  return (
    <View style={[uiStyles.badge, { backgroundColor: palette.bg }, style]}>
      {icon ? <Ionicons name={icon} size={12} color={palette.fg} style={{ marginRight: 4 }} /> : null}
      <Text style={[uiStyles.badgeText, { color: palette.fg }]}>{label}</Text>
    </View>
  );
};

// --- Stat Card ---
interface StatCardProps {
  label: string;
  value: string | number;
  icon: keyof typeof Ionicons.glyphMap;
  tint?: string;
  bgTint?: string;
  subtitle?: string;
  style?: StyleProp<ViewStyle>;
}

export const StatCard: React.FC<StatCardProps> = ({
  label,
  value,
  icon,
  tint = colors.primary,
  bgTint = colors.primaryLight,
  subtitle,
  style,
}) => (
  <SurfaceCard hoverable padding={spacing.lg} style={[uiStyles.statCard, style]}>
    <View style={[uiStyles.statIconBox, { backgroundColor: bgTint }]}>
      <Ionicons name={icon} size={20} color={tint} />
    </View>
    <Text style={uiStyles.statValue} numberOfLines={1}>
      {value}
    </Text>
    <Text style={uiStyles.statLabel} numberOfLines={1}>
      {label}
    </Text>
    {subtitle ? (
      <Text style={uiStyles.statSubtitle} numberOfLines={1}>
        {subtitle}
      </Text>
    ) : null}
  </SurfaceCard>
);

// --- Animated Progress Bar ---
interface AnimatedProgressBarProps {
  progress: number; // 0..100
  color?: string;
  trackColor?: string;
  height?: number;
  style?: StyleProp<ViewStyle>;
}

export const AnimatedProgressBar: React.FC<AnimatedProgressBarProps> = ({
  progress,
  color = colors.primary,
  trackColor = colors.surfaceMuted,
  height = 8,
  style,
}) => {
  const clamped = Math.max(0, Math.min(100, Number.isFinite(progress) ? progress : 0));
  const anim = useRef(new Animated.Value(clamped)).current;

  useEffect(() => {
    Animated.timing(anim, {
      toValue: clamped,
      duration: 450,
      useNativeDriver: false,
    }).start();
  }, [clamped]);

  const widthInterpolated = anim.interpolate({
    inputRange: [0, 100],
    outputRange: ['0%', '100%'],
  });

  return (
    <View style={[uiStyles.progressTrack, { height, borderRadius: height / 2, backgroundColor: trackColor }, style]}>
      <Animated.View
        style={{
          height: '100%',
          width: widthInterpolated,
          borderRadius: height / 2,
          backgroundColor: color,
        }}
      />
    </View>
  );
};

// --- Circular Progress Ring ---
interface CircularProgressProps {
  size?: number;
  strokeWidth?: number;
  progress: number; // 0..100
  color?: string;
  trackColor?: string;
  label?: string;
  sublabel?: string;
  textColor?: string;
}

export const CircularProgress: React.FC<CircularProgressProps> = ({
  size = 112,
  strokeWidth = 10,
  progress,
  color = colors.primary,
  trackColor = colors.surfaceMuted,
  label,
  sublabel,
  textColor = colors.text,
}) => {
  const clamped = Math.max(0, Math.min(100, Number.isFinite(progress) ? progress : 0));
  const r = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * r;
  const dashOffset = circumference - (clamped / 100) * circumference;

  return (
    <View style={{ width: size, height: size, justifyContent: 'center', alignItems: 'center' }}>
      <Svg width={size} height={size}>
        <Circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          stroke={trackColor}
          strokeWidth={strokeWidth}
          fill="none"
        />
        <Circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          stroke={color}
          strokeWidth={strokeWidth}
          fill="none"
          strokeDasharray={`${circumference} ${circumference}`}
          strokeDashoffset={dashOffset}
          strokeLinecap="round"
          transform={`rotate(-90 ${size / 2} ${size / 2})`}
        />
      </Svg>
      <View style={uiStyles.ringLabel}>
        <Text style={[uiStyles.ringValue, { color: textColor, fontSize: size * 0.22 }]}>
          {label ?? `${Math.round(clamped)}%`}
        </Text>
        {sublabel ? (
          <Text style={[uiStyles.ringSublabel, { color: colors.textSecondary }]}>{sublabel}</Text>
        ) : null}
      </View>
    </View>
  );
};

// --- Skeleton Loader ---
interface SkeletonBlockProps {
  height?: number;
  width?: number | `${number}%`;
  radius?: number;
  style?: StyleProp<ViewStyle>;
}

export const SkeletonBlock: React.FC<SkeletonBlockProps> = ({
  height = 16,
  width = '100%',
  radius = radii.md,
  style,
}) => {
  const opacity = useRef(new Animated.Value(0.45)).current;

  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(opacity, { toValue: 0.9, duration: 750, useNativeDriver: Platform.OS !== 'web' }),
        Animated.timing(opacity, { toValue: 0.45, duration: 750, useNativeDriver: Platform.OS !== 'web' }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, []);

  return (
    <Animated.View
      style={[
        {
          height,
          width,
          borderRadius: radius,
          backgroundColor: colors.border,
          opacity,
        },
        style,
      ]}
    />
  );
};

// --- Section Header ---
interface SectionHeaderProps {
  title: string;
  subtitle?: string;
  actionLabel?: string;
  onAction?: () => void;
  style?: StyleProp<ViewStyle>;
}

export const SectionHeader: React.FC<SectionHeaderProps> = ({
  title,
  subtitle,
  actionLabel,
  onAction,
  style,
}) => (
  <View style={[uiStyles.sectionHeader, style]}>
    <View style={{ flex: 1, paddingRight: 12 }}>
      <Text style={uiStyles.sectionTitle}>{title}</Text>
      {subtitle ? <Text style={uiStyles.sectionSubtitle}>{subtitle}</Text> : null}
    </View>
    {actionLabel && onAction ? (
      <TouchableOpacity onPress={onAction} style={uiStyles.sectionAction}>
        <Text style={uiStyles.sectionActionText}>{actionLabel}</Text>
        <Ionicons name="chevron-forward" size={14} color={colors.primary} />
      </TouchableOpacity>
    ) : null}
  </View>
);

// --- Cross-Platform Confirm Modal ---
interface ConfirmModalProps {
  visible: boolean;
  title: string;
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
  variant?: 'primary' | 'danger';
  onConfirm: () => void;
  onCancel: () => void;
}

export const ConfirmModal: React.FC<ConfirmModalProps> = ({
  visible,
  title,
  message,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  variant = 'primary',
  onConfirm,
  onCancel,
}) => (
  <Modal visible={visible} transparent animationType="fade" onRequestClose={onCancel}>
    <View style={uiStyles.modalOverlay}>
      <View style={uiStyles.modalCard}>
        <View
          style={[
            uiStyles.modalIconWrap,
            { backgroundColor: variant === 'danger' ? colors.errorLight : colors.primaryLight },
          ]}
        >
          <Ionicons
            name={variant === 'danger' ? 'alert-circle-outline' : 'checkmark-circle-outline'}
            size={26}
            color={variant === 'danger' ? colors.error : colors.primary}
          />
        </View>
        <Text style={uiStyles.modalTitle}>{title}</Text>
        <Text style={uiStyles.modalMessage}>{message}</Text>
        <View style={uiStyles.modalActions}>
          <AppButton
            title={cancelLabel}
            variant="outline"
            onPress={onCancel}
            style={{ flex: 1 }}
          />
          <AppButton
            title={confirmLabel}
            variant={variant === 'danger' ? 'danger' : 'primary'}
            onPress={onConfirm}
            style={{ flex: 1 }}
          />
        </View>
      </View>
    </View>
  </Modal>
);

// --- Abstract Educational Illustration (Auth Split-Screen) ---
export const AuthIllustration: React.FC<{ width?: number; height?: number }> = ({
  width = 320,
  height = 240,
}) => (
  <Svg width={width} height={height} viewBox="0 0 320 240" fill="none">
    <Defs>
      <SvgLinearGradient id="cardGrad1" x1="0" y1="0" x2="1" y2="1">
        <Stop offset="0%" stopColor="rgba(255,255,255,0.22)" />
        <Stop offset="100%" stopColor="rgba(255,255,255,0.08)" />
      </SvgLinearGradient>
      <SvgLinearGradient id="cyanGrad" x1="0" y1="0" x2="1" y2="0">
        <Stop offset="0%" stopColor="#22D3EE" />
        <Stop offset="100%" stopColor="#A78BFA" />
      </SvgLinearGradient>
    </Defs>

    {/* Background floating card */}
    <Rect x="28" y="34" width="210" height="148" rx="18" fill="url(#cardGrad1)" stroke="rgba(255,255,255,0.24)" strokeWidth="1.5" />

    {/* Header dots */}
    <Circle cx="52" cy="58" r="5" fill="#FCA5A5" />
    <Circle cx="68" cy="58" r="5" fill="#FCD34D" />
    <Circle cx="84" cy="58" r="5" fill="#6EE7B7" />

    {/* Progress bars */}
    <Rect x="48" y="84" width="160" height="10" rx="5" fill="rgba(255,255,255,0.22)" />
    <Rect x="48" y="84" width="116" height="10" rx="5" fill="url(#cyanGrad)" />

    {/* Mini chart line */}
    <Path
      d="M52 152 L88 134 L120 142 L156 112 L198 118"
      stroke="#22D3EE"
      strokeWidth="3.5"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <Circle cx="88" cy="134" r="4" fill="#FFFFFF" />
    <Circle cx="156" cy="112" r="4.5" fill="#FFFFFF" />
    <Circle cx="198" cy="118" r="5" fill="#22D3EE" stroke="#FFFFFF" strokeWidth="2" />

    {/* Floating AI badge card */}
    <Rect x="164" y="136" width="132" height="72" rx="16" fill="#FFFFFF" />
    <Circle cx="194" cy="172" r="16" fill="#EEF2FF" />
    <Path
      d="M194 162 L197 169 L204 172 L197 175 L194 182 L191 175 L184 172 L191 169 Z"
      fill="#4F46E5"
    />
    <Rect x="220" y="159" width="58" height="9" rx="4.5" fill="#0F172A" opacity="0.85" />
    <Rect x="220" y="175" width="44" height="7" rx="3.5" fill="#94A3B8" />

    {/* Floating streak pill */}
    <Rect x="200" y="20" width="96" height="40" rx="20" fill="#FFFFFF" />
    <Circle cx="222" cy="40" r="11" fill="#DCFCE7" />
    <Path d="M217 40 L220.5 43.5 L227 36.5" stroke="#16A34A" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
    <Rect x="240" y="36" width="40" height="8" rx="4" fill="#0F172A" opacity="0.8" />
  </Svg>
);

// --- Fade-In Entrance Wrapper ---
export const FadeInView: React.FC<{
  children: React.ReactNode;
  delay?: number;
  style?: StyleProp<ViewStyle>;
}> = ({ children, delay = 0, style }) => {
  const opacity = useRef(new Animated.Value(0)).current;
  const translateY = useRef(new Animated.Value(10)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(opacity, {
        toValue: 1,
        duration: 320,
        delay,
        useNativeDriver: Platform.OS !== 'web',
      }),
      Animated.timing(translateY, {
        toValue: 0,
        duration: 320,
        delay,
        useNativeDriver: Platform.OS !== 'web',
      }),
    ]).start();
  }, []);

  return (
    <Animated.View style={[{ opacity, transform: [{ translateY }] }, style]}>
      {children}
    </Animated.View>
  );
};

const uiStyles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: colors.border,
    ...shadows.xs,
  },
  cardHover: {
    borderColor: colors.primarySoft,
    ...shadows.md,
  },
  cardPressed: {
    opacity: 0.96,
  },
  gradientWrap: {
    borderRadius: radii.xl,
    overflow: 'hidden',
    position: 'relative',
    ...shadows.primaryGlow,
  },
  gradientInner: {
    padding: spacing.xxl,
  },
  btnBase: {
    borderRadius: radii.md,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
  },
  btnPrimary: {
    backgroundColor: colors.primary,
    ...shadows.primaryGlow,
  },
  btnSecondary: {
    backgroundColor: colors.primaryLight,
  },
  btnOutline: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  btnDanger: {
    backgroundColor: colors.error,
  },
  btnGhost: {
    backgroundColor: 'transparent',
  },
  btnDisabled: {
    opacity: 0.5,
  },
  btnContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  btnText: {
    fontWeight: '600',
    fontFamily: typography.bodySemibold.fontFamily,
  },
  inputLabel: {
    ...typography.caption,
    color: colors.text,
    marginBottom: 6,
  },
  inputWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderWidth: 1.5,
    borderColor: colors.border,
    borderRadius: radii.md,
    paddingHorizontal: 14,
    height: 48,
  },
  inputWrapFocused: {
    borderColor: colors.primary,
    backgroundColor: colors.surface,
  },
  inputWrapError: {
    borderColor: colors.error,
  },
  inputField: {
    flex: 1,
    fontSize: 15,
    color: colors.text,
    fontFamily: typography.body.fontFamily,
    paddingVertical: 10,
  },
  inputError: {
    ...typography.caption,
    color: colors.error,
    marginTop: 5,
  },
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: radii.pill,
    alignSelf: 'flex-start',
  },
  badgeText: {
    fontSize: 12,
    fontWeight: '600',
    fontFamily: typography.caption.fontFamily,
  },
  statCard: {
    flex: 1,
    minWidth: 140,
  },
  statIconBox: {
    width: 40,
    height: 40,
    borderRadius: radii.md,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: spacing.md,
  },
  statValue: {
    fontSize: 26,
    fontWeight: '800',
    color: colors.text,
    fontFamily: typography.display.fontFamily,
    letterSpacing: -0.5,
  },
  statLabel: {
    ...typography.caption,
    color: colors.textSecondary,
    marginTop: 2,
  },
  statSubtitle: {
    ...typography.micro,
    color: colors.textMuted,
    marginTop: 4,
  },
  progressTrack: {
    width: '100%',
    overflow: 'hidden',
  },
  ringLabel: {
    position: 'absolute',
    alignItems: 'center',
    justifyContent: 'center',
  },
  ringValue: {
    fontWeight: '800',
    fontFamily: typography.display.fontFamily,
  },
  ringSublabel: {
    fontSize: 11,
    fontWeight: '500',
    marginTop: 1,
    fontFamily: typography.caption.fontFamily,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.md,
  },
  sectionTitle: {
    ...typography.h2,
    color: colors.text,
  },
  sectionSubtitle: {
    ...typography.caption,
    color: colors.textSecondary,
    marginTop: 2,
  },
  sectionAction: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
  },
  sectionActionText: {
    ...typography.caption,
    color: colors.primary,
    fontWeight: '600',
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
    maxWidth: 420,
    backgroundColor: colors.surface,
    borderRadius: radii.xl,
    padding: spacing.xxl,
    alignItems: 'center',
    ...shadows.md,
  },
  modalIconWrap: {
    width: 52,
    height: 52,
    borderRadius: 26,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: spacing.lg,
  },
  modalTitle: {
    ...typography.h2,
    color: colors.text,
    textAlign: 'center',
    marginBottom: spacing.sm,
  },
  modalMessage: {
    ...typography.body,
    color: colors.textSecondary,
    textAlign: 'center',
    marginBottom: spacing.xxl,
  },
  modalActions: {
    flexDirection: 'row',
    gap: spacing.md,
    width: '100%',
  },
});
