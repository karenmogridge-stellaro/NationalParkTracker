import React, { useRef, useState } from 'react';
import { ActivityIndicator, Linking, Platform, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LogVisitSheet, type LogVisitResult } from '@/components/LogVisitSheet';
import { useToast } from '@/components/ui/Toast';
import { ParkAtlas as C, Radii } from '@/constants/theme';
import type { StatePark } from '@/data/parksData';
import { useVisitedParks, type LogVisitOptions } from '@/hooks/useVisitedParks';
import { useWishlist } from '@/hooks/useWishlist';
import { haptic } from '@/utils/haptics';
import { stateDisplayName } from '@/utils/search';

export function StateParkDetail({ park }: { park: StatePark }) {
  const insets = useSafeAreaInsets();
  const toast = useToast();
  const { hasVisited, visitsForPark, logVisit } = useVisitedParks();
  const { isWishlisted, toggle } = useWishlist();
  const [sheetVisible, setSheetVisible] = useState(false);
  const [saving, setSaving] = useState(false);
  const [savingList, setSavingList] = useState(false);
  const savingRef = useRef(false);
  const savingListRef = useRef(false);
  const visited = hasVisited(park.id);
  const visitCount = visitsForPark(park.id).length;
  const saved = isWishlisted(park.id);

  async function saveVisit(trailName: string, options: LogVisitOptions) {
    if (savingRef.current) return;
    savingRef.current = true;
    setSaving(true);
    try {
      await logVisit(park.id, park.name, trailName, options);
      setSheetVisible(false);
      toast.success('Visit logged', { icon: 'checkmark-done' });
    } catch {
      toast.error("Couldn't save that visit. Try again.");
    } finally {
      savingRef.current = false;
      setSaving(false);
    }
  }

  function quickLog() {
    haptic.medium();
    void saveVisit('', { dateVisited: new Date().toISOString(), dateUnknown: false, datePrecision: 'day' });
  }

  function saveDetails({ trailName, trailMiles, date }: LogVisitResult) {
    void saveVisit(trailName, { ...date, ...(trailMiles ? { distanceMiles: trailMiles } : {}) });
  }

  async function toggleSaved() {
    if (savingListRef.current) return;
    savingListRef.current = true;
    setSavingList(true);
    haptic.select();
    try {
      await toggle(park.id);
    } catch {
      toast.error("Couldn't update your list. Try again.");
    } finally {
      savingListRef.current = false;
      setSavingList(false);
    }
  }

  async function openDirections() {
    const coordinates = `${park.lat},${park.lng}`;
    const url = Platform.OS === 'ios'
      ? `maps://?q=${encodeURIComponent(coordinates)}`
      : `geo:${coordinates}?q=${encodeURIComponent(coordinates)}`;
    const fallback = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(coordinates)}`;
    try {
      await Linking.openURL(url);
    } catch {
      try {
        await Linking.openURL(fallback);
      } catch {
        toast.error("Couldn't open a maps app");
      }
    }
  }

  return (
    <View style={styles.screen}>
      <ScrollView contentContainerStyle={{ paddingBottom: insets.bottom + 32 }}>
        <LinearGradient colors={['#365e48', '#102f21']} style={[styles.hero, { paddingTop: insets.top + 6 }]}>
          <TouchableOpacity style={styles.back} onPress={() => router.back()} accessibilityRole="button" accessibilityLabel="Back">
            <Ionicons name="arrow-back" size={22} color="#fff" />
          </TouchableOpacity>
          <MaterialCommunityIcons name="pine-tree" size={150} color="rgba(255,255,255,0.08)" style={styles.heroIcon} />
          <View style={styles.heroBottom}>
            <Text style={styles.heroEyebrow}>{stateDisplayName(park.state)} · STATE PARK</Text>
            <Text style={styles.heroTitle}>{park.name}</Text>
            {visited ? <Text style={styles.heroVisited}>✓ Visited</Text> : null}
          </View>
        </LinearGradient>

        <View style={styles.content}>
          <TouchableOpacity
            style={styles.primaryButton}
            onPress={quickLog}
            disabled={saving}
            accessibilityRole="button"
            accessibilityLabel={visited ? 'Log another visit today' : 'Log a visit today'}
          >
            {saving ? <ActivityIndicator color={C.onPrimary} /> : <Ionicons name="checkmark-circle-outline" size={22} color={C.onPrimary} />}
            <View style={styles.buttonTextWrap}>
              <Text style={styles.primaryText}>{saving ? 'Saving...' : visited ? 'Log another visit today' : 'Log a visit today'}</Text>
              <Text style={styles.primarySub}>{visitCount > 0 ? `${visitCount} ${visitCount === 1 ? 'visit' : 'visits'} so far · uses today’s date` : 'One tap · uses today’s date'}</Text>
            </View>
          </TouchableOpacity>
          <View style={styles.actions}>
            <TouchableOpacity style={styles.secondaryButton} onPress={() => { haptic.select(); setSheetVisible(true); }} disabled={saving} accessibilityRole="button">
              <Ionicons name="create-outline" size={18} color={C.primary} />
              <Text style={styles.secondaryText}>Trail & date</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.secondaryButton}
              onPress={() => { void toggleSaved(); }}
              disabled={savingList}
              accessibilityRole="button"
              accessibilityState={{ selected: saved }}
              accessibilityLabel={saved ? 'Remove from your To Visit list' : 'Add to your To Visit list'}
            >
              <Ionicons name={saved ? 'bookmark' : 'bookmark-outline'} size={18} color={C.primary} />
              <Text style={styles.secondaryText}>{saved ? 'In your list' : 'Add to list'}</Text>
            </TouchableOpacity>
          </View>

          <View style={styles.card}>
            <View style={styles.cardTitleRow}>
              <Ionicons name="navigate" size={20} color={C.primary} />
              <Text style={styles.cardTitle}>Location</Text>
            </View>
            <Text style={styles.bodyText}>{stateDisplayName(park.state)}</Text>
            <Text style={styles.bodyText}>{Math.abs(park.lat).toFixed(4)}° {park.lat >= 0 ? 'N' : 'S'}, {Math.abs(park.lng).toFixed(4)}° {park.lng >= 0 ? 'E' : 'W'}</Text>
            <Text style={styles.hint}>This is the approximate center of the park, not necessarily an entrance. Check official park information before traveling.</Text>
            <TouchableOpacity style={styles.mapButton} onPress={() => { void openDirections(); }} accessibilityRole="button">
              <Ionicons name="map-outline" size={18} color={C.onPrimary} />
              <Text style={styles.primaryText}>Open in Maps</Text>
            </TouchableOpacity>
          </View>
        </View>
      </ScrollView>
      <LogVisitSheet
        visible={sheetVisible}
        parkName={park.name}
        npsCode={park.id}
        isStatePark
        saving={saving}
        onClose={() => setSheetVisible(false)}
        onSave={saveDetails}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: C.background },
  hero: { minHeight: 290, paddingHorizontal: 20, justifyContent: 'space-between', overflow: 'hidden' },
  heroIcon: { position: 'absolute', right: 12, top: 65 },
  back: { width: 42, height: 42, borderRadius: 21, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(0,0,0,0.25)' },
  heroBottom: { paddingBottom: 26, paddingTop: 35 },
  heroEyebrow: { color: '#d8e9de', fontWeight: '700', fontSize: 12, letterSpacing: 1 },
  heroTitle: { color: '#fff', fontSize: 34, fontWeight: '800', marginTop: 8 },
  heroVisited: { color: '#d4f5dd', fontWeight: '700', marginTop: 8 },
  content: { padding: 16, gap: 12 },
  primaryButton: { backgroundColor: C.primary, borderRadius: Radii.lg, padding: 16, flexDirection: 'row', alignItems: 'center', gap: 12 },
  buttonTextWrap: { flex: 1 },
  primaryText: { color: C.onPrimary, fontWeight: '700', fontSize: 16 },
  primarySub: { color: C.onPrimary, fontSize: 12, marginTop: 3 },
  actions: { flexDirection: 'row', gap: 10 },
  secondaryButton: { flex: 1, minHeight: 48, borderRadius: Radii.lg, borderWidth: 1, borderColor: C.primary, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6 },
  secondaryText: { color: C.primary, fontSize: 14, fontWeight: '700' },
  card: { marginTop: 4, padding: 18, borderRadius: Radii.lg, backgroundColor: C.surfaceContainerLow, borderWidth: 1, borderColor: C.outlineVariant, gap: 10 },
  cardTitleRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  cardTitle: { fontSize: 19, fontWeight: '700', color: C.onSurface },
  bodyText: { fontSize: 14, color: C.onSurfaceVariant },
  hint: { fontSize: 13, lineHeight: 19, color: C.onSurfaceVariant },
  mapButton: { marginTop: 4, minHeight: 48, borderRadius: Radii.lg, backgroundColor: C.primary, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 },
});
