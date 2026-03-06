import React, { useCallback } from "react";
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  Pressable,
  Platform,
  Alert,
  Linking,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { Colors } from "@/constants/colors";
import { useApp } from "@/context/AppContext";
import type { SosEvent } from "@/shared/schema";

function formatTime(iso: string): string {
  const d = new Date(iso);
  return d.toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  });
}

function formatCoords(lat: number, lng: number): string {
  return `${lat.toFixed(4)}, ${lng.toFixed(4)}`;
}

function HistoryCard({
  event,
  onDelete,
}: {
  event: SosEvent;
  onDelete: (id: string) => void;
}) {
  const isResolved = !!event.resolvedAt;

  const handleMapOpen = useCallback(() => {
    Linking.openURL(event.mapsUrl);
  }, [event.mapsUrl]);

  const handleDelete = useCallback(() => {
    Alert.alert("Delete Record", "Remove this SOS event from history?", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Delete",
        style: "destructive",
        onPress: () => {
          Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
          onDelete(event.id);
        },
      },
    ]);
  }, [event, onDelete]);

  return (
    <View style={[styles.card, isResolved && styles.cardResolved]}>
      <View style={styles.cardHeader}>
        <View
          style={[
            styles.statusDot,
            { backgroundColor: isResolved ? Colors.green : Colors.accent },
          ]}
        />
        <Text style={styles.cardTime}>{formatTime(event.timestamp)}</Text>
        <View style={styles.cardHeaderRight}>
          {event.audioAvailable && (
            <View style={styles.audioBadge}>
              <Ionicons name="mic" size={11} color={Colors.blue} />
              <Text style={styles.audioBadgeText}>Audio</Text>
            </View>
          )}
          {isResolved ? (
            <View style={styles.resolvedBadge}>
              <Text style={styles.resolvedBadgeText}>Resolved</Text>
            </View>
          ) : (
            <View style={styles.activeBadge}>
              <Text style={styles.activeBadgeText}>Active</Text>
            </View>
          )}
        </View>
      </View>

      <View style={styles.locationRow}>
        <Ionicons name="location-outline" size={14} color={Colors.textTertiary} />
        <Text style={styles.coordsText}>{formatCoords(event.latitude, event.longitude)}</Text>
      </View>

      {event.resolvedAt && (
        <View style={styles.resolvedRow}>
          <Ionicons name="checkmark-circle-outline" size={14} color={Colors.green} />
          <Text style={styles.resolvedText}>Resolved {formatTime(event.resolvedAt)}</Text>
        </View>
      )}

      <View style={styles.cardActions}>
        <Pressable
          onPress={handleMapOpen}
          style={({ pressed }) => [styles.actionBtn, pressed && { opacity: 0.7 }]}
        >
          <Ionicons name="map-outline" size={15} color={Colors.blue} />
          <Text style={[styles.actionText, { color: Colors.blue }]}>Open Map</Text>
        </Pressable>
        <Pressable
          onPress={handleDelete}
          style={({ pressed }) => [styles.actionBtn, pressed && { opacity: 0.7 }]}
        >
          <Ionicons name="trash-outline" size={15} color={Colors.textTertiary} />
          <Text style={[styles.actionText, { color: Colors.textTertiary }]}>Delete</Text>
        </Pressable>
      </View>
    </View>
  );
}

export default function HistoryScreen() {
  const insets = useSafeAreaInsets();
  const { sosHistory, deleteSosEvent, loadHistory } = useApp();
  const isWeb = Platform.OS === "web";
  const topPad = isWeb ? 67 : insets.top;

  const handleDelete = useCallback(
    async (id: string) => {
      try {
        await deleteSosEvent(id);
      } catch {}
    },
    [deleteSosEvent]
  );

  const activeCount = sosHistory.filter((e) => !e.resolvedAt).length;

  return (
    <View style={[styles.container, { paddingTop: topPad }]}>
      <View style={styles.header}>
        <View>
          <Text style={styles.title}>SOS History</Text>
          <Text style={styles.subtitle}>
            {activeCount > 0 ? `${activeCount} active alert${activeCount > 1 ? "s" : ""}` : "All clear"}
          </Text>
        </View>
        {sosHistory.length > 0 && (
          <View style={styles.countBadge}>
            <Text style={styles.countText}>{sosHistory.length}</Text>
          </View>
        )}
      </View>

      <FlatList
        data={sosHistory}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => (
          <HistoryCard event={item} onDelete={handleDelete} />
        )}
        contentContainerStyle={[
          styles.listContent,
          sosHistory.length === 0 && styles.emptyContainer,
        ]}
        ItemSeparatorComponent={() => <View style={{ height: 10 }} />}
        showsVerticalScrollIndicator={false}
        onRefresh={loadHistory}
        refreshing={false}
        ListEmptyComponent={
          <View style={styles.empty}>
            <View style={styles.emptyIcon}>
              <Ionicons name="shield-checkmark-outline" size={40} color={Colors.green} />
            </View>
            <Text style={styles.emptyTitle}>All Clear</Text>
            <Text style={styles.emptyText}>No SOS events have been recorded. Stay safe!</Text>
          </View>
        }
        ListFooterComponent={<View style={{ height: isWeb ? 34 : 100 }} />}
      />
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
  subtitle: {
    fontFamily: "Inter_400Regular",
    fontSize: 13,
    color: Colors.textSecondary,
    marginTop: 2,
  },
  countBadge: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: Colors.accentGlow,
    borderWidth: 1,
    borderColor: Colors.accent + "40",
    alignItems: "center",
    justifyContent: "center",
  },
  countText: {
    fontFamily: "Inter_700Bold",
    fontSize: 15,
    color: Colors.accent,
  },
  listContent: {
    paddingHorizontal: 16,
  },
  emptyContainer: {
    flex: 1,
  },
  card: {
    backgroundColor: Colors.surface,
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: Colors.border,
    gap: 10,
  },
  cardResolved: {
    opacity: 0.7,
  },
  cardHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  statusDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  cardTime: {
    fontFamily: "Inter_600SemiBold",
    fontSize: 14,
    color: Colors.textPrimary,
    flex: 1,
  },
  cardHeaderRight: {
    flexDirection: "row",
    gap: 6,
    alignItems: "center",
  },
  audioBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 3,
    backgroundColor: Colors.blueGlow,
    borderRadius: 6,
    paddingHorizontal: 6,
    paddingVertical: 3,
    borderWidth: 1,
    borderColor: Colors.blue + "30",
  },
  audioBadgeText: {
    fontFamily: "Inter_500Medium",
    fontSize: 10,
    color: Colors.blue,
  },
  resolvedBadge: {
    backgroundColor: Colors.greenGlow,
    borderRadius: 6,
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderWidth: 1,
    borderColor: Colors.green + "30",
  },
  resolvedBadgeText: {
    fontFamily: "Inter_500Medium",
    fontSize: 10,
    color: Colors.green,
  },
  activeBadge: {
    backgroundColor: Colors.accentGlow,
    borderRadius: 6,
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderWidth: 1,
    borderColor: Colors.accent + "40",
  },
  activeBadgeText: {
    fontFamily: "Inter_500Medium",
    fontSize: 10,
    color: Colors.accent,
  },
  locationRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  coordsText: {
    fontFamily: "Inter_400Regular",
    fontSize: 12,
    color: Colors.textTertiary,
    fontVariant: ["tabular-nums"],
  },
  resolvedRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  resolvedText: {
    fontFamily: "Inter_400Regular",
    fontSize: 12,
    color: Colors.green,
  },
  cardActions: {
    flexDirection: "row",
    gap: 12,
    paddingTop: 4,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
  },
  actionBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingVertical: 4,
  },
  actionText: {
    fontFamily: "Inter_500Medium",
    fontSize: 13,
  },
  empty: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 32,
    paddingTop: 60,
    gap: 12,
  },
  emptyIcon: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: Colors.greenGlow,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: Colors.green + "30",
    marginBottom: 8,
  },
  emptyTitle: {
    fontFamily: "Inter_600SemiBold",
    fontSize: 20,
    color: Colors.textPrimary,
  },
  emptyText: {
    fontFamily: "Inter_400Regular",
    fontSize: 14,
    color: Colors.textSecondary,
    textAlign: "center",
    lineHeight: 22,
  },
});
