import { Pressable } from "react-native";
import { Text } from "@/components/Text";
import type { ReactNode } from "react";

type ButtonProps = {
  label: string;
  onPress: () => void;
  variant?: "primary" | "secondary";
  disabled?: boolean;
  rightSlot?: ReactNode;
};

export function Button({ label, onPress, variant = "primary", disabled }: ButtonProps) {
  const isPrimary = variant === "primary";

  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      className={[
        "h-14 w-full items-center justify-center rounded-2xl",
        isPrimary ? "bg-primary-500 web:hover:bg-primary-600" : "bg-primary-100 dark:bg-ink-800",
        disabled ? "opacity-50" : "",
      ].join(" ")}
    >
      <Text className={isPrimary ? "text-base font-bold text-white" : "text-base font-bold text-primary-500 dark:text-primary-400"}>
        {label}
      </Text>
    </Pressable>
  );
}
