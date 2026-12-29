import React from 'react';
import { Platform, SafeAreaView, ScrollView, StyleProp, StyleSheet, View, ViewStyle } from 'react-native';
import { colors, spacing } from '../theme';
import { useResponsive } from '../utils/responsive';

interface PageShellProps {
  children: React.ReactNode;
  maxWidth?: number;
  scrollable?: boolean;
  style?: StyleProp<ViewStyle>;
  contentStyle?: StyleProp<ViewStyle>;
}

const PageShell: React.FC<PageShellProps> = ({
  children,
  maxWidth = 1120,
  scrollable = true,
  style,
  contentStyle,
}) => {
  const { isDesktop, isTablet } = useResponsive();
  const horizontalPadding = isDesktop ? spacing.xxxl : isTablet ? spacing.xxl : spacing.lg;

  if (!scrollable) {
    return (
      <SafeAreaView style={[styles.safeArea, style]}>
        <View
          style={[
            styles.inner,
            {
              flex: 1,
              maxWidth,
              paddingHorizontal: horizontalPadding,
              paddingTop: isDesktop ? spacing.xxl : spacing.lg,
            },
            contentStyle,
          ]}
        >
          {children}
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={[styles.safeArea, style]}>
      <ScrollView
        style={[
          { flex: 1, minHeight: 0 },
          Platform.OS === 'web' ? ({ overflowY: 'auto', WebkitOverflowScrolling: 'touch' } as any) : null,
        ]}
        showsVerticalScrollIndicator={Platform.OS === 'web'}
        contentContainerStyle={[
          styles.inner,
          {
            maxWidth,
            paddingHorizontal: horizontalPadding,
            paddingTop: isDesktop ? spacing.xxl : spacing.lg,
            paddingBottom: isDesktop ? spacing.huge : spacing.xxxl,
          },
          contentStyle,
        ]}
      >
        {children}
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    minHeight: 0,
    backgroundColor: colors.background,
    ...(Platform.OS === 'web' ? ({ overflow: 'hidden' } as any) : null),
  },
  inner: {
    width: '100%',
    alignSelf: 'center',
    flexGrow: 1,
  },
});

export default PageShell;
