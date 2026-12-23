"use client";

import { useCallback, useEffect, useRef, useState } from "react";

export interface RealtimeState {
  connected: boolean;
  transport: "sse" | "polling" | "disconnected";
  lastEventAt: string | null;
  lastLatencyMs: number | null;
}

export function useRealtime(
  onOrderUpdated?: (payload: {
    orderId: number;
    orderNumber: string;
    status: string;
  }) => void,
) {
  const [state, setState] = useState<RealtimeState>({
    connected: false,
    transport: "disconnected",
    lastEventAt: null,
    lastLatencyMs: null,
  });
  const onOrderUpdatedRef = useRef(onOrderUpdated);
  onOrderUpdatedRef.current = onOrderUpdated;

  const connect = useCallback(() => {
    const es = new EventSource("/api/events/stream");

    es.onopen = () => {
      setState((s) => ({ ...s, connected: true, transport: "sse" }));
    };

    es.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data) as {
          type: string;
          orderId?: number;
          orderNumber?: string;
          status?: string;
          latencyMs?: number;
          at?: string;
        };

        if (data.type === "connected") {
          setState((s) => ({
            ...s,
            connected: true,
            transport: "sse",
            lastEventAt: data.at ?? new Date().toISOString(),
          }));
          return;
        }

        if (data.type === "order.updated" && data.orderId && data.orderNumber) {
          setState((s) => ({
            ...s,
            lastEventAt: data.at ?? new Date().toISOString(),
            lastLatencyMs: data.latencyMs ?? null,
          }));
          onOrderUpdatedRef.current?.({
            orderId: data.orderId,
            orderNumber: data.orderNumber,
            status: data.status ?? "",
          });
        }
      } catch {
        /* ignorar */
      }
    };

    es.onerror = () => {
      es.close();
      setState((s) => ({ ...s, connected: false, transport: "disconnected" }));
    };

    return es;
  }, []);

  useEffect(() => {
    const es = connect();
    return () => es.close();
  }, [connect]);

  return state;
}