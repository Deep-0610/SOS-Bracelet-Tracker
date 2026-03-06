import React, { useEffect, useCallback, useRef } from "react";
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  Platform,
  Linking,
  ScrollView,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withRepeat,
  withTiming,
  withSequence,
  Easing,
} from "react-native-reanimated";
import { Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { router } from "expo-router";
import { Colors } from "@/constants/colors";
import { useApp } from "@/context/AppContext";

function PulseRing({ delay = 0 }: { delay?: number }) {
  const scale = useSharedValue(1);
  const opacity = useSharedValue(0.6);

  useEffect(() => {
    scale.value = withRepeat(
      withSequence(
        withTiming(1, { duration: delay }),
        withTiming(2.8, { duration: 1600, easing: Easing.out(Easing.ease) })
      ),
      -1,
      false
    );
    opacity.value = withRepeat(
      withSequence(
        withTiming(0.4, { duration: delay }),
        withTiming(0, { duration: 1600, easing: Easing.out(Easing.ease) })
      ),
      -1,
      false
    );
  }, []);

  const style = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
    opacity: opacity.value,
  }));

  return (
    <Animated.View
      style={[
        {
          position: "absolute",
          width: 140,
          height: 140,
          borderRadius: 70,
          borderWidth: 2,
          borderColor: Colors.accent,
        },
        style,
      ]}
    />
  );
}

export default function SosScreen() {
  const insets = useSafeAreaInsets();
  const { activeSosEvent, resolveSos, contacts, settings } = useApp();

  const isWeb = Platform.OS === "web";
  const topPad = isWeb ? 67 : insets.top;
  const bottomPad = isWeb ? 34 : insets.bottom;

  useEffect(() => {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
    const interval = setInterval(() => {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
    }, 3000);
    return () => clearInterval(interval);
  }, []);

  const handleResolve = useCallback(async () => {
    if (!activeSosEvent) return;
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    await resolveSos(activeSosEvent.id);
    router.back();
  }, [activeSosEvent, resolveSos]);

  const handleOpenMap = useCallback(() => {
    if (!activeSosEvent) return;
    Linking.openURL(activeSosEvent.mapsUrl);
  }, [activeSosEvent]);

  if (!activeSosEvent) {
    return (
      <View style={[styles.container, { paddingTop: topPad, paddingBottom: bottomPad }]}>
        <Pressable onPress={() => router.back()} style={styles.closeBtn}>
          <Ionicons name="close" size={22} color={Colors.textPrimary} />
        </Pressable>
        <View style={styles.center}>
          <Ionicons name="shield-checkmark" size={64} color={Colors.green} />
          <Text style={styles.title}>No Active Alert</Text>
          <Pressable onPress={() => router.back()} style={styles.resolveBtn}>
            <Text style={styles.resolveBtnText}>Go Back</Text>
          </Pressable>
        </View>
      </View>
    );
  }

  const smsBody = settings.smsTemplate.replace("{location}", activeSosEvent.mapsUrl);
  const lat = activeSosEvent.latitude.toFixed(5);
  const lng = activeSosEvent.longitude.toFixed(5);
  const time = new Date(activeSosEvent.timestamp).toLocaleTimeString("en-US", {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: true,
  });

  return (
    <View style={[styles.container, { paddingTop: topPad, paddingBottom: bottomPad }]}>
      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        {/* Alert Badge */}
        <View style={styles.alertBadge}>
          <Ionicons name="alert-circle" size={14} color={Colors.accent} />
          <Text style={styles.alertBadgeText}>EMERGENCY ACTIVE</Text>
        </View>

        {/* Pulsing Icon */}
        <View style={styles.iconWrapper}>
          <PulseRing delay={0} />
          <PulseRing delay={500} />
          <PulseRing delay={1000} />
          <View style={styles.sosCircle}>
            <Ionicons name="alert-circle" size={52} color={Colors.white} />
            <Text style={styles.sosText}>SOS</Text>
          </View>
        </View>

        <Text style={styles.title}>SOS Activated</Text>
        <Text style={styles.subtitle}>Help is being notified</Text>

        {/* Location Card */}
        <View style={styles.card}>
          <View style={styles.cardHeader}>
            <Ionicons name="location" size={18} color={Colors.accent} />
            <Text style={styles.cardTitle}>Your Location</Text>
          </View>
          <Text style={styles.coords}>{lat}, {lng}</Text>
          <Text style={styles.timeText}>Triggered at {time}</Text>
          <Pressable
            onPress={handleOpenMap}
            style={({ pressed }) => [styles.mapBtn, pressed && { opacity: 0.8 }]}
          >
            <Ionicons name="map" size={16} color={Colors.blue} />
            <Text style={styles.mapBtnText}>Open in Google Maps</Text>
            <Ionicons name="open-outline" size={14} color={Colors.blue} />
          </Pressable>
        </View>

        {/* Contacts Card */}
        <View style={styles.card}>
          <View style={styles.cardHeader}>
            <Ionicons name="people" size={18} color={Colors.green} />
            <Text style={styles.cardTitle}>Notifying Contacts</Text>
            <View style={styles.contactCountBadge}>
              <Text style={styles.contactCountText}>{contacts.length}</Text>
            </View>
          </View>
          {contacts.length === 0 ? (
            <View style={styles.noContacts}>
              <Ionicons name="warning-outline" size={16} color={Colors.amber} />
              <Text style={styles.noContactsText}>No emergency contacts configured</Text>
            </View>
          ) : (
            contacts.map((c) => (
              <View key={c.id} style={styles.contactRow}>
                <View style={styles.contactDot} />
                <View style={{ flex: 1 }}>
                  <Text style={styles.contactName}>{c.name}</Text>
                  <Text style={styles.contactPhone}>{c.phone}</Text>
                </View>
                <View style={styles.sentBadge}>
                  <Ionicons name="checkmark-circle" size={14} color={Colors.green} />
                  <Text style={styles.sentText}>Sent</Text>
                </View>
              </View>
            ))
          )}
        </View>

        {/* SMS Preview */}
        <View style={styles.card}>
          <View style={styles.cardHeader}>
            <Ionicons name="chatbubble-ellipses-outline" size={18} color={Colors.amber} />
            <Text style={styles.cardTitle}>SMS Sent</Text>
          </View>
          <View style={styles.smsPreview}>
            <Text style={styles.smsText}>{smsBody}</Text>
          </View>
        </View>

        {/* Resolve */}
        <Pressable
          onPress={handleResolve}
          style={({ pressed }) => [styles.resolveBtn, pressed && { opacity: 0.85 }]}
        >
          <Ionicons name="shield-checkmark" size={20} color={Colors.white} />
          <Text style={styles.resolveBtnText}>I'm Safe — Resolve Alert</Text>
        </Pressable>

        <Text style={styles.resolveHint}>
          Tap only when you are safe and no longer need help
        </Text>

        <View style={{ height: 20 }} />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  scrollContent: {
    paddingHorizontal: 20,
    alignItems: "center",
    paddingTop: 16,
  },
  closeBtn: {
    position: "absolute",
    top: 60,
    right: 20,
    zIndex: 10,
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: Colors.surface,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: Colors.border,
  },
  alertBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: Colors.accentGlow,
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: Colors.accent + "40",
    marginBottom: 32,
  },
  alertBadgeText: {
    fontFamily: "Inter_700Bold",
    fontSize: 11,
    color: Colors.accent,
    letterSpacing: 2,
  },
  iconWrapper: {
    width: 140,
    height: 140,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 24,
  },
  sosCircle: {
    width: 140,
    height: 140,
    borderRadius: 70,
    backgroundColor: Colors.accent,
    alignItems: "center",
    justifyContent: "center",
    gap: 4,
    shadowColor: Colors.accent,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.7,
    shadowRadius: 30,
    elevation: 20,
  },
  sosText: {
    fontFamily: "Inter_700Bold",
    fontSize: 20,
    color: Colors.white,
    letterSpacing: 4,
  },
  title: {
    fontFamily: "Inter_700Bold",
    fontSize: 28,
    color: Colors.textPrimary,
    textAlign: "center",
    letterSpacing: -0.5,
    marginBottom: 6,
  },
  subtitle: {
    fontFamily: "Inter_400Regular",
    fontSize: 15,
    color: Colors.textSecondary,
    textAlign: "center",
    marginBottom: 24,
  },
  card: {
    width: "100%",
    backgroundColor: Colors.surface,
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: Colors.border,
    marginBottom: 12,
    gap: 10,
  },
  cardHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  cardTitle: {
    fontFamily: "Inter_600SemiBold",
    fontSize: 14,
    color: Colors.textPrimary,
    flex: 1,
  },
  contactCountBadge: {
    backgroundColor: Colors.greenGlow,
    borderRadius: 10,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderWidth: 1,
    borderColor: Colors.green + "30",
  },
  contactCountText: {
    fontFamily: "Inter_700Bold",
    fontSize: 12,
    color: Colors.green,
  },
  coords: {
    fontFamily: "Inter_500Medium",
    fontSize: 15,
    color: Colors.textPrimary,
    fontVariant: ["tabular-nums"],
  },
  timeText: {
    fontFamily: "Inter_400Regular",
    fontSize: 13,
    color: Colors.textSecondary,
  },
  mapBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: Colors.blueGlow,
    padding: 12,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: Colors.blue + "30",
  },
  mapBtnText: {
    flex: 1,
    fontFamily: "Inter_500Medium",
    fontSize: 14,
    color: Colors.blue,
  },
  noContacts: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: Colors.amberGlow,
    padding: 12,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: Colors.amber + "30",
  },
  noContactsText: {
    fontFamily: "Inter_400Regular",
    fontSize: 13,
    color: Colors.amber,
  },
  contactRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingVertical: 4,
  },
  contactDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: Colors.green,
  },
  contactName: {
    fontFamily: "Inter_500Medium",
    fontSize: 14,
    color: Colors.textPrimary,
  },
  contactPhone: {
    fontFamily: "Inter_400Regular",
    fontSize: 12,
    color: Colors.textSecondary,
  },
  sentBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  sentText: {
    fontFamily: "Inter_500Medium",
    fontSize: 12,
    color: Colors.green,
  },
  smsPreview: {
    backgroundColor: Colors.surfaceElevated,
    borderRadius: 10,
    padding: 12,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  smsText: {
    fontFamily: "Inter_400Regular",
    fontSize: 13,
    color: Colors.textSecondary,
    lineHeight: 20,
  },
  resolveBtn: {
    width: "100%",
    backgroundColor: Colors.green,
    borderRadius: 16,
    padding: 18,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
    marginTop: 8,
    shadowColor: Colors.green,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.4,
    shadowRadius: 12,
    elevation: 8,
  },
  resolveBtnText: {
    fontFamily: "Inter_700Bold",
    fontSize: 16,
    color: Colors.white,
  },
  resolveHint: {
    fontFamily: "Inter_400Regular",
    fontSize: 12,
    color: Colors.textTertiary,
    textAlign: "center",
    marginTop: 10,
  },
  center: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: 16,
  },
});
