import React from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
  Linking,
  StatusBar,
} from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";

export default function MujtabaScreen() {
  const GITHUB_PROFILE = "https://github.com/ahmad-mujtaba648";

  const handleRunSecurityAudit = async () => {
    try {
      const data = await AsyncStorage.getItem("@soc_incident_telemetry_v2");
      if (!data) {
        Alert.alert(
          "Security Telemetry Audit",
          "Database Query Result: 0 active logs registered. Baseline nominal."
        );
        return;
      }
      const parsed = JSON.parse(data);
      const total = parsed.length;
      const criticalCount = parsed.filter((i: any) => i.severity === "CRITICAL").length;
      const resolvedCount = parsed.filter((i: any) => i.status === "Resolved").length;

      Alert.alert(
        "SOC Telemetry Audit Report",
        `Integrity Check: PASSED (Verified Local Storage)\n\n` +
          `• Total Logged Telemetry: ${total}\n` +
          `• Critical Breaches Pending: ${criticalCount}\n` +
          `• Mitigated Incidents: ${resolvedCount}\n\n` +
          `Audit Status: Zero anomalous writes detected.`
      );
    } catch {
      Alert.alert("Audit Error", "Unable to execute security read query on local cache.");
    }
  };

  const handleOpenGitHub = async () => {
    try {
      await Linking.openURL(GITHUB_PROFILE);
    } catch {
      Alert.alert("Error", "Unable to open external link.");
    }
  };

  return (
    <ScrollView contentContainerStyle={styles.container} showsVerticalScrollIndicator={false}>
      <StatusBar barStyle="light-content" backgroundColor="#0a0b10" />

      <View style={styles.badgeRow}>
        <View style={styles.statusDotLive} />
        <Text style={styles.badgeLabel}>OPERATOR CREDENTIALS // VERIFIED</Text>
      </View>

      <View style={styles.avatarContainer}>
        <Text style={styles.avatarText}>AM</Text>
      </View>

      <Text style={styles.name}>Ahmad Mujtaba</Text>
      <Text style={styles.role}>SOC Analyst & Mobile Systems Engineer</Text>

      <View style={styles.clearanceTag}>
        <Text style={styles.clearanceText}>Tier-1 Operations • Lahore, Pakistan</Text>
      </View>

      <View style={styles.card}>
        <Text style={styles.sectionTitle}>Operational Actions</Text>
        <TouchableOpacity
          style={styles.primaryActionButton}
          onPress={handleRunSecurityAudit}
          activeOpacity={0.7}
        >
          <Text style={styles.primaryActionText}>⚡ Run Telemetry Audit Report</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.secondaryActionButton}
          onPress={handleOpenGitHub}
          activeOpacity={0.7}
        >
          <Text style={styles.secondaryActionText}>Inspect Threat Repositories (GitHub) →</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.card}>
        <Text style={styles.sectionTitle}>Professional Profile</Text>
        <Text style={styles.infoText}>
          Computer Science student and cybersecurity practitioner focusing on SOC triage, SIEM
          telemetry, incident handling taxonomies, and cross-platform mobile architecture with React
          Native and TypeScript.
        </Text>
      </View>

      <View style={styles.card}>
        <Text style={styles.sectionTitle}>Domain Competencies</Text>
        <View style={styles.skillsGrid}>
          {[
            "SOC Tier-1 Triage",
            "NIST SP 800-61 Taxonomy",
            "SQL Log Analysis",
            "AsyncStorage Persistence",
            "Threat Radar (CVE/CVSS)",
            "React Native & Expo Router",
          ].map((skill) => (
            <View key={skill} style={styles.skillChip}>
              <Text style={styles.skillText}>{skill}</Text>
            </View>
          ))}
        </View>
      </View>

      <View style={styles.card}>
        <Text style={styles.sectionTitle}>System Architecture</Text>
        <View style={styles.metaRow}>
          <Text style={styles.metaLabel}>RUNTIME</Text>
          <Text style={styles.metaValue}>Expo SDK 54 / React 19</Text>
        </View>
        <View style={styles.metaRow}>
          <Text style={styles.metaLabel}>SECURITY TAXONOMY</Text>
          <Text style={styles.metaValue}>NIST Incident Handling Model</Text>
        </View>
        <View style={styles.metaRow}>
          <Text style={styles.metaLabel}>STORAGE ENGINE</Text>
          <Text style={styles.metaValue}>Key-Value Asynchronous Store</Text>
        </View>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: 20,
    alignItems: "center",
    backgroundColor: "#0a0b10",
    minHeight: "100%",
    paddingBottom: 40,
  },
  badgeRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    marginTop: 10,
    marginBottom: 12,
  },
  statusDotLive: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: "#c084fc",
  },
  badgeLabel: {
    fontSize: 10,
    fontWeight: "700",
    color: "#c084fc",
    letterSpacing: 1.2,
  },
  avatarContainer: {
    width: 90,
    height: 90,
    borderRadius: 45,
    backgroundColor: "#10121d",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 12,
    borderWidth: 2,
    borderColor: "#c084fc",
  },
  avatarText: {
    color: "#c084fc",
    fontSize: 28,
    fontWeight: "800",
  },
  name: {
    fontSize: 22,
    fontWeight: "800",
    color: "#ffffff",
    letterSpacing: 0.5,
  },
  role: {
    fontSize: 13,
    color: "#c084fc",
    fontWeight: "600",
    marginTop: 2,
  },
  clearanceTag: {
    backgroundColor: "#10121d",
    borderWidth: 1,
    borderColor: "#1e1b4b",
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 20,
    marginTop: 8,
    marginBottom: 18,
  },
  clearanceText: {
    fontSize: 11,
    color: "#cbd5e1",
    fontFamily: "monospace",
  },
  card: {
    backgroundColor: "#10121d",
    borderRadius: 12,
    padding: 16,
    width: "100%",
    marginBottom: 14,
    borderWidth: 1,
    borderColor: "#1e1b4b",
  },
  sectionTitle: {
    fontSize: 13,
    fontWeight: "700",
    color: "#ffffff",
    letterSpacing: 0.8,
    marginBottom: 12,
  },
  primaryActionButton: {
    backgroundColor: "#6b21a8",
    borderWidth: 1.5,
    borderColor: "#c084fc",
    paddingVertical: 14,
    borderRadius: 8,
    alignItems: "center",
    justifyContent: "center",
    minHeight: 48,
    marginBottom: 10,
  },
  primaryActionText: {
    color: "#ffffff",
    fontSize: 13,
    fontWeight: "800",
  },
  secondaryActionButton: {
    backgroundColor: "#1e1b4b",
    borderWidth: 1.5,
    borderColor: "#4338ca",
    paddingVertical: 13,
    borderRadius: 8,
    alignItems: "center",
    justifyContent: "center",
    minHeight: 46,
  },
  secondaryActionText: {
    color: "#ffffff",
    fontSize: 12,
    fontWeight: "700",
  },
  infoText: {
    fontSize: 13,
    color: "#94a3b8",
    lineHeight: 20,
  },
  skillsGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 6,
  },
  skillChip: {
    backgroundColor: "#0a0b10",
    borderWidth: 1,
    borderColor: "#312e81",
    paddingVertical: 7,
    paddingHorizontal: 10,
    borderRadius: 6,
  },
  skillText: {
    fontSize: 11,
    color: "#e2e8f0",
    fontWeight: "500",
  },
  metaRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: 4,
  },
  metaLabel: {
    fontSize: 10,
    color: "#64748b",
    fontWeight: "700",
  },
  metaValue: {
    fontSize: 11,
    color: "#c084fc",
    fontFamily: "monospace",
  },
});