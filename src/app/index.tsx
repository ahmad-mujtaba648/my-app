import React, { useState, useEffect } from "react";
import { useRouter } from "expo-router";
import {
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  TextInput,
  Pressable,
  Alert,
  StatusBar,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import AsyncStorage from "@react-native-async-storage/async-storage";

export type SeverityLevel = "CRITICAL" | "HIGH" | "MEDIUM" | "LOW";
export type IncidentVector = "Brute Force" | "Endpoint" | "Phishing" | "Network" | "Malware";
export type IncidentStatus = "Open" | "In Triage" | "Contained" | "Resolved";

export interface IncidentRecord {
  id: string;
  title: string;
  vector: IncidentVector;
  severity: SeverityLevel;
  status: IncidentStatus;
  indicator: string;
  loggedAt: string;
}

const STORAGE_KEY = "@soc_incident_telemetry_v2";

const VECTOR_OPTIONS: IncidentVector[] = [
  "Brute Force",
  "Endpoint",
  "Phishing",
  "Network",
  "Malware",
];

const SEVERITY_OPTIONS: SeverityLevel[] = ["CRITICAL", "HIGH", "MEDIUM", "LOW"];

export default function IncidentHomeScreen() {
  const router = useRouter();

  const [incidents, setIncidents] = useState<IncidentRecord[]>([]);
  const [title, setTitle] = useState<string>("");
  const [indicator, setIndicator] = useState<string>("");
  const [vector, setVector] = useState<IncidentVector>("Brute Force");
  const [severity, setSeverity] = useState<SeverityLevel>("HIGH");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState<string>("");

  useEffect(() => {
    loadIncidents();
  }, []);

  const loadIncidents = async () => {
    try {
      const data = await AsyncStorage.getItem(STORAGE_KEY);
      if (data) {
        setIncidents(JSON.parse(data));
      } else {
        const seedTelemetry: IncidentRecord[] = [
          {
            id: "SEC-8041",
            title: "Repeated SSH Authentication Failures",
            vector: "Brute Force",
            severity: "HIGH",
            status: "In Triage",
            indicator: "192.168.1.105:22",
            loggedAt: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
          },
        ];
        setIncidents(seedTelemetry);
        await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(seedTelemetry));
      }
    } catch {
      Alert.alert("Error", "Unable to retrieve incident logs from local storage.");
    }
  };

  const persistRecords = async (updated: IncidentRecord[]) => {
    try {
      await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
    } catch {
      Alert.alert("Storage Error", "Failed to commit incident telemetry.");
    }
  };

  const handleCommitRecord = () => {
    if (!title.trim()) {
      Alert.alert("Validation", "Incident description cannot be blank.");
      return;
    }

    if (editingId) {
      const updated = incidents.map((item) =>
        item.id === editingId
          ? {
              ...item,
              title: title.trim(),
              vector,
              severity,
              indicator: indicator.trim() || "N/A",
            }
          : item
      );
      setIncidents(updated);
      persistRecords(updated);
      setEditingId(null);
    } else {
      const newEntry: IncidentRecord = {
        id: `SEC-${Math.floor(1000 + Math.random() * 9000)}`,
        title: title.trim(),
        vector,
        severity,
        status: "Open",
        indicator: indicator.trim() || "Localhost",
        loggedAt: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
      };
      const updated = [newEntry, ...incidents];
      setIncidents(updated);
      persistRecords(updated);
    }

    setTitle("");
    setIndicator("");
    setVector("Brute Force");
    setSeverity("HIGH");
  };

  const handleInitiateEdit = (item: IncidentRecord) => {
    setEditingId(item.id);
    setTitle(item.title);
    setVector(item.vector);
    setSeverity(item.severity);
    setIndicator(item.indicator);
  };

  const handleCycleStatus = (id: string) => {
    const updated = incidents.map((item) => {
      if (item.id === id) {
        let next: IncidentStatus = "Open";
        if (item.status === "Open") next = "In Triage";
        else if (item.status === "In Triage") next = "Contained";
        else if (item.status === "Contained") next = "Resolved";
        else if (item.status === "Resolved") next = "Open";
        return { ...item, status: next };
      }
      return item;
    });
    setIncidents(updated);
    persistRecords(updated);
  };

  const handlePurge = (id: string) => {
    Alert.alert("Purge Artifact", `Confirm deletion of incident artifact [${id}]?`, [
      { text: "Cancel", style: "cancel" },
      {
        text: "Delete",
        style: "destructive",
        onPress: () => {
          const updated = incidents.filter((item) => item.id !== id);
          setIncidents(updated);
          persistRecords(updated);
        },
      },
    ]);
  };

  const filtered = incidents.filter((item) => {
    const q = searchQuery.toLowerCase();
    return (
      item.title.toLowerCase().includes(q) ||
      item.vector.toLowerCase().includes(q) ||
      item.severity.toLowerCase().includes(q) ||
      item.indicator.toLowerCase().includes(q)
    );
  });

  const getSeverityColor = (sev: SeverityLevel) => {
    switch (sev) {
      case "CRITICAL": return "#f43f5e";
      case "HIGH": return "#c084fc";
      case "MEDIUM": return "#a5b4fc";
      case "LOW": return "#38bdf8";
    }
  };

  const getStatusColor = (st: IncidentStatus) => {
    switch (st) {
      case "Open": return "#f43f5e";
      case "In Triage": return "#fbbf24";
      case "Contained": return "#818cf8";
      case "Resolved": return "#34d399";
    }
  };

  const criticalCount = incidents.filter((i) => i.severity === "CRITICAL" && i.status !== "Resolved").length;
  const inTriageCount = incidents.filter((i) => i.status === "In Triage").length;
  const resolvedCount = incidents.filter((i) => i.status === "Resolved").length;

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor="#0a0b10" />
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.header}>
          <View style={styles.monitorBadge}>
            <View style={styles.statusDotLive} />
            <Text style={styles.monitorText}>OPERATIONAL DEFENSE // LIVE</Text>
          </View>
          <Text style={styles.screenHeading}>Incident Management</Text>
          <Text style={styles.screenSubheading}>Log, triage, and track threat telemetry offline.</Text>
        </View>

        <View style={styles.postureCard}>
          <Text style={styles.postureTag}>DEFENSE POSTURE</Text>
          <Text style={styles.postureTitle}>
            {criticalCount > 0 ? "Elevated Alert State" : "Nominal Security Baseline"}
          </Text>
          <Text style={styles.postureDesc}>
            {criticalCount > 0
              ? `${criticalCount} high-priority breach artifacts pending containment.`
              : "All system parameters normalized. No unaddressed alerts."}
          </Text>
          <TouchableOpacity
            style={styles.postureButton}
            onPress={() => router.push("/explore")}
            activeOpacity={0.7}
          >
            <Text style={styles.postureButtonText}>View Threat Feeds →</Text>
          </TouchableOpacity>
        </View>

        <Text style={styles.sectionTitle}>INCIDENT TELEMETRY</Text>
        <View style={styles.metricsGrid}>
          <View style={styles.metricCard}>
            <Text style={[styles.metricNumber, { color: "#ffffff" }]}>{incidents.length}</Text>
            <Text style={styles.metricLabel}>TOTAL</Text>
          </View>
          <View style={styles.metricCard}>
            <Text style={[styles.metricNumber, { color: "#c084fc" }]}>{inTriageCount}</Text>
            <Text style={styles.metricLabel}>IN TRIAGE</Text>
          </View>
          <View style={styles.metricCard}>
            <Text style={[styles.metricNumber, { color: "#34d399" }]}>{resolvedCount}</Text>
            <Text style={styles.metricLabel}>RESOLVED</Text>
          </View>
        </View>

        <View style={styles.formContainer}>
          <Text style={styles.formHeading}>
            {editingId ? "Update Incident Artifact" : "Log New Incident"}
          </Text>

          <TextInput
            style={styles.textInput}
            placeholder="Incident title (e.g. Rogue DHCP Server)"
            placeholderTextColor="#64748b"
            value={title}
            onChangeText={setTitle}
          />

          <TextInput
            style={styles.textInput}
            placeholder="Target IP / Host / Identifier"
            placeholderTextColor="#64748b"
            value={indicator}
            onChangeText={setIndicator}
          />

          <Text style={styles.inputLabel}>SEVERITY LEVEL</Text>
          <View style={styles.selectorRow}>
            {SEVERITY_OPTIONS.map((sev) => {
              const active = severity === sev;
              const color = getSeverityColor(sev);
              return (
                <Pressable
                  key={sev}
                  style={[
                    styles.severityButton,
                    active && { borderColor: color, backgroundColor: `${color}33` },
                  ]}
                  onPress={() => setSeverity(sev)}
                >
                  <Text style={[styles.severityButtonText, active && { color, fontWeight: "700" }]}>
                    {sev}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          <Text style={styles.inputLabel}>ATTACK VECTOR</Text>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.vectorScroll}
          >
            {VECTOR_OPTIONS.map((opt) => {
              const selected = vector === opt;
              return (
                <Pressable
                  key={opt}
                  style={[styles.vectorChip, selected && styles.vectorChipSelected]}
                  onPress={() => setVector(opt)}
                >
                  <Text style={[styles.vectorChipText, selected && styles.vectorChipTextSelected]}>
                    {opt}
                  </Text>
                </Pressable>
              );
            })}
          </ScrollView>

          <TouchableOpacity
            style={[styles.submitButton, editingId ? styles.submitButtonEdit : null]}
            onPress={handleCommitRecord}
            activeOpacity={0.7}
          >
            <Text style={styles.submitButtonText}>
              {editingId ? "Commit Changes" : "+ Register Incident"}
            </Text>
          </TouchableOpacity>
        </View>

        <TextInput
          style={styles.searchField}
          placeholder="Search by indicator, IP, or vector..."
          placeholderTextColor="#64748b"
          value={searchQuery}
          onChangeText={setSearchQuery}
        />

        <Text style={styles.sectionTitle}>ACTIVE INCIDENT LOGS ({filtered.length})</Text>
        {filtered.length === 0 ? (
          <View style={styles.emptyCard}>
            <Text style={styles.emptyMessage}>No matching incident records found.</Text>
          </View>
        ) : (
          filtered.map((item) => {
            const sevColor = getSeverityColor(item.severity);
            const statusColor = getStatusColor(item.status);
            return (
              <View key={item.id} style={[styles.logCard, { borderLeftColor: sevColor }]}>
                <View style={styles.logHeader}>
                  <View style={styles.badgeRow}>
                    <View style={[styles.sevPill, { borderColor: sevColor, backgroundColor: `${sevColor}26` }]}>
                      <Text style={[styles.sevPillText, { color: sevColor }]}>{item.severity}</Text>
                    </View>
                    <View style={styles.vectorPill}>
                      <Text style={styles.vectorPillText}>{item.vector}</Text>
                    </View>
                  </View>
                  <Text style={styles.timestamp}>{item.loggedAt}</Text>
                </View>

                <Text style={styles.logTitle}>{item.title}</Text>

                <View style={styles.detailRow}>
                  <Text style={styles.detailLabel}>TARGET / IP:</Text>
                  <Text style={styles.detailValue}>{item.indicator}</Text>
                  <Text style={styles.detailIdLabel}>ID:</Text>
                  <Text style={styles.detailIdValue}>{item.id}</Text>
                </View>

                <View style={styles.logFooter}>
                  <Pressable
                    style={[styles.statusButton, { borderColor: statusColor, backgroundColor: `${statusColor}22` }]}
                    onPress={() => handleCycleStatus(item.id)}
                  >
                    <View style={[styles.statusDot, { backgroundColor: statusColor }]} />
                    <Text style={[styles.statusText, { color: statusColor }]}>{item.status}</Text>
                  </Pressable>

                  <View style={styles.buttonActionGroup}>
                    <Pressable style={styles.editAction} onPress={() => handleInitiateEdit(item)}>
                      <Text style={styles.actionLabel}>EDIT</Text>
                    </Pressable>
                    <Pressable style={styles.purgeAction} onPress={() => handlePurge(item.id)}>
                      <Text style={styles.actionLabel}>PURGE</Text>
                    </Pressable>
                  </View>
                </View>
              </View>
            );
          })
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#0a0b10",
  },
  scrollContent: {
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 40,
  },
  header: {
    marginBottom: 16,
  },
  monitorBadge: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 6,
    gap: 6,
  },
  statusDotLive: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: "#c084fc",
  },
  monitorText: {
    fontSize: 11,
    fontWeight: "700",
    color: "#c084fc",
    letterSpacing: 1,
  },
  screenHeading: {
    fontSize: 24,
    fontWeight: "800",
    color: "#ffffff",
    letterSpacing: 0.5,
  },
  screenSubheading: {
    fontSize: 13,
    color: "#94a3b8",
    marginTop: 2,
  },
  postureCard: {
    backgroundColor: "#10121d",
    borderRadius: 12,
    padding: 16,
    borderWidth: 1,
    borderColor: "#1e1b4b",
    marginBottom: 20,
  },
  postureTag: {
    fontSize: 10,
    fontWeight: "700",
    color: "#c084fc",
    letterSpacing: 1,
    marginBottom: 4,
  },
  postureTitle: {
    fontSize: 16,
    fontWeight: "700",
    color: "#ffffff",
    marginBottom: 4,
  },
  postureDesc: {
    fontSize: 13,
    color: "#94a3b8",
    lineHeight: 18,
    marginBottom: 14,
  },
  postureButton: {
    backgroundColor: "#2e1065",
    borderWidth: 1.5,
    borderColor: "#a855f7",
    paddingVertical: 12,
    borderRadius: 8,
    alignItems: "center",
    justifyContent: "center",
    minHeight: 46,
  },
  postureButtonText: {
    color: "#ffffff",
    fontSize: 13,
    fontWeight: "700",
  },
  sectionTitle: {
    fontSize: 11,
    fontWeight: "700",
    color: "#94a3b8",
    letterSpacing: 1,
    marginBottom: 10,
  },
  metricsGrid: {
    flexDirection: "row",
    gap: 8,
    marginBottom: 20,
  },
  metricCard: {
    flex: 1,
    backgroundColor: "#10121d",
    paddingVertical: 14,
    alignItems: "center",
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "#1e1b4b",
  },
  metricNumber: {
    fontSize: 22,
    fontWeight: "800",
    marginBottom: 2,
  },
  metricLabel: {
    fontSize: 10,
    fontWeight: "700",
    color: "#94a3b8",
    letterSpacing: 0.8,
  },
  formContainer: {
    backgroundColor: "#10121d",
    borderRadius: 12,
    padding: 16,
    borderWidth: 1,
    borderColor: "#1e1b4b",
    marginBottom: 16,
  },
  formHeading: {
    fontSize: 15,
    fontWeight: "700",
    color: "#ffffff",
    marginBottom: 12,
  },
  textInput: {
    backgroundColor: "#0a0b10",
    borderWidth: 1,
    borderColor: "#312e81",
    borderRadius: 8,
    padding: 12,
    marginBottom: 12,
    color: "#ffffff",
    fontSize: 13,
  },
  inputLabel: {
    fontSize: 10,
    fontWeight: "700",
    color: "#94a3b8",
    letterSpacing: 0.8,
    marginBottom: 8,
  },
  selectorRow: {
    flexDirection: "row",
    gap: 6,
    marginBottom: 14,
  },
  severityButton: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: "#312e81",
    backgroundColor: "#0a0b10",
    alignItems: "center",
    justifyContent: "center",
  },
  severityButtonText: {
    fontSize: 11,
    fontWeight: "600",
    color: "#94a3b8",
  },
  vectorScroll: {
    flexDirection: "row",
    gap: 8,
    marginBottom: 16,
  },
  vectorChip: {
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 6,
    backgroundColor: "#0a0b10",
    borderWidth: 1,
    borderColor: "#312e81",
  },
  vectorChipSelected: {
    borderColor: "#c084fc",
    backgroundColor: "#581c87",
  },
  vectorChipText: {
    fontSize: 12,
    color: "#94a3b8",
    fontWeight: "500",
  },
  vectorChipTextSelected: {
    color: "#ffffff",
    fontWeight: "700",
  },
  submitButton: {
    backgroundColor: "#6b21a8",
    borderWidth: 1.5,
    borderColor: "#c084fc",
    paddingVertical: 14,
    borderRadius: 8,
    alignItems: "center",
    justifyContent: "center",
    minHeight: 48,
    marginTop: 4,
  },
  submitButtonEdit: {
    backgroundColor: "#d97706",
    borderColor: "#fbbf24",
  },
  submitButtonText: {
    color: "#ffffff",
    fontSize: 14,
    fontWeight: "800",
    letterSpacing: 0.5,
  },
  searchField: {
    backgroundColor: "#10121d",
    borderWidth: 1,
    borderColor: "#312e81",
    borderRadius: 10,
    padding: 12,
    color: "#ffffff",
    fontSize: 13,
    marginBottom: 16,
  },
  logCard: {
    backgroundColor: "#10121d",
    borderRadius: 10,
    padding: 14,
    borderWidth: 1,
    borderColor: "#1e1b4b",
    borderLeftWidth: 4,
    marginBottom: 12,
  },
  logHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 8,
  },
  badgeRow: {
    flexDirection: "row",
    gap: 6,
    alignItems: "center",
  },
  sevPill: {
    borderWidth: 1,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 4,
  },
  sevPillText: {
    fontSize: 10,
    fontWeight: "800",
    letterSpacing: 0.5,
  },
  vectorPill: {
    backgroundColor: "#1e1b4b",
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 4,
  },
  vectorPillText: {
    fontSize: 11,
    color: "#e2e8f0",
    fontWeight: "500",
  },
  timestamp: {
    fontSize: 11,
    color: "#64748b",
    fontWeight: "500",
  },
  logTitle: {
    fontSize: 15,
    fontWeight: "700",
    color: "#ffffff",
    marginBottom: 6,
  },
  detailRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    marginBottom: 12,
  },
  detailLabel: {
    fontSize: 11,
    color: "#94a3b8",
    fontWeight: "700",
  },
  detailValue: {
    fontSize: 12,
    color: "#c084fc",
    fontFamily: "monospace",
  },
  detailIdLabel: {
    fontSize: 11,
    color: "#94a3b8",
    fontWeight: "700",
    marginLeft: 8,
  },
  detailIdValue: {
    fontSize: 11,
    color: "#cbd5e1",
    fontFamily: "monospace",
  },
  logFooter: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    borderTopWidth: 1,
    borderTopColor: "#1e1b4b",
    paddingTop: 10,
  },
  statusButton: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 6,
    borderWidth: 1.5,
    gap: 6,
    minHeight: 34,
  },
  statusDot: {
    width: 7,
    height: 7,
    borderRadius: 3.5,
  },
  statusText: {
    fontSize: 11,
    fontWeight: "800",
  },
  buttonActionGroup: {
    flexDirection: "row",
    gap: 8,
  },
  editAction: {
    backgroundColor: "#1e1b4b",
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: "#4338ca",
    justifyContent: "center",
    minHeight: 34,
  },
  purgeAction: {
    backgroundColor: "#881337",
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: "#f43f5e",
    justifyContent: "center",
    minHeight: 34,
  },
  actionLabel: {
    fontSize: 11,
    fontWeight: "800",
    color: "#ffffff",
  },
  emptyCard: {
    backgroundColor: "#10121d",
    padding: 24,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "#1e1b4b",
    alignItems: "center",
  },
  emptyMessage: {
    color: "#94a3b8",
    fontSize: 13,
    textAlign: "center",
  },
});