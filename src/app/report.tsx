import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  onSnapshot,
  serverTimestamp,
  updateDoc,
} from "firebase/firestore";

import { onAuthStateChanged, signInAnonymously } from "firebase/auth";

import { useEffect, useState } from "react";

import {
  Alert,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";

import { SafeAreaView } from "react-native-safe-area-context";
import { auth, db } from "../config/firebase";

type Incident = {
  docId: string;
  id: string;
  title: string;
  indicator: string;
  severity: string;
  vector: string;
  status: string;
  loggedAt: string;
};

const showAlert = (heading: string, message: string) => {
  if (Platform.OS === "web") {
    window.alert(`${heading}\n${message}`);
  } else {
    Alert.alert(heading, message);
  }
};

export default function ReportScreen() {
  const [title, setTitle] = useState("");
  const [indicator, setIndicator] = useState("");
  const [severity, setSeverity] = useState("HIGH");
  const [vector, setVector] = useState("Phishing");
  const [saving, setSaving] = useState(false);

  const [userId, setUserId] = useState<string | null>(null);
  const [incidents, setIncidents] = useState<Incident[]>([]);
  const [editId, setEditId] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [loading, setLoading] = useState(true);
  const [readError, setReadError] = useState("");

  // ANONYMOUS AUTHENTICATION

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      if (user) {
        setUserId(user.uid);
      } else {
        setUserId(null);

        try {
          await signInAnonymously(auth);
        } catch (error) {
          console.error(error);
          showAlert("Error", "Authentication failed.");
        }
      }
    });

    return unsubscribe;
  }, []);

  // READ OPERATION

  useEffect(() => {
    setIncidents([]);
    setLoading(true);
    setReadError("");

    if (!userId) return;

    const unsubscribe = onSnapshot(
      collection(db, "users", userId, "incidents"),

      (snapshot) => {
        const data = snapshot.docs.map((item) => ({
          ...(item.data() as Omit<Incident, "docId">),
          docId: item.id,
        }));

        setIncidents(data);
        setLoading(false);
        setReadError("");
      },

      (error) => {
        console.error(error);
        setLoading(false);
        setReadError("Failed to load incidents.");
      },
    );

    return unsubscribe;
  }, [userId]);

  // RESET FORM

  const resetForm = () => {
    setTitle("");
    setIndicator("");
    setSeverity("HIGH");
    setVector("Phishing");
    setEditId(null);
  };

  // CREATE AND UPDATE OPERATIONS

  const handleSubmit = async () => {
    if (saving || deleting) return;

    if (!userId) {
      showAlert("Error", "Authentication not ready.");
      return;
    }

    if (!title.trim() || !indicator.trim()) {
      showAlert("Validation", "Please fill all fields.");
      return;
    }

    setSaving(true);

    try {
      if (editId) {
        // UPDATE

        await updateDoc(doc(db, "users", userId, "incidents", editId), {
          title: title.trim(),
          indicator: indicator.trim(),
          severity,
          vector,
          updatedAt: serverTimestamp(),
        });

        showAlert("Success", "Incident updated successfully!");
      } else {
        // CREATE

        await addDoc(collection(db, "users", userId, "incidents"), {
          id: `SEC-${Math.floor(1000 + Math.random() * 9000)}`,
          title: title.trim(),
          indicator: indicator.trim(),
          severity,
          vector,
          status: "Open",
          loggedAt: new Date().toLocaleTimeString(),
          createdAt: serverTimestamp(),
        });

        showAlert("Success", "Incident saved successfully!");
      }

      resetForm();
    } catch (error) {
      console.error(error);
      showAlert("Error", "Failed to save incident.");
    } finally {
      setSaving(false);
    }
  };

  // EDIT INCIDENT

  const handleEdit = (incident: Incident) => {
    if (saving || deleting) return;

    setEditId(incident.docId);
    setTitle(incident.title);
    setIndicator(incident.indicator);
    setSeverity(incident.severity);
    setVector(incident.vector);
  };

  // DELETE OPERATION

  const handleDelete = (incidentId: string) => {
    if (!userId || saving || deleting) return;

    const removeIncident = async () => {
      setDeleting(true);

      try {
        await deleteDoc(doc(db, "users", userId, "incidents", incidentId));

        if (editId === incidentId) {
          resetForm();
        }

        showAlert("Success", "Incident deleted successfully!");
      } catch (error) {
        console.error(error);
        showAlert("Error", "Failed to delete incident.");
      } finally {
        setDeleting(false);
      }
    };

    if (Platform.OS === "web") {
      if (window.confirm("Delete this incident?")) {
        void removeIncident();
      }
    } else {
      Alert.alert(
        "Delete Incident",
        "Are you sure you want to delete this incident?",
        [
          {
            text: "Cancel",
            style: "cancel",
          },
          {
            text: "Delete",
            style: "destructive",
            onPress: () => void removeIncident(),
          },
        ],
      );
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={styles.content}>
        <Text style={styles.tag}>CLOUD INCIDENT REPORTING</Text>

        <Text style={styles.heading}>
          {editId ? "Update Incident" : "Report Incident"}
        </Text>

        <Text style={styles.subtitle}>
          Manage incident reports directly in Firebase Firestore.
        </Text>

        <Text style={styles.connection}>
          {userId ? "● Firebase Authenticated" : "Connecting to Firebase..."}
        </Text>

        <View style={styles.card}>
          <Text style={styles.label}>INCIDENT TITLE</Text>

          <TextInput
            style={styles.input}
            placeholder="Enter incident title"
            placeholderTextColor="#64748b"
            value={title}
            onChangeText={setTitle}
          />

          <Text style={styles.label}>TARGET IP / HOST</Text>

          <TextInput
            style={styles.input}
            placeholder="Enter IP or identifier"
            placeholderTextColor="#64748b"
            value={indicator}
            onChangeText={setIndicator}
          />

          <Text style={styles.label}>SEVERITY LEVEL</Text>

          <View style={styles.row}>
            {["CRITICAL", "HIGH", "MEDIUM", "LOW"].map((item) => (
              <TouchableOpacity
                key={item}
                style={[styles.option, severity === item && styles.selected]}
                onPress={() => setSeverity(item)}
              >
                <Text style={styles.optionText}>{item}</Text>
              </TouchableOpacity>
            ))}
          </View>

          <Text style={styles.label}>ATTACK VECTOR</Text>

          <View style={styles.row}>
            {["Brute Force", "Endpoint", "Phishing", "Network", "Malware"].map(
              (item) => (
                <TouchableOpacity
                  key={item}
                  style={[styles.option, vector === item && styles.selected]}
                  onPress={() => setVector(item)}
                >
                  <Text style={styles.optionText}>{item}</Text>
                </TouchableOpacity>
              ),
            )}
          </View>

          <TouchableOpacity
            style={[
              styles.submitButton,
              (saving || deleting || !userId) && { opacity: 0.5 },
            ]}
            onPress={handleSubmit}
            disabled={saving || deleting || !userId}
          >
            <Text style={styles.submitText}>
              {saving
                ? "Saving..."
                : editId
                  ? "Update Incident"
                  : "Submit to Firebase"}
            </Text>
          </TouchableOpacity>

          {editId && (
            <TouchableOpacity
              style={styles.cancelButton}
              onPress={resetForm}
              disabled={saving || deleting}
            >
              <Text style={styles.submitText}>Cancel Editing</Text>
            </TouchableOpacity>
          )}
        </View>

        {/* SAVED INCIDENTS */}

        <Text style={styles.sectionHeading}>
          Saved Incidents ({incidents.length})
        </Text>

        {!userId ? (
          <Text style={styles.emptyText}>Waiting for authentication...</Text>
        ) : readError ? (
          <Text style={styles.emptyText}>{readError}</Text>
        ) : loading ? (
          <Text style={styles.emptyText}>Loading incidents...</Text>
        ) : incidents.length === 0 ? (
          <Text style={styles.emptyText}>No incidents found.</Text>
        ) : null}

        {incidents.map((incident) => (
          <View key={incident.docId} style={styles.incidentCard}>
            <Text style={styles.incidentId}>{incident.id}</Text>

            <Text style={styles.incidentTitle}>{incident.title}</Text>

            <Text style={styles.incidentDetail}>
              Target: {incident.indicator}
            </Text>

            <Text style={styles.incidentDetail}>
              Severity: {incident.severity}
            </Text>

            <Text style={styles.incidentDetail}>Vector: {incident.vector}</Text>

            <Text style={styles.incidentDetail}>Status: {incident.status}</Text>

            <Text style={styles.incidentDetail}>Time: {incident.loggedAt}</Text>

            <View style={styles.actionRow}>
              <TouchableOpacity
                style={styles.editButton}
                onPress={() => handleEdit(incident)}
                disabled={saving || deleting}
              >
                <Text style={styles.actionText}>Edit</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.deleteButton}
                onPress={() => handleDelete(incident.docId)}
                disabled={saving || deleting}
              >
                <Text style={styles.actionText}>Delete</Text>
              </TouchableOpacity>
            </View>
          </View>
        ))}

        <Text style={styles.footer}>CLOUD DATABASE • FIREBASE FIRESTORE</Text>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#0a0b10",
  },
  content: {
    padding: 20,
  },
  tag: {
    color: "#c084fc",
    fontSize: 12,
    fontWeight: "700",
    letterSpacing: 1,
    marginBottom: 10,
  },
  heading: {
    color: "#ffffff",
    fontSize: 28,
    fontWeight: "800",
    marginBottom: 8,
  },
  subtitle: {
    color: "#94a3b8",
    fontSize: 14,
    marginBottom: 24,
  },
  connection: {
    color: "#c084fc",
    fontSize: 12,
    marginBottom: 16,
  },
  card: {
    backgroundColor: "#10121d",
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#312e81",
    padding: 18,
  },
  label: {
    color: "#94a3b8",
    fontSize: 12,
    fontWeight: "700",
    marginBottom: 10,
  },
  input: {
    backgroundColor: "#0a0b10",
    borderWidth: 1,
    borderColor: "#312e81",
    borderRadius: 8,
    padding: 14,
    color: "#ffffff",
    fontSize: 14,
    marginBottom: 20,
  },
  row: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
    marginBottom: 20,
  },
  option: {
    backgroundColor: "#0a0b10",
    borderWidth: 1,
    borderColor: "#312e81",
    borderRadius: 8,
    padding: 12,
  },
  selected: {
    backgroundColor: "#581c87",
    borderColor: "#c084fc",
  },
  optionText: {
    color: "#ffffff",
    fontSize: 12,
    fontWeight: "600",
  },
  submitButton: {
    backgroundColor: "#6b21a8",
    borderWidth: 1,
    borderColor: "#c084fc",
    borderRadius: 8,
    padding: 16,
    alignItems: "center",
  },
  submitText: {
    color: "#ffffff",
    fontSize: 15,
    fontWeight: "800",
  },
  cancelButton: {
    backgroundColor: "#334155",
    borderRadius: 8,
    padding: 14,
    alignItems: "center",
    marginTop: 10,
  },
  sectionHeading: {
    color: "#ffffff",
    fontSize: 22,
    fontWeight: "800",
    marginTop: 30,
    marginBottom: 16,
  },
  emptyText: {
    color: "#94a3b8",
    textAlign: "center",
    padding: 20,
  },
  incidentCard: {
    backgroundColor: "#10121d",
    borderWidth: 1,
    borderColor: "#312e81",
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
  },
  incidentId: {
    color: "#c084fc",
    fontSize: 12,
    fontWeight: "700",
    marginBottom: 8,
  },
  incidentTitle: {
    color: "#ffffff",
    fontSize: 18,
    fontWeight: "800",
    marginBottom: 10,
  },
  incidentDetail: {
    color: "#94a3b8",
    fontSize: 13,
    marginBottom: 6,
  },
  actionRow: {
    flexDirection: "row",
    gap: 10,
    marginTop: 12,
  },
  editButton: {
    flex: 1,
    backgroundColor: "#581c87",
    borderRadius: 8,
    padding: 12,
    alignItems: "center",
  },
  deleteButton: {
    flex: 1,
    backgroundColor: "#991b1b",
    borderRadius: 8,
    padding: 12,
    alignItems: "center",
  },
  actionText: {
    color: "#ffffff",
    fontWeight: "700",
  },
  footer: {
    color: "#64748b",
    fontSize: 11,
    textAlign: "center",
    marginTop: 24,
    letterSpacing: 1,
  },
});
