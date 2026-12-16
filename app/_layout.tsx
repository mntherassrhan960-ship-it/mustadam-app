import React from 'react';
import { I18nManager, Text } from 'react-native';
import { Tabs } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { colors, shadow } from '../src/theme/colors';
// العربية RTL هي الافتراضية في «مستدام» — شريط سفلي واحد، بلا علوي مكرر.
if (!I18nManager.isRTL) I18nManager.forceRTL(true);
const icon = (glyph: string) => ({ color, focused }: { color: string; focused: boolean }) => (
  <Text style={{ color, fontSize: focused ? 24 : 21, fontWeight: '700', lineHeight: 28 }}>{glyph}</Text>
);
export default function Layout() {
  return (
    <>
      <StatusBar style="dark" />
      <Tabs screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.greenDark,
        tabBarInactiveTintColor: colors.faint,
        tabBarLabelStyle: { fontSize: 13, fontWeight: '700' },
        tabBarStyle: { backgroundColor: colors.card, borderTopColor: colors.border,
          borderTopWidth: 1, height: 66, paddingTop: 6, paddingBottom: 8, ...shadow },
      }}>
        <Tabs.Screen name="index" options={{ title: 'الرئيسية', tabBarIcon: icon('⌂') }} />
        <Tabs.Screen name="programs" options={{ title: 'البرامج', tabBarIcon: icon('✿') }} />
        <Tabs.Screen name="diagnosis" options={{ title: 'التشخيص', tabBarIcon: icon('◎') }} />
        <Tabs.Screen name="more" options={{ title: 'المزيد ⋯', tabBarIcon: icon('⋯') }} />
      </Tabs>
    </>
  );
}
