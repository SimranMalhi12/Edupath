import React, { useContext, useState } from 'react';
import {
  ActivityIndicator,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { BottomTabBarProps, createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createStackNavigator } from '@react-navigation/stack';
import { Ionicons } from '@expo/vector-icons';
import { AuthContext } from '../context/AuthContext';
import DashboardScreen from '../screens/DashboardScreen';
import QuizScreen from '../screens/QuizScreen';
import GuidanceScreen from '../screens/GuidanceScreen';
import ProgressScreen from '../screens/ProgressScreen';
import InterviewsScreen from '../screens/InterviewsScreen';
import ProfileScreen from '../screens/ProfileScreen';
import LoginScreen from '../screens/LoginScreen';
import SignupScreen from '../screens/SignupScreen';
import MockInterviewScreen from '../screens/MockInterviewScreen';
import { colors, radii, shadows, spacing, typography } from '../theme';
import {
  SIDEBAR_COLLAPSED_WIDTH,
  SIDEBAR_WIDTH,
  TOPBAR_HEIGHT,
  useResponsive,
} from '../utils/responsive';

const Tab = createBottomTabNavigator();
const Stack = createStackNavigator();

const getTabMeta = (
  routeName: string,
  focused: boolean
): { icon: keyof typeof Ionicons.glyphMap; label: string } => {
  switch (routeName) {
    case 'Dashboard':
      return { icon: focused ? 'grid' : 'grid-outline', label: 'Home' };
    case 'Quiz':
      return { icon: focused ? 'sparkles' : 'sparkles-outline', label: 'Quiz' };
    case 'Guidance':
      return { icon: focused ? 'compass' : 'compass-outline', label: 'Guidance' };
    case 'Progress':
      return { icon: focused ? 'stats-chart' : 'stats-chart-outline', label: 'Progress' };
    case 'Interviews':
      return { icon: focused ? 'briefcase' : 'briefcase-outline', label: 'Interviews' };
    case 'Profile':
      return { icon: focused ? 'person' : 'person-outline', label: 'Profile' };
    default:
      return { icon: 'ellipse-outline', label: routeName };
  }
};

interface DesktopSidebarProps extends BottomTabBarProps {
  collapsed: boolean;
  onToggleCollapse: () => void;
}

const DesktopSidebar: React.FC<DesktopSidebarProps> = ({
  state,
  navigation,
  collapsed,
  onToggleCollapse,
}) => {
  const { logout, user } = useContext(AuthContext);
  const sidebarW = collapsed ? SIDEBAR_COLLAPSED_WIDTH : SIDEBAR_WIDTH;
  const activeRoute = state.routes[state.index]?.name || 'Dashboard';

  return (
    <>
      {/* Top Navigation Bar */}
      <View style={[styles.topbar, { left: sidebarW }]}>
        <View style={styles.topbarLeft}>
          <Text style={styles.topbarTitle}>
            {activeRoute === 'Dashboard' ? 'Dashboard' : activeRoute}
          </Text>
          <View style={styles.topbarPill}>
            <View style={styles.onlineDot} />
            <Text style={styles.topbarPillText}>AI Ready</Text>
          </View>
        </View>

        <View style={styles.topbarRight}>
          <TouchableOpacity
            style={styles.iconBtn}
            onPress={() => navigation.navigate('MockInterview')}
            accessibilityLabel="Launch Mock Interview"
          >
            <Ionicons name="mic-outline" size={19} color={colors.text} />
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.iconBtn}
            onPress={() => navigation.navigate('Progress')}
            accessibilityLabel="Notifications & Progress"
          >
            <Ionicons name="notifications-outline" size={19} color={colors.text} />
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.profileChip}
            onPress={() => navigation.navigate('Profile')}
          >
            <View style={styles.profileAvatar}>
              <Text style={styles.profileAvatarText}>
                {(user?.name || 'U').charAt(0).toUpperCase()}
              </Text>
            </View>
            <Text style={styles.profileName} numberOfLines={1}>
              {user?.name?.split(' ')[0] || 'Profile'}
            </Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* Collapsible Left Sidebar */}
      <View style={[styles.sidebar, { width: sidebarW }]}>
        <View style={[styles.brandRow, collapsed && { justifyContent: 'center', paddingHorizontal: 0 }]}>
          <View style={styles.brandBadge}>
            <Ionicons name="school" size={20} color={colors.white} />
          </View>
          {!collapsed ? <Text style={styles.brandText}>EduPath</Text> : null}
        </View>

        <View style={styles.navList}>
          {state.routes.map((route, index) => {
            const isFocused = state.index === index;
            const meta = getTabMeta(route.name, isFocused);
            const onPress = () => {
              const event = navigation.emit({
                type: 'tabPress',
                target: route.key,
                canPreventDefault: true,
              });
              if (!isFocused && !event.defaultPrevented) {
                navigation.navigate(route.name);
              }
            };

            return (
              <Pressable
                key={route.key}
                onPress={onPress}
                style={(state) => [
                  styles.navItem,
                  collapsed && styles.navItemCollapsed,
                  isFocused && styles.navItemActive,
                  !isFocused && (state as { hovered?: boolean }).hovered && Platform.OS === 'web' && styles.navItemHover,
                ]}
              >
                <Ionicons
                  name={meta.icon}
                  size={20}
                  color={isFocused ? colors.primary : colors.textSecondary}
                />
                {!collapsed ? (
                  <Text style={[styles.navLabel, isFocused && styles.navLabelActive]}>
                    {route.name === 'Dashboard' ? 'Dashboard' : meta.label}
                  </Text>
                ) : null}
                {isFocused && !collapsed ? <View style={styles.activeIndicator} /> : null}
              </Pressable>
            );
          })}
        </View>

        <View style={styles.sidebarFooter}>
          <Pressable
            onPress={onToggleCollapse}
            style={(state) => [
              styles.footerBtn,
              collapsed && { justifyContent: 'center' },
              (state as { hovered?: boolean }).hovered && Platform.OS === 'web' && styles.navItemHover,
            ]}
          >
            <Ionicons
              name={collapsed ? 'chevron-forward' : 'chevron-back'}
              size={18}
              color={colors.textSecondary}
            />
            {!collapsed ? <Text style={styles.footerText}>Collapse</Text> : null}
          </Pressable>

          <Pressable
            onPress={logout}
            style={(state) => [
              styles.footerBtn,
              collapsed && { justifyContent: 'center' },
              (state as { hovered?: boolean }).hovered && Platform.OS === 'web' && { backgroundColor: colors.errorLight },
            ]}
          >
            <Ionicons name="log-out-outline" size={18} color={colors.error} />
            {!collapsed ? <Text style={[styles.footerText, { color: colors.error }]}>Logout</Text> : null}
          </Pressable>
        </View>
      </View>
    </>
  );
};

const MainApp = () => {
  const { isDesktop } = useResponsive();
  const [collapsed, setCollapsed] = useState(false);
  const sidebarW = collapsed ? SIDEBAR_COLLAPSED_WIDTH : SIDEBAR_WIDTH;

  return (
    <Tab.Navigator
      initialRouteName="Dashboard"
      tabBar={
        isDesktop
          ? (props) => (
              <DesktopSidebar
                {...props}
                collapsed={collapsed}
                onToggleCollapse={() => setCollapsed((c) => !c)}
              />
            )
          : undefined
      }
      sceneContainerStyle={[
        { backgroundColor: colors.background },
        isDesktop && {
          paddingLeft: sidebarW,
          paddingTop: TOPBAR_HEIGHT,
        },
      ]}
      screenOptions={({ route }) => {
        const meta = getTabMeta(route.name, false);
        return {
          tabBarLabel: meta.label,
          tabBarIcon: ({ focused, color, size }) => (
            <Ionicons name={getTabMeta(route.name, focused).icon} size={size - 1} color={color} />
          ),
          tabBarActiveTintColor: colors.primary,
          tabBarInactiveTintColor: colors.textMuted,
          tabBarStyle: {
            backgroundColor: colors.surface,
            borderTopWidth: 1,
            borderTopColor: colors.border,
            paddingBottom: Platform.OS === 'ios' ? 18 : 6,
            paddingTop: 6,
            height: Platform.OS === 'ios' ? 76 : 62,
            ...shadows.xs,
          },
          tabBarLabelStyle: {
            fontSize: 11,
            fontWeight: '600',
            fontFamily: typography.micro.fontFamily,
          },
          headerShown: false,
        };
      }}
    >
      <Tab.Screen name="Dashboard" component={DashboardScreen} />
      <Tab.Screen name="Quiz" component={QuizScreen} />
      <Tab.Screen name="Guidance" component={GuidanceScreen} />
      <Tab.Screen name="Progress" component={ProgressScreen} />
      <Tab.Screen name="Interviews" component={InterviewsScreen} />
      <Tab.Screen name="Profile" component={ProfileScreen} />
    </Tab.Navigator>
  );
};

const AuthStack = () => (
  <Stack.Navigator screenOptions={{ headerShown: false, animationEnabled: true }}>
    <Stack.Screen name="Login" component={LoginScreen} />
    <Stack.Screen name="Signup" component={SignupScreen} />
  </Stack.Navigator>
);

const AppNavigator = () => {
  const { userToken, isLoading } = useContext(AuthContext);

  if (isLoading) {
    return (
      <View style={styles.loader}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  return (
    <Stack.Navigator screenOptions={{ headerShown: false, animationEnabled: true }}>
      {userToken ? (
        <>
          <Stack.Screen name="MainApp" component={MainApp} />
          <Stack.Screen name="MockInterview" component={MockInterviewScreen} />
        </>
      ) : (
        <Stack.Screen name="Auth" component={AuthStack} />
      )}
    </Stack.Navigator>
  );
};

const styles = StyleSheet.create({
  loader: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: colors.background,
  },
  sidebar: {
    position: 'absolute',
    left: 0,
    top: 0,
    bottom: 0,
    backgroundColor: colors.surface,
    borderRightWidth: 1,
    borderRightColor: colors.border,
    paddingTop: spacing.xl,
    paddingBottom: spacing.lg,
    paddingHorizontal: spacing.md,
    justifyContent: 'space-between',
    zIndex: 20,
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingHorizontal: spacing.sm,
    marginBottom: spacing.xxl,
  },
  brandBadge: {
    width: 38,
    height: 38,
    borderRadius: radii.md,
    backgroundColor: colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
    ...shadows.primaryGlow,
  },
  brandText: {
    fontSize: 20,
    fontWeight: '800',
    color: colors.text,
    letterSpacing: -0.3,
    fontFamily: typography.h1.fontFamily,
  },
  navList: {
    flex: 1,
    gap: 4,
  },
  navItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingVertical: 11,
    paddingHorizontal: 12,
    borderRadius: radii.md,
    position: 'relative',
  },
  navItemCollapsed: {
    justifyContent: 'center',
    paddingHorizontal: 0,
  },
  navItemActive: {
    backgroundColor: colors.primaryLight,
  },
  navItemHover: {
    backgroundColor: colors.surfaceMuted,
  },
  navLabel: {
    fontSize: 14,
    fontWeight: '500',
    color: colors.textSecondary,
    fontFamily: typography.bodyMedium.fontFamily,
  },
  navLabelActive: {
    color: colors.primary,
    fontWeight: '700',
  },
  activeIndicator: {
    position: 'absolute',
    right: 0,
    top: 10,
    bottom: 10,
    width: 3,
    borderRadius: 2,
    backgroundColor: colors.primary,
  },
  sidebarFooter: {
    borderTopWidth: 1,
    borderTopColor: colors.borderLight,
    paddingTop: spacing.md,
    gap: 4,
  },
  footerBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: radii.md,
  },
  footerText: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.textSecondary,
    fontFamily: typography.caption.fontFamily,
  },
  topbar: {
    position: 'absolute',
    top: 0,
    right: 0,
    height: TOPBAR_HEIGHT,
    backgroundColor: colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    paddingHorizontal: spacing.xxxl,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    zIndex: 15,
  },
  topbarLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  topbarTitle: {
    ...typography.h2,
    color: colors.text,
  },
  topbarPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: colors.successLight,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: radii.pill,
  },
  onlineDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: colors.success,
  },
  topbarPillText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#15803D',
    fontFamily: typography.micro.fontFamily,
  },
  topbarRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  iconBtn: {
    width: 38,
    height: 38,
    borderRadius: radii.md,
    backgroundColor: colors.surfaceMuted,
    justifyContent: 'center',
    alignItems: 'center',
  },
  profileChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingVertical: 5,
    paddingLeft: 5,
    paddingRight: 12,
    borderRadius: radii.pill,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    marginLeft: spacing.xs,
  },
  profileAvatar: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
  },
  profileAvatarText: {
    color: colors.white,
    fontSize: 13,
    fontWeight: '700',
  },
  profileName: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.text,
    maxWidth: 110,
    fontFamily: typography.caption.fontFamily,
  },
});

export default AppNavigator;
