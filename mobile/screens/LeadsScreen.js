import React, { useEffect, useState } from "react";
import { View, Text, FlatList, StyleSheet, ActivityIndicator, RefreshControl, Alert, Dimensions } from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import useWebSocket from "../hooks/useWebSocket";
import LeadCard from "../components/LeadCard";
import LoadingIndicator from "../components/LoadingIndicator";

const { height } = Dimensions.get("window");

const DEFAULT_BACKEND_URL = "http://localhost:3000";

/**
 * Leads screen - displays leads in real-time
 */
export default function LeadsScreen() {
  const [leads, setLeads] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [backendUrl, setBackendUrl] = useState(DEFAULT_BACKEND_URL);
  const { isConnected, addLeadListener } = useWebSocket(backendUrl);

  // Load backend URL from storage
  useEffect(() => {
    loadBackendUrl();
  }, []);

  // Load initial leads
  useEffect(() => {
    if (backendUrl) {
      loadInitialLeads();
    }
  }, [backendUrl]);

  // Subscribe to new leads via WebSocket
  useEffect(() => {
    const unsubscribe = addLeadListener((newLead) => {
      console.log("[LeadsScreen] New lead received:", newLead.id);
      setLeads((prevLeads) => [newLead, ...prevLeads]);
      Alert.alert("New Lead!", `${newLead.full_name || "Unknown"} submitted a lead`);
    });

    return unsubscribe;
  }, []);

  const loadBackendUrl = async () => {
    try {
      const saved = await AsyncStorage.getItem("backendUrl");
      const url = saved || DEFAULT_BACKEND_URL;
      setBackendUrl(url);
      console.log("[LeadsScreen] Backend URL:", url);
    } catch (error) {
      console.error("[LeadsScreen] Error loading backend URL:", error);
      setBackendUrl(DEFAULT_BACKEND_URL);
    }
  };

  const loadInitialLeads = async () => {
    try {
      setLoading(true);
      console.log("[LeadsScreen] Fetching leads from:", backendUrl);

      const response = await fetch(`${backendUrl}/api/leads?limit=20&offset=0`, {
        timeout: 5000,
      });

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }

      const data = await response.json();
      setLeads(data.leads || []);
      console.log("[LeadsScreen] Loaded", data.leads?.length || 0, "leads");
    } catch (error) {
      console.error("[LeadsScreen] Error loading leads:", error);
      Alert.alert("Error", `Failed to load leads: ${error.message}`);
      setLeads([]);
    } finally {
      setLoading(false);
    }
  };

  const handleRefresh = async () => {
    setRefreshing(true);
    await loadInitialLeads();
    setRefreshing(false);
  };

  const handleLeadPress = (lead) => {
    Alert.alert("Lead Details", `Name: ${lead.full_name}\nEmail: ${lead.email}\nPhone: ${lead.phone_number}`);
  };

  if (loading) {
    return <LoadingIndicator />;
  }

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <View>
          <Text style={styles.title}>Leads</Text>
          <Text style={styles.subtitle}>
            {leads.length} lead{leads.length !== 1 ? "s" : ""}
          </Text>
        </View>
        <View style={[styles.statusBadge, { backgroundColor: isConnected ? "#4caf50" : "#ff9800" }]}>
          <Text style={styles.statusText}>{isConnected ? "🟢 Connected" : "🟡 Connecting..."}</Text>
        </View>
      </View>

      {/* Leads List */}
      <FlatList
        data={leads}
        keyExtractor={(item) => item.id?.toString() || Math.random().toString()}
        renderItem={({ item }) => <LeadCard lead={item} onPress={() => handleLeadPress(item)} />}
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Text style={styles.emptyIcon}>📭</Text>
            <Text style={styles.emptyText}>No leads yet</Text>
            <Text style={styles.emptySubtext}>
              {isConnected ? "Waiting for new leads..." : "Connecting to server..."}
            </Text>
          </View>
        }
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={handleRefresh} />}
        contentContainerStyle={leads.length === 0 && styles.emptyListContent}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#f5f5f5",
  },
  header: {
    backgroundColor: "#fff",
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: "#e9ecef",
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  title: {
    fontSize: 28,
    fontWeight: "700",
    color: "#1a1a1a",
  },
  subtitle: {
    fontSize: 12,
    color: "#999",
    marginTop: 2,
  },
  statusBadge: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 6,
  },
  statusText: {
    fontSize: 12,
    color: "#fff",
    fontWeight: "600",
  },
  emptyListContent: {
    flexGrow: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  emptyContainer: {
    alignItems: "center",
    justifyContent: "center",
    minHeight: height * 0.5,
  },
  emptyIcon: {
    fontSize: 64,
    marginBottom: 16,
  },
  emptyText: {
    fontSize: 16,
    fontWeight: "600",
    color: "#1a1a1a",
    marginBottom: 6,
  },
  emptySubtext: {
    fontSize: 12,
    color: "#999",
  },
});
