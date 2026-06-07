import { Feather } from "@expo/vector-icons";
import { useCustomerOilHistory } from "@workspace/api-client-react";
import { Redirect } from "expo-router";
import React, { useCallback, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  Platform,
  RefreshControl,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useCustomer } from "@/context/CustomerContext";
import { useColors } from "@/hooks/useColors";

type OilEntry = {
  id: number;
  mileageAtChange: number;
  nextChangeMileage: number;
  changeDate: string;
  nextChangeDate?: string | null;
  oilType?: string | null;
  oilSpec?: string | null;
  kmSinceChange?: number | null;
  kmRemaining?: number | null;
  currentMileage?: number | null;
  status?: "ok" | "warning" | "overdue" | null;
};

function StatusGauge({ entry, colors }: { entry: OilEntry; colors: ReturnType<typeof useColors> }) {
  const total = (entry.kmSinceChange ?? 0) + Math.max(entry.kmRemaining ?? 0, 0);
  const used = entry.kmSinceChange ?? 0;
  const fillRatio = total > 0 ? Math.min(used / total, 1) : 0;
  const statusColor =
    entry.status === "ok" ? colors.success : entry.status === "warning" ? colors.warning : colors.destructive;
  const statusLabel =
    entry.status === "ok" ? "Good" : entry.status === "warning" ? "Due Soon" : "Overdue";

  const kmText =
    entry.kmRemaining != null
      ? entry.kmRemaining > 0
        ? `${entry.kmRemaining.toLocaleString()} km remaining`
        : `${Math.abs(entry.kmRemaining).toLocaleString()} km overdue`
      : `—`;

  return (
    <View style={[styles.gaugeCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
      {/* Status header */}
      <View style={styles.gaugeHeader}>
        <View>
          <Text style={[styles.gaugeTitle, { color: colors.foreground }]}>Oil Status</Text>
          {entry.oilType ? (
            <Text style={[styles.gaugeSub, { color: colors.mutedForeground }]}>
              {entry.oilType}{entry.oilSpec ? ` · ${entry.oilSpec}` : ""}
            </Text>
          ) : null}
        </View>
        <View style={[styles.statusBadge, { backgroundColor: statusColor + "20" }]}>
          <View style={[styles.statusDotSmall, { backgroundColor: statusColor }]} />
          <Text style={[styles.statusBadgeText, { color: statusColor }]}>{statusLabel}</Text>
        </View>
      </View>

      {/* Progress bar */}
      <View style={[styles.barTrack, { backgroundColor: colors.muted }]}>
        <View
          style={[
            styles.barFill,
            {
              width: `${Math.round(fillRatio * 100)}%` as `${number}%`,
              backgroundColor: statusColor,
            },
          ]}
        />
      </View>
      <View style={styles.barLabels}>
        <Text style={[styles.barLabel, { color: colors.mutedForeground }]}>
          Changed: {entry.mileageAtChange.toLocaleString()} km
        </Text>
        <Text style={[styles.barLabel, { color: colors.mutedForeground }]}>
          Next: {entry.nextChangeMileage.toLocaleString()} km
        </Text>
      </View>

      {/* KM remaining */}
      <Text style={[styles.kmRemaining, { color: statusColor }]}>{kmText}</Text>

      {/* Change date */}
      <View style={styles.datesRow}>
        <View style={styles.dateItem}>
          <Text style={[styles.dateLabel, { color: colors.mutedForeground }]}>Last changed</Text>
          <Text style={[styles.dateValue, { color: colors.foreground }]}>
            {new Date(entry.changeDate).toLocaleDateString("en-GB", {
              day: "numeric",
              month: "short",
              year: "numeric",
            })}
          </Text>
        </View>
        {entry.nextChangeDate ? (
          <View style={styles.dateItem}>
            <Text style={[styles.dateLabel, { color: colors.mutedForeground }]}>Next due</Text>
            <Text style={[styles.dateValue, { color: colors.foreground }]}>
              {new Date(entry.nextChangeDate).toLocaleDateString("en-GB", {
                day: "numeric",
                month: "short",
                year: "numeric",
              })}
            </Text>
          </View>
        ) : null}
      </View>
    </View>
  );
}

function HistoryItem({ entry, colors, isLast }: { entry: OilEntry; colors: ReturnType<typeof useColors>; isLast: boolean }) {
  const statusColor =
    entry.status === "ok" ? colors.success : entry.status === "warning" ? colors.warning : colors.destructive;

  return (
    <View style={[styles.histItem, !isLast && { borderBottomWidth: 1, borderBottomColor: colors.border }]}>
      <View style={[styles.histDot, { backgroundColor: statusColor }]} />
      <View style={{ flex: 1 }}>
        <Text style={[styles.histDate, { color: colors.foreground }]}>
          {new Date(entry.changeDate).toLocaleDateString("en-GB", {
            day: "numeric",
            month: "short",
            year: "numeric",
          })}
        </Text>
        <Text style={[styles.histMeta, { color: colors.mutedForeground }]}>
          {entry.mileageAtChange.toLocaleString()} km
          {entry.oilType ? ` · ${entry.oilType}` : ""}
        </Text>
      </View>
      <Text style={[styles.histNext, { color: colors.mutedForeground }]}>
        Next: {entry.nextChangeMileage.toLocaleString()} km
      </Text>
    </View>
  );
}

export default function OilScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { session, isLoading: sessionLoading } = useCustomer();
  const [refreshing, setRefreshing] = useState(false);

  const vehicleId = session?.vehicle.id ?? 0;
  const { data, isLoading, refetch } = useCustomerOilHistory(vehicleId);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await refetch();
    setRefreshing(false);
  }, [refetch]);

  if (sessionLoading) {
    return (
      <View style={[styles.center, { backgroundColor: colors.background }]}>
        <ActivityIndicator color={colors.primary} />
      </View>
    );
  }

  if (!session) return <Redirect href="/" />;

  const topPad = insets.top + (Platform.OS === "web" ? 67 : 20);
  const bottomPad = insets.bottom + (Platform.OS === "web" ? 84 : 100);

  return (
    <FlatList<OilEntry>
      style={{ backgroundColor: colors.background }}
      contentContainerStyle={{ paddingTop: topPad, paddingBottom: bottomPad, paddingHorizontal: 20, gap: 20 }}
      data={data ?? []}
      keyExtractor={(item) => String(item.id)}
      refreshControl={
        <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primary} />
      }
      showsVerticalScrollIndicator={false}
      ListHeaderComponent={
        <View style={{ gap: 16 }}>
          <Text style={[styles.screenTitle, { color: colors.foreground }]}>Oil Changes</Text>
          {isLoading ? (
            <View style={[styles.center, { height: 160 }]}>
              <ActivityIndicator color={colors.primary} />
            </View>
          ) : data && data.length > 0 ? (
            <StatusGauge entry={data[0]} colors={colors} />
          ) : (
            <View style={[styles.emptyCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
              <Feather name="droplet" size={28} color={colors.mutedForeground} />
              <Text style={[styles.emptyTitle, { color: colors.mutedForeground }]}>No oil changes recorded</Text>
              <Text style={[styles.emptySub, { color: colors.mutedForeground }]}>
                Your oil change history will appear here
              </Text>
            </View>
          )}
          {data && data.length > 1 ? (
            <Text style={[styles.sectionLabel, { color: colors.mutedForeground }]}>HISTORY</Text>
          ) : null}
        </View>
      }
      renderItem={({ item, index }) =>
        index === 0 ? null : (
          <View style={[styles.histCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <HistoryItem
              entry={item}
              colors={colors}
              isLast={index === (data?.length ?? 0) - 1}
            />
          </View>
        )
      }
      ListEmptyComponent={null}
    />
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: "center", justifyContent: "center" },
  screenTitle: { fontSize: 26, fontFamily: "Inter_700Bold" },
  sectionLabel: { fontSize: 11, fontFamily: "Inter_600SemiBold", letterSpacing: 1 },
  gaugeCard: { borderRadius: 12, borderWidth: 1, padding: 20, gap: 14 },
  gaugeHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start" },
  gaugeTitle: { fontSize: 16, fontFamily: "Inter_600SemiBold" },
  gaugeSub: { fontSize: 12, fontFamily: "Inter_400Regular", marginTop: 2 },
  statusBadge: { flexDirection: "row", alignItems: "center", gap: 5, paddingHorizontal: 10, paddingVertical: 5, borderRadius: 20 },
  statusDotSmall: { width: 7, height: 7, borderRadius: 4 },
  statusBadgeText: { fontSize: 12, fontFamily: "Inter_600SemiBold" },
  barTrack: { height: 8, borderRadius: 4, overflow: "hidden" },
  barFill: { height: 8, borderRadius: 4 },
  barLabels: { flexDirection: "row", justifyContent: "space-between" },
  barLabel: { fontSize: 11, fontFamily: "Inter_400Regular" },
  kmRemaining: { fontSize: 20, fontFamily: "Inter_700Bold" },
  datesRow: { flexDirection: "row", gap: 24 },
  dateItem: { gap: 2 },
  dateLabel: { fontSize: 11, fontFamily: "Inter_400Regular", letterSpacing: 0.3 },
  dateValue: { fontSize: 14, fontFamily: "Inter_600SemiBold" },
  histCard: { borderRadius: 12, borderWidth: 1, overflow: "hidden" },
  histItem: { flexDirection: "row", alignItems: "center", gap: 12, padding: 16 },
  histDot: { width: 8, height: 8, borderRadius: 4 },
  histDate: { fontSize: 14, fontFamily: "Inter_500Medium" },
  histMeta: { fontSize: 12, fontFamily: "Inter_400Regular", marginTop: 2 },
  histNext: { fontSize: 12, fontFamily: "Inter_400Regular" },
  emptyCard: { borderRadius: 12, borderWidth: 1, padding: 32, alignItems: "center", gap: 8 },
  emptyTitle: { fontSize: 15, fontFamily: "Inter_500Medium" },
  emptySub: { fontSize: 13, fontFamily: "Inter_400Regular", textAlign: "center" },
});
