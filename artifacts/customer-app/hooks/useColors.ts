import { useTheme } from "@/context/ThemeContext";
import colors from "@/constants/colors";

export function useColors() {
  const { activeTheme } = useTheme();
  const palette = activeTheme === "dark" ? colors.dark : colors.light;
  return { ...palette, radius: colors.radius };
}
