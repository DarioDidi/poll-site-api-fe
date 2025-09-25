// hooks/usePollWebSocket.js
import { useEffect, useState, useRef } from "react";
import { pollWebSocket } from "../lib/websocket";

export const usePollWebSocket = (pollId = null) => {
  const [updates, setUpdates] = useState({});
  const [isConnected, setIsConnected] = useState(false);
  const tokenRef = useRef();

  useEffect(() => {
    const token = localStorage.getItem("access_token");
    tokenRef.current = token;

    pollWebSocket.connect(token);

    pollWebSocket.on("pollCreated", (data) => {
      setUpdates((prev) => ({ ...prev, pollCreated: data }));
    });

    pollWebSocket.on("pollUpdated", (data) => {
      setUpdates((prev) => ({ ...prev, pollUpdated: data }));
    });

    pollWebSocket.on("pollDeleted", (data) => {
      setUpdates((prev) => ({ ...prev, pollDeleted: data }));
    });

    pollWebSocket.on("voteCast", (data) => {
      setUpdates((prev) => ({ ...prev, voteCast: data }));
    });

    return () => {
      if (pollId) {
        pollWebSocket.unsubscribeFromPoll(pollId);
      }
    };
  }, [pollId]);

  const subscribeToPoll = (pollId, onUpdate) => {
    return pollWebSocket.subscribeToPoll(pollId, onUpdate);
  };

  return { updates, isConnected, subscribeToPoll };
};
