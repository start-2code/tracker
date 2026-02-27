import { useState, useMemo, useCallback, useEffect } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { useAuth } from "@/lib/auth";
import { useToast } from "@/hooks/use-toast";
import type { Client } from "@shared/schema";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Skeleton } from "@/components/ui/skeleton";
import { DropdownMenu, DropdownMenuCheckboxItem, DropdownMenuContent, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { ClientFormDialog } from "@/components/client-form-dialog";
import { CsvImportDialog } from "@/components/csv-import-dialog";
import { DeleteConfirmDialog } from "@/components/delete-confirm-dialog";
import { FilterPanel, type Filters, EMPTY_FILTERS } from "@/components/filter-panel";
import { InlineEditCell } from "@/components/inline-edit-cell";
import { Plus, Upload, Download, Pencil, Trash2, LogOut, FileText, ArrowUpDown, ChevronUp, ChevronDown, ChevronLeft, ChevronRight, Columns3 } from "lucide-react";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";

function getDaysRemaining(deadline: string): number {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const dl = new Date(deadline);
  dl.setHours(0, 0, 0, 0);
  const diff = dl.getTime() - today.getTime();
  return Math.ceil(diff / (1000 * 60 * 60 * 24)) + 1;
}

function DaysRemainingBadge({ days }: { days: number }) {
  if (days <= 0) {
    return <Badge variant="destructive" className="text-xs font-medium">{days}d overdue</Badge>;
  }
  if (days <= 14) {
    return <Badge className="bg-amber-500 dark:bg-amber-600 text-white text-xs font-medium border-amber-600 dark:border-amber-500">{days}d left</Badge>;
  }
  return <Badge className="bg-emerald-600 dark:bg-emerald-700 text-white text-xs font-medium border-emerald-700 dark:border-emerald-600">{days}d left</Badge>;
}

type SortKey = "clientCode" | "name" | "office" | "assignee" | "deadline" | "daysRemaining";
type SortDir = "asc" | "desc";

const PAGE_SIZE_OPTIONS = [10, 25, 50, 100];

interface ColumnConfig {
  key: string;
  label: string;
  defaultVisible: boolean;
}

const ALL_COLUMNS: ColumnConfig[] = [
  { key: "clientCode", label: "Code", defaultVisible: true },
  { key: "name", label: "Name", defaultVisible: true },
  { key: "office", label: "Office", defaultVisible: true },
  { key: "niNumber", label: "NI Number", defaultVisible: true },
  { key: "recordsIn", label: "Records In", defaultVisible: true },
  { key: "inProgress", label: "In Progress", defaultVisible: true },
  { key: "readyForReview", label: "Review Ready", defaultVisible: true },
  { key: "reviewed", label: "Reviewed", defaultVisible: true },
  { key: "signed", label: "Signed", defaultVisible: true },
  { key: "submitted", label: "Submitted", defaultVisible: true },
  { key: "deadline", label: "Deadline", defaultVisible: true },
  { key: "daysRemaining", label: "Days Left", defaultVisible: true },
  { key: "firstName", label: "First Name", defaultVisible: false },
  { key: "email", label: "Email", defaultVisible: true },
  { key: "assignee", label: "Assignee", defaultVisible: true },
];

const DEFAULT_VISIBLE = new Set(ALL_COLUMNS.filter((c) => c.defaultVisible).map((c) => c.key));


const checkboxFields = [
  { key: "recordsIn", label: "Records In" },
  { key: "inProgress", label: "In Progress" },
  { key: "readyForReview", label: "Review Ready" },
  { key: "reviewed", label: "Reviewed" },
  { key: "signed", label: "Signed" },
  { key: "submitted", label: "Submitted" },
] as const;

export default function Dashboard() {
  const { assignee, logout } = useAuth();
  const { toast } = useToast();
  const [filters, setFilters] = useState<Filters>({ ...EMPTY_FILTERS, assignee: assignee || "" });
  const [addOpen, setAddOpen] = useState(false);
  const [editClient, setEditClient] = useState<Client | null>(null);
  const [deleteClient, setDeleteClient] = useState<Client | null>(null);
  const [csvOpen, setCsvOpen] = useState(false);
  const [sortKey, setSortKey] = useState<SortKey>("deadline");
  const [sortDir, setSortDir] = useState<SortDir>("asc");
  const [pageSize, setPageSize] = useState<number | "all">(25);
  const [currentPage, setCurrentPage] = useState(1);
  const [selectedIds, setSelectedIds] = useState<Set<number>>(new Set());
  const [batchDeleteOpen, setBatchDeleteOpen] = useState(false);
  const [visibleColumns, setVisibleColumns] = useState<Set<string>>(new Set(DEFAULT_VISIBLE));
  const [columnsLoaded, setColumnsLoaded] = useState(false);

  const { data: savedColumns } = useQuery<{ columns: string[] | null }>({
    queryKey: ["/api/preferences/columns", assignee],
    enabled: !!assignee,
  });

  useEffect(() => {
    if (savedColumns && !columnsLoaded) {
      if (savedColumns.columns) {
        setVisibleColumns(new Set(savedColumns.columns));
      }
      setColumnsLoaded(true);
    }
  }, [savedColumns, columnsLoaded]);

  const saveColumnsMutation = useMutation({
    mutationFn: (columns: string[]) =>
      apiRequest("PUT", `/api/preferences/columns/${encodeURIComponent(assignee || "")}`, { columns }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/preferences/columns", assignee] });
    },
  });

  const isColVisible = useCallback((key: string) => visibleColumns.has(key), [visibleColumns]);

  const toggleColumn = (key: string) => {
    setVisibleColumns((prev) => {
      const next = new Set(prev);
      if (next.has(key)) {
        next.delete(key);
      } else {
        next.add(key);
      }
      saveColumnsMutation.mutate(Array.from(next));
      return next;
    });
  };

  const { data: clients = [], isLoading } = useQuery<Client[]>({
    queryKey: ["/api/clients"],
  });

  const createMutation = useMutation({
    mutationFn: (data: any) => apiRequest("POST", "/api/clients", data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/clients"] });
      setAddOpen(false);
      toast({ title: "Client added successfully" });
    },
    onError: () => toast({ title: "Failed to add client", variant: "destructive" }),
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, data }: { id: number; data: any }) => apiRequest("PATCH", `/api/clients/${id}`, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/clients"] });
      setEditClient(null);
      toast({ title: "Client updated successfully" });
    },
    onError: () => toast({ title: "Failed to update client", variant: "destructive" }),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: number) => apiRequest("DELETE", `/api/clients/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/clients"] });
      setDeleteClient(null);
      toast({ title: "Client deleted" });
    },
    onError: () => toast({ title: "Failed to delete client", variant: "destructive" }),
  });

  const batchDeleteMutation = useMutation({
    mutationFn: (ids: number[]) => apiRequest("POST", "/api/clients/batch-delete", { ids }),
    onSuccess: (_data, ids) => {
      queryClient.invalidateQueries({ queryKey: ["/api/clients"] });
      setBatchDeleteOpen(false);
      setSelectedIds(new Set());
      toast({ title: `Deleted ${ids.length} client${ids.length > 1 ? "s" : ""}` });
    },
    onError: () => toast({ title: "Failed to delete clients", variant: "destructive" }),
  });

  const toggleMutation = useMutation({
    mutationFn: ({ id, field, value }: { id: number; field: string; value: boolean }) =>
      apiRequest("PATCH", `/api/clients/${id}`, { [field]: value }),
    onMutate: async ({ id, field, value }) => {
      await queryClient.cancelQueries({ queryKey: ["/api/clients"] });
      const previous = queryClient.getQueryData<Client[]>(["/api/clients"]);
      queryClient.setQueryData<Client[]>(["/api/clients"], (old) =>
        old?.map((c) => (c.id === id ? { ...c, [field]: value } : c))
      );
      return { previous };
    },
    onError: (_err, _vars, context) => {
      if (context?.previous) {
        queryClient.setQueryData(["/api/clients"], context.previous);
      }
      toast({ title: "Failed to update", variant: "destructive" });
    },
  });

  const inlineUpdateMutation = useMutation({
    mutationFn: ({ id, data }: { id: number; data: Record<string, string> }) =>
      apiRequest("PATCH", `/api/clients/${id}`, data),
    onMutate: async ({ id, data }) => {
      await queryClient.cancelQueries({ queryKey: ["/api/clients"] });
      const previous = queryClient.getQueryData<Client[]>(["/api/clients"]);
      queryClient.setQueryData<Client[]>(["/api/clients"], (old) =>
        old?.map((c) => (c.id === id ? { ...c, ...data } : c))
      );
      return { previous };
    },
    onError: (_err, _vars, context) => {
      if (context?.previous) {
        queryClient.setQueryData(["/api/clients"], context.previous);
      }
      toast({ title: "Failed to update", variant: "destructive" });
    },
  });

  const csvMutation = useMutation({
    mutationFn: async (file: File) => {
      const formData = new FormData();
      formData.append("file", file);
      const res = await fetch("/api/clients/import", {
        method: "POST",
        body: formData,
        credentials: "include",
      });
      if (!res.ok) throw new Error(await res.text());
      return res.json();
    },
    onSuccess: (data: any) => {
      queryClient.invalidateQueries({ queryKey: ["/api/clients"] });
      setCsvOpen(false);
      toast({ title: `Imported ${data.count} clients` });
    },
    onError: (err: Error) => toast({ title: "Import failed", description: err.message, variant: "destructive" }),
  });

  const assignees = useMemo(() => {
    const set = new Set<string>();
    clients.forEach((c) => { if (c.assignee) set.add(c.assignee); });
    return Array.from(set).sort();
  }, [clients]);

  const offices = useMemo(() => {
    const set = new Set<string>();
    clients.forEach((c) => { if (c.office) set.add(c.office); });
    return Array.from(set).sort();
  }, [clients]);

  const filteredClients = useMemo(() => {
    let result = [...clients];

    if (filters.search) {
      const s = filters.search.toLowerCase();
      result = result.filter(
        (c) =>
          c.clientCode.toLowerCase().includes(s) ||
          c.name.toLowerCase().includes(s) ||
          c.email.toLowerCase().includes(s) ||
          c.niNumber.toLowerCase().includes(s)
      );
    }
    if (filters.office) result = result.filter((c) => c.office === filters.office);
    if (filters.assignee) result = result.filter((c) => c.assignee === filters.assignee);
    if (filters.recordsIn) result = result.filter((c) => String(c.recordsIn) === filters.recordsIn);
    if (filters.inProgress) result = result.filter((c) => String(c.inProgress) === filters.inProgress);
    if (filters.readyForReview) result = result.filter((c) => String(c.readyForReview) === filters.readyForReview);
    if (filters.reviewed) result = result.filter((c) => String(c.reviewed) === filters.reviewed);
    if (filters.signed) result = result.filter((c) => String(c.signed) === filters.signed);
    if (filters.submitted) result = result.filter((c) => String(c.submitted) === filters.submitted);

    result.sort((a, b) => {
      let cmp = 0;
      switch (sortKey) {
        case "clientCode": cmp = a.clientCode.localeCompare(b.clientCode); break;
        case "name": cmp = a.name.localeCompare(b.name); break;
        case "office": cmp = a.office.localeCompare(b.office); break;
        case "assignee": cmp = a.assignee.localeCompare(b.assignee); break;
        case "deadline": cmp = a.deadline.localeCompare(b.deadline); break;
        case "daysRemaining": cmp = getDaysRemaining(a.deadline) - getDaysRemaining(b.deadline); break;
      }
      const primary = sortDir === "asc" ? cmp : -cmp;
      return primary !== 0 ? primary : a.id - b.id;
    });

    return result;
  }, [clients, filters, sortKey, sortDir]);

  const totalPages = pageSize === "all" ? 1 : Math.ceil(filteredClients.length / pageSize);
  const safePage = Math.min(currentPage, totalPages || 1);

  const paginatedClients = useMemo(() => {
    if (pageSize === "all") return filteredClients;
    const start = (safePage - 1) * pageSize;
    return filteredClients.slice(start, start + pageSize);
  }, [filteredClients, pageSize, safePage]);

  const handlePageSizeChange = (val: string) => {
    if (val === "all") {
      setPageSize("all");
    } else {
      setPageSize(parseInt(val));
    }
    setCurrentPage(1);
  };

  const handleSort = (key: SortKey) => {
    if (sortKey === key) {
      setSortDir((d) => (d === "asc" ? "desc" : "asc"));
    } else {
      setSortKey(key);
      setSortDir("asc");
    }
  };

  const SortIcon = ({ col }: { col: SortKey }) => {
    if (sortKey !== col) return <ArrowUpDown className="w-3 h-3 ml-1 opacity-40" />;
    return sortDir === "asc"
      ? <ChevronUp className="w-3 h-3 ml-1" />
      : <ChevronDown className="w-3 h-3 ml-1" />;
  };

  const toggleSelectRow = (id: number) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  };

  const pageIds = paginatedClients.map((c) => c.id);
  const allPageSelected = pageIds.length > 0 && pageIds.every((id) => selectedIds.has(id));
  const somePageSelected = pageIds.some((id) => selectedIds.has(id));

  const toggleSelectAll = () => {
    if (allPageSelected) {
      setSelectedIds((prev) => {
        const next = new Set(prev);
        pageIds.forEach((id) => next.delete(id));
        return next;
      });
    } else {
      setSelectedIds((prev) => {
        const next = new Set(prev);
        pageIds.forEach((id) => next.add(id));
        return next;
      });
    }
  };

  const visibleCheckboxFields = checkboxFields.filter((f) => isColVisible(f.key));
  const visibleColCount = ALL_COLUMNS.filter((c) => isColVisible(c.key)).length + 2;

  return (
    <div className="min-h-screen bg-background">
      <header className="sticky top-0 z-50 border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
        <div className="max-w-[1600px] mx-auto flex items-center justify-between gap-4 px-4 py-3">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-md bg-primary flex items-center justify-center flex-shrink-0">
              <FileText className="w-4 h-4 text-primary-foreground" />
            </div>
            <div>
              <h1 className="text-lg font-semibold leading-tight">Tax Return Tracker</h1>
              <p className="text-xs text-muted-foreground">Logged in as {assignee}</p>
            </div>
          </div>
          <div className="flex items-center gap-2 flex-wrap">
            {selectedIds.size > 0 && (
              <Button
                variant="destructive"
                onClick={() => setBatchDeleteOpen(true)}
                data-testid="button-batch-delete"
              >
                <Trash2 className="w-4 h-4 mr-2" />
                Delete {selectedIds.size} selected
              </Button>
            )}
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="outline" data-testid="button-columns">
                  <Columns3 className="w-4 h-4 mr-2" />
                  Columns
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-48">
                <DropdownMenuLabel>Toggle columns</DropdownMenuLabel>
                <DropdownMenuSeparator />
                {ALL_COLUMNS.map((col) => (
                  <DropdownMenuCheckboxItem
                    key={col.key}
                    checked={isColVisible(col.key)}
                    onCheckedChange={() => toggleColumn(col.key)}
                    data-testid={`toggle-col-${col.key}`}
                  >
                    {col.label}
                  </DropdownMenuCheckboxItem>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>
            <Button
              variant="outline"
              onClick={() => {
                window.open("/api/clients/export", "_blank");
              }}
              data-testid="button-export-excel"
            >
              <Download className="w-4 h-4 mr-2" />
              Export Excel
            </Button>
            <Button variant="outline" onClick={() => setCsvOpen(true)} data-testid="button-import-csv-open">
              <Upload className="w-4 h-4 mr-2" />
              Import
            </Button>
            <Button onClick={() => setAddOpen(true)} data-testid="button-add-client">
              <Plus className="w-4 h-4 mr-2" />
              Add Client
            </Button>
            <Button variant="ghost" size="icon" onClick={logout} data-testid="button-logout">
              <LogOut className="w-4 h-4" />
            </Button>
          </div>
        </div>
      </header>

      <main className="max-w-[1600px] mx-auto p-4 space-y-4">
        <FilterPanel filters={filters} onFiltersChange={setFilters} assignees={assignees} offices={offices} />

        <div className="flex items-center justify-between flex-wrap gap-2">
          <div className="text-xs text-muted-foreground">
            {selectedIds.size > 0 && (
              <span className="font-medium text-foreground mr-2">{selectedIds.size} selected</span>
            )}
            {pageSize === "all" ? (
              <>{filteredClients.length} of {clients.length} clients shown</>
            ) : (
              <>
                Showing {Math.min((safePage - 1) * pageSize + 1, filteredClients.length)}–{Math.min(safePage * pageSize, filteredClients.length)} of {filteredClients.length} clients
                {filteredClients.length !== clients.length && <> (filtered from {clients.length})</>}
              </>
            )}
          </div>
          <div className="flex items-center gap-2">
            <span className="text-xs text-muted-foreground">Show</span>
            <Select value={String(pageSize)} onValueChange={handlePageSizeChange}>
              <SelectTrigger className="h-8 w-[80px] text-xs" data-testid="select-page-size">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {PAGE_SIZE_OPTIONS.map((n) => (
                  <SelectItem key={n} value={String(n)}>{n}</SelectItem>
                ))}
                <SelectItem value="all">All</SelectItem>
              </SelectContent>
            </Select>
            <span className="text-xs text-muted-foreground">per page</span>
          </div>
        </div>

        <div className="border rounded-md overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-10">
                  <Checkbox
                    checked={allPageSelected}
                    onCheckedChange={toggleSelectAll}
                    aria-label="Select all on page"
                    data-testid="checkbox-select-all"
                    {...(somePageSelected && !allPageSelected ? { "data-state": "indeterminate" } : {})}
                  />
                </TableHead>
                {isColVisible("clientCode") && (
                  <TableHead className="cursor-pointer select-none whitespace-nowrap" onClick={() => handleSort("clientCode")}>
                    <span className="flex items-center">Code<SortIcon col="clientCode" /></span>
                  </TableHead>
                )}
                {isColVisible("name") && (
                  <TableHead className="cursor-pointer select-none whitespace-nowrap" onClick={() => handleSort("name")}>
                    <span className="flex items-center">Name<SortIcon col="name" /></span>
                  </TableHead>
                )}
                {isColVisible("office") && (
                  <TableHead className="cursor-pointer select-none whitespace-nowrap" onClick={() => handleSort("office")}>
                    <span className="flex items-center">Office<SortIcon col="office" /></span>
                  </TableHead>
                )}
                {isColVisible("niNumber") && (
                  <TableHead className="whitespace-nowrap">NI Number</TableHead>
                )}
                {visibleCheckboxFields.map((f) => (
                  <TableHead key={f.key} className="text-center whitespace-nowrap">
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <span className="text-xs">{f.label}</span>
                      </TooltipTrigger>
                      <TooltipContent>{f.label}</TooltipContent>
                    </Tooltip>
                  </TableHead>
                ))}
                {isColVisible("deadline") && (
                  <TableHead className="cursor-pointer select-none whitespace-nowrap" onClick={() => handleSort("deadline")}>
                    <span className="flex items-center">Deadline<SortIcon col="deadline" /></span>
                  </TableHead>
                )}
                {isColVisible("daysRemaining") && (
                  <TableHead className="cursor-pointer select-none whitespace-nowrap" onClick={() => handleSort("daysRemaining")}>
                    <span className="flex items-center">Days Left<SortIcon col="daysRemaining" /></span>
                  </TableHead>
                )}
                {isColVisible("firstName") && (
                  <TableHead className="whitespace-nowrap">First Name</TableHead>
                )}
                {isColVisible("email") && (
                  <TableHead className="whitespace-nowrap">Email</TableHead>
                )}
                {isColVisible("assignee") && (
                  <TableHead className="cursor-pointer select-none whitespace-nowrap" onClick={() => handleSort("assignee")}>
                    <span className="flex items-center">Assignee<SortIcon col="assignee" /></span>
                  </TableHead>
                )}
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                Array.from({ length: 5 }).map((_, i) => (
                  <TableRow key={i}>
                    {Array.from({ length: visibleColCount }).map((_, j) => (
                      <TableCell key={j}><Skeleton className="h-4 w-full" /></TableCell>
                    ))}
                  </TableRow>
                ))
              ) : paginatedClients.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={visibleColCount} className="h-32 text-center">
                    <div className="text-muted-foreground space-y-1">
                      <FileText className="w-8 h-8 mx-auto opacity-40" />
                      <p className="text-sm">No clients found</p>
                      <p className="text-xs">Add a client or adjust your filters</p>
                    </div>
                  </TableCell>
                </TableRow>
              ) : (
                paginatedClients.map((client) => {
                  const days = getDaysRemaining(client.deadline);
                  const isSelected = selectedIds.has(client.id);
                  return (
                    <TableRow key={client.id} data-testid={`row-client-${client.id}`} className={isSelected ? "bg-muted/50" : ""}>
                      <TableCell>
                        <Checkbox
                          checked={isSelected}
                          onCheckedChange={() => toggleSelectRow(client.id)}
                          aria-label={`Select ${client.name}`}
                          data-testid={`checkbox-select-${client.id}`}
                        />
                      </TableCell>
                      {isColVisible("clientCode") && (
                        <TableCell className="font-mono text-sm whitespace-nowrap">{client.clientCode}</TableCell>
                      )}
                      {isColVisible("name") && (
                        <TableCell className="font-medium whitespace-nowrap">{client.name}</TableCell>
                      )}
                      {isColVisible("office") && (
                        <TableCell>
                          <InlineEditCell
                            value={client.office}
                            options={offices}
                            onSave={(val) => inlineUpdateMutation.mutate({ id: client.id, data: { office: val } })}
                            placeholder="Set office"
                            testId={`inline-office-${client.id}`}
                          />
                        </TableCell>
                      )}
                      {isColVisible("niNumber") && (
                        <TableCell className="font-mono text-xs">{client.niNumber}</TableCell>
                      )}
                      {visibleCheckboxFields.map((f) => {
                        const allOthersChecked = f.key === "submitted"
                          ? client.recordsIn && client.inProgress && client.readyForReview && client.reviewed && client.signed
                          : true;
                        return (
                          <TableCell key={f.key} className="text-center">
                            <Checkbox
                              checked={client[f.key] as boolean}
                              disabled={f.key === "submitted" && !allOthersChecked}
                              onCheckedChange={(checked) =>
                                toggleMutation.mutate({ id: client.id, field: f.key, value: !!checked })
                              }
                              data-testid={`checkbox-${f.key}-${client.id}`}
                            />
                          </TableCell>
                        );
                      })}
                      {isColVisible("deadline") && (
                        <TableCell className="text-sm whitespace-nowrap">{client.deadline}</TableCell>
                      )}
                      {isColVisible("daysRemaining") && (
                        <TableCell><DaysRemainingBadge days={days} /></TableCell>
                      )}
                      {isColVisible("firstName") && (
                        <TableCell className="text-sm">{client.firstName}</TableCell>
                      )}
                      {isColVisible("email") && (
                        <TableCell className="text-sm text-muted-foreground">{client.email}</TableCell>
                      )}
                      {isColVisible("assignee") && (
                        <TableCell>
                          <InlineEditCell
                            value={client.assignee}
                            options={assignees}
                            onSave={(val) => inlineUpdateMutation.mutate({ id: client.id, data: { assignee: val } })}
                            placeholder="Set assignee"
                            testId={`inline-assignee-${client.id}`}
                          />
                        </TableCell>
                      )}
                      <TableCell className="text-right">
                        <div className="flex items-center justify-end gap-1">
                          <Button
                            size="icon"
                            variant="ghost"
                            onClick={() => setEditClient(client)}
                            data-testid={`button-edit-${client.id}`}
                          >
                            <Pencil className="w-4 h-4" />
                          </Button>
                          <Button
                            size="icon"
                            variant="ghost"
                            onClick={() => setDeleteClient(client)}
                            data-testid={`button-delete-${client.id}`}
                          >
                            <Trash2 className="w-4 h-4" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  );
                })
              )}
            </TableBody>
          </Table>
        </div>

        {pageSize !== "all" && totalPages > 1 && (
          <div className="flex items-center justify-between pt-1">
            <p className="text-xs text-muted-foreground">
              Page {safePage} of {totalPages}
            </p>
            <div className="flex items-center gap-1">
              <Button
                variant="outline"
                size="sm"
                disabled={safePage <= 1}
                onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                data-testid="button-prev-page"
              >
                <ChevronLeft className="w-4 h-4 mr-1" />
                Previous
              </Button>
              <Button
                variant="outline"
                size="sm"
                disabled={safePage >= totalPages}
                onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                data-testid="button-next-page"
              >
                Next
                <ChevronRight className="w-4 h-4 ml-1" />
              </Button>
            </div>
          </div>
        )}
      </main>

      <ClientFormDialog
        open={addOpen}
        onOpenChange={setAddOpen}
        onSubmit={(data) => createMutation.mutate(data)}
        isPending={createMutation.isPending}
        offices={offices}
      />

      <ClientFormDialog
        open={!!editClient}
        onOpenChange={(o) => { if (!o) setEditClient(null); }}
        onSubmit={(data) => { if (editClient) updateMutation.mutate({ id: editClient.id, data }); }}
        client={editClient}
        isPending={updateMutation.isPending}
        offices={offices}
      />

      <DeleteConfirmDialog
        open={!!deleteClient}
        onOpenChange={(o) => { if (!o) setDeleteClient(null); }}
        onConfirm={() => { if (deleteClient) deleteMutation.mutate(deleteClient.id); }}
        clientName={deleteClient?.name}
        isPending={deleteMutation.isPending}
      />

      <DeleteConfirmDialog
        open={batchDeleteOpen}
        onOpenChange={(o) => { if (!o) setBatchDeleteOpen(false); }}
        onConfirm={() => batchDeleteMutation.mutate(Array.from(selectedIds))}
        count={selectedIds.size}
        isPending={batchDeleteMutation.isPending}
      />

      <CsvImportDialog
        open={csvOpen}
        onOpenChange={setCsvOpen}
        onImport={(file) => csvMutation.mutate(file)}
        isPending={csvMutation.isPending}
      />
    </div>
  );
}
