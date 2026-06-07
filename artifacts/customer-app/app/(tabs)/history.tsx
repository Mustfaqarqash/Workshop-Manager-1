import { Feather } from "@expo/vector-icons";
import { useCustomerServiceHistory } from "@workspace/api-client-react";
import { Redirect, router } from "expo-router";
import React, { useCallback, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  Platform,
  RefreshControl,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useCustomer } from "@/context/CustomerContext";
import { useColors } from "@/hooks/useColors";

type WorkOrder = {
  id: number;
  orderNumber: string;
  status: string;
  serviceTypes: string[];
  customerComplaint: string | null;
  estimatedCost: number | null;
  actualCost: number | null;
  createdAt: string;
  deliveredAt: string | null;
  customerApprovalStatus: string | null;
};

const STATUS_COLOR: Record<string, string> = {
  new: "#6b7280",
  under_inspection: "#3b82f6",
  awaiting_approval: "#f59e0b",
  in_repair: "#f97316",
  ready_for_testing: "#8b5cf6",
  ready_for_delivery: "#06b6d4",
  delivered: "#22c55e",
  cancelled: "#ef4444",
};

const STATUS_LABEL: Record<string, string> = {
  new: "New",
  under_inspection: "Under Inspection",
  awaiting_approval: "Awaiting Approval",
  in_repair: "In Repair",
  ready_for_testing: "Testing",
  ready_for_delivery: "Ready for Pickup",
  delivered: "Delivered",
  cancelled: "Cancelled",
};

function WorkOrderCard({ item, colors }: { item: WorkOrder; colors: ReturnType<typeof useColors> }) {
  const statusColor = STATUS_COLOR[item.status] ?? colors.mutedForeground;
  const statusLabel = STATUS_LABEL[item.status] ?? item.status;
  const rawCost = item.actualCost ?? item.estimatedCost;
  const cost = rawCost != null ? Number(rawCost) : null;
  const date = new Date(item.createdAt).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
  const services = item.serviceTypes.map((s) => s.replace(/_/g, " ")).join(", ");

  const needsAction =
    item.status === "awaiting_approval" && item.customerApprovalStatus === "pending";

  return (
    <TouchableOpacity
      style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}
      onPress={() => router.push(`/work-order/${item.id}`)}
      activeOpacity={0.8}
    >
      {/* Top row */}
      <View style={styles.cardTop}>
        <Text style={[styles.orderNum, { color: colors.foreground }]}>{item.orderNumber}</Text>
        <View style={styles.badgeRow}>
          {needsAction ? (
            <View style={[styles.actionPill, { backgroundColor: colors.destructive + "20" }]}>
              <Text style={[styles.actionPillText, { color: colors.destructive }]}>Action needed</Text>
            </View>
          ) : null}
          <View style={[styles.statusPill, { backgroundColor: statusColor + "20" }]}>
            <Text style={[styles.statusPillText, { color: statusColor }]}>{statusLabel}</Text>
          </View>
        </View>
      </View>

      {/* Services */}
      {services ? (
        <Text style={[styles.services, { color: colors.mutedForeground }]} numberOfLines={1}>
          {services}
        </Text>
      ) : null}

      {/* Bottom row */}
      <View style={styles.cardBottom}>
        <Text style={[styles.date, { color: colors.mutedForeground }]}>{date}</Text>
        {cost != null ? (
          <Text style={[styles.cost, { color: colors.foreground }]}>
            JOD {cost.toFixed(3)}
          </Text>
        ) : null}
      </View>
    </TouchableOpacity>
  );
}

export default function HistoryScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { session, isLoading: sessionLoading } = useCustomer();
  const [refreshing, setRefreshing] = useState(false);

  const vehicleId = session?.vehicle.id ?? 0;
  const { data, isLoading, refetch } = useCustomerServiceHistory(vehicleId);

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
    <FlatList<WorkOrder>
      style={{ backgroundColor: colors.background }}
      contentContainerStyle={{
        paddingTop: topPad,
        paddingBottom: bottomPad,
        paddingHorizontal: 20,
        gap: 10,
      }}
      data={(data ?? []) as WorkOrder[]}
      keyExtractor={(item) => String(item.id)}
      refreshControl={
        <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primary} />
      }
      showsVerticalScrollIndicator={false}
      ListHeaderComponent={
        <Text style={[styles.screenTitle, { color: colors.foreground }]}>Service History</Text>
      }
      renderItem={({ item }) => <WorkOrderCard item={item} colors={colors} />}
      ListEmptyComponent={
        isLoading ? (
          <View style={[styles.center, { height: 200 }]}>
            <ActivityIndicator color={colors.primary} />
          </View>
        ) : (
          <View style={[styles.emptyState, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <Feather name="clipboard" size={28} color={colors.mutedForeground} />
            <Text style={[styles.emptyTitle, { color: colors.mutedForeground }]}>No service records</Text>
            <Text style={[styles.emptySub, { color: colors.mutedForeground }]}>
              Your vehicle's service history will appear here
            </Text>
          </View>
        )
      }
    />
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: "center", justifyContent: "center" },
  screenTitle: { fontSize: 26, fontFamily: "Inter_700Bold", marginBottom: 8 },
  card: { borderRadius: 12, borderWidth: 1, padding: 16, gap: 8 },
  cardTop: { flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start", gap: 8 },
  orderNum: { fontSize: 15, fontFamily: "Inter_600SemiBold" },
  badgeRow: { flexDirection: "row", gap: 6, flexWrap: "wrap", justifyContent: "flex-end" },
  statusPill: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 5 },
  statusPillText: { fontSize: 10, fontFamily: "Inter_700Bold", letterSpacing: 0.5, textTransform: "uppercase" },
  actionPill: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 5 },
  actionPillText: { fontSize: 10, fontFamily: "Inter_700Bold", letterSpacing: 0.5, textTransform: "uppercase" },
  services: { fontSize: 13, fontFamily: "Inter_400Regular", textTransform: "capitalize" },
  cardBottom: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  date: { fontSize: 12, fontFamily: "Inter_400Regular" },
  cost: { fontSize: 14, fontFamily: "Inter_600SemiBold" },
  emptyState: {
    borderRadius: 12,
    borderWidth: 1,
    padding: 32,
    alignItems: "center",
    gap: 8,
    marginTop: 16,
  },
  emptyTitle: { fontSize: 15, fontFamily: "Inter_500Medium" },
  emptySub: { fontSize: 13, fontFamily: "Inter_400Regular", textAlign: "center" },
});
