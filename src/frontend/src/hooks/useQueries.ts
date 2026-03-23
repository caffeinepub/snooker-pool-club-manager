import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { Session, Table } from "../backend";
import { TableType } from "../backend";
import { useActor } from "./useActor";

export function useAllTables() {
  const { actor, isFetching } = useActor();
  return useQuery<Table[]>({
    queryKey: ["tables"],
    queryFn: async () => {
      if (!actor) return [];
      return actor.getAllTables();
    },
    enabled: !!actor && !isFetching,
    refetchInterval: 5000,
  });
}

export function useActiveSessions() {
  const { actor, isFetching } = useActor();
  return useQuery<Session[]>({
    queryKey: ["activeSessions"],
    queryFn: async () => {
      if (!actor) return [];
      return actor.getActiveSessions();
    },
    enabled: !!actor && !isFetching,
    refetchInterval: 10000,
  });
}

export function useCompletedSessions() {
  const { actor, isFetching } = useActor();
  return useQuery<Session[]>({
    queryKey: ["completedSessions"],
    queryFn: async () => {
      if (!actor) return [];
      return actor.getCompletedSessions();
    },
    enabled: !!actor && !isFetching,
  });
}

export function useAllSessions() {
  const { actor, isFetching } = useActor();
  return useQuery<Session[]>({
    queryKey: ["allSessions"],
    queryFn: async () => {
      if (!actor) return [];
      return actor.getAllSessions();
    },
    enabled: !!actor && !isFetching,
  });
}

export function usePoolRate() {
  const { actor, isFetching } = useActor();
  return useQuery<bigint>({
    queryKey: ["poolRate"],
    queryFn: async () => {
      if (!actor) return 0n;
      return actor.getPoolRate();
    },
    enabled: !!actor && !isFetching,
  });
}

export function useSnookerRate() {
  const { actor, isFetching } = useActor();
  return useQuery<bigint>({
    queryKey: ["snookerRate"],
    queryFn: async () => {
      if (!actor) return 0n;
      return actor.getSnookerRate();
    },
    enabled: !!actor && !isFetching,
  });
}

export function useTotalRevenue() {
  const { actor, isFetching } = useActor();
  return useQuery<bigint>({
    queryKey: ["totalRevenue"],
    queryFn: async () => {
      if (!actor) return 0n;
      return actor.getTotalRevenue();
    },
    enabled: !!actor && !isFetching,
  });
}

export function useMostUsedTable() {
  const { actor, isFetching } = useActor();
  return useQuery<Table | null>({
    queryKey: ["mostUsedTable"],
    queryFn: async () => {
      if (!actor) return null;
      return actor.getMostUsedTable();
    },
    enabled: !!actor && !isFetching,
  });
}

export function useIsAdmin() {
  const { actor, isFetching } = useActor();
  return useQuery<boolean>({
    queryKey: ["isAdmin"],
    queryFn: async () => {
      if (!actor) return false;
      return actor.isCallerAdmin();
    },
    enabled: !!actor && !isFetching,
  });
}

export function useStartSession() {
  const { actor } = useActor();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (tableId: bigint) => {
      if (!actor) throw new Error("Not connected");
      const sessionId = await actor.startSession(tableId);
      return { sessionId, startTime: Date.now() };
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["activeSessions"] });
      qc.invalidateQueries({ queryKey: ["tables"] });
    },
  });
}

export function useEndSession() {
  const { actor } = useActor();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (sessionId: bigint) => {
      if (!actor) throw new Error("Not connected");
      await actor.endSession(sessionId);
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["activeSessions"] });
      qc.invalidateQueries({ queryKey: ["completedSessions"] });
      qc.invalidateQueries({ queryKey: ["allSessions"] });
      qc.invalidateQueries({ queryKey: ["tables"] });
      qc.invalidateQueries({ queryKey: ["totalRevenue"] });
      qc.invalidateQueries({ queryKey: ["mostUsedTable"] });
    },
  });
}

export function useAddTable() {
  const { actor } = useActor();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({
      name,
      tableType,
    }: {
      name: string;
      tableType: TableType;
    }) => {
      if (!actor) throw new Error("Not connected");
      return actor.addTable(name, tableType);
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["tables"] }),
  });
}

export function useEditTable() {
  const { actor } = useActor();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({
      id,
      name,
      tableType,
    }: {
      id: bigint;
      name: string;
      tableType: TableType;
    }) => {
      if (!actor) throw new Error("Not connected");
      return actor.editTable(id, name, tableType);
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["tables"] }),
  });
}

export function useDeleteTable() {
  const { actor } = useActor();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: bigint) => {
      if (!actor) throw new Error("Not connected");
      return actor.deleteTable(id);
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["tables"] }),
  });
}

export function useSetTableActive() {
  const { actor } = useActor();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, active }: { id: bigint; active: boolean }) => {
      if (!actor) throw new Error("Not connected");
      return actor.setTableActive(id, active);
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["tables"] }),
  });
}

export function useSetPoolRate() {
  const { actor } = useActor();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (rate: bigint) => {
      if (!actor) throw new Error("Not connected");
      return actor.setPoolRate(rate);
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["poolRate"] }),
  });
}

export function useSetSnookerRate() {
  const { actor } = useActor();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (rate: bigint) => {
      if (!actor) throw new Error("Not connected");
      return actor.setSnookerRate(rate);
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["snookerRate"] }),
  });
}

// Re-export TableType for convenience
export { TableType };
