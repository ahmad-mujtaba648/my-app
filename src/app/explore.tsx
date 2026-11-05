import React, { useState, useEffect } from "react";
import {
  StyleSheet,
  Text,
  View,
  FlatList,
  ActivityIndicator,
  TouchableOpacity,
  TextInput,
  RefreshControl,
  Alert,
  StatusBar,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import axios from "axios";

export interface SecurityAdvisory {
  id: string;
  cveId: string;
  title: string;
  summary: string;
  cvssScore: number;
  severity: "CRITICAL" | "HIGH" | "MEDIUM";
  vector: string;
  impactedLayer: string;
  mitigation: string;
  published: string;
}

const FILTER_TAGS = ["ALL", "CRITICAL", "HIGH", "NETWORK", "ENDPOINT"];

export default function ThreatIntelScreen() {
  const [advisories, setAdvisories] = useState<SecurityAdvisory[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [refreshing, setRefreshing] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [selectedTag, setSelectedTag] = useState<string>("ALL");
  const [searchQuery, setSearchQuery] = useState<string>("");

  const fetchThreatIntelligence = async () => {
    setErrorMessage(null);
    try {
      const response = await axios.get("https://dummyjson.com/posts?limit=15");
      
      const mappedFeed: SecurityAdvisory[] = response.data.posts.map((item: any, index: number) => {
        const severities: ("CRITICAL" | "HIGH" | "MEDIUM")[] = ["CRITICAL", "HIGH", "MEDIUM"];
        const vectors = [
          "Remote Code Execution (RCE)",
          "Privilege Escalation",
          "Authentication Bypass",
          "SQL Injection",
          "Distributed Denial of Service",
        ];
        const layers = ["Network Core", "Host Endpoint", "Identity Service", "Cloud Gateway"];

        const assignedSev = severities[index % severities.length];
        const assignedScore =
          assignedSev === "CRITICAL" ? 9.8 : assignedSev === "HIGH" ? 8.4 : 6.5;

        return {
          id: item.id.toString(),
          cveId: `CVE-2026-${2100 + item.id * 13}`,
          title: item.title,
          summary: item.body,
          cvssScore: assignedScore,
          severity: assignedSev,
          vector: vectors[index % vectors.length],
          impactedLayer: layers[index % layers.length],
          mitigation:
            "Enforce zero-trust network policy, isolate unpatched hosts, and deploy immediate vendor patch.",
          published: "Today, 10:15 UTC",
        };
      });

      setAdvisories(mappedFeed);
    } catch (err: any) {
      setErrorMessage(err.message || "Failed to reach intelligence feed provider.");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchThreatIntelligence();
  }, []);

  const handleRefresh = () => {
    setRefreshing(true);
    fetchThreatIntelligence();
  };

  const handleOpenAdvisoryModal = (item: SecurityAdvisory) => {
    Alert.alert(
      `[${item.cveId}] Vulnerability Assessment`,
      `Vector: ${item.vector}\nImpacted: ${item.impactedLayer}\nCVSS Risk: ${item.cvssScore} (${item.severity})\n\nRecommended Mitigation:\n${item.mitigation}`,
      [{ text: "Acknowledge & Close", style: "default" }]
    );
  };

  const filteredAdvisories = advisories.filter((item) => {
    const matchesFilter =
      selectedTag === "ALL" ||
      (selectedTag === "CRITICAL" && item.severity === "CRITICAL") ||
      (selectedTag === "HIGH" && item.severity === "HIGH") ||
      (selectedTag === "NETWORK" && (item.vector.includes("Network") || item.vector.includes("SQL") || item.impactedLayer.includes("Network"))) ||
      (selectedTag === "ENDPOINT" && (item.vector.includes("Code") || item.impactedLayer.includes("Host")));

    const query = searchQuery.toLowerCase().trim();
    const matchesSearch =
      query === "" ||
      item.cveId.toLowerCase().includes(query) ||
      item.title.toLowerCase().includes(query) ||
      item.vector.toLowerCase().includes(query) ||
      item.impactedLayer.toLowerCase().includes(query);

    return matchesFilter && matchesSearch;
  });

  const getScoreColor = (score: number) => {
    if (score >= 9.0) return "#f43f5e";
    if (score >= 7.0) return "#c084fc";
    return "#818cf8";
  };

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor="#0a0b10" />

      <View style={styles.header}>
        <View style={styles.statusPill}>
          <View style={styles.activeDot} />
          <Text style={styles.statusPillText}>THREAT FEED // SYNCHRONIZED</Text>
        </View>
        <Text style={styles.heading}>Threat Intelligence</Text>
        <Text style={styles.subtitle}>
          Real-time global vulnerability advisories and threat vectors.
        </Text>
      </View>

      <View style={styles.controlBox}>
        <View style={{ flex: 1 }}>
          <Text style={styles.controlLabel}>FEED RADAR</Text>
          <Text style={styles.controlMeta}>
            Displaying {filteredAdvisories.length} prioritized advisories
          </Text>
        </View>
        <TouchableOpacity
          style={styles.syncBtn}
          onPress={() => {
            setLoading(true);
            fetchThreatIntelligence();
          }}
          activeOpacity={0.7}
        >
          <Text style={styles.syncBtnText}>Sync Feed</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.searchBoxWrapper}>
        <TextInput
          style={styles.searchInput}
          placeholder="Search by CVE, vector, or keyword..."
          placeholderTextColor="#64748b"
          value={searchQuery}
          onChangeText={setSearchQuery}
        />
      </View>

      <View style={styles.filterContainer}>
        {FILTER_TAGS.map((tag) => {
          const isActive = selectedTag === tag;
          return (
            <TouchableOpacity
              key={tag}
              style={[styles.filterChip, isActive && styles.filterChipActive]}
              onPress={() => setSelectedTag(tag)}
              activeOpacity={0.7}
            >
              <Text style={[styles.filterChipText, isActive && styles.filterChipTextActive]}>
                {tag}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>

      {loading && !refreshing && (
        <View style={styles.centerBox}>
          <ActivityIndicator size="large" color="#c084fc" />
          <Text style={styles.statusText}>Ingesting threat intelligence stream...</Text>
        </View>
      )}

      {errorMessage && !loading && (
        <View style={styles.centerBox}>
          <Text style={styles.errorText}>Stream Ingestion Failure: {errorMessage}</Text>
          <TouchableOpacity
            style={styles.retryButton}
            onPress={fetchThreatIntelligence}
            activeOpacity={0.7}
          >
            <Text style={styles.buttonText}>Reconnect Radar</Text>
          </TouchableOpacity>
        </View>
      )}

      {!loading && !errorMessage && (
        <FlatList
          data={filteredAdvisories}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={handleRefresh}
              tintColor="#c084fc"
              colors={["#c084fc"]}
            />
          }
          ListEmptyComponent={
            <View style={styles.emptyContainer}>
              <Text style={styles.emptyMessage}>
                [!] No advisories match current filter or search criteria.
              </Text>
            </View>
          }
          renderItem={({ item }) => {
            const scoreColor = getScoreColor(item.cvssScore);
            return (
              <TouchableOpacity
                style={[styles.card, { borderLeftColor: scoreColor }]}
                onPress={() => handleOpenAdvisoryModal(item)}
                activeOpacity={0.8}
              >
                <View style={styles.cardHeader}>
                  <View style={styles.metaRow}>
                    <Text style={styles.cveId}>{item.cveId}</Text>
                    <View style={styles.layerBadge}>
                      <Text style={styles.layerText}>{item.impactedLayer}</Text>
                    </View>
                  </View>
                  <View
                    style={[
                      styles.cvssBadge,
                      { borderColor: scoreColor, backgroundColor: `${scoreColor}22` },
                    ]}
                  >
                    <Text style={[styles.cvssScore, { color: scoreColor }]}>
                      CVSS {item.cvssScore.toFixed(1)}
                    </Text>
                  </View>
                </View>

                <Text style={styles.advisoryTitle}>{item.title}</Text>
                <Text style={styles.advisorySummary} numberOfLines={3}>
                  {item.summary}
                </Text>

                <View style={styles.cardFooter}>
                  <View style={styles.vectorPill}>
                    <Text style={styles.vectorText}>{item.vector}</Text>
                  </View>
                  <Text style={styles.inspectHint}>Inspect Advisory →</Text>
                </View>
              </TouchableOpacity>
            );
          }}
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#0a0b10",
  },
  header: {
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 8,
  },
  statusPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    marginBottom: 6,
  },
  activeDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: "#c084fc",
  },
  statusPillText: {
    fontSize: 10,
    fontWeight: "700",
    color: "#c084fc",
    letterSpacing: 1,
  },
  heading: {
    fontSize: 24,
    fontWeight: "800",
    color: "#ffffff",
    letterSpacing: 0.5,
  },
  subtitle: {
    fontSize: 13,
    color: "#94a3b8",
    marginTop: 2,
  },
  controlBox: {
    marginHorizontal: 16,
    marginTop: 10,
    backgroundColor: "#10121d",
    borderRadius: 10,
    padding: 12,
    borderWidth: 1,
    borderColor: "#1e1b4b",
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  controlLabel: {
    fontSize: 10,
    fontWeight: "800",
    color: "#c084fc",
    letterSpacing: 1,
  },
  controlMeta: {
    fontSize: 11,
    color: "#94a3b8",
    marginTop: 2,
  },
  syncBtn: {
    backgroundColor: "#581c87",
    borderWidth: 1.5,
    borderColor: "#c084fc",
    paddingVertical: 8,
    paddingHorizontal: 14,
    borderRadius: 6,
    justifyContent: "center",
    alignItems: "center",
    minHeight: 36,
  },
  syncBtnText: {
    color: "#ffffff",
    fontSize: 12,
    fontWeight: "800",
  },
  searchBoxWrapper: {
    marginHorizontal: 16,
    marginTop: 10,
  },
  searchInput: {
    backgroundColor: "#10121d",
    borderWidth: 1,
    borderColor: "#312e81",
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    color: "#ffffff",
    fontSize: 13,
  },
  filterContainer: {
    flexDirection: "row",
    paddingHorizontal: 16,
    marginVertical: 12,
    gap: 6,
  },
  filterChip: {
    flex: 1,
    paddingVertical: 8,
    backgroundColor: "#10121d",
    borderRadius: 6,
    borderWidth: 1,
    borderColor: "#312e81",
    alignItems: "center",
    justifyContent: "center",
    minHeight: 34,
  },
  filterChipActive: {
    backgroundColor: "#6b21a8",
    borderColor: "#c084fc",
  },
  filterChipText: {
    fontSize: 10,
    fontWeight: "700",
    color: "#94a3b8",
  },
  filterChipTextActive: {
    color: "#ffffff",
    fontWeight: "800",
  },
  listContent: {
    paddingHorizontal: 16,
    paddingBottom: 40,
  },
  centerBox: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 20,
  },
  statusText: {
    marginTop: 12,
    color: "#94a3b8",
    fontSize: 13,
    fontFamily: "monospace",
  },
  errorText: {
    color: "#f43f5e",
    fontSize: 14,
    marginBottom: 14,
    textAlign: "center",
  },
  retryButton: {
    backgroundColor: "#581c87",
    borderWidth: 1.5,
    borderColor: "#c084fc",
    paddingVertical: 10,
    paddingHorizontal: 18,
    borderRadius: 8,
    minHeight: 44,
    justifyContent: "center",
  },
  buttonText: {
    color: "#ffffff",
    fontWeight: "700",
    fontSize: 13,
  },
  card: {
    backgroundColor: "#10121d",
    borderRadius: 10,
    padding: 14,
    borderWidth: 1,
    borderColor: "#1e1b4b",
    borderLeftWidth: 4,
    marginBottom: 12,
  },
  cardHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 8,
  },
  metaRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  cveId: {
    fontSize: 12,
    fontWeight: "800",
    color: "#c084fc",
    fontFamily: "monospace",
  },
  layerBadge: {
    backgroundColor: "#1e1b4b",
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 4,
  },
  layerText: {
    fontSize: 10,
    color: "#e2e8f0",
    fontWeight: "600",
  },
  cvssBadge: {
    borderWidth: 1,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 4,
  },
  cvssScore: {
    fontSize: 10,
    fontWeight: "800",
  },
  advisoryTitle: {
    fontSize: 15,
    fontWeight: "700",
    color: "#ffffff",
    marginBottom: 6,
    textTransform: "capitalize",
  },
  advisorySummary: {
    fontSize: 13,
    color: "#94a3b8",
    lineHeight: 18,
    marginBottom: 12,
  },
  cardFooter: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    borderTopWidth: 1,
    borderTopColor: "#1e1b4b",
    paddingTop: 10,
  },
  vectorPill: {
    backgroundColor: "#0a0b10",
    borderWidth: 1,
    borderColor: "#1e1b4b",
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 4,
  },
  vectorText: {
    fontSize: 11,
    color: "#cbd5e1",
    fontWeight: "600",
  },
  inspectHint: {
    fontSize: 11,
    fontWeight: "700",
    color: "#c084fc",
  },
  emptyContainer: {
    backgroundColor: "#10121d",
    padding: 30,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "#1e1b4b",
    alignItems: "center",
    marginTop: 20,
  },
  emptyMessage: {
    color: "#94a3b8",
    fontSize: 13,
    textAlign: "center",
  },
});