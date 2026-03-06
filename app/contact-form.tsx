import React, { useState, useCallback } from "react";
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  Pressable,
  Platform,
  Alert,
  ScrollView,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { router } from "expo-router";
import { Colors } from "@/constants/colors";
import { useApp } from "@/context/AppContext";

const RELATIONSHIPS = ["Family", "Friend", "Colleague", "Other"];

export default function ContactFormScreen() {
  const insets = useSafeAreaInsets();
  const { addContact } = useApp();
  const isWeb = Platform.OS === "web";
  const topPad = isWeb ? 67 : insets.top;
  const bottomPad = isWeb ? 34 : insets.bottom;

  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [relationship, setRelationship] = useState("Family");
  const [saving, setSaving] = useState(false);

  const handleSave = useCallback(async () => {
    if (!name.trim()) {
      Alert.alert("Missing Name", "Please enter a contact name.");
      return;
    }
    if (!phone.trim()) {
      Alert.alert("Missing Phone", "Please enter a phone number.");
      return;
    }
    if (saving) return;

    setSaving(true);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    try {
      await addContact({ name: name.trim(), phone: phone.trim(), relationship });
      router.back();
    } catch {
      Alert.alert("Error", "Failed to save contact. Please try again.");
    } finally {
      setSaving(false);
    }
  }, [name, phone, relationship, addContact, saving]);

  return (
    <View style={[styles.container, { paddingTop: topPad }]}>
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} style={styles.backBtn} hitSlop={8}>
          <Ionicons name="close" size={22} color={Colors.textPrimary} />
        </Pressable>
        <Text style={styles.title}>Add Contact</Text>
        <Pressable
          onPress={handleSave}
          style={({ pressed }) => [styles.saveBtn, pressed && { opacity: 0.8 }]}
        >
          <Text style={styles.saveBtnText}>{saving ? "..." : "Save"}</Text>
        </Pressable>
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.avatarPreview}>
          <Text style={styles.avatarText}>
            {name ? name.split(" ").slice(0, 2).map((w) => w[0]?.toUpperCase()).join("") : "?"}
          </Text>
        </View>

        <View style={styles.section}>
          <Text style={styles.label}>Full Name</Text>
          <TextInput
            style={styles.input}
            value={name}
            onChangeText={setName}
            placeholder="e.g. Jane Doe"
            placeholderTextColor={Colors.textTertiary}
            autoCapitalize="words"
            returnKeyType="next"
          />
        </View>

        <View style={styles.section}>
          <Text style={styles.label}>Phone Number</Text>
          <TextInput
            style={styles.input}
            value={phone}
            onChangeText={setPhone}
            placeholder="+1 555 000 0000"
            placeholderTextColor={Colors.textTertiary}
            keyboardType="phone-pad"
            returnKeyType="done"
          />
        </View>

        <View style={styles.section}>
          <Text style={styles.label}>Relationship</Text>
          <View style={styles.relGrid}>
            {RELATIONSHIPS.map((rel) => (
              <Pressable
                key={rel}
                onPress={() => {
                  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                  setRelationship(rel);
                }}
                style={[
                  styles.relChip,
                  relationship === rel && styles.relChipActive,
                ]}
              >
                <Text
                  style={[
                    styles.relChipText,
                    relationship === rel && styles.relChipTextActive,
                  ]}
                >
                  {rel}
                </Text>
              </Pressable>
            ))}
          </View>
        </View>

        <View style={styles.infoBox}>
          <Ionicons name="information-circle-outline" size={16} color={Colors.blue} />
          <Text style={styles.infoText}>
            This contact will receive an SMS with your GPS location when you trigger the SOS alert.
          </Text>
        </View>

        <View style={{ height: bottomPad + 20 }} />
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
    paddingHorizontal: 16,
    paddingVertical: 12,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  backBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: Colors.surface,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: Colors.border,
  },
  title: {
    fontFamily: "Inter_600SemiBold",
    fontSize: 17,
    color: Colors.textPrimary,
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
  content: {
    paddingHorizontal: 20,
    paddingTop: 24,
    alignItems: "center",
  },
  avatarPreview: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: Colors.accentGlow,
    borderWidth: 2,
    borderColor: Colors.accent + "50",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 28,
  },
  avatarText: {
    fontFamily: "Inter_700Bold",
    fontSize: 26,
    color: Colors.accent,
  },
  section: {
    width: "100%",
    marginBottom: 20,
    gap: 8,
  },
  label: {
    fontFamily: "Inter_600SemiBold",
    fontSize: 13,
    color: Colors.textSecondary,
    letterSpacing: 0.5,
  },
  input: {
    backgroundColor: Colors.surface,
    borderRadius: 12,
    padding: 14,
    fontFamily: "Inter_400Regular",
    fontSize: 15,
    color: Colors.textPrimary,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  relGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  relChip: {
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: 24,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  relChipActive: {
    backgroundColor: Colors.accentGlow,
    borderColor: Colors.accent + "60",
  },
  relChipText: {
    fontFamily: "Inter_500Medium",
    fontSize: 14,
    color: Colors.textSecondary,
  },
  relChipTextActive: {
    color: Colors.accent,
  },
  infoBox: {
    width: "100%",
    flexDirection: "row",
    gap: 10,
    backgroundColor: Colors.blueGlow,
    padding: 14,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: Colors.blue + "30",
    marginTop: 8,
  },
  infoText: {
    flex: 1,
    fontFamily: "Inter_400Regular",
    fontSize: 13,
    color: Colors.textSecondary,
    lineHeight: 20,
  },
});
