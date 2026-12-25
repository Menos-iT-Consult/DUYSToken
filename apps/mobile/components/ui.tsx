import { ComponentProps, PropsWithChildren, ReactNode, useState } from "react";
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
  background: "#f7f8fc",
  surface: "#ffffff",
  surfaceRaised: "#eef1f8",
  border: "#e7e9f2",
  text: "#15182b",
  muted: "#74798d",
  accent: "#2747c8",
  accentText: "#ffffff",
  danger: "#c64d56",
  info: "#60677c"
};

type TextProps = PropsWithChildren<{
  variant?: "eyebrow" | "hero" | "title" | "body" | "caption";
  style?: StyleProp<TextStyle>;
}>;

export function Text({ variant, style, children }: TextProps) {
  const variants: Record<NonNullable<TextProps["variant"]>, TextStyle> = {
    eyebrow: { color: colors.accent, fontSize: 12, fontWeight: "800", letterSpacing: 1.8 },
    hero: { color: colors.text, fontSize: 34, fontWeight: "800", lineHeight: 40, marginTop: 12 },
    title: { color: colors.text, fontSize: 23, fontWeight: "800" },
    body: { color: colors.muted, fontSize: 15, lineHeight: 23, marginTop: 8 },
    caption: { color: colors.muted, fontSize: 12, lineHeight: 18 }
  };
  return <NativeText style={[{ color: colors.text }, variant ? variants[variant] : null, style]}>{children}</NativeText>;
}

export function Screen({ children }: PropsWithChildren) {
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.background }}>
      <ScrollView
        contentContainerStyle={{ padding: 22, paddingBottom: 104, gap: 16 }}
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
      borderRadius: 20,
      padding: 18,
      gap: 10
    }, style]}>
      {children}
    </View>
  );
}

export function Notice({ children }: PropsWithChildren) {
  return (
    <View style={{
      backgroundColor: "#eef1fb",
      borderColor: "#dfe4f5",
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
        minHeight: 50,
        borderRadius: 14,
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
        placeholderTextColor="#71877a"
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
          placeholderTextColor="#71877a"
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
              placeholderTextColor="#71877a"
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
      <Text variant="eyebrow">DUYS COMMUNITY</Text>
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
      <Text style={{ color: "#fff", fontSize: Math.max(8, size * 0.6), lineHeight: size, fontWeight: "900" }}>V</Text>
    </View>
  );
}
