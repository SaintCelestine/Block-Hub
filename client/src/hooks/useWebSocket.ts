import { useEffect, useRef, useState } from "react";
import { queryClient } from "@/lib/queryClient";
import type { ServerWithTags } from "@shared/schema";

interface WebSocketMessage {
  type: "connected" | "server_update" | "server_created" | "server_deleted" | "stats_update";
  data: any;
  message?: string;
}

export function useWebSocket() {
  const [isConnected, setIsConnected] = useState(false);
  const wsRef = useRef<WebSocket | null>(null);
  const reconnectTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const reconnectAttempts = useRef(0);
  const maxReconnectAttempts = 5;

  useEffect(() => {
    // Determine WebSocket URL
    const protocol = window.location.protocol === "https:" ? "wss:" : "ws:";
    const host = window.location.host;
    const wsUrl = `${protocol}//${host}/ws`;

    function connect() {
      try {
        const ws = new WebSocket(wsUrl);

        ws.onopen = () => {
          console.log("[WebSocket] Connected");
          setIsConnected(true);
          reconnectAttempts.current = 0;
          
          // Clear any pending reconnect
          if (reconnectTimeoutRef.current) {
            clearTimeout(reconnectTimeoutRef.current);
            reconnectTimeoutRef.current = null;
          }
        };

        ws.onmessage = (event) => {
          try {
            const message: WebSocketMessage = JSON.parse(event.data);

            switch (message.type) {
              case "connected":
                console.log("[WebSocket]", message.message);
                break;

              case "server_update": {
                // Update the server in React Query cache
                const server: ServerWithTags = message.data;
                queryClient.setQueryData<ServerWithTags[]>(["/api/servers"], (old) => {
                  if (!old) return [server];
                  return old.map((s) => (s.id === server.id ? server : s));
                });
                
                // Also update individual server query if it exists
                queryClient.setQueryData<ServerWithTags>(["/api/servers", server.id], server);
                break;
              }

              case "server_created": {
                // Add new server to the list
                const server: ServerWithTags = message.data;
                queryClient.setQueryData<ServerWithTags[]>(["/api/servers"], (old) => {
                  if (!old) return [server];
                  // Check if server already exists (shouldn't, but just in case)
                  if (old.some((s) => s.id === server.id)) {
                    return old.map((s) => (s.id === server.id ? server : s));
                  }
                  return [server, ...old];
                });
                break;
              }

              case "server_deleted": {
                // Remove server from the list
                const serverId: number = message.data.id;
                queryClient.setQueryData<ServerWithTags[]>(["/api/servers"], (old) => {
                  if (!old) return [];
                  return old.filter((s) => s.id !== serverId);
                });
                
                // Remove individual server query
                queryClient.removeQueries({ queryKey: ["/api/servers", serverId] });
                break;
              }

              case "stats_update": {
                // Update stats
                queryClient.setQueryData<{ servers: number; players: number }>(
                  ["/api/stats"],
                  message.data
                );
                break;
              }
            }
          } catch (error) {
            console.error("[WebSocket] Error parsing message:", error);
          }
        };

        ws.onerror = (error) => {
          console.error("[WebSocket] Error:", error);
        };

        ws.onclose = () => {
          console.log("[WebSocket] Disconnected");
          setIsConnected(false);
          wsRef.current = null;

          // Attempt to reconnect
          if (reconnectAttempts.current < maxReconnectAttempts) {
            reconnectAttempts.current++;
            const delay = Math.min(1000 * Math.pow(2, reconnectAttempts.current), 30000); // Exponential backoff, max 30s
            
            console.log(`[WebSocket] Reconnecting in ${delay}ms (attempt ${reconnectAttempts.current}/${maxReconnectAttempts})...`);
            
            reconnectTimeoutRef.current = setTimeout(() => {
              connect();
            }, delay);
          } else {
            console.error("[WebSocket] Max reconnect attempts reached. Please refresh the page.");
          }
        };

        wsRef.current = ws;
      } catch (error) {
        console.error("[WebSocket] Failed to connect:", error);
        setIsConnected(false);
      }
    }

    connect();

    // Cleanup on unmount
    return () => {
      if (reconnectTimeoutRef.current) {
        clearTimeout(reconnectTimeoutRef.current);
      }
      if (wsRef.current) {
        wsRef.current.close();
        wsRef.current = null;
      }
    };
  }, []);

  return { isConnected };
}

