import { useState } from "react";
import type { ComponentProps, PropsWithChildren, ReactNode } from "react";
import {
  Modal,
  Pressable,
  SafeAreaView,
  ScrollView,
  StyleProp,
  Text as NativeText,
  TextInput,
  TextStyle,
  View,
  ViewStyle
} from "react-native";

export const colors = {
  background: "#ffffff",
  surface: "#ffffff",
  surfaceRaised: "#eef1f8",
  border: "#e7e9f2",
  text: "#15182b",
  muted: "#74798d",
  accent: "#2747c8",
  accentText: "#ffffff",
  success: "#187a52",
  successSurface: "#e6f5ee",
  danger: "#c64d56",
  info: "#60677c"
};

type TextProps = PropsWithChildren<
  Omit<ComponentProps<typeof NativeText>, "style"> & {
    variant?: "eyebrow" | "hero" | "title" | "body" | "caption";
    style?: StyleProp<TextStyle>;
  }
>;

export function Text({ variant, style, children, ...props }: TextProps) {
  const variants: Record<NonNullable<TextProps["variant"]>, TextStyle> = {
    eyebrow: { color: colors.accent, fontSize: 12, fontWeight: "800", letterSpacing: 1.8 },
    hero: { color: colors.text, fontSize: 34, fontWeight: "800", lineHeight: 40, marginTop: 12 },
    title: { color: colors.text, fontSize: 23, fontWeight: "800" },
    body: { color: colors.muted, fontSize: 15, lineHeight: 23, marginTop: 8 },
    caption: { color: colors.muted, fontSize: 12, lineHeight: 18 }
  };
  return <NativeText {...props} style={[{ color: colors.text }, variant ? variants[variant] : null, style]}>{children}</NativeText>;
}

export type AppIconName = "home" | "tasks" | "mine" | "team" | "profile" | "info";

export function AppIcon({
  name,
  color = colors.muted,
  size = 22
}: {
  name: AppIconName;
  color?: string;
  size?: number;
}) {
  const stroke = Math.max(1.5, size * 0.08);
  const line = (key: string, width: number, height: number, left: number, top: number, rotation: string) => (
    <View
      key={key}
      style={{
        position: "absolute",
        width,
        height,
        left,
        top,
        borderRadius: height,
        backgroundColor: color,
        transform: [{ rotate: rotation }]
      }}
    />
  );

  if (name === "home") {
    return (
      <View style={{ width: size, height: size }}>
        {line("roof-left", size * 0.52, stroke, size * 0.04, size * 0.34, "-45deg")}
        {line("roof-right", size * 0.52, stroke, size * 0.45, size * 0.02, "45deg")}
        <View style={{ position: "absolute", left: size * 0.24, bottom: size * 0.05, width: size * 0.52, height: size * 0.42, borderWidth: stroke, borderTopWidth: 0, borderColor: color, borderBottomLeftRadius: 2, borderBottomRightRadius: 2 }} />
      </View>
    );
  }

  if (name === "tasks") {
    return (
      <View style={{ width: size, height: size, borderWidth: stroke, borderColor: color, borderRadius: size, alignItems: "center", justifyContent: "center" }}>
        {line("check-short", size * 0.3, stroke, size * 0.22, size * 0.52, "45deg")}
        {line("check-long", size * 0.48, stroke, size * 0.39, size * 0.43, "-48deg")}
      </View>
    );
  }

  if (name === "info") {
    return (
      <View style={{ width: size, height: size, borderWidth: stroke, borderColor: color, borderRadius: size / 2 }}>
        <View style={{ position: "absolute", top: size * 0.2, left: size / 2 - stroke / 2, width: stroke, height: stroke, borderRadius: stroke, backgroundColor: color }} />
        <View style={{ position: "absolute", top: size * 0.42, left: size / 2 - stroke / 2, width: stroke, height: size * 0.36, borderRadius: stroke, backgroundColor: color }} />
      </View>
    );
  }

  if (name === "mine") {
    return (
      <View style={{ width: size, height: size }}>
        {line("pick-head", size * 0.9, stroke, size * 0.06, size * 0.24, "-18deg")}
        {line("pick-shaft", stroke, size * 0.78, size * 0.48, size * 0.2, "34deg")}
      </View>
    );
  }

  if (name === "team") {
    return (
      <View style={{ width: size, height: size }}>
        <View style={{ position: "absolute", left: 0, top: size * 0.54, width: size * 0.35, height: size * 0.37, borderTopLeftRadius: size * 0.18, borderTopRightRadius: size * 0.18, borderBottomLeftRadius: size * 0.15, backgroundColor: color }} />
        <View style={{ position: "absolute", right: 0, top: size * 0.54, width: size * 0.35, height: size * 0.37, borderTopLeftRadius: size * 0.18, borderTopRightRadius: size * 0.18, borderBottomRightRadius: size * 0.15, backgroundColor: color }} />
        <View style={{ position: "absolute", left: size * 0.22, top: size * 0.42, width: size * 0.56, height: size * 0.52, borderTopLeftRadius: size * 0.28, borderTopRightRadius: size * 0.28, borderBottomLeftRadius: size * 0.2, borderBottomRightRadius: size * 0.2, backgroundColor: color }} />
        <View style={{ position: "absolute", left: size * 0.08, top: size * 0.16, width: size * 0.3, height: size * 0.3, borderRadius: size, backgroundColor: color }} />
        <View style={{ position: "absolute", right: size * 0.08, top: size * 0.16, width: size * 0.3, height: size * 0.3, borderRadius: size, backgroundColor: color }} />
        <View style={{ position: "absolute", left: size * 0.34, top: 0, width: size * 0.32, height: size * 0.32, borderRadius: size, backgroundColor: color }} />
      </View>
    );
  }

  return (
    <View style={{ width: size, height: size }}>
      <View style={{ position: "absolute", left: size * 0.36, top: size * 0.04, width: size * 0.28, height: size * 0.28, borderWidth: stroke, borderColor: color, borderRadius: size }} />
      <View style={{ position: "absolute", left: size * 0.17, top: size * 0.46, width: size * 0.66, height: size * 0.45, borderWidth: stroke, borderBottomWidth: 0, borderColor: color, borderTopLeftRadius: size * 0.34, borderTopRightRadius: size * 0.34 }} />
    </View>
  );
}

export function Screen({ children }: PropsWithChildren) {
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.background }}>
      <ScrollView
        contentContainerStyle={{ flexGrow: 1, padding: 20, paddingBottom: 104, gap: 16 }}
        keyboardShouldPersistTaps="handled"
      >
        {children}
      </ScrollView>
    </SafeAreaView>
  );
}

export function Card({
  children,
  style
}: PropsWithChildren<{ style?: StyleProp<ViewStyle> }>) {
  return (
    <View style={[{
      backgroundColor: colors.surface,
      borderColor: colors.border,
      borderWidth: 1,
      borderRadius: 16,
      padding: 18,
      gap: 10,
      elevation: 1,
      shadowColor: "#15182b",
      shadowOpacity: 0.04,
      shadowRadius: 8,
      shadowOffset: { width: 0, height: 3 }
    }, style]}>
      {children}
    </View>
  );
}

export function Notice({ children }: PropsWithChildren) {
  return (
    <View style={{
      backgroundColor: "#f5f6fb",
      borderColor: colors.border,
      borderWidth: 1,
      borderRadius: 14,
      padding: 14
    }}>
      <Text style={{ color: colors.info, fontSize: 13, lineHeight: 19 }}>{children}</Text>
    </View>
  );
}

export function Button({
  label,
  onPress,
  disabled,
  kind = "primary"
}: {
  label: string;
  onPress: () => void;
  disabled?: boolean;
  kind?: "primary" | "secondary";
}) {
  const primary = kind === "primary";
  return (
    <Pressable
      accessibilityRole="button"
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => ({
        minHeight: 48,
        borderRadius: 12,
        alignItems: "center",
        justifyContent: "center",
        paddingHorizontal: 16,
        backgroundColor: primary ? colors.accent : colors.surfaceRaised,
        borderWidth: primary ? 0 : 1,
        borderColor: colors.border,
        opacity: disabled ? 0.6 : pressed ? 0.8 : 1
      })}
    >
      <NativeText style={{
        color: primary ? colors.accentText : colors.text,
        fontWeight: "800",
        fontSize: 15
      }}>{label}</NativeText>
    </Pressable>
  );
}

export function Field({
  label,
  ...props
}: {
  label: string;
} & ComponentProps<typeof TextInput>) {
  return (
    <View style={{ gap: 7 }}>
      <Text style={{ fontSize: 13, fontWeight: "700", color: colors.info }}>{label}</Text>
      <TextInput
        {...props}
        placeholderTextColor={colors.muted}
        style={{
          color: colors.text,
          backgroundColor: colors.surface,
          borderColor: colors.border,
          borderWidth: 1,
          borderRadius: 13,
          minHeight: 50,
          paddingHorizontal: 14,
          fontSize: 15
        }}
      />
    </View>
  );
}

export function PasswordField({
  label,
  ...props
}: {
  label: string;
} & ComponentProps<typeof TextInput>) {
  const [visible, setVisible] = useState(false);
  return (
    <View style={{ gap: 7 }}>
      <Text style={{ fontSize: 13, fontWeight: "700", color: colors.info }}>{label}</Text>
      <View style={{ position: "relative", justifyContent: "center" }}>
        <TextInput
          {...props}
          secureTextEntry={!visible}
          placeholderTextColor={colors.muted}
          style={{
            color: colors.text,
            backgroundColor: colors.surface,
            borderColor: colors.border,
            borderWidth: 1,
            borderRadius: 13,
            minHeight: 50,
            paddingLeft: 14,
            paddingRight: 52,
            fontSize: 15
          }}
        />
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={visible ? "Hide password" : "Show password"}
          accessibilityState={{ selected: visible }}
          onPress={() => setVisible((previous) => !previous)}
          style={{
            position: "absolute",
            right: 7,
            width: 40,
            height: 40,
            alignItems: "center",
            justifyContent: "center"
          }}
        >
          <NativeText style={{ color: colors.muted, fontSize: 12, fontWeight: "800" }}>
            {visible ? "Hide" : "Show"}
          </NativeText>
        </Pressable>
      </View>
    </View>
  );
}

export function SelectField({
  label,
  value,
  options,
  onChange
}: {
  label: string;
  value: string;
  options: { label: string; value: string }[];
  onChange: (value: string) => void;
}) {
  const [visible, setVisible] = useState(false);
  const [query, setQuery] = useState("");
  const selectedIndex = options.findIndex((option) => option.value === value);
  const selected = options[selectedIndex < 0 ? 0 : selectedIndex];
  const filteredOptions = options.filter((option) =>
    option.label.toLocaleLowerCase().includes(query.trim().toLocaleLowerCase()) ||
    option.value.toLocaleLowerCase() === query.trim().toLocaleLowerCase()
  );
  return (
    <View style={{ gap: 7 }}>
      <Text style={{ fontSize: 13, fontWeight: "700", color: colors.info }}>{label}</Text>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${label}: ${selected?.label}. Tap to choose.`}
        onPress={() => setVisible(true)}
        style={{
          minHeight: 50,
          justifyContent: "center",
          paddingHorizontal: 14,
          backgroundColor: colors.surface,
          borderColor: colors.border,
          borderWidth: 1,
          borderRadius: 13
        }}
      >
        <Text>{selected?.label}  ·  Choose</Text>
      </Pressable>
      <Modal visible={visible} transparent animationType="slide" onRequestClose={() => setVisible(false)}>
        <View style={{ flex: 1, justifyContent: "flex-end", backgroundColor: "#0009" }}>
          <View style={{
            maxHeight: "75%",
            backgroundColor: colors.surface,
            borderTopLeftRadius: 22,
            borderTopRightRadius: 22,
            padding: 20,
            gap: 8
          }}>
            <Text variant="title">Choose your country</Text>
            <TextInput
              value={query}
              onChangeText={setQuery}
              placeholder="Search countries"
              placeholderTextColor={colors.muted}
              autoCapitalize="words"
              accessibilityLabel="Search countries"
              style={{
                color: colors.text,
                backgroundColor: colors.background,
                borderColor: colors.border,
                borderWidth: 1,
                borderRadius: 12,
                minHeight: 46,
                paddingHorizontal: 13,
                fontSize: 15
              }}
            />
            <ScrollView>
              {filteredOptions.map((option) => (
                <Pressable
                  accessibilityRole="button"
                  key={option.value}
                  onPress={() => {
                    onChange(option.value);
                    setVisible(false);
                    setQuery("");
                  }}
                  style={{
                    paddingVertical: 13,
                    borderBottomWidth: 1,
                    borderBottomColor: colors.border
                  }}
                >
                  <Text style={{ color: option.value === value ? colors.accent : colors.text }}>
                    {option.label}
                  </Text>
                </Pressable>
              ))}
              {filteredOptions.length === 0 && (
                <Text variant="caption" style={{ paddingVertical: 18 }}>No countries match this search.</Text>
              )}
            </ScrollView>
            <Button label="Cancel" kind="secondary" onPress={() => {
              setVisible(false);
              setQuery("");
            }} />
          </View>
        </View>
      </Modal>
    </View>
  );
}

export function Metric({ label, value }: { label: string; value: string }) {
  return (
    <Card style={{ flex: 1 }}>
      <Text variant="caption">{label}</Text>
      <Text style={{ fontSize: 21, fontWeight: "800", color: colors.accent }}>{value}</Text>
    </Card>
  );
}

export function PageHeader({ title, subtitle }: { title: string; subtitle: string }) {
  return (
    <View style={{ gap: 6, marginBottom: 2 }}>
      <Text variant="title">{title}</Text>
      <Text variant="body">{subtitle}</Text>
    </View>
  );
}

export function StatusLine({ children }: { children: ReactNode }) {
  return <Text variant="caption">{children}</Text>;
}

export function VerifiedBadge({ size = 16 }: { size?: number }) {
  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: size / 2,
        backgroundColor: "#21A66A",
        alignItems: "center",
        justifyContent: "center"
      }}
    >
      <View
        style={{
          width: size * 0.46,
          height: size * 0.26,
          borderLeftWidth: Math.max(1.5, size * 0.11),
          borderBottomWidth: Math.max(1.5, size * 0.11),
          borderColor: "#fff",
          transform: [{ rotate: "-45deg" }, { translateY: -size * 0.04 }]
        }}
      />
    </View>
  );
}
