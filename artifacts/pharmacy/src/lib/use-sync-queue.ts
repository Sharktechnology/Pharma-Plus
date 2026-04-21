import { useEffect, useRef, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import {
  getListSalesQueryKey,
  getListProductsQueryKey,
  getGetLowStockAlertsQueryKey,
  getGetDashboardSummaryQueryKey,
} from "@workspace/api-client-react";
import { getPendingSales, markSaleStatus, deleteSyncedSales, type QueuedSale } from "./offline-db";
import { useOnline } from "./use-online";

export function useSyncQueue() {
  const online = useOnline();
  const queryClient = useQueryClient();
  const [syncing, setSyncing] = useState(false);
  const [pendingCount, setPendingCount] = useState(0);
  const inFlight = useRef(false);

  const refreshCount = async () => {
    const pending = await getPendingSales();
    setPendingCount(pending.length);
  };

  useEffect(() => {
    refreshCount();
    const id = setInterval(refreshCount, 4000);
    return () => clearInterval(id);
  }, []);

  const sync = async () => {
    if (inFlight.current || !online) return;
    inFlight.current = true;
    setSyncing(true);
    try {
      const pending = await getPendingSales();
      let succeeded = 0;
      for (const sale of pending) {
        if (sale.id == null) continue;
        await markSaleStatus(sale.id, "syncing");
        try {
          const res = await fetch("/api/sales", {
            method: "POST",
            credentials: "include",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(sale.payload),
          });
          if (!res.ok) throw new Error(`HTTP ${res.status}`);
          await markSaleStatus(sale.id, "synced");
          succeeded++;
        } catch (e: any) {
          await markSaleStatus(sale.id, "failed", String(e?.message || e));
        }
      }
      if (succeeded > 0) {
        await deleteSyncedSales();
        queryClient.invalidateQueries({ queryKey: getListSalesQueryKey() });
        queryClient.invalidateQueries({ queryKey: getListProductsQueryKey() });
        queryClient.invalidateQueries({ queryKey: getGetLowStockAlertsQueryKey() });
        queryClient.invalidateQueries({ queryKey: getGetDashboardSummaryQueryKey() });
      }
      await refreshCount();
    } finally {
      inFlight.current = false;
      setSyncing(false);
    }
  };

  useEffect(() => {
    if (online) void sync();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [online]);

  return { online, syncing, pendingCount, sync, refreshCount };
}

export type { QueuedSale };
