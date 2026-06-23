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
import { useLanguage } from "@/context/LanguageContext";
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

function WorkOrderCard({
  item,
  colors,
  isRTL,
  t,
  locale,
}: {
  item: WorkOrder;
  colors: ReturnType<typeof useColors>;
  isRTL: boolean;
  t: ReturnType<typeof useLanguage>["t"];
  locale: string;
}) {
  const statusColor = STATUS_COLOR[item.status] ?? colors.mutedForeground;
  const statusLabel = t.status[item.status] ?? item.status;
  const rawCost = item.actualCost ?? item.estimatedCost;
  const cost = rawCost != null ? Number(rawCost) : null;
  const date = new Date(item.createdAt).toLocaleDateString(locale, {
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
      <View style={[styles.cardTop, { flexDirection: isRTL ? "row-reverse" : "row" }]}>
        <Text style={[styles.orderNum, { color: colors.foreground }]}>{item.orderNumber}</Text>
        <View style={[styles.badgeRow, { flexDirection: isRTL ? "row-reverse" : "row" }]}>
          {needsAction ? (
            <View style={[styles.actionPill, { backgroundColor: colors.destructive + "20" }]}>
              <Text style={[styles.actionPillText, { color: colors.destructive }]}>
                {t.history.actionNeeded}
              </Text>
            </View>
          ) : null}
          <View style={[styles.statusPill, { backgroundColor: statusColor + "20" }]}>
            <Text style={[styles.statusPillText, { color: statusColor }]}>{statusLabel}</Text>
          </View>
        </View>
      </View>

      {services ? (
        <Text
          style={[styles.services, { color: colors.mutedForeground, textAlign: isRTL ? "right" : "left" }]}
          numberOfLines={1}
        >
          {services}
        </Text>
      ) : null}

      <View style={[styles.cardBottom, { flexDirection: isRTL ? "row-reverse" : "row" }]}>
        <Text style={[styles.date, { color: colors.mutedForeground }]}>{date}</Text>
        {cost != null ? (
          <Text style={[styles.cost, { color: colors.foreground }]}>
            {t.common.currency} {cost.toFixed(3)}
          </Text>
        ) : null}
      </View>
    </TouchableOpacity>
  );
}

export default function HistoryScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { t, isRTL, lang } = useLanguage();
  const { session, isLoading: sessionLoading } = useCustomer();
  const [refreshing, setRefreshing] = useState(false);

  const vehicleId = session?.vehicle.id ?? 0;
  const { data, isLoading, refetch } = useCustomerServiceHistory(vehicleId);

  const locale = lang === "ar" ? "ar-EG" : "en-GB";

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

  const topPad = insets.top + (Platform.OS === "web" ? 24 : 20);
  const bottomPad = insets.bottom + (Platform.OS === "web" ? 84 : 100);

  let totalSpent = 0;
  for (const wo of data ?? []) {
    const cost = wo.actualCost ?? wo.estimatedCost;
    if (cost != null) totalSpent += Number(cost);
  }

  const visitCount = (data ?? []).length;

  return (
    <FlatList<WorkOrder>
      style={{ backgroundColor: colors.background }}
      contentContainerStyle={{ paddingTop: topPad, paddingBottom: bottomPad, paddingHorizontal: 20, gap: 10 }}
      data={(data ?? []) as WorkOrder[]}
      keyExtractor={(item) => String(item.id)}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primary} />}
      showsVerticalScrollIndicator={false}
      ListHeaderComponent={
        <View style={{ gap: 12, marginBottom: 4 }}>
          <Text style={[styles.screenTitle, { color: colors.foreground, textAlign: isRTL ? "right" : "left" }]}>
            {t.history.title}
          </Text>
          {visitCount > 0 && !isLoading ? (
            <View style={[styles.summaryRow, { flexDirection: isRTL ? "row-reverse" : "row", borderColor: colors.border, backgroundColor: colors.card }]}>
              <View style={styles.summaryItem}>
                <Text style={[styles.summaryValue, { color: colors.foreground }]}>{visitCount}</Text>
                <Text style={[styles.summaryLabel, { color: colors.mutedForeground }]}>{t.history.summary}</Text>
              </View>
              <View style={[styles.summaryDivider, { backgroundColor: colors.border }]} />
              <View style={styles.summaryItem}>
                <Text style={[styles.summaryValue, { color: colors.primary }]}>
                  {t.common.currency} {totalSpent.toFixed(3)}
                </Text>
                <Text style={[styles.summaryLabel, { color: colors.mutedForeground }]}>{t.history.totalSpent}</Text>
              </View>
            </View>
          ) : null}
        </View>
      }
      renderItem={({ item }) => (
        <WorkOrderCard item={item} colors={colors} isRTL={isRTL} t={t} locale={locale} />
      )}
      ListEmptyComponent={
        isLoading ? (
          <View style={[styles.center, { height: 200 }]}>
            <ActivityIndicator color={colors.primary} />
          </View>
        ) : (
          <View style={[styles.emptyState, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <Feather name="clipboard" size={28} color={colors.mutedForeground} />
            <Text style={[styles.emptyTitle, { color: colors.mutedForeground }]}>{t.history.empty}</Text>
            <Text style={[styles.emptySub, { color: colors.mutedForeground }]}>{t.history.emptySub}</Text>
          </View>
        )
      }
    />
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: "center", justifyContent: "center" },
  screenTitle: { fontSize: 26, fontFamily: "Inter_700Bold" },
  summaryRow: {
    borderRadius: 12,
    borderWidth: 1,
    padding: 16,
    alignItems: "center",
    justifyContent: "space-around",
  },
  summaryItem: { alignItems: "center", gap: 3 },
  summaryValue: { fontSize: 18, fontFamily: "Inter_700Bold" },
  summaryLabel: { fontSize: 12, fontFamily: "Inter_400Regular" },
  summaryDivider: { width: 1, height: 32 },
  card: { borderRadius: 12, borderWidth: 1, padding: 16, gap: 8 },
  cardTop: { justifyContent: "space-between", alignItems: "flex-start", gap: 8 },
  orderNum: { fontSize: 15, fontFamily: "Inter_600SemiBold" },
  badgeRow: { gap: 6, flexWrap: "wrap", justifyContent: "flex-end" },
  statusPill: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 5 },
  statusPillText: { fontSize: 10, fontFamily: "Inter_700Bold", letterSpacing: 0.5, textTransform: "uppercase" },
  actionPill: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 5 },
  actionPillText: { fontSize: 10, fontFamily: "Inter_700Bold", letterSpacing: 0.5, textTransform: "uppercase" },
  services: { fontSize: 13, fontFamily: "Inter_400Regular", textTransform: "capitalize" },
  cardBottom: { justifyContent: "space-between", alignItems: "center" },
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
