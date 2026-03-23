import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Clock, DollarSign, Filter, Loader2, Play, Square } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import type { Session } from "../backend";
import { TableType } from "../backend";
import { PoolTableSVG } from "../components/PoolTableSVG";
import {
  useActiveSessions,
  useAllTables,
  useEndSession,
  usePoolRate,
  useSnookerRate,
  useStartSession,
} from "../hooks/useQueries";
import {
  formatLiveTimer,
  formatRupees,
  nanosecondsToMs,
} from "../utils/format";

const LS_KEY = "activeSessions";

interface LocalSession {
  sessionId: string;
  startTime: number;
  tableId: string;
  tableName: string;
}

function getLocalSessions(): Record<string, LocalSession> {
  try {
    return JSON.parse(localStorage.getItem(LS_KEY) || "{}");
  } catch {
    return {};
  }
}

function saveLocalSessions(sessions: Record<string, LocalSession>) {
  localStorage.setItem(LS_KEY, JSON.stringify(sessions));
}

function LiveTimer({
  startTime,
  hourlyRatePaise,
}: { startTime: number; hourlyRatePaise: number }) {
  const [elapsed, setElapsed] = useState(
    Math.floor((Date.now() - startTime) / 1000),
  );

  useEffect(() => {
    const iv = setInterval(() => {
      setElapsed(Math.floor((Date.now() - startTime) / 1000));
    }, 1000);
    return () => clearInterval(iv);
  }, [startTime]);

  const costRupees = (elapsed / 3600) * (hourlyRatePaise / 100);

  return (
    <div className="space-y-1">
      <div
        className="font-mono font-bold text-2xl green-text-glow"
        style={{ color: "oklch(0.835 0.195 148)" }}
      >
        {formatLiveTimer(elapsed)}
      </div>
      <div
        className="text-sm font-medium"
        style={{ color: "oklch(0.723 0.193 142.5)" }}
      >
        Est. {formatRupees(Math.round(costRupees * 100))}
      </div>
    </div>
  );
}

function TableTypeBadge({ tableType }: { tableType: TableType }) {
  const isPool = tableType === TableType.pool;
  return (
    <Badge
      className="text-[10px] px-1.5"
      style={{
        background: isPool
          ? "oklch(0.55 0.18 220 / 0.2)"
          : "oklch(0.72 0.18 75 / 0.2)",
        color: isPool ? "oklch(0.72 0.18 220)" : "oklch(0.82 0.18 75)",
        border: isPool
          ? "1px solid oklch(0.55 0.18 220 / 0.4)"
          : "1px solid oklch(0.72 0.18 75 / 0.4)",
      }}
    >
      {isPool ? "Pool" : "Snooker"}
    </Badge>
  );
}

export function TablesPage() {
  const { data: tables = [], isLoading: tablesLoading } = useAllTables();
  const { data: activeSessions = [] } = useActiveSessions();
  const { data: poolRateRaw = 0n } = usePoolRate();
  const { data: snookerRateRaw = 0n } = useSnookerRate();
  const startMutation = useStartSession();
  const endMutation = useEndSession();
  const [localSessions, setLocalSessions] =
    useState<Record<string, LocalSession>>(getLocalSessions);
  const [filter, setFilter] = useState<"all" | "available" | "in-use">("all");

  const poolRate = Number(poolRateRaw);
  const snookerRate = Number(snookerRateRaw);

  useEffect(() => {
    if (activeSessions.length === 0) return;
    const local = getLocalSessions();
    let changed = false;
    for (const s of activeSessions) {
      const key = s.tableId.toString();
      if (!local[key]) {
        local[key] = {
          sessionId: s.id.toString(),
          startTime: nanosecondsToMs(s.startTime),
          tableId: key,
          tableName: s.tableName,
        };
        changed = true;
      }
    }
    if (changed) {
      saveLocalSessions(local);
      setLocalSessions({ ...local });
    }
  }, [activeSessions]);

  // Keep activeByTableId for potential future use
  const _activeByTableId = new Map<string, Session>();
  for (const s of activeSessions) {
    _activeByTableId.set(s.tableId.toString(), s);
  }

  async function handleStart(tableId: bigint, tableName: string) {
    try {
      const { sessionId, startTime } = await startMutation.mutateAsync(tableId);
      const local = getLocalSessions();
      local[tableId.toString()] = {
        sessionId: sessionId.toString(),
        startTime,
        tableId: tableId.toString(),
        tableName,
      };
      saveLocalSessions(local);
      setLocalSessions({ ...local });
      toast.success(`Session started on ${tableName}`);
    } catch {
      toast.error("Failed to start session");
    }
  }

  async function handleEnd(tableId: bigint, tableName: string) {
    const key = tableId.toString();
    const local = getLocalSessions();
    const localS = local[key];
    if (!localS) {
      toast.error("Session not found in local storage");
      return;
    }
    try {
      await endMutation.mutateAsync(BigInt(localS.sessionId));
      delete local[key];
      saveLocalSessions(local);
      setLocalSessions({ ...local });
      toast.success(`Session ended on ${tableName}`);
    } catch {
      toast.error("Failed to end session");
    }
  }

  const activeTables = new Set(Object.keys(localSessions));

  const filteredTables = tables.filter((t) => {
    if (!t.active) return false;
    if (filter === "available") return !activeTables.has(t.id.toString());
    if (filter === "in-use") return activeTables.has(t.id.toString());
    return true;
  });

  const inUseTables = filteredTables.filter((t) =>
    activeTables.has(t.id.toString()),
  );
  const availableTables = filteredTables.filter(
    (t) => !activeTables.has(t.id.toString()),
  );

  const now = new Date();
  const dateStr = now.toLocaleDateString("en-GB", {
    weekday: "long",
    day: "numeric",
    month: "long",
  });
  const timeStr = now.toLocaleTimeString("en-GB", {
    hour: "2-digit",
    minute: "2-digit",
    timeZoneName: "short",
  });

  if (tablesLoading) {
    return (
      <div
        className="flex items-center justify-center h-64"
        data-ocid="tables.loading_state"
      >
        <Loader2 className="animate-spin text-primary" size={32} />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-foreground">
            Live Table Dashboard
          </h1>
          <p className="text-sm text-muted-foreground mt-0.5">
            {dateStr} | {timeStr}
          </p>
        </div>
        <div className="flex items-center gap-3 flex-wrap">
          <Select
            value={filter}
            onValueChange={(v) => setFilter(v as typeof filter)}
          >
            <SelectTrigger
              className="w-40 text-sm"
              data-ocid="tables.filter.select"
              style={{
                background: "oklch(0.155 0.016 220)",
                borderColor: "oklch(0.22 0.018 218)",
              }}
            >
              <Filter size={14} className="mr-1" />
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Tables</SelectItem>
              <SelectItem value="available">Available</SelectItem>
              <SelectItem value="in-use">In Use</SelectItem>
            </SelectContent>
          </Select>
          <div
            className="text-xs px-3 py-1.5 rounded-full font-medium"
            style={{
              background: "oklch(0.55 0.18 220 / 0.15)",
              color: "oklch(0.72 0.18 220)",
            }}
          >
            Pool ₹{(poolRate / 100).toFixed(0)}/hr
          </div>
          <div
            className="text-xs px-3 py-1.5 rounded-full font-medium"
            style={{
              background: "oklch(0.72 0.18 75 / 0.15)",
              color: "oklch(0.82 0.18 75)",
            }}
          >
            Snooker ₹{(snookerRate / 100).toFixed(0)}/hr
          </div>
        </div>
      </div>

      {inUseTables.length > 0 && (
        <section>
          <h2 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-3 flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-destructive animate-pulse" />
            In Use ({inUseTables.length})
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            <AnimatePresence>
              {inUseTables.map((table, idx) => {
                const localS = localSessions[table.id.toString()];
                const isEnding = endMutation.isPending;
                const rateForTable =
                  table.tableType === TableType.pool ? poolRate : snookerRate;
                return (
                  <motion.div
                    key={table.id.toString()}
                    layout
                    initial={{ opacity: 0, scale: 0.96 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.94 }}
                    transition={{ duration: 0.25 }}
                    className="table-in-use-glow rounded-lg p-4 space-y-3"
                    style={{ background: "oklch(0.155 0.016 220)" }}
                    data-ocid={`tables.item.${idx + 1}`}
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <Badge
                          className="text-xs font-semibold"
                          style={{
                            background: "oklch(0.62 0.22 25 / 0.2)",
                            color: "oklch(0.85 0.15 25)",
                            border: "1px solid oklch(0.62 0.22 25 / 0.4)",
                          }}
                        >
                          IN USE
                        </Badge>
                        <span className="font-semibold text-foreground">
                          {table.name}
                        </span>
                        <TableTypeBadge tableType={table.tableType} />
                      </div>
                      <Clock
                        size={16}
                        style={{ color: "oklch(0.723 0.193 142.5)" }}
                      />
                    </div>

                    <div className="flex items-center gap-3">
                      <PoolTableSVG width={100} height={62} />
                      <div>
                        {localS && (
                          <LiveTimer
                            startTime={localS.startTime}
                            hourlyRatePaise={rateForTable}
                          />
                        )}
                      </div>
                    </div>

                    <div className="flex gap-2">
                      <Button
                        type="button"
                        size="sm"
                        variant="destructive"
                        className="flex-1 text-xs font-semibold"
                        disabled={isEnding}
                        onClick={() => handleEnd(table.id, table.name)}
                        data-ocid={`tables.end_session.button.${idx + 1}`}
                      >
                        {isEnding ? (
                          <Loader2 size={12} className="animate-spin mr-1" />
                        ) : (
                          <Square size={12} className="mr-1" />
                        )}
                        End & Invoice
                      </Button>
                    </div>
                  </motion.div>
                );
              })}
            </AnimatePresence>
          </div>
        </section>
      )}

      {availableTables.length > 0 && (
        <section>
          <h2 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-3 flex items-center gap-2">
            <span
              className="w-2 h-2 rounded-full"
              style={{ background: "oklch(0.723 0.193 142.5)" }}
            />
            Available ({availableTables.length})
          </h2>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
            <AnimatePresence>
              {availableTables.map((table, idx) => {
                const isStarting = startMutation.isPending;
                const rateForTable =
                  table.tableType === TableType.pool ? poolRate : snookerRate;
                return (
                  <motion.div
                    key={table.id.toString()}
                    layout
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.94 }}
                    transition={{ duration: 0.2, delay: idx * 0.04 }}
                    className="rounded-lg p-3 space-y-2.5 border"
                    style={{
                      background: "oklch(0.155 0.016 220)",
                      borderColor: "oklch(0.22 0.018 218)",
                    }}
                    data-ocid={`tables.available.item.${idx + 1}`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-semibold text-foreground truncate">
                        {table.name}
                      </span>
                      <div
                        className="w-2 h-2 rounded-full flex-shrink-0"
                        style={{
                          background: "oklch(0.723 0.193 142.5)",
                          boxShadow: "0 0 6px oklch(0.723 0.193 142.5 / 0.7)",
                        }}
                      />
                    </div>
                    <div className="flex items-center justify-between">
                      <TableTypeBadge tableType={table.tableType} />
                      <span
                        className="text-xs font-medium"
                        style={{
                          color:
                            table.tableType === TableType.pool
                              ? "oklch(0.72 0.18 220)"
                              : "oklch(0.82 0.18 75)",
                        }}
                      >
                        ₹{(rateForTable / 100).toFixed(0)}/hr
                      </span>
                    </div>
                    <PoolTableSVG width={120} height={75} className="w-full" />
                    <Button
                      type="button"
                      size="sm"
                      className="w-full text-xs font-semibold"
                      disabled={isStarting}
                      onClick={() => handleStart(table.id, table.name)}
                      data-ocid={`tables.start_session.button.${idx + 1}`}
                      style={{
                        background: "oklch(0.725 0.185 145)",
                        color: "oklch(0.09 0.01 230)",
                      }}
                    >
                      {isStarting ? (
                        <Loader2 size={12} className="animate-spin mr-1" />
                      ) : (
                        <Play size={12} className="mr-1" />
                      )}
                      Start Session
                    </Button>
                  </motion.div>
                );
              })}
            </AnimatePresence>
          </div>
        </section>
      )}

      {filteredTables.length === 0 && (
        <div
          className="text-center py-16 text-muted-foreground"
          data-ocid="tables.empty_state"
        >
          <DollarSign size={40} className="mx-auto mb-3 opacity-30" />
          <p className="font-medium">No tables found</p>
          <p className="text-sm mt-1">
            Add tables in the Admin panel to get started.
          </p>
        </div>
      )}
    </div>
  );
}
