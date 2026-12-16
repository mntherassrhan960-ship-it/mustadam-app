import React from 'react';
import { I18nManager } from 'react-native';
import { Tabs } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { colors } from '../src/theme/colors';
// العربية RTL هي الافتراضية في «مستدام».
if (!I18nManager.isRTL) I18nManager.forceRTL(true);
export default function Layout() {
  return (
    <>
      <StatusBar style="dark" />
      <Tabs screenOptions={{ headerShown: false, tabBarActiveTintColor: colors.green,
        tabBarStyle: { backgroundColor: colors.card, borderTopColor: colors.border } }}>
        <Tabs.Screen name="index" options={{ title: 'الرئيسية' }} />
        <Tabs.Screen name="programs" options={{ title: 'البرامج' }} />
        <Tabs.Screen name="diagnosis" options={{ title: 'التشخيص' }} />
        <Tabs.Screen name="more" options={{ title: 'المزيد ⋯' }} />
      </Tabs>
    </>
  );
}
