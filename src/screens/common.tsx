import React from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { colors } from '../theme/colors';
export function Screen({ title, children }: { title: string; children?: React.ReactNode }) {
  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.content}>
      <Text style={styles.title}>{title}</Text>
      {children}
    </ScrollView>
  );
}
export function Card({ title, body }: { title: string; body: string }) {
  return (<View style={styles.card}><Text style={styles.cardTitle}>{title}</Text><Text style={styles.cardBody}>{body}</Text></View>);
}
const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.beige },
  content: { padding: 16, gap: 12 },
  title: { fontSize: 26, fontWeight: '700', color: colors.greenDark, textAlign: 'right' },
  card: { backgroundColor: colors.card, borderColor: colors.border, borderWidth: 1, borderRadius: 14, padding: 14 },
  cardTitle: { fontSize: 17, fontWeight: '700', color: colors.ink, textAlign: 'right', marginBottom: 6 },
  cardBody: { fontSize: 15, lineHeight: 23, color: colors.muted, textAlign: 'right' },
});
