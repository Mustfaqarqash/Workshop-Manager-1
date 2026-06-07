import { Feather } from "@expo/vector-icons";
import { Redirect, router } from "expo-router";
import React, { useCallback, useState } from "react";
import {
  ActivityIndicator,
  Platform,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useCustomer, type OilChangeInfo } from "@/context/CustomerContext";
import { useColors } from "@/hooks/useColors";

const TYPE_LABEL: Record<string, string> = { vito: "Vito", sprinter: "Sprinter", atego: "Atego" };

function OilStatusCard({
  oil,
  onPress,
}: {
  oil: OilChangeInfo | null;
  onPress: () => void;
}) {
  const colors = useColors();

  if (!oil) {
    return (
      <TouchableOpacity
        style={[styles.oilCard, { backgroundColor: colors.card, borderColor: colors.border }]}
        onPress={onPress}
        activeOpacity={0.8}
      >
        <View style={[styles.statusDot, { backgroundColor: colors.muted }]} />
        <View style={styles.oilTextBlock}>
          <Text style={[styles.oilTitle, { color: colors.mutedForeground }]}>No oil record</Text>
          <Text style={[styles.oilSub, { color: colors.mutedForeground }]}>
            Visit us for your first oil service
          </Text>
        </View>
        <Feather name="chevron-right" size={18} color={colors.mutedForeground} />
      </TouchableOpacity>
    );
  }

  const statusColor =
    oil.status === "ok" ? colors.success : oil.status === "warning" ? colors.warning : colors.destructive;
  const statusLabel = oil.status === "ok" ? "OK" : oil.status === "warning" ? "Due Soon" : "OVERDUE";
  const kmText =
    oil.kmRemaining != null
      ? oil.kmRemaining > 0
        ? `${oil.kmRemaining.toLocaleString()} km to next change`
        : `${Math.abs(oil.kmRemaining).toLocaleString()} km overdue`
      : `Next at ${oil.nextChangeMileage.toLocaleString()} km`;

  return (
    <TouchableOpacity
      style={[styles.oilCard, { backgroundColor: colors.card, borderColor: statusColor, borderWidth: 1.5 }]}
      onPress={onPress}
      activeOpacity={0.8}
    >
      <View style={[styles.statusDot, { backgroundColor: statusColor }]} />
      <View style={styles.oilTextBlock}>
        <View style={styles.oilRow}>
          <View style={[styles.pill, { backgroundColor: statusColor + "25" }]}>
            <Text style={[styles.pillText, { color: statusColor }]}>{statusLabel}</Text>
          </View>
          {oil.oilType ? (
            <Text style={[styles.oilType, { color: colors.mutedForeground }]}>{oil.oilType}</Text>
          ) : null}
        </View>
        <Text style={[styles.oilTitle, { color: colors.foreground }]}>{kmText}</Text>
        <Text style={[styles.oilSub, { color: colors.mutedForeground }]}>
          Next change: {oil.nextChangeMileage.toLocaleString()} km
        </Text>
      </View>
      <Feather name="chevron-right" size={18} color={colors.mutedForeground} />
    </TouchableOpacity>
  );
}

export default function HomeScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { session, isLoading, signOut, refreshSession } = useCustomer();
  const [refreshing, setRefreshing] = useState(false);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await refreshSession();
    setRefreshing(false);
  }, [refreshSession]);

  if (isLoading) {
    return (
      <View style={[styles.center, { backgroundColor: colors.background }]}>
        <ActivityIndicator color={colors.primary} />
      </View>
    );
  }

  if (!session) return <Redirect href="/" />;

  const { vehicle, customer, latestOilChange } = session;

  return (
    <ScrollView
      style={{ backgroundColor: colors.background }}
      contentContainerStyle={[
        styles.container,
        {
          paddingTop: insets.top + (Platform.OS === "web" ? 67 : 20),
          paddingBottom: insets.bottom + (Platform.OS === "web" ? 84 : 100),
        },
      ]}
      refreshControl={
        <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primary} />
      }
      showsVerticalScrollIndicator={false}
    >
      {/* Header */}
      <View style={styles.header}>
        <View>
          <Text style={[styles.greeting, { color: colors.mutedForeground }]}>Welcome back</Text>
          <Text style={[styles.customerName, { color: colors.foreground }]} numberOfLines={1}>
            {customer.fullName}
          </Text>
        </View>
        <TouchableOpacity
          style={[styles.iconBtn, { backgroundColor: colors.muted }]}
          onPress={signOut}
          hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
        >
          <Feather name="log-out" size={18} color={colors.mutedForeground} />
        </TouchableOpacity>
      </View>

      {/* Vehicle card */}
      <View style={[styles.vehicleCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
        <View style={styles.vehicleCardTop}>
          <View style={[styles.typeBadge, { backgroundColor: colors.primary + "20" }]}>
            <Text style={[styles.typeBadgeText, { color: colors.primary }]}>
              {TYPE_LABEL[vehicle.type] ?? vehicle.type}
            </Text>
          </View>
          <Text style={[styles.vehicleIdText, { color: colors.mutedForeground }]}>
            {vehicle.vehicleId}
          </Text>
        </View>
        <Text style={[styles.plateText, { color: colors.foreground }]}>{vehicle.plate}</Text>
        <View style={styles.metaRow}>
          <Text style={[styles.metaText, { color: colors.mutedForeground }]}>{vehicle.year}</Text>
          {vehicle.color ? (
            <Text style={[styles.metaText, { color: colors.mutedForeground }]}>{vehicle.color}</Text>
          ) : null}
          {vehicle.currentMileage != null ? (
            <Text style={[styles.metaText, { color: colors.mutedForeground }]}>
              {vehicle.currentMileage.toLocaleString()} km
            </Text>
          ) : null}
        </View>
      </View>

      {/* Oil status */}
      <Text style={[styles.sectionLabel, { color: colors.mutedForeground }]}>OIL STATUS</Text>
      <OilStatusCard oil={latestOilChange} onPress={() => router.push("/(tabs)/oil")} />

      {/* Service history shortcut */}
      <Text style={[styles.sectionLabel, { color: colors.mutedForeground }]}>SERVICE</Text>
      <TouchableOpacity
        style={[styles.serviceLink, { backgroundColor: colors.card, borderColor: colors.border }]}
        onPress={() => router.push("/(tabs)/history")}
        activeOpacity={0.8}
      >
        <View style={[styles.serviceLinkIcon, { backgroundColor: colors.primary + "15" }]}>
          <Feather name="clipboard" size={18} color={colors.primary} />
        </View>
        <Text style={[styles.serviceLinkText, { color: colors.foreground }]}>Service Records</Text>
        <Feather name="chevron-right" size={18} color={colors.mutedForeground} />
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: "center", justifyContent: "center" },
  container: { paddingHorizontal: 20, gap: 10 },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    marginBottom: 8,
  },
  greeting: { fontSize: 13, fontFamily: "Inter_400Regular" },
  customerName: { fontSize: 22, fontFamily: "Inter_700Bold", marginTop: 2, maxWidth: 220 },
  iconBtn: { width: 36, height: 36, borderRadius: 18, alignItems: "center", justifyContent: "center" },
  vehicleCard: { borderRadius: 12, borderWidth: 1, padding: 20, gap: 6 },
  vehicleCardTop: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  typeBadge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 6 },
  typeBadgeText: {
    fontSize: 11,
    fontFamily: "Inter_600SemiBold",
    letterSpacing: 0.8,
    textTransform: "uppercase",
  },
  vehicleIdText: { fontSize: 12, fontFamily: "Inter_400Regular" },
  plateText: { fontSize: 36, fontFamily: "Inter_700Bold", letterSpacing: 3 },
  metaRow: { flexDirection: "row", gap: 12, marginTop: 2 },
  metaText: { fontSize: 13, fontFamily: "Inter_400Regular" },
  sectionLabel: {
    fontSize: 11,
    fontFamily: "Inter_600SemiBold",
    letterSpacing: 1,
    marginTop: 10,
  },
  oilCard: {
    borderRadius: 12,
    borderWidth: 1,
    padding: 16,
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
  },
  statusDot: { width: 10, height: 10, borderRadius: 5 },
  oilTextBlock: { flex: 1, gap: 4 },
  oilRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  pill: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 5 },
  pillText: { fontSize: 10, fontFamily: "Inter_700Bold", letterSpacing: 0.8, textTransform: "uppercase" },
  oilType: { fontSize: 12, fontFamily: "Inter_400Regular" },
  oilTitle: { fontSize: 15, fontFamily: "Inter_600SemiBold" },
  oilSub: { fontSize: 12, fontFamily: "Inter_400Regular" },
  serviceLink: {
    borderRadius: 12,
    borderWidth: 1,
    padding: 16,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  serviceLinkIcon: { width: 36, height: 36, borderRadius: 8, alignItems: "center", justifyContent: "center" },
  serviceLinkText: { flex: 1, fontSize: 15, fontFamily: "Inter_500Medium" },
});
