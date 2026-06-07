import { Feather } from "@expo/vector-icons";
import { useGetWorkOrder, useCustomerApproveWorkOrder } from "@workspace/api-client-react";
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

const STATUS_LABEL: Record<string, string> = {
  new: "New",
  under_inspection: "Under Inspection",
  awaiting_approval: "Awaiting Your Approval",
  in_repair: "In Repair",
  ready_for_testing: "Testing",
  ready_for_delivery: "Ready for Pickup",
  delivered: "Delivered",
  cancelled: "Cancelled",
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

function Row({ label, value, colors }: { label: string; value: string; colors: ReturnType<typeof useColors> }) {
  return (
    <View style={styles.row}>
      <Text style={[styles.rowLabel, { color: colors.mutedForeground }]}>{label}</Text>
      <Text style={[styles.rowValue, { color: colors.foreground }]}>{value}</Text>
    </View>
  );
}

export default function WorkOrderDetailScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { id } = useLocalSearchParams<{ id: string }>();
  const workOrderId = parseInt(id ?? "0", 10);
  const [approving, setApproving] = useState(false);

  const { data: wo, isLoading, refetch } = useGetWorkOrder(workOrderId);
  const { mutateAsync: approve } = useCustomerApproveWorkOrder();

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
        <Text style={[styles.errorText, { color: colors.mutedForeground }]}>Record not found</Text>
        <TouchableOpacity onPress={() => router.back()}>
          <Text style={[styles.backLink, { color: colors.primary }]}>Go back</Text>
        </TouchableOpacity>
      </View>
    );
  }

  const statusColor = STATUS_COLOR[wo.status] ?? colors.mutedForeground;
  const statusLabel = STATUS_LABEL[wo.status] ?? wo.status;
  const statusIdx = STATUS_ORDER.indexOf(wo.status);
  const services = (wo.serviceTypes ?? []).map((s: string) => s.replace(/_/g, " ")).join(", ");
  const needsApproval = wo.status === "awaiting_approval" && wo.customerApprovalStatus === "pending";

  const handleApprove = async (approved: boolean) => {
    if (approving) return;
    const action = approved ? "approve" : "reject";
    Alert.alert(
      approved ? "Approve Work?" : "Reject Work?",
      approved
        ? "Confirm that you approve the estimated cost and authorize repair work to begin."
        : "Confirm that you reject this work order. The vehicle will not be repaired.",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: approved ? "Approve" : "Reject",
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
              Alert.alert("Error", `Failed to ${action} the work order. Please try again.`);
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
          paddingTop: Platform.OS === "web" ? 67 : 16,
          paddingBottom: insets.bottom + (Platform.OS === "web" ? 34 : 32),
        },
      ]}
      showsVerticalScrollIndicator={false}
    >
      {/* Status banner */}
      <View style={[styles.statusBanner, { backgroundColor: statusColor + "18", borderColor: statusColor + "40" }]}>
        <View style={[styles.statusDot, { backgroundColor: statusColor }]} />
        <Text style={[styles.statusText, { color: statusColor }]}>{statusLabel}</Text>
      </View>

      {/* Progress timeline */}
      <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
        <Text style={[styles.cardTitle, { color: colors.mutedForeground }]}>PROGRESS</Text>
        <View style={styles.timeline}>
          {STATUS_ORDER.filter((s) => s !== "cancelled").map((step, i) => {
            const done = statusIdx >= i && wo.status !== "cancelled";
            const active = statusIdx === i;
            const dotColor = done ? statusColor : colors.muted;
            const isLast = i === STATUS_ORDER.filter((s) => s !== "cancelled").length - 1;
            return (
              <View key={step} style={styles.timelineStep}>
                <View style={styles.timelineDotCol}>
                  <View style={[styles.timelineDot, { backgroundColor: dotColor, borderColor: done ? dotColor : colors.border }]}>
                    {done && !active ? (
                      <Feather name="check" size={9} color="#fff" />
                    ) : null}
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
                  {STATUS_LABEL[step] ?? step}
                </Text>
              </View>
            );
          })}
        </View>
      </View>

      {/* Approval action */}
      {needsApproval ? (
        <View style={[styles.card, styles.approvalCard, { backgroundColor: colors.card, borderColor: colors.warning + "60" }]}>
          <View style={styles.approvalHeader}>
            <Feather name="alert-triangle" size={20} color={colors.warning} />
            <Text style={[styles.cardTitle, { color: colors.warning, marginBottom: 0 }]}>
              YOUR APPROVAL NEEDED
            </Text>
          </View>
          {wo.estimatedCost != null ? (
            <Text style={[styles.approvalCost, { color: colors.foreground }]}>
              Estimated cost: JOD {Number(wo.estimatedCost).toFixed(3)}
            </Text>
          ) : null}
          <Text style={[styles.approvalNote, { color: colors.mutedForeground }]}>
            Review the estimated cost and approve or reject the repair work.
          </Text>
          <View style={styles.approvalBtns}>
            <TouchableOpacity
              style={[styles.rejectBtn, { borderColor: colors.destructive }]}
              onPress={() => handleApprove(false)}
              disabled={approving}
            >
              <Text style={[styles.rejectBtnText, { color: colors.destructive }]}>Reject</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.approveBtn, { backgroundColor: colors.success }]}
              onPress={() => handleApprove(true)}
              disabled={approving}
            >
              {approving ? (
                <ActivityIndicator color="#fff" size="small" />
              ) : (
                <Text style={styles.approveBtnText}>Approve</Text>
              )}
            </TouchableOpacity>
          </View>
        </View>
      ) : null}

      {/* Details */}
      <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
        <Text style={[styles.cardTitle, { color: colors.mutedForeground }]}>DETAILS</Text>
        <Row label="Order" value={wo.orderNumber} colors={colors} />
        <Row
          label="Date"
          value={new Date(wo.createdAt).toLocaleDateString("en-GB", {
            day: "numeric",
            month: "long",
            year: "numeric",
          })}
          colors={colors}
        />
        {services ? <Row label="Services" value={services} colors={colors} /> : null}
        {wo.priority !== "normal" ? (
          <Row label="Priority" value={wo.priority.toUpperCase()} colors={colors} />
        ) : null}
        {wo.customerComplaint ? (
          <Row label="Complaint" value={wo.customerComplaint} colors={colors} />
        ) : null}
      </View>

      {/* Cost */}
      {(wo.estimatedCost != null || wo.actualCost != null) ? (
        <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <Text style={[styles.cardTitle, { color: colors.mutedForeground }]}>COST</Text>
          {wo.estimatedCost != null ? (
            <Row label="Estimated" value={`JOD ${Number(wo.estimatedCost).toFixed(3)}`} colors={colors} />
          ) : null}
          {wo.actualCost != null ? (
            <Row label="Actual" value={`JOD ${Number(wo.actualCost).toFixed(3)}`} colors={colors} />
          ) : null}
          {wo.paymentStatus ? (
            <Row label="Payment" value={wo.paymentStatus.replace("_", " ").toUpperCase()} colors={colors} />
          ) : null}
        </View>
      ) : null}

      {/* Delivery */}
      {wo.estimatedDelivery || wo.deliveredAt ? (
        <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <Text style={[styles.cardTitle, { color: colors.mutedForeground }]}>DELIVERY</Text>
          {wo.estimatedDelivery ? (
            <Row
              label="Estimated"
              value={new Date(wo.estimatedDelivery).toLocaleDateString("en-GB", {
                day: "numeric",
                month: "long",
                year: "numeric",
              })}
              colors={colors}
            />
          ) : null}
          {wo.deliveredAt ? (
            <Row
              label="Delivered"
              value={new Date(wo.deliveredAt).toLocaleDateString("en-GB", {
                day: "numeric",
                month: "long",
                year: "numeric",
              })}
              colors={colors}
            />
          ) : null}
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
    flexDirection: "row",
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
  },
  row: { flexDirection: "row", justifyContent: "space-between", paddingVertical: 8, gap: 12 },
  rowLabel: { fontSize: 13, fontFamily: "Inter_400Regular" },
  rowValue: { fontSize: 13, fontFamily: "Inter_500Medium", textAlign: "right", flex: 1 },
  timeline: { gap: 0 },
  timelineStep: { flexDirection: "row", alignItems: "flex-start", gap: 12 },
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
  timelineLabel: { fontSize: 13, fontFamily: "Inter_400Regular", paddingTop: 1, paddingBottom: 20 },
  approvalCard: { borderWidth: 1.5 },
  approvalHeader: { flexDirection: "row", alignItems: "center", gap: 8, marginBottom: 4 },
  approvalCost: { fontSize: 20, fontFamily: "Inter_700Bold" },
  approvalNote: { fontSize: 13, fontFamily: "Inter_400Regular" },
  approvalBtns: { flexDirection: "row", gap: 10, marginTop: 8 },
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
});
