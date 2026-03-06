import React, { useCallback, useRef, useEffect } from "react";
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  ScrollView,
  Platform,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withRepeat,
  withTiming,
  withSequence,
  interpolate,
  Easing,
} from "react-native-reanimated";
import { Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import * as Location from "expo-location";
import { router } from "expo-router";
import { Colors } from "@/constants/colors";
import { useApp } from "@/context/AppContext";
import type { BleStatus } from "@/context/AppContext";

function PulseRing({ color, delay = 0 }: { color: string; delay?: number }) {
  const scale = useSharedValue(1);
  const opacity = useSharedValue(0.6);

  useEffect(() => {
    scale.value = withRepeat(
      withSequence(
        withTiming(1, { duration: delay }),
        withTiming(2, { duration: 1200, easing: Easing.out(Easing.ease) }),
      ),
      -1,
      false
    );
    opacity.value = withRepeat(
      withSequence(
        withTiming(0.5, { duration: delay }),
        withTiming(0, { duration: 1200, easing: Easing.out(Easing.ease) }),
      ),
      -1,
      false
    );
  }, []);

  const animStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
    opacity: opacity.value,
  }));

  return (
    <Animated.View
      style={[
        {
          position: "absolute",
          width: 160,
          height: 160,
          borderRadius: 80,
          borderWidth: 2,
          borderColor: color,
        },
        animStyle,
      ]}
    />
  );
}

function BleStatusBadge({ status }: { status: BleStatus }) {
  const config: Record<BleStatus, { label: string; color: string; icon: string }> = {
    disconnected: { label: "Disconnected", color: Colors.textTertiary, icon: "bluetooth-outline" },
    scanning: { label: "Scanning...", color: Colors.amber, icon: "search-outline" },
    connecting: { label: "Connecting...", color: Colors.blue, icon: "radio-outline" },
    connected: { label: "Connected", color: Colors.green, icon: "bluetooth" },
  };
  const { label, color, icon } = config[status];
  return (
    <View style={[styles.badge, { borderColor: color + "40", backgroundColor: color + "15" }]}>
      <Ionicons name={icon as any} size={12} color={color} />
      <Text style={[styles.badgeText, { color }]}>{label}</Text>
    </View>
  );
}

function StatCard({ icon, label, value, color }: { icon: string; label: string; value: string; color: string }) {
  return (
    <View style={[styles.statCard, { borderColor: color + "30" }]}>
      <View style={[styles.statIcon, { backgroundColor: color + "20" }]}>
        <Ionicons name={icon as any} size={18} color={color} />
      </View>
      <Text style={styles.statValue}>{value}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </View>
  );
}

export default function DashboardScreen() {
  const insets = useSafeAreaInsets();
  const { bleStatus, batteryLevel, startScan, disconnect, triggerSos, sosHistory } = useApp();

  const isConnected = bleStatus === "connected";
  const shieldScale = useSharedValue(1);

  const shieldAnimStyle = useAnimatedStyle(() => ({
    transform: [{ scale: shieldScale.value }],
  }));

  const handleSosPress = useCallback(async () => {
    if (!isConnected) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
    shieldScale.value = withSequence(
      withTiming(0.92, { duration: 100 }),
      withTiming(1.06, { duration: 150 }),
      withTiming(1, { duration: 100 })
    );

    let latitude = 37.7749;
    let longitude = -122.4194;

    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status === "granted") {
        const loc = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.High });
        latitude = loc.coords.latitude;
        longitude = loc.coords.longitude;
      }
    } catch {}

    await triggerSos(latitude, longitude, false);
    router.push("/sos");
  }, [isConnected, triggerSos]);

  const handleConnectToggle = useCallback(() => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    if (isConnected) {
      disconnect();
    } else if (bleStatus === "disconnected") {
      startScan();
    }
  }, [isConnected, bleStatus, startScan, disconnect]);

  const isWeb = Platform.OS === "web";
  const topPad = isWeb ? 67 : insets.top;

  const activeAlerts = sosHistory.filter((e) => !e.resolvedAt).length;

  return (
    <View style={[styles.container, { paddingTop: topPad }]}>
      <ScrollView contentInsetAdjustmentBehavior="automatic" showsVerticalScrollIndicator={false}>
        <View style={styles.header}>
          <View>
            <Text style={styles.appName}>SafeBand</Text>
            <Text style={styles.subtitle}>Emergency Safety System</Text>
          </View>
          <BleStatusBadge status={bleStatus} />
        </View>

        {/* Main SOS Button */}
        <View style={styles.sosCenter}>
          {isConnected && (
            <>
              <PulseRing color={Colors.accent} delay={0} />
              <PulseRing color={Colors.accent} delay={400} />
              <PulseRing color={Colors.accent} delay={800} />
            </>
          )}
          <Animated.View style={shieldAnimStyle}>
            <Pressable
              onPress={handleSosPress}
              disabled={!isConnected}
              style={({ pressed }) => [
                styles.sosButton,
                isConnected && styles.sosButtonActive,
                !isConnected && styles.sosButtonDisabled,
                pressed && isConnected && { opacity: 0.85 },
              ]}
            >
              <Ionicons
                name="alert-circle"
                size={52}
                color={isConnected ? Colors.white : Colors.textTertiary}
              />
              <Text style={[styles.sosLabel, !isConnected && { color: Colors.textTertiary }]}>
                SOS
              </Text>
              {!isConnected && (
                <Text style={styles.sosHint}>Connect bracelet first</Text>
              )}
            </Pressable>
          </Animated.View>
        </View>

        {/* Stats Row */}
        <View style={styles.statsRow}>
          <StatCard
            icon="battery-half"
            label="Bracelet"
            value={isConnected ? `${batteryLevel}%` : "--"}
            color={batteryLevel > 30 ? Colors.green : Colors.accent}
          />
          <StatCard
            icon="warning"
            label="Active Alerts"
            value={activeAlerts > 0 ? `${activeAlerts}` : "0"}
            color={activeAlerts > 0 ? Colors.accent : Colors.textSecondary}
          />
          <StatCard
            icon="time"
            label="Total SOS"
            value={String(sosHistory.length)}
            color={Colors.blue}
          />
        </View>

        {/* Connect Button */}
        <Pressable
          onPress={handleConnectToggle}
          disabled={bleStatus === "scanning" || bleStatus === "connecting"}
          style={({ pressed }) => [
            styles.connectBtn,
            isConnected && styles.connectBtnActive,
            pressed && { opacity: 0.8 },
          ]}
        >
          <Ionicons
            name={isConnected ? "bluetooth" : "bluetooth-outline"}
            size={20}
            color={isConnected ? Colors.green : Colors.textSecondary}
          />
          <Text style={[styles.connectBtnText, isConnected && { color: Colors.green }]}>
            {bleStatus === "disconnected" && "Scan for Bracelet"}
            {bleStatus === "scanning" && "Scanning..."}
            {bleStatus === "connecting" && "Connecting..."}
            {bleStatus === "connected" && "Disconnect"}
          </Text>
        </Pressable>

        {/* Info Card */}
        <View style={styles.infoCard}>
          <View style={styles.infoRow}>
            <Ionicons name="information-circle-outline" size={16} color={Colors.blue} />
            <Text style={styles.infoText}>
              Bracelet is in idle mode. GPS and microphone are OFF to save battery. Press the bracelet button to trigger SOS.
            </Text>
          </View>
        </View>

        <View style={{ height: Platform.OS === "web" ? 34 : 100 }} />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  header: {
    paddingHorizontal: 24,
    paddingTop: 8,
    paddingBottom: 16,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  appName: {
    fontFamily: "Inter_700Bold",
    fontSize: 28,
    color: Colors.textPrimary,
    letterSpacing: -0.5,
  },
  subtitle: {
    fontFamily: "Inter_400Regular",
    fontSize: 13,
    color: Colors.textSecondary,
    marginTop: 2,
  },
  badge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 20,
    borderWidth: 1,
  },
  badgeText: {
    fontFamily: "Inter_500Medium",
    fontSize: 11,
  },
  sosCenter: {
    alignItems: "center",
    justifyContent: "center",
    height: 240,
    marginVertical: 16,
  },
  sosButton: {
    width: 160,
    height: 160,
    borderRadius: 80,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: Colors.surfaceElevated,
    borderWidth: 2,
    borderColor: Colors.border,
    gap: 4,
  },
  sosButtonActive: {
    backgroundColor: Colors.accent,
    borderColor: Colors.accent,
    shadowColor: Colors.accent,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.6,
    shadowRadius: 24,
    elevation: 12,
  },
  sosButtonDisabled: {
    opacity: 0.6,
  },
  sosLabel: {
    fontFamily: "Inter_700Bold",
    fontSize: 22,
    color: Colors.white,
    letterSpacing: 4,
  },
  sosHint: {
    fontFamily: "Inter_400Regular",
    fontSize: 10,
    color: Colors.textTertiary,
    textAlign: "center",
    marginTop: 2,
  },
  statsRow: {
    flexDirection: "row",
    paddingHorizontal: 16,
    gap: 10,
    marginBottom: 16,
  },
  statCard: {
    flex: 1,
    backgroundColor: Colors.surface,
    borderRadius: 14,
    padding: 14,
    alignItems: "center",
    gap: 6,
    borderWidth: 1,
  },
  statIcon: {
    width: 36,
    height: 36,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
  },
  statValue: {
    fontFamily: "Inter_700Bold",
    fontSize: 18,
    color: Colors.textPrimary,
  },
  statLabel: {
    fontFamily: "Inter_400Regular",
    fontSize: 11,
    color: Colors.textTertiary,
    textAlign: "center",
  },
  connectBtn: {
    marginHorizontal: 16,
    backgroundColor: Colors.surface,
    borderRadius: 14,
    padding: 16,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
    borderWidth: 1,
    borderColor: Colors.border,
    marginBottom: 12,
  },
  connectBtnActive: {
    borderColor: Colors.green + "50",
    backgroundColor: Colors.greenGlow,
  },
  connectBtnText: {
    fontFamily: "Inter_600SemiBold",
    fontSize: 15,
    color: Colors.textSecondary,
  },
  infoCard: {
    marginHorizontal: 16,
    backgroundColor: Colors.blueGlow,
    borderRadius: 14,
    padding: 14,
    borderWidth: 1,
    borderColor: Colors.blue + "30",
    marginBottom: 12,
  },
  infoRow: {
    flexDirection: "row",
    gap: 10,
    alignItems: "flex-start",
  },
  infoText: {
    flex: 1,
    fontFamily: "Inter_400Regular",
    fontSize: 13,
    color: Colors.textSecondary,
    lineHeight: 20,
  },
});
