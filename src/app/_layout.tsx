import { Ionicons } from "@expo/vector-icons";
import { Tabs } from "expo-router";
import { Platform, StatusBar } from "react-native";

export default function TabLayout() {
  return (
    <>
      <StatusBar barStyle="light-content" backgroundColor="#0a0b10" />
      <Tabs
        screenOptions={{
          headerShown: false,
          tabBarHideOnKeyboard: true,
          tabBarStyle: {
            backgroundColor: "#0a0b10",
            borderTopColor: "#1e1b4b",
            borderTopWidth: 1,
            height: Platform.OS === "ios" ? 88 : 68,
            paddingBottom: Platform.OS === "ios" ? 26 : 10,
            paddingTop: 8,
          },
          tabBarActiveTintColor: "#c084fc",
          tabBarInactiveTintColor: "#64748b",
          tabBarLabelStyle: {
            fontSize: 11,
            fontWeight: "700",
            letterSpacing: 0.3,
          },
        }}
      >
        <Tabs.Screen
          name="index"
          options={{
            title: "Console",
            tabBarIcon: ({ color, size, focused }) => (
              <Ionicons
                name={focused ? "terminal" : "terminal-outline"}
                size={size ?? 22}
                color={color}
              />
            ),
          }}
        />

        <Tabs.Screen
          name="explore"
          options={{
            title: "Threat Intel",
            tabBarIcon: ({ color, size, focused }) => (
              <Ionicons
                name={focused ? "shield-checkmark" : "shield-checkmark-outline"}
                size={size ?? 22}
                color={color}
              />
            ),
          }}
        />

        <Tabs.Screen
          name="report"
          options={{
            title: "Report",
            tabBarIcon: ({ color, size, focused }) => (
              <Ionicons
                name={focused ? "document-text" : "document-text-outline"}
                size={size ?? 22}
                color={color}
              />
            ),
          }}
        />

        <Tabs.Screen
          name="mujtaba"
          options={{
            title: "Dossier",
            tabBarIcon: ({ color, size, focused }) => (
              <Ionicons
                name={focused ? "person" : "person-outline"}
                size={size ?? 22}
                color={color}
              />
            ),
          }}
        />
      </Tabs>
    </>
  );
}
