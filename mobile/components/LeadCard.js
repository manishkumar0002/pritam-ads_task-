import React from "react";
import { View, Text, StyleSheet, ActivityIndicator, Dimensions } from "react-native";

const { width } = Dimensions.get("window");

/**
 * Lead card component
 */
export default function LeadCard({ lead, onPress }) {
  if (!lead) {
    return null;
  }

  const createdDate = new Date(lead.created_at);
  const timeString = createdDate.toLocaleTimeString();
  const dateString = createdDate.toLocaleDateString();

  return (
    <View style={styles.card}>
      <View style={styles.header}>
        <View style={styles.avatarContainer}>
          <Text style={styles.avatar}>{(lead.full_name || "U")[0].toUpperCase()}</Text>
        </View>
        <View style={styles.headerText}>
          <Text style={styles.name}>{lead.full_name || "Unknown"}</Text>
          <Text style={styles.timestamp}>{timeString}</Text>
        </View>
        <View style={styles.badge}>
          <Text style={styles.badgeText}>NEW</Text>
        </View>
      </View>

      <View style={styles.body}>
        {lead.email && (
          <View style={styles.row}>
            <Text style={styles.label}>📧 Email</Text>
            <Text style={styles.value}>{lead.email}</Text>
          </View>
        )}
        {lead.phone_number && (
          <View style={styles.row}>
            <Text style={styles.label}>📱 Phone</Text>
            <Text style={styles.value}>{lead.phone_number}</Text>
          </View>
        )}
        <View style={styles.row}>
          <Text style={styles.label}>📅 Date</Text>
          <Text style={styles.value}>{dateString}</Text>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    marginHorizontal: 12,
    marginVertical: 8,
    borderRadius: 12,
    backgroundColor: "#fff",
    overflow: "hidden",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: "#f8f9fa",
    borderBottomWidth: 1,
    borderBottomColor: "#e9ecef",
  },
  avatarContainer: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: "#0066cc",
    justifyContent: "center",
    alignItems: "center",
    marginRight: 12,
  },
  avatar: {
    color: "#fff",
    fontSize: 18,
    fontWeight: "bold",
  },
  headerText: {
    flex: 1,
  },
  name: {
    fontSize: 16,
    fontWeight: "600",
    color: "#1a1a1a",
  },
  timestamp: {
    fontSize: 12,
    color: "#999",
    marginTop: 2,
  },
  badge: {
    backgroundColor: "#ff6b6b",
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 4,
  },
  badgeText: {
    color: "#fff",
    fontSize: 10,
    fontWeight: "bold",
  },
  body: {
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  row: {
    marginBottom: 8,
  },
  label: {
    fontSize: 11,
    color: "#666",
    fontWeight: "500",
    textTransform: "uppercase",
    marginBottom: 2,
  },
  value: {
    fontSize: 14,
    color: "#1a1a1a",
    fontWeight: "500",
  },
});
