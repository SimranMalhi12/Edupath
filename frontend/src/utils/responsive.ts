import { useWindowDimensions } from 'react-native';

export const BREAKPOINTS = {
  tablet: 640,
  desktop: 960,
  wide: 1280,
} as const;

export const SIDEBAR_WIDTH = 248;
export const SIDEBAR_COLLAPSED_WIDTH = 76;
export const TOPBAR_HEIGHT = 64;

export const useResponsive = () => {
  const { width, height } = useWindowDimensions();
  const isDesktop = width >= BREAKPOINTS.desktop;
  const isWide = width >= BREAKPOINTS.wide;
  const isTablet = width >= BREAKPOINTS.tablet && width < BREAKPOINTS.desktop;
  const isMobile = width < BREAKPOINTS.tablet;

  return {
    width,
    height,
    isDesktop,
    isWide,
    isTablet,
    isMobile,
  };
};
