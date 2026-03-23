import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  BarChart2,
  Check,
  DollarSign,
  Loader2,
  Pencil,
  Plus,
  Table2,
  ToggleLeft,
  ToggleRight,
  Trash2,
  TrendingUp,
  X,
} from "lucide-react";
import { motion } from "motion/react";
import { useState } from "react";
import { toast } from "sonner";
import type { Session } from "../backend";
import { TableType } from "../backend";
import {
  useAddTable,
  useAllTables,
  useCompletedSessions,
  useDeleteTable,
  useEditTable,
  useIsAdmin,
  useMostUsedTable,
  usePoolRate,
  useSetPoolRate,
  useSetSnookerRate,
  useSetTableActive,
  useSnookerRate,
  useTotalRevenue,
} from "../hooks/useQueries";
import { formatRupees } from "../utils/format";

function SimpleBarChart({ sessions }: { sessions: Session[] }) {
  const days: { label: string; date: string; count: number }[] = [];
  for (let i = 13; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    const dateStr = d.toISOString().slice(0, 10);
    const daySessions = sessions.filter(
      (s) =>
        new Date(Number(s.startTime / 1_000_000n))
          .toISOString()
          .slice(0, 10) === dateStr,
    );
    days.push({
      label: d.toLocaleDateString("en-IN", { day: "numeric", month: "short" }),
      date: dateStr,
      count: daySessions.length,
    });
  }

  const maxCount = Math.max(...days.map((d) => d.count), 1);

  return (
    <div className="space-y-2">
      <div className="flex items-end gap-1 h-28">
        {days.map((d) => {
          const heightPct = (d.count / maxCount) * 100;
          return (
            <div
              key={d.date}
              className="flex-1 flex flex-col items-center gap-1 group"
            >
              <div className="relative flex-1 flex items-end w-full">
                <div
                  className="w-full rounded-sm transition-all duration-500 group-hover:opacity-80"
                  style={{
                    height: `${Math.max(heightPct, 4)}%`,
                    background:
                      d.count > 0
                        ? "oklch(0.723 0.193 142.5)"
                        : "oklch(0.22 0.018 218)",
                    minHeight: 4,
                    boxShadow:
                      d.count > 0
                        ? "0 0 6px oklch(0.723 0.193 142.5 / 0.4)"
                        : "none",
                  }}
                />
                {d.count > 0 && (
                  <span
                    className="absolute -top-5 left-1/2 -translate-x-1/2 text-[10px] font-bold opacity-0 group-hover:opacity-100 transition-opacity"
                    style={{ color: "oklch(0.723 0.193 142.5)" }}
                  >
                    {d.count}
                  </span>
                )}
              </div>
            </div>
          );
        })}
      </div>
      <div className="flex gap-1 overflow-hidden">
        {days.map((d, i) => (
          <div
            key={d.date}
            className="flex-1 text-[8px] text-muted-foreground text-center truncate"
          >
            {i % 2 === 0 ? d.label : ""}
          </div>
        ))}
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

export function AdminPage() {
  const { data: tables = [] } = useAllTables();
  const { data: poolRateRaw = 0n } = usePoolRate();
  const { data: snookerRateRaw = 0n } = useSnookerRate();
  const { data: totalRevenue = 0n } = useTotalRevenue();
  const { data: mostUsed } = useMostUsedTable();
  const { data: completedSessions = [] } = useCompletedSessions();
  const { data: isAdmin, isLoading: isAdminLoading } = useIsAdmin();

  const addTable = useAddTable();
  const editTableMut = useEditTable();
  const deleteTable = useDeleteTable();
  const setTableActive = useSetTableActive();
  const setPoolRate = useSetPoolRate();
  const setSnookerRate = useSetSnookerRate();

  const [newTableName, setNewTableName] = useState("");
  const [newTableType, setNewTableType] = useState<TableType>(TableType.pool);
  const [editingId, setEditingId] = useState<bigint | null>(null);
  const [editingName, setEditingName] = useState("");
  const [editingType, setEditingType] = useState<TableType>(TableType.pool);
  const [newPoolRate, setNewPoolRate] = useState("");
  const [newSnookerRate, setNewSnookerRate] = useState("");
  const [deleteConfirmId, setDeleteConfirmId] = useState<bigint | null>(null);

  if (isAdminLoading) {
    return (
      <div
        className="flex items-center justify-center h-64"
        data-ocid="admin.loading_state"
      >
        <Loader2 className="animate-spin text-primary" size={32} />
      </div>
    );
  }

  if (!isAdmin) {
    return (
      <div
        className="flex flex-col items-center justify-center h-64 text-center space-y-3"
        data-ocid="admin.error_state"
      >
        <div
          className="w-16 h-16 rounded-full flex items-center justify-center"
          style={{ background: "oklch(0.62 0.22 25 / 0.15)" }}
        >
          <X size={28} style={{ color: "oklch(0.62 0.22 25)" }} />
        </div>
        <p className="font-semibold text-foreground">Admin Access Required</p>
        <p className="text-sm text-muted-foreground">
          Please log in with an admin account to access this panel.
        </p>
      </div>
    );
  }

  async function handleAddTable() {
    if (!newTableName.trim()) return;
    try {
      await addTable.mutateAsync({
        name: newTableName.trim(),
        tableType: newTableType,
      });
      setNewTableName("");
      toast.success("Table added");
    } catch {
      toast.error("Failed to add table");
    }
  }

  async function handleSaveEdit() {
    if (!editingId || !editingName.trim()) return;
    try {
      await editTableMut.mutateAsync({
        id: editingId,
        name: editingName.trim(),
        tableType: editingType,
      });
      setEditingId(null);
      toast.success("Table updated");
    } catch {
      toast.error("Failed to update table");
    }
  }

  async function handleDelete(id: bigint) {
    try {
      await deleteTable.mutateAsync(id);
      setDeleteConfirmId(null);
      toast.success("Table deleted");
    } catch {
      toast.error("Failed to delete table");
    }
  }

  async function handleToggleActive(id: bigint, active: boolean) {
    try {
      await setTableActive.mutateAsync({ id, active: !active });
      toast.success(active ? "Table deactivated" : "Table activated");
    } catch {
      toast.error("Failed to update table status");
    }
  }

  async function handleSetPoolRate() {
    const rupees = Number.parseFloat(newPoolRate);
    if (Number.isNaN(rupees) || rupees <= 0) {
      toast.error("Enter a valid rate");
      return;
    }
    try {
      await setPoolRate.mutateAsync(BigInt(Math.round(rupees * 100)));
      setNewPoolRate("");
      toast.success("Pool table rate updated");
    } catch {
      toast.error("Failed to update rate");
    }
  }

  async function handleSetSnookerRate() {
    const rupees = Number.parseFloat(newSnookerRate);
    if (Number.isNaN(rupees) || rupees <= 0) {
      toast.error("Enter a valid rate");
      return;
    }
    try {
      await setSnookerRate.mutateAsync(BigInt(Math.round(rupees * 100)));
      setNewSnookerRate("");
      toast.success("Snooker table rate updated");
    } catch {
      toast.error("Failed to update rate");
    }
  }

  const thisMonthSessions = completedSessions.filter((s) => {
    const d = new Date(Number(s.startTime / 1_000_000n));
    const now = new Date();
    return (
      d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear()
    );
  });
  const monthlyRevenue = thisMonthSessions.reduce(
    (acc, s) => acc + (s.amount ?? 0n),
    0n,
  );

  const thisWeekSessions = completedSessions.filter((s) => {
    const d = new Date(Number(s.startTime / 1_000_000n));
    const now = new Date();
    const weekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
    return d >= weekAgo;
  });
  const weeklyRevenue = thisWeekSessions.reduce(
    (acc, s) => acc + (s.amount ?? 0n),
    0n,
  );

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-foreground">Admin Panel</h1>
        <p className="text-sm text-muted-foreground mt-0.5">
          Manage tables, pricing, and view analytics
        </p>
      </div>

      {/* Analytics cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {[
          {
            label: "Total Revenue",
            value: formatRupees(totalRevenue),
            icon: DollarSign,
            ocid: "admin.revenue.card",
          },
          {
            label: "This Week",
            value: formatRupees(weeklyRevenue),
            icon: TrendingUp,
            ocid: "admin.weekly.card",
          },
          {
            label: "This Month",
            value: formatRupees(monthlyRevenue),
            icon: BarChart2,
            ocid: "admin.monthly.card",
          },
          {
            label: "Most Used Table",
            value: mostUsed?.name ?? "—",
            icon: Table2,
            ocid: "admin.mostused.card",
          },
        ].map((stat, i) => (
          <motion.div
            key={stat.label}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.2, delay: i * 0.06 }}
            className="rounded-lg p-4 border"
            style={{
              background: "oklch(0.155 0.016 220)",
              borderColor: "oklch(0.22 0.018 218)",
            }}
            data-ocid={stat.ocid}
          >
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs text-muted-foreground font-medium">
                {stat.label}
              </span>
              <stat.icon
                size={14}
                style={{ color: "oklch(0.723 0.193 142.5)" }}
              />
            </div>
            <div className="text-lg font-bold text-foreground">
              {stat.value}
            </div>
          </motion.div>
        ))}
      </div>

      {/* Chart */}
      <div
        className="rounded-lg p-4 border"
        style={{
          background: "oklch(0.155 0.016 220)",
          borderColor: "oklch(0.22 0.018 218)",
        }}
      >
        <h3 className="text-sm font-semibold text-foreground mb-3 flex items-center gap-2">
          <BarChart2 size={16} style={{ color: "oklch(0.723 0.193 142.5)" }} />
          Sessions — Last 14 Days
        </h3>
        <SimpleBarChart sessions={completedSessions} />
      </div>

      <div className="grid md:grid-cols-2 gap-5">
        {/* Table management */}
        <div
          className="rounded-lg p-4 border space-y-4"
          style={{
            background: "oklch(0.155 0.016 220)",
            borderColor: "oklch(0.22 0.018 218)",
          }}
        >
          <h3 className="text-sm font-semibold text-foreground">
            Table Management
          </h3>

          <div className="flex gap-2">
            <Input
              placeholder="New table name..."
              value={newTableName}
              onChange={(e) => setNewTableName(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && handleAddTable()}
              className="text-sm flex-1"
              data-ocid="admin.table.input"
              style={{
                background: "oklch(0.13 0.014 220)",
                borderColor: "oklch(0.22 0.018 218)",
              }}
            />
            <Select
              value={newTableType}
              onValueChange={(v) => setNewTableType(v as TableType)}
            >
              <SelectTrigger
                className="w-32 text-xs"
                data-ocid="admin.table_type.select"
                style={{
                  background: "oklch(0.13 0.014 220)",
                  borderColor: "oklch(0.22 0.018 218)",
                }}
              >
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={TableType.pool}>Pool Table</SelectItem>
                <SelectItem value={TableType.snooker}>Snooker Table</SelectItem>
              </SelectContent>
            </Select>
            <Button
              type="button"
              size="sm"
              onClick={handleAddTable}
              disabled={addTable.isPending || !newTableName.trim()}
              data-ocid="admin.add_table.button"
              style={{
                background: "oklch(0.725 0.185 145)",
                color: "oklch(0.09 0.01 230)",
              }}
            >
              {addTable.isPending ? (
                <Loader2 size={14} className="animate-spin" />
              ) : (
                <Plus size={14} />
              )}
            </Button>
          </div>

          <div className="space-y-2">
            {tables.map((table, idx) => (
              <div
                key={table.id.toString()}
                className="flex items-center gap-2 p-2.5 rounded-md"
                style={{ background: "oklch(0.13 0.014 220)" }}
                data-ocid={`admin.table.item.${idx + 1}`}
              >
                {editingId === table.id ? (
                  <>
                    <Input
                      value={editingName}
                      onChange={(e) => setEditingName(e.target.value)}
                      onKeyDown={(e) => e.key === "Enter" && handleSaveEdit()}
                      className="text-sm flex-1 h-7"
                      style={{
                        background: "oklch(0.155 0.016 220)",
                        borderColor: "oklch(0.22 0.018 218)",
                      }}
                      autoFocus
                    />
                    <Select
                      value={editingType}
                      onValueChange={(v) => setEditingType(v as TableType)}
                    >
                      <SelectTrigger
                        className="w-28 text-xs h-7"
                        style={{
                          background: "oklch(0.155 0.016 220)",
                          borderColor: "oklch(0.22 0.018 218)",
                        }}
                      >
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value={TableType.pool}>Pool</SelectItem>
                        <SelectItem value={TableType.snooker}>
                          Snooker
                        </SelectItem>
                      </SelectContent>
                    </Select>
                    <button
                      type="button"
                      onClick={handleSaveEdit}
                      className="text-primary hover:opacity-80"
                      data-ocid={`admin.table.save_button.${idx + 1}`}
                    >
                      <Check size={14} />
                    </button>
                    <button
                      type="button"
                      onClick={() => setEditingId(null)}
                      className="text-muted-foreground hover:opacity-80"
                    >
                      <X size={14} />
                    </button>
                  </>
                ) : (
                  <>
                    <span className="flex-1 text-sm text-foreground font-medium">
                      {table.name}
                    </span>
                    <TableTypeBadge tableType={table.tableType} />
                    <Badge
                      className="text-[10px] px-1.5"
                      style={{
                        background: table.active
                          ? "oklch(0.723 0.193 142.5 / 0.15)"
                          : "oklch(0.22 0.018 218)",
                        color: table.active
                          ? "oklch(0.723 0.193 142.5)"
                          : "oklch(0.672 0.018 220)",
                        border: "none",
                      }}
                    >
                      {table.active ? "Active" : "Inactive"}
                    </Badge>
                    <button
                      type="button"
                      onClick={() => handleToggleActive(table.id, table.active)}
                      className="text-muted-foreground hover:text-foreground transition-colors"
                      data-ocid={`admin.table.toggle.${idx + 1}`}
                    >
                      {table.active ? (
                        <ToggleRight
                          size={16}
                          style={{ color: "oklch(0.723 0.193 142.5)" }}
                        />
                      ) : (
                        <ToggleLeft size={16} />
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setEditingId(table.id);
                        setEditingName(table.name);
                        setEditingType(table.tableType);
                      }}
                      className="text-muted-foreground hover:text-foreground transition-colors"
                      data-ocid={`admin.table.edit_button.${idx + 1}`}
                    >
                      <Pencil size={13} />
                    </button>
                    <Dialog
                      open={deleteConfirmId === table.id}
                      onOpenChange={(o) => !o && setDeleteConfirmId(null)}
                    >
                      <DialogTrigger asChild>
                        <button
                          type="button"
                          onClick={() => setDeleteConfirmId(table.id)}
                          className="text-muted-foreground hover:text-destructive transition-colors"
                          data-ocid={`admin.table.delete_button.${idx + 1}`}
                        >
                          <Trash2 size={13} />
                        </button>
                      </DialogTrigger>
                      <DialogContent
                        style={{
                          background: "oklch(0.155 0.016 220)",
                          borderColor: "oklch(0.22 0.018 218)",
                        }}
                        data-ocid="admin.delete.dialog"
                      >
                        <DialogHeader>
                          <DialogTitle>Delete Table</DialogTitle>
                        </DialogHeader>
                        <p className="text-sm text-muted-foreground">
                          Are you sure you want to delete &quot;{table.name}
                          &quot;? This cannot be undone.
                        </p>
                        <DialogFooter>
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => setDeleteConfirmId(null)}
                            data-ocid="admin.delete.cancel_button"
                          >
                            Cancel
                          </Button>
                          <Button
                            variant="destructive"
                            size="sm"
                            onClick={() => handleDelete(table.id)}
                            disabled={deleteTable.isPending}
                            data-ocid="admin.delete.confirm_button"
                          >
                            {deleteTable.isPending ? (
                              <Loader2
                                size={12}
                                className="animate-spin mr-1"
                              />
                            ) : null}
                            Delete
                          </Button>
                        </DialogFooter>
                      </DialogContent>
                    </Dialog>
                  </>
                )}
              </div>
            ))}
            {tables.length === 0 && (
              <p
                className="text-sm text-muted-foreground text-center py-4"
                data-ocid="admin.tables.empty_state"
              >
                No tables yet. Add one above.
              </p>
            )}
          </div>
        </div>

        {/* Pricing */}
        <div
          className="rounded-lg p-4 border space-y-4"
          style={{
            background: "oklch(0.155 0.016 220)",
            borderColor: "oklch(0.22 0.018 218)",
          }}
        >
          <h3 className="text-sm font-semibold text-foreground">
            Pricing Configuration
          </h3>

          {/* Pool Rate Card */}
          <div
            className="p-3 rounded-md space-y-3 border"
            style={{
              background: "oklch(0.13 0.014 220)",
              borderColor: "oklch(0.55 0.18 220 / 0.3)",
            }}
          >
            <div className="flex items-center gap-2">
              <div
                className="w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0"
                style={{ background: "oklch(0.55 0.18 220 / 0.2)" }}
              >
                <DollarSign
                  size={15}
                  style={{ color: "oklch(0.72 0.18 220)" }}
                />
              </div>
              <div>
                <div
                  className="text-xs font-semibold"
                  style={{ color: "oklch(0.72 0.18 220)" }}
                >
                  Pool Table Rate
                </div>
                <div className="text-base font-bold text-foreground">
                  {formatRupees(poolRateRaw)}/hr
                </div>
              </div>
            </div>
            <div className="flex gap-2">
              <div className="relative flex-1">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground text-sm">
                  ₹
                </span>
                <Input
                  type="number"
                  placeholder="New pool rate..."
                  value={newPoolRate}
                  onChange={(e) => setNewPoolRate(e.target.value)}
                  className="pl-7 text-sm"
                  data-ocid="admin.pool_rate.input"
                  style={{
                    background: "oklch(0.155 0.016 220)",
                    borderColor: "oklch(0.22 0.018 218)",
                  }}
                />
              </div>
              <Button
                type="button"
                size="sm"
                onClick={handleSetPoolRate}
                disabled={setPoolRate.isPending}
                data-ocid="admin.pool_rate.save_button"
                style={{
                  background: "oklch(0.55 0.18 220)",
                  color: "white",
                }}
              >
                {setPoolRate.isPending ? (
                  <Loader2 size={14} className="animate-spin" />
                ) : (
                  "Set"
                )}
              </Button>
            </div>
          </div>

          {/* Snooker Rate Card */}
          <div
            className="p-3 rounded-md space-y-3 border"
            style={{
              background: "oklch(0.13 0.014 220)",
              borderColor: "oklch(0.72 0.18 75 / 0.3)",
            }}
          >
            <div className="flex items-center gap-2">
              <div
                className="w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0"
                style={{ background: "oklch(0.72 0.18 75 / 0.2)" }}
              >
                <DollarSign
                  size={15}
                  style={{ color: "oklch(0.82 0.18 75)" }}
                />
              </div>
              <div>
                <div
                  className="text-xs font-semibold"
                  style={{ color: "oklch(0.82 0.18 75)" }}
                >
                  Snooker Table Rate
                </div>
                <div className="text-base font-bold text-foreground">
                  {formatRupees(snookerRateRaw)}/hr
                </div>
              </div>
            </div>
            <div className="flex gap-2">
              <div className="relative flex-1">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground text-sm">
                  ₹
                </span>
                <Input
                  type="number"
                  placeholder="New snooker rate..."
                  value={newSnookerRate}
                  onChange={(e) => setNewSnookerRate(e.target.value)}
                  className="pl-7 text-sm"
                  data-ocid="admin.snooker_rate.input"
                  style={{
                    background: "oklch(0.155 0.016 220)",
                    borderColor: "oklch(0.22 0.018 218)",
                  }}
                />
              </div>
              <Button
                type="button"
                size="sm"
                onClick={handleSetSnookerRate}
                disabled={setSnookerRate.isPending}
                data-ocid="admin.snooker_rate.save_button"
                style={{
                  background: "oklch(0.72 0.18 75)",
                  color: "oklch(0.09 0.01 230)",
                }}
              >
                {setSnookerRate.isPending ? (
                  <Loader2 size={14} className="animate-spin" />
                ) : (
                  "Set"
                )}
              </Button>
            </div>
          </div>

          <p className="text-xs text-muted-foreground">
            Rates are charged per hour. Partial hours are billed proportionally.
          </p>
        </div>
      </div>
    </div>
  );
}
