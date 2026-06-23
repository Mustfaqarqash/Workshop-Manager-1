import { Feather } from "@expo/vector-icons";
import { useCustomerServiceHistory } from "@workspace/api-client-react";
import { Redirect, router } from "expo-router";
import React, { useCallback, useState } from "react";
import {
  ActivityIndicator,
  Platform,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useCustomer, type OilChangeInfo } from "@/context/CustomerContext";
import { useLanguage } from "@/context/LanguageContext";
import { useTheme } from "@/context/ThemeContext";
import { useColors } from "@/hooks/useColors";

const TYPE_LABEL: Record<string, string> = { vito: "Vito", sprinter: "Sprinter", atego: "Atego" };

function OilStatusCard({ oil, onPress, isRTL, colors, t }: {
  oil: OilChangeInfo | null;
  onPress: () => void;
  isRTL: boolean;
  colors: ReturnType<typeof useColors>;
  t: ReturnType<typeof useLanguage>["t"];
}) {
  if (!oil) {
    return (
      <TouchableOpacity
        style={[styles.oilCard, { backgroundColor: colors.card, borderColor: colors.border, flexDirection: isRTL ? "row-reverse" : "row" }]}
        onPress={onPress}
        activeOpacity={0.8}
      >
        <View style={[styles.statusDot, { backgroundColor: colors.muted }]} />
        <View style={styles.oilTextBlock}>
          <Text style={[styles.oilTitle, { color: colors.mutedForeground, textAlign: isRTL ? "right" : "left" }]}>{t.home.noOilRecord}</Text>
          <Text style={[styles.oilSub, { color: colors.mutedForeground, textAlign: isRTL ? "right" : "left" }]}>{t.home.noOilRecordSub}</Text>
        </View>
        <Feather name={isRTL ? "chevron-left" : "chevron-right"} size={18} color={colors.mutedForeground} />
      </TouchableOpacity>
    );
  }

  const statusColor =
    oil.status === "ok" ? colors.success : oil.status === "warning" ? colors.warning : colors.destructive;
  const statusLabel = oil.status === "ok" ? t.oil.statusOk : oil.status === "warning" ? t.oil.statusWarning : t.oil.statusOverdue;
  const kmText =
    oil.kmRemaining != null
      ? oil.kmRemaining > 0
        ? `${oil.kmRemaining.toLocaleString()} ${t.oil.kmRemaining}`
        : `${Math.abs(oil.kmRemaining).toLocaleString()} ${t.oil.kmOverdue}`
      : `${t.oil.nextAt} ${oil.nextChangeMileage.toLocaleString()} ${t.home.km}`;

  return (
    <TouchableOpacity
      style={[styles.oilCard, { backgroundColor: colors.card, borderColor: statusColor, borderWidth: 1.5, flexDirection: isRTL ? "row-reverse" : "row" }]}
      onPress={onPress}
      activeOpacity={0.8}
    >
      <View style={[styles.statusDot, { backgroundColor: statusColor }]} />
      <View style={styles.oilTextBlock}>
        <View style={[styles.oilRow, { flexDirection: isRTL ? "row-reverse" : "row" }]}>
          <View style={[styles.pill, { backgroundColor: statusColor + "25" }]}>
            <Text style={[styles.pillText, { color: statusColor }]}>{statusLabel}</Text>
          </View>
          {oil.oilType ? (
            <Text style={[styles.oilType, { color: colors.mutedForeground }]}>{oil.oilType}</Text>
          ) : null}
        </View>
        <Text style={[styles.oilTitle, { color: colors.foreground, textAlign: isRTL ? "right" : "left" }]}>{kmText}</Text>
        <Text style={[styles.oilSub, { color: colors.mutedForeground, textAlign: isRTL ? "right" : "left" }]}>
          {t.oil.next}: {oil.nextChangeMileage.toLocaleString()} {t.home.km}
        </Text>
      </View>
      <Feather name={isRTL ? "chevron-left" : "chevron-right"} size={18} color={colors.mutedForeground} />
    </TouchableOpacity>
  );
}

export default function HomeScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { t, isRTL, lang, setLang } = useLanguage();
  const { activeTheme, toggle: toggleTheme } = useTheme();
  const { session, isLoading, signOut, refreshSession } = useCustomer();
  const [refreshing, setRefreshing] = useState(false);

  const vehicleId = session?.vehicle.id ?? 0;
  const { data: serviceHistory } = useCustomerServiceHistory(vehicleId);

  const pendingCount = (serviceHistory ?? []).filter(
    (wo: { status: string }) => wo.status === "awaiting_approval"
  ).length;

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

  const topPad = insets.top + (Platform.OS === "web" ? 24 : 20);
  const bottomPad = insets.bottom + (Platform.OS === "web" ? 84 : 100);

  const lastServiceText = vehicle.lastServiceDate
    ? new Date(vehicle.lastServiceDate).toLocaleDateString(lang === "ar" ? "ar-EG" : "en-GB", {
        day: "numeric",
        month: "short",
        year: "numeric",
      })
    : t.common.na;

  return (
    <ScrollView
      style={{ backgroundColor: colors.background }}
      contentContainerStyle={[styles.container, { paddingTop: topPad, paddingBottom: bottomPad }]}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primary} />}
      showsVerticalScrollIndicator={false}
    >
      {/* Header */}
      <View style={[styles.header, { flexDirection: isRTL ? "row-reverse" : "row" }]}>
        <View>
          <Text style={[styles.greeting, { color: colors.mutedForeground, textAlign: isRTL ? "right" : "left" }]}>{t.home.welcome}</Text>
          <Text style={[styles.customerName, { color: colors.foreground, textAlign: isRTL ? "right" : "left" }]} numberOfLines={1}>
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

      {/* Pending approvals banner */}
      {pendingCount > 0 ? (
        <TouchableOpacity
          style={[styles.pendingBanner, { backgroundColor: colors.warning + "18", borderColor: colors.warning + "50" }]}
          onPress={() => router.push("/(tabs)/history")}
          activeOpacity={0.8}
        >
          <View style={[styles.pendingInner, { flexDirection: isRTL ? "row-reverse" : "row" }]}>
            <Feather name="alert-triangle" size={16} color={colors.warning} />
            <View style={styles.pendingTextBlock}>
              <Text style={[styles.pendingTitle, { color: colors.warning, textAlign: isRTL ? "right" : "left" }]}>
                {t.home.pendingBannerTitle}
              </Text>
              <Text style={[styles.pendingSub, { color: colors.warning, textAlign: isRTL ? "right" : "left" }]}>
                {pendingCount === 1
                  ? t.home.pendingBanner1
                  : `${pendingCount} ${t.home.pendingBannerN}`}
              </Text>
            </View>
            <Feather name={isRTL ? "chevron-left" : "chevron-right"} size={16} color={colors.warning} />
          </View>
        </TouchableOpacity>
      ) : null}

      {/* Vehicle card */}
      <View style={[styles.vehicleCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
        <View style={[styles.vehicleCardTop, { flexDirection: isRTL ? "row-reverse" : "row" }]}>
          <View style={[styles.typeBadge, { backgroundColor: colors.primary + "20" }]}>
            <Text style={[styles.typeBadgeText, { color: colors.primary }]}>
              {TYPE_LABEL[vehicle.type] ?? vehicle.type}
            </Text>
          </View>
          <Text style={[styles.vehicleIdText, { color: colors.mutedForeground }]}>{vehicle.vehicleId}</Text>
        </View>
        <Text style={[styles.plateText, { color: colors.foreground }]}>{vehicle.plate}</Text>
        <View style={[styles.metaRow, { flexDirection: isRTL ? "row-reverse" : "row" }]}>
          <Text style={[styles.metaText, { color: colors.mutedForeground }]}>{vehicle.year}</Text>
          {vehicle.color ? (
            <Text style={[styles.metaText, { color: colors.mutedForeground }]}>{vehicle.color}</Text>
          ) : null}
          {vehicle.currentMileage != null ? (
            <Text style={[styles.metaText, { color: colors.mutedForeground }]}>
              {vehicle.currentMileage.toLocaleString()} {t.home.km}
            </Text>
          ) : null}
        </View>
        {/* Extra vehicle details */}
        <View style={[styles.vehicleExtras, { borderTopColor: colors.border }]}>
          <View style={styles.vehicleExtra}>
            <Text style={[styles.extraLabel, { color: colors.mutedForeground }]}>{t.home.lastService}</Text>
            <Text style={[styles.extraValue, { color: colors.foreground }]}>{lastServiceText}</Text>
          </View>
          {serviceHistory != null ? (
            <View style={styles.vehicleExtra}>
              <Text style={[styles.extraLabel, { color: colors.mutedForeground }]}>{t.home.totalVisits}</Text>
              <Text style={[styles.extraValue, { color: colors.foreground }]}>{serviceHistory.length}</Text>
            </View>
          ) : null}
        </View>
      </View>

      {/* Oil status */}
      <Text style={[styles.sectionLabel, { color: colors.mutedForeground, textAlign: isRTL ? "right" : "left" }]}>
        {t.home.oilSection}
      </Text>
      <OilStatusCard
        oil={latestOilChange}
        onPress={() => router.push("/(tabs)/oil")}
        isRTL={isRTL}
        colors={colors}
        t={t}
      />

      {/* Service history shortcut */}
      <Text style={[styles.sectionLabel, { color: colors.mutedForeground, textAlign: isRTL ? "right" : "left" }]}>
        {t.home.serviceSection}
      </Text>
      <TouchableOpacity
        style={[styles.serviceLink, { backgroundColor: colors.card, borderColor: colors.border, flexDirection: isRTL ? "row-reverse" : "row" }]}
        onPress={() => router.push("/(tabs)/history")}
        activeOpacity={0.8}
      >
        <View style={[styles.serviceLinkIcon, { backgroundColor: colors.primary + "15" }]}>
          <Feather name="clipboard" size={18} color={colors.primary} />
        </View>
        <Text style={[styles.serviceLinkText, { color: colors.foreground, textAlign: isRTL ? "right" : "left" }]}>
          {t.home.serviceRecords}
        </Text>
        <Feather name={isRTL ? "chevron-left" : "chevron-right"} size={18} color={colors.mutedForeground} />
      </TouchableOpacity>

      {/* Settings */}
      <Text style={[styles.sectionLabel, { color: colors.mutedForeground, textAlign: isRTL ? "right" : "left" }]}>
        {t.home.settings}
      </Text>
      <View style={[styles.settingsCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
        {/* Theme toggle */}
        <TouchableOpacity
          style={[styles.settingsRow, { flexDirection: isRTL ? "row-reverse" : "row" }]}
          onPress={() => void toggleTheme()}
          activeOpacity={0.7}
        >
          <View style={[styles.settingsRowLeft, { flexDirection: isRTL ? "row-reverse" : "row" }]}>
            <Feather name={activeTheme === "dark" ? "moon" : "sun"} size={18} color={colors.primary} />
            <Text style={[styles.settingsLabel, { color: colors.foreground }]}>{t.home.theme}</Text>
          </View>
          <Switch
            value={activeTheme === "dark"}
            onValueChange={() => void toggleTheme()}
            thumbColor={activeTheme === "dark" ? colors.primary : colors.mutedForeground}
            trackColor={{ false: colors.muted, true: colors.primary + "60" }}
          />
        </TouchableOpacity>

        <View style={[styles.settingsDivider, { backgroundColor: colors.border }]} />

        {/* Language toggle */}
        <TouchableOpacity
          style={[styles.settingsRow, { flexDirection: isRTL ? "row-reverse" : "row" }]}
          onPress={() => void setLang(lang === "en" ? "ar" : "en")}
          activeOpacity={0.7}
        >
          <View style={[styles.settingsRowLeft, { flexDirection: isRTL ? "row-reverse" : "row" }]}>
            <Feather name="globe" size={18} color={colors.primary} />
            <Text style={[styles.settingsLabel, { color: colors.foreground }]}>{t.home.language}</Text>
          </View>
          <View style={[styles.langBadge, { backgroundColor: colors.primary + "15" }]}>
            <Text style={[styles.langBadgeText, { color: colors.primary }]}>
              {lang === "en" ? t.home.langAr : t.home.langEn}
            </Text>
          </View>
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: "center", justifyContent: "center" },
  container: { paddingHorizontal: 20, gap: 10 },
  header: { justifyContent: "space-between", alignItems: "flex-start", marginBottom: 4 },
  greeting: { fontSize: 13, fontFamily: "Inter_400Regular" },
  customerName: { fontSize: 22, fontFamily: "Inter_700Bold", marginTop: 2, maxWidth: 240 },
  iconBtn: { width: 36, height: 36, borderRadius: 18, alignItems: "center", justifyContent: "center" },

  pendingBanner: { borderRadius: 10, borderWidth: 1, padding: 14 },
  pendingInner: { alignItems: "center", gap: 10 },
  pendingTextBlock: { flex: 1 },
  pendingTitle: { fontSize: 13, fontFamily: "Inter_600SemiBold" },
  pendingSub: { fontSize: 12, fontFamily: "Inter_400Regular", marginTop: 1 },

  vehicleCard: { borderRadius: 12, borderWidth: 1, padding: 20, gap: 6 },
  vehicleCardTop: { justifyContent: "space-between", alignItems: "center" },
  typeBadge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 6 },
  typeBadgeText: { fontSize: 11, fontFamily: "Inter_600SemiBold", letterSpacing: 0.8, textTransform: "uppercase" },
  vehicleIdText: { fontSize: 12, fontFamily: "Inter_400Regular" },
  plateText: { fontSize: 36, fontFamily: "Inter_700Bold", letterSpacing: 3 },
  metaRow: { gap: 12, marginTop: 2 },
  metaText: { fontSize: 13, fontFamily: "Inter_400Regular" },
  vehicleExtras: { borderTopWidth: 1, marginTop: 8, paddingTop: 12, flexDirection: "row", gap: 24 },
  vehicleExtra: { gap: 2 },
  extraLabel: { fontSize: 11, fontFamily: "Inter_400Regular", letterSpacing: 0.3 },
  extraValue: { fontSize: 13, fontFamily: "Inter_600SemiBold" },

  sectionLabel: { fontSize: 11, fontFamily: "Inter_600SemiBold", letterSpacing: 1, marginTop: 10 },

  oilCard: { borderRadius: 12, borderWidth: 1, padding: 16, alignItems: "center", gap: 14 },
  statusDot: { width: 10, height: 10, borderRadius: 5 },
  oilTextBlock: { flex: 1, gap: 4 },
  oilRow: { alignItems: "center", gap: 8 },
  pill: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 5 },
  pillText: { fontSize: 10, fontFamily: "Inter_700Bold", letterSpacing: 0.8, textTransform: "uppercase" },
  oilType: { fontSize: 12, fontFamily: "Inter_400Regular" },
  oilTitle: { fontSize: 15, fontFamily: "Inter_600SemiBold" },
  oilSub: { fontSize: 12, fontFamily: "Inter_400Regular" },

  serviceLink: { borderRadius: 12, borderWidth: 1, padding: 16, alignItems: "center", gap: 12 },
  serviceLinkIcon: { width: 36, height: 36, borderRadius: 8, alignItems: "center", justifyContent: "center" },
  serviceLinkText: { flex: 1, fontSize: 15, fontFamily: "Inter_500Medium" },

  settingsCard: { borderRadius: 12, borderWidth: 1, overflow: "hidden" },
  settingsRow: { padding: 16, alignItems: "center", justifyContent: "space-between" },
  settingsRowLeft: { alignItems: "center", gap: 12 },
  settingsLabel: { fontSize: 15, fontFamily: "Inter_500Medium" },
  settingsDivider: { height: 1, marginHorizontal: 16 },
  langBadge: { paddingHorizontal: 12, paddingVertical: 5, borderRadius: 6 },
  langBadgeText: { fontSize: 13, fontFamily: "Inter_600SemiBold" },
});
