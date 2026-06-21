import React, { useEffect, useState } from "react";

/**
 * Custom hook for WebSocket connection and real-time updates
 * @returns {object} {isConnected, addLeadListener, leads}
 */
export default function useWebSocket(backendUrl) {
  const [isConnected, setIsConnected] = useState(false);
  const [ws, setWs] = useState(null);
  const [listeners, setListeners] = useState(new Set());

  useEffect(() => {
    connectWebSocket();

    return () => {
      if (ws) {
        ws.close();
      }
    };
  }, []);

  const connectWebSocket = () => {
    try {
      console.log("[WebSocket] Attempting to connect to", backendUrl);

      const websocket = new WebSocket(backendUrl.replace("http://", "ws://").replace("https://", "wss://"));

      websocket.onopen = () => {
        console.log("[WebSocket] Connected");
        setIsConnected(true);
      };

      websocket.onmessage = (event) => {
        try {
          const message = JSON.parse(event.data);
          console.log("[WebSocket] Message:", message.type);

          if (message.type === "NEW_LEAD") {
            // Notify all listeners
            listeners.forEach((listener) => {
              listener(message.data);
            });
          }
        } catch (error) {
          console.error("[WebSocket] Parse error:", error);
        }
      };

      websocket.onerror = (error) => {
        console.error("[WebSocket] Error:", error);
        setIsConnected(false);
      };

      websocket.onclose = () => {
        console.log("[WebSocket] Disconnected");
        setIsConnected(false);
        // Auto-reconnect after 3 seconds
        setTimeout(connectWebSocket, 3000);
      };

      setWs(websocket);
    } catch (error) {
      console.error("[WebSocket] Connection error:", error);
      setTimeout(connectWebSocket, 3000);
    }
  };

  const addLeadListener = (callback) => {
    listeners.add(callback);
    return () => listeners.delete(callback);
  };

  return {
    isConnected,
    addLeadListener,
  };
}
