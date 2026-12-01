"use client";

import { MoonIcon, SunIcon } from "@heroicons/react/24/outline";
import { Button } from "@astryxdesign/core/Button";
import { Icon } from "@astryxdesign/core/Icon";
import { useAppThemeMode } from "@/components/providers/AstryxThemeProvider";

export default function ModeToggle() {
  const { mode, toggleMode } = useAppThemeMode();
  const isDark = mode === "dark";

  return (
    <Button
      label={isDark ? "Switch to light mode" : "Switch to dark mode"}
      variant="ghost"
      size="sm"
      isIconOnly
      icon={<Icon icon={isDark ? SunIcon : MoonIcon} size="sm" />}
      onClick={toggleMode}
    />
  );
}
