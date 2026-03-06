import React, { useState, useEffect, useCallback } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TextInput,
  Switch,
  Pressable,
  Platform,
  Alert,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { Colors } from "@/constants/colors";
import { useApp } from "@/context/AppContext";

function SectionHeader({ title }: { title: string }) {
  return (
    <Text style={styles.sectionHeader}>{title}</Text>
  );
}

function SettingRow({
  icon,
  iconColor,
  label,
  description,
  children,
}: {
  icon: string;
  iconColor: string;
  label: string;
  description?: string;
  children?: React.ReactNode;
}) {
  return (
    <View style={styles.settingRow}>
      <View style={[styles.settingIcon, { backgroundColor: iconColor + "20" }]}>
        <Ionicons name={icon as any} size={18} color={iconColor} />
      </View>
      <View style={styles.settingContent}>
        <Text style={styles.settingLabel}>{label}</Text>
        {description ? <Text style={styles.settingDesc}>{description}</Text> : null}
      </View>
      {children}
    </View>
  );
}

export default function SettingsScreen() {
  const insets = useSafeAreaInsets();
  const { settings, updateSettings, bleStatus, startScan, disconnect } = useApp();
  const isWeb = Platform.OS === "web";
  const topPad = isWeb ? 67 : insets.top;

  const [deviceName, setDeviceName] = useState(settings.deviceName);
  const [smsTemplate, setSmsTemplate] = useState(settings.smsTemplate);
  const [autoSend, setAutoSend] = useState(settings.autoSendSms);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setDeviceName(settings.deviceName);
    setSmsTemplate(settings.smsTemplate);
    setAutoSend(settings.autoSendSms);
  }, [settings]);

  const handleSave = useCallback(async () => {
    if (saving) return;
    setSaving(true);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    try {
      await updateSettings({
        deviceName,
        smsTemplate,
        autoSendSms: autoSend,
      });
      Alert.alert("Saved", "Settings updated successfully");
    } catch {
      Alert.alert("Error", "Failed to save settings");
    } finally {
      setSaving(false);
    }
  }, [deviceName, smsTemplate, autoSend, updateSettings, saving]);

  const handleToggleAutoSend = useCallback((val: boolean) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setAutoSend(val);
  }, []);

  return (
    <View style={[styles.container, { paddingTop: topPad }]}>
      <View style={styles.header}>
        <Text style={styles.title}>Settings</Text>
        <Pressable
          onPress={handleSave}
          style={({ pressed }) => [styles.saveBtn, pressed && { opacity: 0.8 }]}
        >
          <Text style={styles.saveBtnText}>{saving ? "Saving..." : "Save"}</Text>
        </Pressable>
      </View>

      <ScrollView
        contentInsetAdjustmentBehavior="automatic"
        showsVerticalScrollIndicator={false}
      >
        <SectionHeader title="Device" />
        <View style={styles.card}>
          <SettingRow
            icon="hardware-chip-outline"
            iconColor={Colors.blue}
            label="Device Name"
            description="Name shown when scanning for bracelet"
          />
          <TextInput
            style={styles.input}
            value={deviceName}
            onChangeText={setDeviceName}
            placeholderTextColor={Colors.textTertiary}
            placeholder="e.g. SafeBand-001"
            autoCorrect={false}
          />
        </View>

        <SectionHeader title="Bluetooth" />
        <View style={styles.card}>
          <SettingRow
            icon="bluetooth"
            iconColor={bleStatus === "connected" ? Colors.green : Colors.textTertiary}
            label="Bracelet Connection"
            description={
              bleStatus === "connected"
                ? "Connected and ready"
                : bleStatus === "scanning"
                ? "Searching for bracelet..."
                : bleStatus === "connecting"
                ? "Pairing..."
                : "Not connected"
            }
          >
            <Pressable
              onPress={() => {
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
                if (bleStatus === "connected") {
                  disconnect();
                } else if (bleStatus === "disconnected") {
                  startScan();
                }
              }}
              style={[
                styles.bleBtn,
                bleStatus === "connected" && styles.bleBtnActive,
              ]}
            >
              <Text
                style={[
                  styles.bleBtnText,
                  bleStatus === "connected" && { color: Colors.green },
                ]}
              >
                {bleStatus === "disconnected" && "Scan"}
                {bleStatus === "scanning" && "..."}
                {bleStatus === "connecting" && "..."}
                {bleStatus === "connected" && "Disconnect"}
              </Text>
            </Pressable>
          </SettingRow>
        </View>

        <SectionHeader title="SOS Alerts" />
        <View style={styles.card}>
          <SettingRow
            icon="send-outline"
            iconColor={Colors.accent}
            label="Auto-send SMS"
            description="Automatically send SMS to all contacts on SOS"
          >
            <Switch
              value={autoSend}
              onValueChange={handleToggleAutoSend}
              trackColor={{ false: Colors.border, true: Colors.accent + "80" }}
              thumbColor={autoSend ? Colors.accent : Colors.textTertiary}
            />
          </SettingRow>
        </View>

        <SectionHeader title="SMS Template" />
        <View style={styles.card}>
          <Text style={styles.templateHint}>
            Use <Text style={{ color: Colors.accent }}>{"{location}"}</Text> to include the Google Maps link.
          </Text>
          <TextInput
            style={[styles.input, styles.templateInput]}
            value={smsTemplate}
            onChangeText={setSmsTemplate}
            placeholderTextColor={Colors.textTertiary}
            placeholder="SOS! I need help. My location: {location}"
            multiline
            numberOfLines={4}
            textAlignVertical="top"
          />
        </View>

        <SectionHeader title="About" />
        <View style={styles.card}>
          <SettingRow
            icon="shield-checkmark-outline"
            iconColor={Colors.accent}
            label="SafeBand"
            description="Emergency Safety System v1.0"
          />
          <View style={styles.divider} />
          <SettingRow
            icon="information-circle-outline"
            iconColor={Colors.blue}
            label="How it Works"
            description="Bracelet stays in idle mode. When you press the SOS button, GPS activates and your location is sent to emergency contacts."
          />
        </View>

        <View style={{ height: isWeb ? 34 : 100 }} />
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
  title: {
    fontFamily: "Inter_700Bold",
    fontSize: 26,
    color: Colors.textPrimary,
    letterSpacing: -0.5,
  },
  saveBtn: {
    backgroundColor: Colors.accent,
    paddingHorizontal: 18,
    paddingVertical: 8,
    borderRadius: 20,
  },
  saveBtnText: {
    fontFamily: "Inter_600SemiBold",
    fontSize: 14,
    color: Colors.white,
  },
  sectionHeader: {
    fontFamily: "Inter_600SemiBold",
    fontSize: 12,
    color: Colors.textTertiary,
    letterSpacing: 1,
    textTransform: "uppercase",
    marginHorizontal: 24,
    marginTop: 20,
    marginBottom: 8,
  },
  card: {
    marginHorizontal: 16,
    backgroundColor: Colors.surface,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: 4,
    overflow: "hidden",
  },
  settingRow: {
    flexDirection: "row",
    alignItems: "center",
    padding: 12,
    gap: 12,
    minHeight: 56,
  },
  settingIcon: {
    width: 36,
    height: 36,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
  },
  settingContent: {
    flex: 1,
    gap: 2,
  },
  settingLabel: {
    fontFamily: "Inter_500Medium",
    fontSize: 14,
    color: Colors.textPrimary,
  },
  settingDesc: {
    fontFamily: "Inter_400Regular",
    fontSize: 12,
    color: Colors.textSecondary,
    lineHeight: 18,
  },
  input: {
    backgroundColor: Colors.surfaceElevated,
    borderRadius: 10,
    padding: 12,
    margin: 8,
    fontFamily: "Inter_400Regular",
    fontSize: 14,
    color: Colors.textPrimary,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  templateInput: {
    height: 100,
    lineHeight: 20,
  },
  templateHint: {
    fontFamily: "Inter_400Regular",
    fontSize: 12,
    color: Colors.textSecondary,
    paddingHorizontal: 12,
    paddingTop: 10,
  },
  bleBtn: {
    backgroundColor: Colors.surfaceElevated,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  bleBtnActive: {
    borderColor: Colors.green + "50",
    backgroundColor: Colors.greenGlow,
  },
  bleBtnText: {
    fontFamily: "Inter_500Medium",
    fontSize: 12,
    color: Colors.textSecondary,
  },
  divider: {
    height: 1,
    backgroundColor: Colors.border,
    marginHorizontal: 12,
  },
});
