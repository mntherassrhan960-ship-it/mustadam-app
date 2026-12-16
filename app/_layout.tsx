import React from 'react';
import { I18nManager, Pressable, StyleSheet, Text, View } from 'react-native';
import { Tabs } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useFonts, IBMPlexSansArabic_400Regular, IBMPlexSansArabic_500Medium,
  IBMPlexSansArabic_600SemiBold, IBMPlexSansArabic_700Bold } from '@expo-google-fonts/ibm-plex-sans-arabic';
import { Ellipsis, House, ScanSearch, Sprout } from 'lucide-react-native';
import { colors, font, shadowLg } from '../src/theme/colors';
if (!I18nManager.isRTL) I18nManager.forceRTL(true);
const ICONS: Record<string, any> = { index: House, programs: Sprout, diagnosis: ScanSearch, more: Ellipsis };
const LABELS: Record<string, string> = { index: 'الرئيسية', programs: 'البرامج', diagnosis: 'التشخيص', more: 'المزيد' };
function TabBar({ state, navigation }: any) {
  return (
    <View style={s.wrap}><View style={s.bar}>
      {state.routes.map((route: any, i: number) => {
        const focused = state.index === i; const Icon = ICONS[route.name] || Ellipsis;
        return (
          <Pressable key={route.key} accessibilityRole="button" accessibilityState={{ selected: focused }}
            onPress={() => { const e = navigation.emit({ type: 'tabPress', target: route.key, canPreventDefault: true });
              if (!focused && !e.defaultPrevented) navigation.navigate(route.name); }}
            style={({ pressed }) => [s.tab, pressed && { transform: [{ scale: 0.96 }] }]}>
            <View style={[s.capsule, focused && s.capsuleOn]}>
              <Icon size={23} strokeWidth={focused ? 2.5 : 2.1} color={focused ? colors.greenDark : colors.faint} />
            </View>
            <Text style={[s.label, focused && s.labelOn]}>{LABELS[route.name]}</Text>
          </Pressable>
        );
      })}
    </View></View>
  );
}
export default function Layout() {
  const [loaded] = useFonts({ IBMPlexSansArabic_400Regular, IBMPlexSansArabic_500Medium,
    IBMPlexSansArabic_600SemiBold, IBMPlexSansArabic_700Bold });
  if (!loaded) return <View style={{ flex: 1, backgroundColor: colors.beige }} />;
  return (
    <>
      <StatusBar style="dark" />
      <Tabs tabBar={(p: any) => <TabBar {...p} />} screenOptions={{ headerShown: false }}>
        <Tabs.Screen name="index" /><Tabs.Screen name="programs" />
        <Tabs.Screen name="diagnosis" /><Tabs.Screen name="more" />
      </Tabs>
    </>
  );
}
const s = StyleSheet.create({
  wrap: { position: 'absolute', left: 14, right: 14, bottom: 14, alignItems: 'center' },
  bar: { flexDirection: 'row-reverse', width: '100%', maxWidth: 560, backgroundColor: 'rgba(253,250,241,0.96)',
    borderColor: 'rgba(226,215,189,0.9)', borderWidth: 1, borderRadius: 28, paddingVertical: 8,
    paddingHorizontal: 8, ...shadowLg },
  tab: { flex: 1, alignItems: 'center', gap: 2 },
  capsule: { width: 52, height: 32, borderRadius: 999, alignItems: 'center', justifyContent: 'center' },
  capsuleOn: { backgroundColor: colors.greenSoft },
  label: { fontSize: 12.5, color: colors.faint, fontFamily: font.medium },
  labelOn: { color: colors.greenDark, fontFamily: font.bold },
});
