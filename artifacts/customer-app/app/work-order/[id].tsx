import { Feather } from "@expo/vector-icons";
import {
  useGetWorkOrder,
  useCustomerApproveWorkOrder,
  useListWorkOrderParts,
} from "@workspace/api-client-react";
import { router, useLocalSearchParams } from "expo-router";
import React, { useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useLanguage } from "@/context/LanguageContext";
import { useColors } from "@/hooks/useColors";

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

const STATUS_ORDER = [
  "new",
  "under_inspection",
  "awaiting_approval",
  "in_repair",
  "ready_for_testing",
  "ready_for_delivery",
  "delivered",
];

function Row({
  label,
  value,
  colors,
  isRTL,
}: {
  label: string;
  value: string;
  colors: ReturnType<typeof useColors>;
  isRTL: boolean;
}) {
  return (
    <View style={[styles.row, { flexDirection: isRTL ? "row-reverse" : "row" }]}>
      <Text style={[styles.rowLabel, { color: colors.mutedForeground, textAlign: isRTL ? "right" : "left" }]}>
        {label}
      </Text>
      <Text style={[styles.rowValue, { color: colors.foreground, textAlign: isRTL ? "left" : "right" }]}>
        {value}
      </Text>
    </View>
  );
}

type PartItem = {
  id: number;
  partId: number;
  quantity: number;
  unitPrice: number | string;
  part?: { id: number; name: string; partNumber: string } | null;
};

export default function WorkOrderDetailScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { t, isRTL, lang } = useLanguage();
  const { id } = useLocalSearchParams<{ id: string }>();
  const workOrderId = parseInt(id ?? "0", 10);
  const [approving, setApproving] = useState(false);

  const { data: wo, isLoading, refetch } = useGetWorkOrder(workOrderId);
  const { data: partsData } = useListWorkOrderParts(workOrderId);
  const { mutateAsync: approve } = useCustomerApproveWorkOrder();

  const locale = lang === "ar" ? "ar-EG" : "en-GB";

  if (isLoading) {
    return (
      <View style={[styles.center, { backgroundColor: colors.background }]}>
        <ActivityIndicator color={colors.primary} />
      </View>
    );
  }

  if (!wo) {
    return (
      <View style={[styles.center, { backgroundColor: colors.background }]}>
        <Feather name="alert-circle" size={32} color={colors.mutedForeground} />
        <Text style={[styles.errorText, { color: colors.mutedForeground }]}>{t.workOrder.notFound}</Text>
        <TouchableOpacity onPress={() => router.back()}>
          <Text style={[styles.backLink, { color: colors.primary }]}>{t.workOrder.goBack}</Text>
        </TouchableOpacity>
      </View>
    );
  }

  const statusColor = STATUS_COLOR[wo.status] ?? colors.mutedForeground;
  const statusLabel = t.status[wo.status] ?? wo.status;
  const statusIdx = STATUS_ORDER.indexOf(wo.status);
  const services = (wo.serviceTypes ?? []).map((s: string) => s.replace(/_/g, " ")).join(", ");
  const needsApproval = wo.status === "awaiting_approval" && wo.customerApprovalStatus === "pending";

  const parts = (partsData ?? []) as PartItem[];

  const handleApprove = (approved: boolean) => {
    if (approving) return;
    Alert.alert(
      approved ? t.workOrder.approveTitle : t.workOrder.rejectTitle,
      approved ? t.workOrder.approveMsg : t.workOrder.rejectMsg,
      [
        { text: t.workOrder.cancel, style: "cancel" },
        {
          text: approved ? t.workOrder.approve : t.workOrder.reject,
          style: approved ? "default" : "destructive",
          onPress: async () => {
            setApproving(true);
            try {
              await approve({
                id: workOrderId,
                data: { approved, rejectionReason: approved ? undefined : "Customer rejected" },
              });
              await refetch();
            } catch {
              Alert.alert(t.common.error, approved ? t.workOrder.errorApprove : t.workOrder.errorReject);
            } finally {
              setApproving(false);
            }
          },
        },
      ],
    );
  };

  return (
    <ScrollView
      style={{ backgroundColor: colors.background }}
      contentContainerStyle={[
        styles.container,
        {
          paddingTop: 16,
          paddingBottom: insets.bottom + (Platform.OS === "web" ? 34 : 32),
        },
      ]}
      showsVerticalScrollIndicator={false}
    >
      {/* Status banner */}
      <View
        style={[
          styles.statusBanner,
          { backgroundColor: statusColor + "18", borderColor: statusColor + "40", flexDirection: isRTL ? "row-reverse" : "row" },
        ]}
      >
        <View style={[styles.statusDot, { backgroundColor: statusColor }]} />
        <Text style={[styles.statusText, { color: statusColor }]}>{statusLabel}</Text>
      </View>

      {/* Progress timeline */}
      <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
        <Text style={[styles.cardTitle, { color: colors.mutedForeground, textAlign: isRTL ? "right" : "left" }]}>
          {t.workOrder.progress}
        </Text>
        <View style={styles.timeline}>
          {STATUS_ORDER.filter((s) => s !== "cancelled").map((step, i) => {
            const done = statusIdx >= i && wo.status !== "cancelled";
            const active = statusIdx === i;
            const dotColor = done ? statusColor : colors.muted;
            const isLast = i === STATUS_ORDER.filter((s) => s !== "cancelled").length - 1;
            return (
              <View key={step} style={[styles.timelineStep, { flexDirection: isRTL ? "row-reverse" : "row" }]}>
                <View style={styles.timelineDotCol}>
                  <View
                    style={[
                      styles.timelineDot,
                      { backgroundColor: dotColor, borderColor: done ? dotColor : colors.border },
                    ]}
                  >
                    {done && !active ? <Feather name="check" size={9} color="#fff" /> : null}
                  </View>
                  {!isLast ? (
                    <View style={[styles.timelineLine, { backgroundColor: statusIdx > i ? statusColor : colors.muted }]} />
                  ) : null}
                </View>
                <Text
                  style={[
                    styles.timelineLabel,
                    { color: active ? colors.foreground : done ? colors.mutedForeground : colors.muted },
                    active && { fontFamily: "Inter_600SemiBold" },
                  ]}
                >
                  {t.status[step] ?? step}
                </Text>
              </View>
            );
          })}
        </View>
      </View>

      {/* Approval action */}
      {needsApproval ? (
        <View
          style={[styles.card, styles.approvalCard, { backgroundColor: colors.card, borderColor: colors.warning + "60" }]}
        >
          <View style={[styles.approvalHeader, { flexDirection: isRTL ? "row-reverse" : "row" }]}>
            <Feather name="alert-triangle" size={20} color={colors.warning} />
            <Text style={[styles.cardTitle, { color: colors.warning, marginBottom: 0, textAlign: isRTL ? "right" : "left" }]}>
              {t.workOrder.approvalNeeded}
            </Text>
          </View>
          {wo.estimatedCost != null ? (
            <View>
              <Text style={[styles.approvalCostLabel, { color: colors.mutedForeground, textAlign: isRTL ? "right" : "left" }]}>
                {t.workOrder.approvalCostLabel}
              </Text>
              <Text style={[styles.approvalCost, { color: colors.foreground }]}>
                {t.common.currency} {Number(wo.estimatedCost).toFixed(3)}
              </Text>
            </View>
          ) : null}
          <Text style={[styles.approvalNote, { color: colors.mutedForeground, textAlign: isRTL ? "right" : "left" }]}>
            {t.workOrder.approvalNote}
          </Text>
          <View style={[styles.approvalBtns, { flexDirection: isRTL ? "row-reverse" : "row" }]}>
            <TouchableOpacity
              style={[styles.rejectBtn, { borderColor: colors.destructive }]}
              onPress={() => handleApprove(false)}
              disabled={approving}
            >
              <Text style={[styles.rejectBtnText, { color: colors.destructive }]}>{t.workOrder.reject}</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.approveBtn, { backgroundColor: colors.success }]}
              onPress={() => handleApprove(true)}
              disabled={approving}
            >
              {approving ? (
                <ActivityIndicator color="#fff" size="small" />
              ) : (
                <Text style={styles.approveBtnText}>{t.workOrder.approve}</Text>
              )}
            </TouchableOpacity>
          </View>
        </View>
      ) : null}

      {/* Details */}
      <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
        <Text style={[styles.cardTitle, { color: colors.mutedForeground, textAlign: isRTL ? "right" : "left" }]}>
          {t.workOrder.details}
        </Text>
        <Row label={t.workOrder.detailOrder} value={wo.orderNumber} colors={colors} isRTL={isRTL} />
        <Row
          label={t.workOrder.detailDate}
          value={new Date(wo.createdAt).toLocaleDateString(locale, {
            day: "numeric",
            month: "long",
            year: "numeric",
          })}
          colors={colors}
          isRTL={isRTL}
        />
        {services ? (
          <Row label={t.workOrder.detailServices} value={services} colors={colors} isRTL={isRTL} />
        ) : null}
        {wo.priority !== "normal" ? (
          <Row label={t.workOrder.detailPriority} value={wo.priority.toUpperCase()} colors={colors} isRTL={isRTL} />
        ) : null}
        {wo.customerComplaint ? (
          <Row label={t.workOrder.detailComplaint} value={wo.customerComplaint} colors={colors} isRTL={isRTL} />
        ) : null}
        {wo.receptionNotes ? (
          <Row label={t.workOrder.detailNotes} value={wo.receptionNotes} colors={colors} isRTL={isRTL} />
        ) : null}
      </View>

      {/* Cost */}
      {wo.estimatedCost != null || wo.actualCost != null ? (
        <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <Text style={[styles.cardTitle, { color: colors.mutedForeground, textAlign: isRTL ? "right" : "left" }]}>
            {t.workOrder.cost}
          </Text>
          {wo.estimatedCost != null ? (
            <Row
              label={t.workOrder.costEstimated}
              value={`${t.common.currency} ${Number(wo.estimatedCost).toFixed(3)}`}
              colors={colors}
              isRTL={isRTL}
            />
          ) : null}
          {wo.actualCost != null ? (
            <Row
              label={t.workOrder.costActual}
              value={`${t.common.currency} ${Number(wo.actualCost).toFixed(3)}`}
              colors={colors}
              isRTL={isRTL}
            />
          ) : null}
          {wo.paymentStatus ? (
            <Row
              label={t.workOrder.costPayment}
              value={wo.paymentStatus.replace("_", " ").toUpperCase()}
              colors={colors}
              isRTL={isRTL}
            />
          ) : null}
        </View>
      ) : null}

      {/* Delivery */}
      {wo.estimatedDelivery || wo.deliveredAt ? (
        <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <Text style={[styles.cardTitle, { color: colors.mutedForeground, textAlign: isRTL ? "right" : "left" }]}>
            {t.workOrder.delivery}
          </Text>
          {wo.estimatedDelivery ? (
            <Row
              label={t.workOrder.deliveryEstimated}
              value={new Date(wo.estimatedDelivery).toLocaleDateString(locale, {
                day: "numeric",
                month: "long",
                year: "numeric",
              })}
              colors={colors}
              isRTL={isRTL}
            />
          ) : null}
          {wo.deliveredAt ? (
            <Row
              label={t.workOrder.deliveryActual}
              value={new Date(wo.deliveredAt).toLocaleDateString(locale, {
                day: "numeric",
                month: "long",
                year: "numeric",
              })}
              colors={colors}
              isRTL={isRTL}
            />
          ) : null}
        </View>
      ) : null}

      {/* Parts used */}
      {parts.length > 0 ? (
        <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <Text style={[styles.cardTitle, { color: colors.mutedForeground, textAlign: isRTL ? "right" : "left" }]}>
            {t.workOrder.parts}
          </Text>
          {/* Header */}
          <View
            style={[
              styles.partsHeaderRow,
              { flexDirection: isRTL ? "row-reverse" : "row", borderBottomColor: colors.border },
            ]}
          >
            <Text style={[styles.partsHeaderCell, styles.partsColName, { color: colors.mutedForeground, textAlign: isRTL ? "right" : "left" }]}>
              {t.workOrder.partName}
            </Text>
            <Text style={[styles.partsHeaderCell, { color: colors.mutedForeground, textAlign: "center" }]}>
              {t.workOrder.partQty}
            </Text>
            <Text style={[styles.partsHeaderCell, { color: colors.mutedForeground, textAlign: isRTL ? "left" : "right" }]}>
              {t.workOrder.partTotal}
            </Text>
          </View>
          {parts.map((part, idx) => {
            const qty = Number(part.quantity);
            const unitP = Number(part.unitPrice);
            const total = qty * unitP;
            const isLast = idx === parts.length - 1;
            return (
              <View
                key={part.id}
                style={[
                  styles.partRow,
                  !isLast && { borderBottomWidth: 1, borderBottomColor: colors.border },
                  { flexDirection: isRTL ? "row-reverse" : "row" },
                ]}
              >
                <View style={styles.partsColName}>
                  <Text style={[styles.partName, { color: colors.foreground, textAlign: isRTL ? "right" : "left" }]} numberOfLines={2}>
                    {part.part?.name ?? `Part #${part.partId}`}
                  </Text>
                  {part.part?.partNumber ? (
                    <Text style={[styles.partNum, { color: colors.mutedForeground, textAlign: isRTL ? "right" : "left" }]}>
                      {part.part.partNumber}
                    </Text>
                  ) : null}
                  <Text style={[styles.partUnitHint, { color: colors.mutedForeground, textAlign: isRTL ? "right" : "left" }]}>
                    {t.workOrder.partUnit}: {t.common.currency} {unitP.toFixed(3)}
                  </Text>
                </View>
                <Text style={[styles.partQtyText, { color: colors.mutedForeground }]}>×{qty}</Text>
                <Text style={[styles.partTotalText, { color: colors.foreground, textAlign: isRTL ? "left" : "right" }]}>
                  {t.common.currency} {total.toFixed(3)}
                </Text>
              </View>
            );
          })}
        </View>
      ) : null}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: "center", justifyContent: "center", gap: 12 },
  container: { paddingHorizontal: 20, gap: 12 },
  errorText: { fontSize: 15, fontFamily: "Inter_400Regular" },
  backLink: { fontSize: 14, fontFamily: "Inter_500Medium" },
  statusBanner: {
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 10,
    borderWidth: 1,
  },
  statusDot: { width: 10, height: 10, borderRadius: 5 },
  statusText: { fontSize: 15, fontFamily: "Inter_600SemiBold" },
  card: { borderRadius: 12, borderWidth: 1, padding: 16, gap: 2 },
  cardTitle: {
    fontSize: 10,
    fontFamily: "Inter_600SemiBold",
    letterSpacing: 1,
    marginBottom: 10,
    textTransform: "uppercase",
  },
  row: { justifyContent: "space-between", paddingVertical: 8, gap: 12 },
  rowLabel: { fontSize: 13, fontFamily: "Inter_400Regular" },
  rowValue: { fontSize: 13, fontFamily: "Inter_500Medium", flex: 1 },
  timeline: { gap: 0 },
  timelineStep: { alignItems: "flex-start", gap: 12 },
  timelineDotCol: { alignItems: "center", width: 18 },
  timelineDot: {
    width: 18,
    height: 18,
    borderRadius: 9,
    borderWidth: 2,
    alignItems: "center",
    justifyContent: "center",
  },
  timelineLine: { width: 2, height: 24 },
  timelineLabel: { fontSize: 13, fontFamily: "Inter_400Regular", paddingTop: 1, paddingBottom: 20, flex: 1 },
  approvalCard: { borderWidth: 1.5 },
  approvalHeader: { alignItems: "center", gap: 8, marginBottom: 4 },
  approvalCostLabel: { fontSize: 12, fontFamily: "Inter_400Regular", marginBottom: 2 },
  approvalCost: { fontSize: 22, fontFamily: "Inter_700Bold" },
  approvalNote: { fontSize: 13, fontFamily: "Inter_400Regular" },
  approvalBtns: { gap: 10, marginTop: 8 },
  rejectBtn: {
    flex: 1,
    height: 46,
    borderRadius: 8,
    borderWidth: 1.5,
    alignItems: "center",
    justifyContent: "center",
  },
  rejectBtnText: { fontSize: 14, fontFamily: "Inter_600SemiBold" },
  approveBtn: {
    flex: 2,
    height: 46,
    borderRadius: 8,
    alignItems: "center",
    justifyContent: "center",
  },
  approveBtnText: { fontSize: 14, fontFamily: "Inter_600SemiBold", color: "#fff" },

  // Parts
  partsHeaderRow: {
    paddingBottom: 8,
    borderBottomWidth: 1,
    marginBottom: 4,
    alignItems: "center",
  },
  partsHeaderCell: { fontSize: 10, fontFamily: "Inter_600SemiBold", letterSpacing: 0.5 },
  partsColName: { flex: 1 },
  partRow: {
    paddingVertical: 10,
    alignItems: "flex-start",
    gap: 8,
  },
  partName: { fontSize: 13, fontFamily: "Inter_500Medium" },
  partNum: { fontSize: 11, fontFamily: "Inter_400Regular", marginTop: 1 },
  partUnitHint: { fontSize: 11, fontFamily: "Inter_400Regular", marginTop: 2 },
  partQtyText: { fontSize: 13, fontFamily: "Inter_400Regular", width: 36, textAlign: "center" },
  partTotalText: { fontSize: 13, fontFamily: "Inter_600SemiBold", minWidth: 90 },
});
