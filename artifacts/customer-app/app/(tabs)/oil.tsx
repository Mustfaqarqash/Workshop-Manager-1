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
import { useLanguage } from "@/context/LanguageContext";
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

function StatusGauge({
  entry,
  colors,
  isRTL,
  t,
  locale,
}: {
  entry: OilEntry;
  colors: ReturnType<typeof useColors>;
  isRTL: boolean;
  t: ReturnType<typeof useLanguage>["t"];
  locale: string;
}) {
  const total = (entry.kmSinceChange ?? 0) + Math.max(entry.kmRemaining ?? 0, 0);
  const used = entry.kmSinceChange ?? 0;
  const fillRatio = total > 0 ? Math.min(used / total, 1) : 0;
  const statusColor =
    entry.status === "ok" ? colors.success : entry.status === "warning" ? colors.warning : colors.destructive;
  const statusLabel = entry.status === "ok" ? t.oil.statusOk : entry.status === "warning" ? t.oil.statusWarning : t.oil.statusOverdue;

  const kmText =
    entry.kmRemaining != null
      ? entry.kmRemaining > 0
        ? `${entry.kmRemaining.toLocaleString()} ${t.oil.kmRemaining}`
        : `${Math.abs(entry.kmRemaining).toLocaleString()} ${t.oil.kmOverdue}`
      : t.common.na;

  return (
    <View style={[styles.gaugeCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
      <View style={[styles.gaugeHeader, { flexDirection: isRTL ? "row-reverse" : "row" }]}>
        <View>
          <Text style={[styles.gaugeTitle, { color: colors.foreground }]}>{t.oil.gaugeTitle}</Text>
          {entry.oilType ? (
            <Text style={[styles.gaugeSub, { color: colors.mutedForeground }]}>
              {entry.oilType}
              {entry.oilSpec ? ` · ${entry.oilSpec}` : ""}
            </Text>
          ) : null}
        </View>
        <View style={[styles.statusBadge, { backgroundColor: statusColor + "20" }]}>
          <View style={[styles.statusDotSmall, { backgroundColor: statusColor }]} />
          <Text style={[styles.statusBadgeText, { color: statusColor }]}>{statusLabel}</Text>
        </View>
      </View>

      <View style={[styles.barTrack, { backgroundColor: colors.muted }]}>
        <View
          style={[
            styles.barFill,
            { width: `${Math.round(fillRatio * 100)}%` as `${number}%`, backgroundColor: statusColor },
          ]}
        />
      </View>
      <View style={[styles.barLabels, { flexDirection: isRTL ? "row-reverse" : "row" }]}>
        <Text style={[styles.barLabel, { color: colors.mutedForeground }]}>
          {t.oil.changed}: {entry.mileageAtChange.toLocaleString()}
        </Text>
        <Text style={[styles.barLabel, { color: colors.mutedForeground }]}>
          {t.oil.next}: {entry.nextChangeMileage.toLocaleString()}
        </Text>
      </View>

      <Text style={[styles.kmRemaining, { color: statusColor }]}>{kmText}</Text>

      <View style={[styles.datesRow, { flexDirection: isRTL ? "row-reverse" : "row" }]}>
        <View style={styles.dateItem}>
          <Text style={[styles.dateLabel, { color: colors.mutedForeground }]}>{t.oil.lastChanged}</Text>
          <Text style={[styles.dateValue, { color: colors.foreground }]}>
            {new Date(entry.changeDate).toLocaleDateString(locale, {
              day: "numeric",
              month: "short",
              year: "numeric",
            })}
          </Text>
        </View>
        {entry.nextChangeDate ? (
          <View style={styles.dateItem}>
            <Text style={[styles.dateLabel, { color: colors.mutedForeground }]}>{t.oil.nextDue}</Text>
            <Text style={[styles.dateValue, { color: colors.foreground }]}>
              {new Date(entry.nextChangeDate).toLocaleDateString(locale, {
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

function HistoryItem({
  entry,
  colors,
  isLast,
  isRTL,
  t,
  locale,
}: {
  entry: OilEntry;
  colors: ReturnType<typeof useColors>;
  isLast: boolean;
  isRTL: boolean;
  t: ReturnType<typeof useLanguage>["t"];
  locale: string;
}) {
  const statusColor =
    entry.status === "ok" ? colors.success : entry.status === "warning" ? colors.warning : colors.destructive;

  return (
    <View
      style={[
        styles.histItem,
        !isLast && { borderBottomWidth: 1, borderBottomColor: colors.border },
        { flexDirection: isRTL ? "row-reverse" : "row" },
      ]}
    >
      <View style={[styles.histDot, { backgroundColor: statusColor }]} />
      <View style={{ flex: 1 }}>
        <Text style={[styles.histDate, { color: colors.foreground, textAlign: isRTL ? "right" : "left" }]}>
          {new Date(entry.changeDate).toLocaleDateString(locale, {
            day: "numeric",
            month: "short",
            year: "numeric",
          })}
        </Text>
        <Text style={[styles.histMeta, { color: colors.mutedForeground, textAlign: isRTL ? "right" : "left" }]}>
          {entry.mileageAtChange.toLocaleString()} {isRTL ? "كم" : "km"}
          {entry.oilType ? ` · ${entry.oilType}` : ""}
        </Text>
      </View>
      <Text style={[styles.histNext, { color: colors.mutedForeground }]}>
        {t.oil.next}: {entry.nextChangeMileage.toLocaleString()}
      </Text>
    </View>
  );
}

export default function OilScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { t, isRTL, lang } = useLanguage();
  const { session, isLoading: sessionLoading } = useCustomer();
  const [refreshing, setRefreshing] = useState(false);

  const vehicleId = session?.vehicle.id ?? 0;
  const { data, isLoading, refetch } = useCustomerOilHistory(vehicleId);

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

  return (
    <FlatList<OilEntry>
      style={{ backgroundColor: colors.background }}
      contentContainerStyle={{ paddingTop: topPad, paddingBottom: bottomPad, paddingHorizontal: 20, gap: 20 }}
      data={data ?? []}
      keyExtractor={(item) => String(item.id)}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primary} />}
      showsVerticalScrollIndicator={false}
      ListHeaderComponent={
        <View style={{ gap: 16 }}>
          <Text style={[styles.screenTitle, { color: colors.foreground, textAlign: isRTL ? "right" : "left" }]}>
            {t.oil.title}
          </Text>
          {isLoading ? (
            <View style={[styles.center, { height: 160 }]}>
              <ActivityIndicator color={colors.primary} />
            </View>
          ) : data && data.length > 0 ? (
            <StatusGauge entry={data[0]} colors={colors} isRTL={isRTL} t={t} locale={locale} />
          ) : (
            <View style={[styles.emptyCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
              <Feather name="droplet" size={28} color={colors.mutedForeground} />
              <Text style={[styles.emptyTitle, { color: colors.mutedForeground }]}>{t.oil.empty}</Text>
              <Text style={[styles.emptySub, { color: colors.mutedForeground }]}>{t.oil.emptySub}</Text>
            </View>
          )}
          {data && data.length > 1 ? (
            <Text style={[styles.sectionLabel, { color: colors.mutedForeground, textAlign: isRTL ? "right" : "left" }]}>
              {t.oil.historySection}
            </Text>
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
              isRTL={isRTL}
              t={t}
              locale={locale}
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
  gaugeHeader: { justifyContent: "space-between", alignItems: "flex-start" },
  gaugeTitle: { fontSize: 16, fontFamily: "Inter_600SemiBold" },
  gaugeSub: { fontSize: 12, fontFamily: "Inter_400Regular", marginTop: 2 },
  statusBadge: { flexDirection: "row", alignItems: "center", gap: 5, paddingHorizontal: 10, paddingVertical: 5, borderRadius: 20 },
  statusDotSmall: { width: 7, height: 7, borderRadius: 4 },
  statusBadgeText: { fontSize: 12, fontFamily: "Inter_600SemiBold" },
  barTrack: { height: 8, borderRadius: 4, overflow: "hidden" },
  barFill: { height: 8, borderRadius: 4 },
  barLabels: { justifyContent: "space-between" },
  barLabel: { fontSize: 11, fontFamily: "Inter_400Regular" },
  kmRemaining: { fontSize: 20, fontFamily: "Inter_700Bold" },
  datesRow: { gap: 24 },
  dateItem: { gap: 2 },
  dateLabel: { fontSize: 11, fontFamily: "Inter_400Regular", letterSpacing: 0.3 },
  dateValue: { fontSize: 14, fontFamily: "Inter_600SemiBold" },
  histCard: { borderRadius: 12, borderWidth: 1, overflow: "hidden" },
  histItem: { alignItems: "center", gap: 12, padding: 16 },
  histDot: { width: 8, height: 8, borderRadius: 4 },
  histDate: { fontSize: 14, fontFamily: "Inter_500Medium" },
  histMeta: { fontSize: 12, fontFamily: "Inter_400Regular", marginTop: 2 },
  histNext: { fontSize: 12, fontFamily: "Inter_400Regular" },
  emptyCard: { borderRadius: 12, borderWidth: 1, padding: 32, alignItems: "center", gap: 8 },
  emptyTitle: { fontSize: 15, fontFamily: "Inter_500Medium" },
  emptySub: { fontSize: 13, fontFamily: "Inter_400Regular", textAlign: "center" },
});
