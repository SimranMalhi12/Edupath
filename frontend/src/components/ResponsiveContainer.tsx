import React from 'react';
import { View, StyleSheet, StyleProp, ViewStyle } from 'react-native';
import { useResponsive } from '../utils/responsive';

interface ResponsiveContainerProps {
  children: React.ReactNode;
  maxWidth?: number;
  style?: StyleProp<ViewStyle>;
}

const ResponsiveContainer: React.FC<ResponsiveContainerProps> = ({
  children,
  maxWidth = 960,
  style,
}) => {
  const { isDesktop, isTablet } = useResponsive();
  const horizontalPadding = isDesktop ? 32 : isTablet ? 24 : 16;

  return (
    <View
      style={[
        styles.base,
        {
          maxWidth,
          paddingHorizontal: horizontalPadding,
        },
        style,
      ]}
    >
      {children}
    </View>
  );
};

const styles = StyleSheet.create({
  base: {
    width: '100%',
    alignSelf: 'center',
  },
});

export default ResponsiveContainer;
