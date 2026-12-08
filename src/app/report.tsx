import { addDoc, collection, serverTimestamp } from "firebase/firestore";
import { useState } from "react";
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
import { db } from "../config/firebase";

export default function ReportScreen() {
  const [title, setTitle] = useState("");
  const [indicator, setIndicator] = useState("");
  const [severity, setSeverity] = useState("HIGH");
  const [vector, setVector] = useState("Phishing");
  const [saving, setSaving] = useState(false);

  const showAlert = (heading: string, message: string) => {
    if (Platform.OS === "web") {
      window.alert(`${heading}\n${message}`);
    } else {
      Alert.alert(heading, message);
    }
  };

  const handleSubmit = async () => {
    if (saving) return;

    if (!title.trim() || !indicator.trim()) {
      showAlert("Validation", "Please fill all fields.");
      return;
    }

    setSaving(true);

    try {
      const docRef = await addDoc(collection(db, "incidents"), {
        id: `SEC-${Math.floor(1000 + Math.random() * 9000)}`,
        title: title.trim(),
        indicator: indicator.trim(),
        severity,
        vector,
        status: "Open",
        loggedAt: new Date().toLocaleTimeString(),
        createdAt: serverTimestamp(),
      });

      showAlert(
        "Success",
        `Incident saved successfully!\nDocument ID: ${docRef.id}`,
      );

      setTitle("");
      setIndicator("");
      setSeverity("HIGH");
      setVector("Phishing");
    } catch (error) {
      console.error(error);
      showAlert("Error", "Failed to save incident.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={styles.content}>
        <Text style={styles.tag}>CLOUD INCIDENT REPORTING</Text>

        <Text style={styles.heading}>Report Incident</Text>

        <Text style={styles.subtitle}>
          Submit incident reports directly to Firebase Firestore.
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
            style={[styles.submitButton, saving && { opacity: 0.5 }]}
            onPress={handleSubmit}
            disabled={saving}
          >
            <Text style={styles.submitText}>
              {saving ? "Submitting..." : "Submit to Firebase"}
            </Text>
          </TouchableOpacity>
        </View>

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
  footer: {
    color: "#64748b",
    fontSize: 11,
    textAlign: "center",
    marginTop: 24,
    letterSpacing: 1,
  },
});
