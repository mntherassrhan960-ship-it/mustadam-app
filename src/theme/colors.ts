// نظام تصميم «مستدام»: أخضر زراعي وبيج رملي، فاتح متناسق، هاتف أولاً.
export const colors = {
  green: '#2e7d32', greenDark: '#17451f', greenDeep: '#0f3317', greenSoft: '#e3f0e1',
  leaf: '#57a047', beige: '#f3efe1', sand: '#eadfc6', cream: '#fdfaf1',
  ink: '#1e2b1c', muted: '#61705c', faint: '#8b9784', card: '#ffffff',
  border: '#e2d7bd', warn: '#9a5b13', warnBg: '#fdf3e0', danger: '#a83226',
  dangerBg: '#fbeae7', sky: '#dcefe9', gold: '#c99a2e',
} as const;
export const space = { xs: 6, sm: 10, md: 14, lg: 18, xl: 24 } as const;
export const radius = { sm: 10, md: 16, lg: 22, pill: 999 } as const;
export const shadow = {
  shadowColor: '#3a4a2a', shadowOpacity: 0.10, shadowRadius: 10,
  shadowOffset: { width: 0, height: 3 }, elevation: 3,
} as const;
export const shadowSm = {
  shadowColor: '#3a4a2a', shadowOpacity: 0.07, shadowRadius: 6,
  shadowOffset: { width: 0, height: 2 }, elevation: 2,
} as const;

export const font = { regular: 'IBMPlexSansArabic_400Regular', medium: 'IBMPlexSansArabic_500Medium',
  semibold: 'IBMPlexSansArabic_600SemiBold', bold: 'IBMPlexSansArabic_700Bold' } as const;
export const shadowLg = { shadowColor: '#24351c', shadowOpacity: 0.18, shadowRadius: 24,
  shadowOffset: { width: 0, height: 8 }, elevation: 6 } as const;
