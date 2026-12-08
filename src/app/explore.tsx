import axios from "axios";
import { useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  Modal,
  RefreshControl,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

type Severity = "CRITICAL" | "HIGH" | "MEDIUM" | "LOW" | "NONE" | "UNKNOWN";

export interface SecurityAdvisory {
  id: string;
  cveId: string;
  title: string;
  summary: string;
  cvssScore: number | null;
  severity: Severity;
  vector: string;
  published: string;
  cvssVersion: string;
}

const FILTER_TAGS = ["ALL", "CRITICAL", "HIGH", "MEDIUM", "LOW"];

const API_URL = "https://services.nvd.nist.gov/rest/json/cves/2.0";

export default function ThreatIntelScreen() {
  const [advisories, setAdvisories] = useState<SecurityAdvisory[]>([]);

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const [selectedTag, setSelectedTag] = useState("ALL");
  const [searchQuery, setSearchQuery] = useState("");

  const [lastSync, setLastSync] = useState("");

  const [selectedAdvisory, setSelectedAdvisory] =
    useState<SecurityAdvisory | null>(null);

  const requestInProgress = useRef(false);

  const fetchThreatIntelligence = async (isRefresh = false) => {
    if (requestInProgress.current) return;

    requestInProgress.current = true;
    setErrorMessage(null);

    if (isRefresh) {
      setRefreshing(true);
    } else {
      setLoading(true);
    }

    try {
      const endDate = new Date();

      const startDate = new Date(endDate.getTime() - 7 * 24 * 60 * 60 * 1000);

      const response = await axios.get(API_URL, {
        params: {
          resultsPerPage: 50,
          pubStartDate: startDate.toISOString(),
          pubEndDate: endDate.toISOString(),
        },
        timeout: 30000,
      });

      const vulnerabilities = response.data.vulnerabilities;

      if (!Array.isArray(vulnerabilities)) {
        throw new Error("Invalid API response.");
      }

      const mappedFeed: SecurityAdvisory[] = vulnerabilities.map(
        (item: any) => {
          const cve = item.cve;

          const description =
            cve.descriptions?.find((desc: any) => desc.lang === "en")?.value ||
            "No English description available.";

          const metric =
            cve.metrics?.cvssMetricV40?.[0] ||
            cve.metrics?.cvssMetricV31?.[0] ||
            cve.metrics?.cvssMetricV30?.[0] ||
            cve.metrics?.cvssMetricV2?.[0];

          const score =
            typeof metric?.cvssData?.baseScore === "number"
              ? metric.cvssData.baseScore
              : null;

          let severity: Severity = "UNKNOWN";

          if (score !== null) {
            if (metric?.cvssData?.version === "2.0") {
              if (score >= 7) {
                severity = "HIGH";
              } else if (score >= 4) {
                severity = "MEDIUM";
              } else {
                severity = "LOW";
              }
            } else if (score >= 9) {
              severity = "CRITICAL";
            } else if (score >= 7) {
              severity = "HIGH";
            } else if (score >= 4) {
              severity = "MEDIUM";
            } else if (score > 0) {
              severity = "LOW";
            } else {
              severity = "NONE";
            }
          }

          const vector =
            metric?.cvssData?.attackVector ||
            metric?.cvssData?.accessVector ||
            "NOT AVAILABLE";

          return {
            id: cve.id,
            cveId: cve.id,
            title: "Security Vulnerability",
            summary: description,
            cvssScore: score,
            severity,
            vector,
            published: cve.published || "",
            cvssVersion: metric?.cvssData?.version || "N/A",
          };
        },
      );

      mappedFeed.sort(
        (a, b) =>
          new Date(b.published).getTime() - new Date(a.published).getTime(),
      );

      setAdvisories(mappedFeed);

      setLastSync(
        new Date().toLocaleTimeString([], {
          hour: "2-digit",
          minute: "2-digit",
        }),
      );
    } catch (error) {
      console.error(error);

      if (axios.isAxiosError(error)) {
        const status = error.response?.status;

        if (status === 429 || status === 403) {
          setErrorMessage(
            "API access is temporarily limited. Please wait and try again.",
          );
        } else {
          setErrorMessage(
            "Unable to connect to NVD. Check your internet connection.",
          );
        }
      } else {
        setErrorMessage("Unable to retrieve vulnerability records.");
      }
    } finally {
      setLoading(false);
      setRefreshing(false);
      requestInProgress.current = false;
    }
  };

  useEffect(() => {
    fetchThreatIntelligence();
  }, []);

  const handleRefresh = () => {
    fetchThreatIntelligence(true);
  };

  const filteredAdvisories = advisories.filter((item) => {
    const matchesFilter =
      selectedTag === "ALL" || item.severity === selectedTag;

    const query = searchQuery.toLowerCase().trim();

    const matchesSearch =
      query === "" ||
      item.cveId.toLowerCase().includes(query) ||
      item.title.toLowerCase().includes(query) ||
      item.summary.toLowerCase().includes(query) ||
      item.vector.toLowerCase().includes(query) ||
      item.severity.toLowerCase().includes(query);

    return matchesFilter && matchesSearch;
  });

  const getSeverityColor = (severity: Severity) => {
    switch (severity) {
      case "CRITICAL":
        return "#f43f5e";
      case "HIGH":
        return "#c084fc";
      case "MEDIUM":
        return "#fbbf24";
      case "LOW":
        return "#38bdf8";
      case "NONE":
        return "#34d399";
      default:
        return "#94a3b8";
    }
  };

  const formatDate = (date: string) => {
    if (!date) return "Not available";

    const parsedDate = new Date(date);

    if (Number.isNaN(parsedDate.getTime())) {
      return "Not available";
    }

    return parsedDate.toLocaleDateString("en-US", {
      year: "numeric",
      month: "short",
      day: "numeric",
    });
  };

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor="#0a0b10" />

      <View style={styles.header}>
        <View style={styles.statusPill}>
          <View
            style={[
              styles.activeDot,
              {
                backgroundColor: errorMessage
                  ? "#f43f5e"
                  : loading || refreshing
                    ? "#fbbf24"
                    : "#34d399",
              },
            ]}
          />

          <Text style={styles.statusPillText}>
            {loading || refreshing
              ? "THREAT FEED // CONNECTING"
              : errorMessage
                ? "THREAT FEED // CONNECTION ERROR"
                : "THREAT FEED // NVD CONNECTED"}
          </Text>
        </View>

        <Text style={styles.heading}>Threat Intelligence</Text>

        <Text style={styles.subtitle}>
          Cybersecurity vulnerability data from the National Vulnerability
          Database.
        </Text>
      </View>

      <View style={styles.controlBox}>
        <View style={{ flex: 1 }}>
          <Text style={styles.controlLabel}>NVD INTELLIGENCE FEED</Text>

          <Text style={styles.controlMeta}>
            Displaying {filteredAdvisories.length} of {advisories.length}{" "}
            advisories
          </Text>

          <Text style={styles.controlMeta}>
            Publication window: Last 7 days
          </Text>

          <Text style={styles.controlMeta}>
            Last sync: {lastSync || "Not synced"}
          </Text>
        </View>

        <TouchableOpacity
          style={[
            styles.syncBtn,
            (loading || refreshing) && {
              opacity: 0.5,
            },
          ]}
          onPress={() => fetchThreatIntelligence()}
          disabled={loading || refreshing}
          activeOpacity={0.7}
        >
          <Text style={styles.syncBtnText}>
            {loading || refreshing ? "Syncing..." : "Sync Feed"}
          </Text>
        </TouchableOpacity>
      </View>

      <View style={styles.searchBoxWrapper}>
        <TextInput
          style={styles.searchInput}
          placeholder="Search by CVE or keyword..."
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
              <Text
                style={[
                  styles.filterChipText,
                  isActive && styles.filterChipTextActive,
                ]}
              >
                {tag}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>

      {loading && !refreshing && (
        <View style={styles.centerBox}>
          <ActivityIndicator size="large" color="#c084fc" />

          <Text style={styles.statusText}>
            Fetching cybersecurity advisories...
          </Text>
        </View>
      )}

      {errorMessage && !loading && (
        <View style={styles.centerBox}>
          <Text style={styles.errorText}>{errorMessage}</Text>

          <TouchableOpacity
            style={styles.retryButton}
            onPress={() => fetchThreatIntelligence()}
          >
            <Text style={styles.buttonText}>Retry Connection</Text>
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
                No advisories match your current search or filter.
              </Text>
            </View>
          }
          ListFooterComponent={
            <Text style={styles.sourceText}>
              This product uses data from the NVD API but is not endorsed or
              certified by the NVD.
            </Text>
          }
          renderItem={({ item }) => {
            const scoreColor = getSeverityColor(item.severity);

            return (
              <TouchableOpacity
                style={[styles.card, { borderLeftColor: scoreColor }]}
                onPress={() => setSelectedAdvisory(item)}
                activeOpacity={0.8}
              >
                <View style={styles.cardHeader}>
                  <Text style={styles.cveId}>{item.cveId}</Text>

                  <View
                    style={[
                      styles.cvssBadge,
                      {
                        borderColor: scoreColor,
                        backgroundColor: `${scoreColor}22`,
                      },
                    ]}
                  >
                    <Text style={[styles.cvssScore, { color: scoreColor }]}>
                      CVSS{" "}
                      {item.cvssScore !== null
                        ? item.cvssScore.toFixed(1)
                        : "N/A"}
                    </Text>
                  </View>
                </View>

                <View style={styles.metaRow}>
                  <View
                    style={[
                      styles.severityBadge,
                      {
                        borderColor: scoreColor,
                        backgroundColor: `${scoreColor}22`,
                      },
                    ]}
                  >
                    <Text style={[styles.severityText, { color: scoreColor }]}>
                      {item.severity}
                    </Text>
                  </View>

                  <Text style={styles.dateText}>
                    {formatDate(item.published)}
                  </Text>
                </View>

                <Text style={styles.advisoryTitle}>{item.title}</Text>

                <Text style={styles.advisorySummary} numberOfLines={4}>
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

      <Modal
        visible={selectedAdvisory !== null}
        transparent={true}
        animationType="fade"
        onRequestClose={() => setSelectedAdvisory(null)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            {selectedAdvisory && (
              <>
                <Text style={styles.modalTag}>VULNERABILITY ASSESSMENT</Text>

                <Text style={styles.modalHeading}>
                  {selectedAdvisory.cveId}
                </Text>

                <ScrollView showsVerticalScrollIndicator={false}>
                  <Text style={styles.modalLabel}>SEVERITY</Text>

                  <Text
                    style={[
                      styles.modalValue,
                      {
                        color: getSeverityColor(selectedAdvisory.severity),
                      },
                    ]}
                  >
                    {selectedAdvisory.severity}
                  </Text>

                  <Text style={styles.modalLabel}>CVSS SCORE</Text>

                  <Text style={styles.modalValue}>
                    {selectedAdvisory.cvssScore ?? "Not available"}
                  </Text>

                  <Text style={styles.modalLabel}>CVSS VERSION</Text>

                  <Text style={styles.modalValue}>
                    {selectedAdvisory.cvssVersion}
                  </Text>

                  <Text style={styles.modalLabel}>ATTACK VECTOR</Text>

                  <Text style={styles.modalValue}>
                    {selectedAdvisory.vector}
                  </Text>

                  <Text style={styles.modalLabel}>PUBLISHED DATE</Text>

                  <Text style={styles.modalValue}>
                    {formatDate(selectedAdvisory.published)}
                  </Text>

                  <Text style={styles.modalLabel}>
                    VULNERABILITY DESCRIPTION
                  </Text>

                  <Text style={styles.modalDescription}>
                    {selectedAdvisory.summary}
                  </Text>

                  <Text style={styles.modalLabel}>
                    GENERAL SECURITY GUIDANCE
                  </Text>

                  <Text style={styles.modalDescription}>
                    Review official vendor advisories, check whether affected
                    software is present, and apply verified security updates
                    where appropriate.
                  </Text>

                  <Text style={styles.sourceText}>
                    Source: NIST National Vulnerability Database
                  </Text>
                </ScrollView>

                <TouchableOpacity
                  style={styles.closeButton}
                  onPress={() => setSelectedAdvisory(null)}
                >
                  <Text style={styles.buttonText}>Close Advisory</Text>
                </TouchableOpacity>
              </>
            )}
          </View>
        </View>
      </Modal>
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
    marginTop: 4,
    lineHeight: 19,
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
    gap: 10,
  },

  controlLabel: {
    fontSize: 10,
    fontWeight: "800",
    color: "#c084fc",
    letterSpacing: 1,
    marginBottom: 4,
  },

  controlMeta: {
    fontSize: 11,
    color: "#94a3b8",
    marginTop: 3,
  },

  syncBtn: {
    backgroundColor: "#581c87",
    borderWidth: 1.5,
    borderColor: "#c084fc",
    paddingVertical: 10,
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
    paddingVertical: 12,
    color: "#ffffff",
    fontSize: 13,
  },

  filterContainer: {
    flexDirection: "row",
    flexWrap: "wrap",
    paddingHorizontal: 16,
    marginVertical: 12,
    gap: 6,
  },

  filterChip: {
    flexGrow: 1,
    paddingHorizontal: 10,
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
    textAlign: "center",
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
    flexWrap: "wrap",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 10,
    gap: 8,
  },

  metaRow: {
    flexDirection: "row",
    alignItems: "center",
    flexWrap: "wrap",
    gap: 10,
    marginBottom: 10,
  },

  cveId: {
    fontSize: 14,
    fontWeight: "800",
    color: "#c084fc",
    fontFamily: "monospace",
  },

  severityBadge: {
    borderWidth: 1,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 4,
  },

  severityText: {
    fontSize: 10,
    fontWeight: "800",
  },

  dateText: {
    fontSize: 11,
    color: "#64748b",
  },

  cvssBadge: {
    borderWidth: 1,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 4,
  },

  cvssScore: {
    fontSize: 11,
    fontWeight: "800",
  },

  advisoryTitle: {
    fontSize: 15,
    fontWeight: "700",
    color: "#ffffff",
    marginBottom: 6,
  },

  advisorySummary: {
    fontSize: 13,
    color: "#94a3b8",
    lineHeight: 20,
    marginBottom: 12,
  },

  cardFooter: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
    alignItems: "center",
    borderTopWidth: 1,
    borderTopColor: "#1e1b4b",
    paddingTop: 10,
    gap: 8,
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

  sourceText: {
    fontSize: 11,
    color: "#64748b",
    textAlign: "center",
    lineHeight: 17,
    marginTop: 14,
    marginBottom: 10,
  },

  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.85)",
    justifyContent: "center",
    alignItems: "center",
    padding: 20,
  },

  modalCard: {
    width: "100%",
    maxWidth: 650,
    maxHeight: "85%",
    backgroundColor: "#10121d",
    borderWidth: 1,
    borderColor: "#581c87",
    borderRadius: 14,
    padding: 20,
  },

  modalTag: {
    color: "#c084fc",
    fontSize: 10,
    fontWeight: "800",
    letterSpacing: 1,
    marginBottom: 8,
  },

  modalHeading: {
    fontSize: 22,
    fontWeight: "800",
    color: "#ffffff",
    marginBottom: 18,
  },

  modalLabel: {
    fontSize: 11,
    fontWeight: "700",
    color: "#94a3b8",
    marginBottom: 5,
    marginTop: 10,
  },

  modalValue: {
    fontSize: 14,
    fontWeight: "700",
    color: "#ffffff",
    marginBottom: 8,
  },

  modalDescription: {
    fontSize: 13,
    color: "#cbd5e1",
    lineHeight: 21,
    marginBottom: 12,
  },

  closeButton: {
    backgroundColor: "#6b21a8",
    borderWidth: 1,
    borderColor: "#c084fc",
    borderRadius: 8,
    padding: 14,
    alignItems: "center",
    marginTop: 15,
  },
});
