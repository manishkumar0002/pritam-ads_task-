import React, { useState, useEffect } from "react";
import { View, Text, StyleSheet, TouchableOpacity, SafeAreaView } from "react-native";
import LeadsScreen from "./screens/LeadsScreen";
import SettingsScreen from "./screens/SettingsScreen";

/**
 * Main App component with tab navigation
 */
export default function App() {
  const [activeTab, setActiveTab] = useState("leads");

  const renderScreen = () => {
    switch (activeTab) {
      case "leads":
        return <LeadsScreen />;
      case "settings":
        return <SettingsScreen />;
      default:
        return <LeadsScreen />;
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      {/* Content */}
      <View style={styles.content}>{renderScreen()}</View>

      {/* Bottom Tab Navigation */}
      <View style={styles.tabBar}>
        <TouchableOpacity
          style={[styles.tab, activeTab === "leads" && styles.activeTab]}
          onPress={() => setActiveTab("leads")}
        >
          <Text style={[styles.tabText, activeTab === "leads" && styles.activeTabText]}>📋 Leads</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.tab, activeTab === "settings" && styles.activeTab]}
          onPress={() => setActiveTab("settings")}
        >
          <Text style={[styles.tabText, activeTab === "settings" && styles.activeTabText]}>⚙️ Settings</Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#fff",
  },
  content: {
    flex: 1,
  },
  tabBar: {
    flexDirection: "row",
    borderTopWidth: 1,
    borderTopColor: "#e9ecef",
    backgroundColor: "#fff",
  },
  tab: {
    flex: 1,
    paddingVertical: 12,
    alignItems: "center",
    borderTopWidth: 3,
    borderTopColor: "transparent",
  },
  activeTab: {
    borderTopColor: "#0066cc",
    backgroundColor: "#f8f9fa",
  },
  tabText: {
    fontSize: 12,
    fontWeight: "500",
    color: "#999",
  },
  activeTabText: {
    color: "#0066cc",
    fontWeight: "600",
  },
});
