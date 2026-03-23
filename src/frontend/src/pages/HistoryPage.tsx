import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { CalendarDays, Download, Loader2, Search } from "lucide-react";
import { motion } from "motion/react";
import { useMemo, useState } from "react";
import type { Session } from "../backend";
import { useCompletedSessions } from "../hooks/useQueries";
import {
  exportToCSV,
  formatDate,
  formatDuration,
  formatRupees,
  formatTime,
} from "../utils/format";

export function HistoryPage() {
  const { data: sessions = [], isLoading } = useCompletedSessions();
  const [search, setSearch] = useState("");
  const [dateFilter, setDateFilter] = useState("");

  const filtered = useMemo(() => {
    return sessions.filter((s) => {
      const matchTable = s.tableName
        .toLowerCase()
        .includes(search.toLowerCase());
      if (!matchTable) return false;
      if (dateFilter) {
        const sessionDate = new Date(Number(s.startTime / 1_000_000n))
          .toISOString()
          .slice(0, 10);
        if (sessionDate !== dateFilter) return false;
      }
      return true;
    });
  }, [sessions, search, dateFilter]);

  // Group by date
  const byDate = useMemo(() => {
    const groups = new Map<string, Session[]>();
    for (const s of filtered) {
      const d = new Date(Number(s.startTime / 1_000_000n))
        .toISOString()
        .slice(0, 10);
      if (!groups.has(d)) groups.set(d, []);
      groups.get(d)!.push(s);
    }
    return Array.from(groups.entries()).sort((a, b) =>
      b[0].localeCompare(a[0]),
    );
  }, [filtered]);

  const dailyTotals = useMemo(() => {
    const totals = new Map<string, bigint>();
    for (const [date, ss] of byDate) {
      totals.set(
        date,
        ss.reduce((acc, s) => acc + (s.amount ?? 0n), 0n),
      );
    }
    return totals;
  }, [byDate]);

  function handleExport() {
    const headers = [
      "Table",
      "Date",
      "Start Time",
      "End Time",
      "Duration (mins)",
      "Amount (₹)",
    ];
    const rows = filtered.map((s) => [
      s.tableName,
      formatDate(s.startTime),
      formatTime(s.startTime),
      s.endTime ? formatTime(s.endTime) : "-",
      s.durationMinutes ? s.durationMinutes.toString() : "-",
      s.amount ? (Number(s.amount) / 100).toFixed(2) : "0.00",
    ]);
    exportToCSV(
      [headers, ...rows],
      `sessions-${new Date().toISOString().slice(0, 10)}.csv`,
    );
  }

  const totalEarnings = filtered.reduce((acc, s) => acc + (s.amount ?? 0n), 0n);

  if (isLoading) {
    return (
      <div
        className="flex items-center justify-center h-64"
        data-ocid="history.loading_state"
      >
        <Loader2 className="animate-spin text-primary" size={32} />
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-foreground">
            Session History
          </h1>
          <p className="text-sm text-muted-foreground mt-0.5">
            {filtered.length} records · Total: {formatRupees(totalEarnings)}
          </p>
        </div>
        <Button
          onClick={handleExport}
          size="sm"
          className="gap-2 font-semibold"
          data-ocid="history.export.button"
          style={{
            background: "oklch(0.725 0.185 145)",
            color: "oklch(0.09 0.01 230)",
          }}
        >
          <Download size={14} />
          Export CSV
        </Button>
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search
            size={14}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground"
          />
          <Input
            placeholder="Search by table name..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9 text-sm"
            data-ocid="history.search_input"
            style={{
              background: "oklch(0.155 0.016 220)",
              borderColor: "oklch(0.22 0.018 218)",
            }}
          />
        </div>
        <div className="relative">
          <CalendarDays
            size={14}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground"
          />
          <Input
            type="date"
            value={dateFilter}
            onChange={(e) => setDateFilter(e.target.value)}
            className="pl-9 text-sm w-44"
            data-ocid="history.date.input"
            style={{
              background: "oklch(0.155 0.016 220)",
              borderColor: "oklch(0.22 0.018 218)",
            }}
          />
        </div>
      </div>

      {/* Results */}
      {byDate.length === 0 ? (
        <div
          className="text-center py-16 text-muted-foreground"
          data-ocid="history.empty_state"
        >
          <CalendarDays size={40} className="mx-auto mb-3 opacity-30" />
          <p className="font-medium">No sessions found</p>
          <p className="text-sm mt-1">
            Sessions will appear here after they are completed.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {byDate.map(([date, daySessions], gi) => (
            <motion.div
              key={date}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.2, delay: gi * 0.05 }}
              className="rounded-lg border overflow-hidden"
              style={{
                borderColor: "oklch(0.22 0.018 218)",
                background: "oklch(0.155 0.016 220)",
              }}
            >
              {/* Day header */}
              <div
                className="flex items-center justify-between px-4 py-2.5 border-b"
                style={{
                  borderColor: "oklch(0.22 0.018 218)",
                  background: "oklch(0.13 0.014 220)",
                }}
              >
                <span className="text-sm font-semibold text-foreground">
                  {new Date(date).toLocaleDateString("en-IN", {
                    weekday: "short",
                    day: "numeric",
                    month: "short",
                    year: "numeric",
                  })}
                </span>
                <span
                  className="text-sm font-bold"
                  style={{ color: "oklch(0.723 0.193 142.5)" }}
                >
                  {formatRupees(dailyTotals.get(date) ?? 0n)}
                </span>
              </div>

              <Table>
                <TableHeader>
                  <TableRow style={{ borderColor: "oklch(0.22 0.018 218)" }}>
                    <TableHead className="text-xs text-muted-foreground">
                      Table
                    </TableHead>
                    <TableHead className="text-xs text-muted-foreground">
                      Start
                    </TableHead>
                    <TableHead className="text-xs text-muted-foreground">
                      End
                    </TableHead>
                    <TableHead className="text-xs text-muted-foreground">
                      Duration
                    </TableHead>
                    <TableHead className="text-xs text-muted-foreground text-right">
                      Amount
                    </TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {daySessions.map((s, ri) => (
                    <TableRow
                      key={s.id.toString()}
                      style={{ borderColor: "oklch(0.22 0.018 218)" }}
                      data-ocid={`history.item.${ri + 1}`}
                    >
                      <TableCell className="text-sm font-medium text-foreground">
                        {s.tableName}
                      </TableCell>
                      <TableCell className="text-sm text-muted-foreground">
                        {formatTime(s.startTime)}
                      </TableCell>
                      <TableCell className="text-sm text-muted-foreground">
                        {s.endTime ? formatTime(s.endTime) : "—"}
                      </TableCell>
                      <TableCell className="text-sm text-muted-foreground">
                        {s.durationMinutes
                          ? formatDuration(s.durationMinutes)
                          : "—"}
                      </TableCell>
                      <TableCell
                        className="text-sm font-semibold text-right"
                        style={{ color: "oklch(0.723 0.193 142.5)" }}
                      >
                        {s.amount ? formatRupees(s.amount) : "—"}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </motion.div>
          ))}
        </div>
      )}
    </div>
  );
}
