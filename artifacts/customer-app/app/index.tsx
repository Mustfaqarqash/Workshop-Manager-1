import { Feather } from "@expo/vector-icons";
import { Redirect, router } from "expo-router";
import * as Haptics from "expo-haptics";
import React, { useRef, useState } from "react";
import {
  ActivityIndicator,
  Animated,
  KeyboardAvoidingView,
  Platform,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useCustomer } from "@/context/CustomerContext";
import { useLanguage } from "@/context/LanguageContext";
import { useColors } from "@/hooks/useColors";

export default function SignInScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { t, isRTL } = useLanguage();
  const { session, isLoading, signIn } = useCustomer();
  const [plate, setPlate] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const shakeAnim = useRef(new Animated.Value(0)).current;

  if (!isLoading && session) return <Redirect href="/(tabs)" />;

  const shake = () => {
    Animated.sequence([
      Animated.timing(shakeAnim, { toValue: 8, duration: 60, useNativeDriver: true }),
      Animated.timing(shakeAnim, { toValue: -8, duration: 60, useNativeDriver: true }),
      Animated.timing(shakeAnim, { toValue: 6, duration: 60, useNativeDriver: true }),
      Animated.timing(shakeAnim, { toValue: -6, duration: 60, useNativeDriver: true }),
      Animated.timing(shakeAnim, { toValue: 0, duration: 60, useNativeDriver: true }),
    ]).start();
  };

  const handleLookup = async () => {
    const trimmed = plate.trim().toUpperCase();
    if (!trimmed) {
      setError(t.signIn.errorEmpty);
      shake();
      return;
    }
    setError(null);
    setLoading(true);
    try {
      await signIn(trimmed);
      await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      router.replace("/(tabs)");
    } catch {
      setError(t.signIn.errorNotFound);
      shake();
      await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
    } finally {
      setLoading(false);
    }
  };

  if (isLoading) {
    return (
      <View style={[styles.loadingContainer, { backgroundColor: colors.background }]}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  return (
    <KeyboardAvoidingView
      style={[styles.root, { backgroundColor: colors.background }]}
      behavior={Platform.OS === "ios" ? "padding" : "height"}
    >
      <View
        style={[
          styles.container,
          {
            paddingTop: insets.top + (Platform.OS === "web" ? 40 : 60),
            paddingBottom: insets.bottom + (Platform.OS === "web" ? 34 : 40),
          },
        ]}
      >
        {/* Brand icon */}
        <View style={[styles.iconRing, { borderColor: colors.primary + "40", backgroundColor: colors.primary + "15" }]}>
          <Feather name="tool" size={36} color={colors.primary} />
        </View>

        {/* Title block */}
        <View style={styles.titleBlock}>
          <Text style={[styles.appName, { color: colors.foreground }]}>{t.appName}</Text>
          <Text style={[styles.tagline, { color: colors.mutedForeground }]}>{t.appTagline}</Text>
        </View>

        {/* Input area */}
        <View style={styles.inputSection}>
          <Text style={[styles.inputLabel, { color: colors.mutedForeground, textAlign: isRTL ? "right" : "left" }]}>
            {t.signIn.plateLabel}
          </Text>
          <Animated.View style={{ transform: [{ translateX: shakeAnim }] }}>
            <TextInput
              style={[
                styles.plateInput,
                {
                  backgroundColor: colors.card,
                  borderColor: error ? colors.destructive : colors.border,
                  color: colors.foreground,
                },
              ]}
              placeholder={t.signIn.platePlaceholder}
              placeholderTextColor={colors.mutedForeground}
              value={plate}
              onChangeText={(v) => {
                setPlate(v.toUpperCase());
                if (error) setError(null);
              }}
              autoCapitalize="characters"
              autoCorrect={false}
              returnKeyType="search"
              onSubmitEditing={handleLookup}
              editable={!loading}
            />
          </Animated.View>

          {error ? (
            <View style={[styles.errorRow, { flexDirection: isRTL ? "row-reverse" : "row" }]}>
              <Feather name="alert-circle" size={14} color={colors.destructive} />
              <Text style={[styles.errorText, { color: colors.destructive }]}>{error}</Text>
            </View>
          ) : null}

          <TouchableOpacity
            style={[
              styles.button,
              { backgroundColor: plate.trim() ? colors.primary : colors.muted, opacity: loading ? 0.7 : 1 },
            ]}
            onPress={handleLookup}
            disabled={loading || !plate.trim()}
            activeOpacity={0.8}
          >
            {loading ? (
              <ActivityIndicator color="#fff" size="small" />
            ) : (
              <>
                {isRTL ? <Feather name="arrow-left" size={18} color="#fff" /> : null}
                <Text style={styles.buttonText}>{t.signIn.button}</Text>
                {!isRTL ? <Feather name="arrow-right" size={18} color="#fff" /> : null}
              </>
            )}
          </TouchableOpacity>
        </View>

        <Text style={[styles.footerNote, { color: colors.mutedForeground }]}>
          {t.signIn.footer}
        </Text>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  loadingContainer: { flex: 1, alignItems: "center", justifyContent: "center" },
  container: { flex: 1, alignItems: "center", paddingHorizontal: 32, gap: 32 },
  iconRing: {
    width: 88,
    height: 88,
    borderRadius: 44,
    borderWidth: 1.5,
    alignItems: "center",
    justifyContent: "center",
  },
  titleBlock: { alignItems: "center", gap: 6 },
  appName: { fontSize: 30, fontFamily: "Inter_700Bold", letterSpacing: -0.5 },
  tagline: { fontSize: 14, fontFamily: "Inter_400Regular", textAlign: "center" },
  inputSection: { width: "100%", gap: 10 },
  inputLabel: { fontSize: 11, fontFamily: "Inter_600SemiBold", letterSpacing: 1.2, marginBottom: 2 },
  plateInput: {
    height: 58,
    borderRadius: 10,
    borderWidth: 1.5,
    paddingHorizontal: 18,
    fontSize: 22,
    fontFamily: "Inter_700Bold",
    letterSpacing: 3,
    textAlign: "center",
  },
  errorRow: { alignItems: "center", gap: 6 },
  errorText: { fontSize: 13, fontFamily: "Inter_400Regular" },
  button: {
    height: 54,
    borderRadius: 10,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    marginTop: 4,
  },
  buttonText: { fontSize: 16, fontFamily: "Inter_600SemiBold", color: "#fff" },
  footerNote: { fontSize: 12, fontFamily: "Inter_400Regular", textAlign: "center" },
});
