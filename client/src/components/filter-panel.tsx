import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Search, X, SlidersHorizontal } from "lucide-react";
import { useState } from "react";

const OFFICES = ["London", "Manchester", "Birmingham", "Edinburgh", "Bristol"];

export interface Filters {
  search: string;
  office: string;
  assignee: string;
  recordsIn: string;
  inProgress: string;
  readyForReview: string;
  reviewed: string;
  signed: string;
  submitted: string;
}

const EMPTY_FILTERS: Filters = {
  search: "",
  office: "",
  assignee: "",
  recordsIn: "",
  inProgress: "",
  readyForReview: "",
  reviewed: "",
  signed: "",
  submitted: "",
};

interface FilterPanelProps {
  filters: Filters;
  onFiltersChange: (filters: Filters) => void;
  assignees: string[];
}

export function FilterPanel({ filters, onFiltersChange, assignees }: FilterPanelProps) {
  const [expanded, setExpanded] = useState(false);

  const activeFilterCount = Object.entries(filters).filter(([k, v]) => v !== "" && k !== "search").length;

  const update = (key: keyof Filters, value: string) => {
    onFiltersChange({ ...filters, [key]: value });
  };

  const clearAll = () => {
    onFiltersChange(EMPTY_FILTERS);
  };

  const boolOptions = [
    { value: "true", label: "Yes" },
    { value: "false", label: "No" },
  ];

  return (
    <div className="space-y-3">
      <div className="flex items-center gap-3 flex-wrap">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input
            placeholder="Search by code, name, email or NI number..."
            value={filters.search}
            onChange={(e) => update("search", e.target.value)}
            className="pl-9"
            data-testid="input-search"
          />
        </div>
        <Button
          variant={expanded ? "secondary" : "outline"}
          onClick={() => setExpanded(!expanded)}
          data-testid="button-toggle-filters"
        >
          <SlidersHorizontal className="w-4 h-4 mr-2" />
          Filters
          {activeFilterCount > 0 && (
            <span className="ml-1.5 inline-flex items-center justify-center w-5 h-5 text-xs font-medium bg-primary text-primary-foreground rounded-full">
              {activeFilterCount}
            </span>
          )}
        </Button>
        {activeFilterCount > 0 && (
          <Button variant="ghost" size="sm" onClick={clearAll} data-testid="button-clear-filters">
            <X className="w-4 h-4 mr-1" />
            Clear
          </Button>
        )}
      </div>

      {expanded && (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 p-4 bg-card rounded-md border border-card-border">
          <div className="space-y-1.5">
            <Label className="text-xs text-muted-foreground">Office</Label>
            <Select value={filters.office} onValueChange={(v) => update("office", v === "all" ? "" : v)}>
              <SelectTrigger data-testid="filter-office">
                <SelectValue placeholder="All offices" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All offices</SelectItem>
                {OFFICES.map((o) => (
                  <SelectItem key={o} value={o}>{o}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-1.5">
            <Label className="text-xs text-muted-foreground">Assignee</Label>
            <Select value={filters.assignee} onValueChange={(v) => update("assignee", v === "all" ? "" : v)}>
              <SelectTrigger data-testid="filter-assignee">
                <SelectValue placeholder="All assignees" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All assignees</SelectItem>
                {assignees.map((a) => (
                  <SelectItem key={a} value={a}>{a}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-1.5">
            <Label className="text-xs text-muted-foreground">Records In</Label>
            <Select value={filters.recordsIn} onValueChange={(v) => update("recordsIn", v === "all" ? "" : v)}>
              <SelectTrigger data-testid="filter-records-in">
                <SelectValue placeholder="Any" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Any</SelectItem>
                {boolOptions.map((o) => (
                  <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-1.5">
            <Label className="text-xs text-muted-foreground">In Progress</Label>
            <Select value={filters.inProgress} onValueChange={(v) => update("inProgress", v === "all" ? "" : v)}>
              <SelectTrigger data-testid="filter-in-progress">
                <SelectValue placeholder="Any" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Any</SelectItem>
                {boolOptions.map((o) => (
                  <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-1.5">
            <Label className="text-xs text-muted-foreground">Ready for Review</Label>
            <Select value={filters.readyForReview} onValueChange={(v) => update("readyForReview", v === "all" ? "" : v)}>
              <SelectTrigger data-testid="filter-ready-review">
                <SelectValue placeholder="Any" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Any</SelectItem>
                {boolOptions.map((o) => (
                  <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-1.5">
            <Label className="text-xs text-muted-foreground">Reviewed</Label>
            <Select value={filters.reviewed} onValueChange={(v) => update("reviewed", v === "all" ? "" : v)}>
              <SelectTrigger data-testid="filter-reviewed">
                <SelectValue placeholder="Any" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Any</SelectItem>
                {boolOptions.map((o) => (
                  <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-1.5">
            <Label className="text-xs text-muted-foreground">Signed</Label>
            <Select value={filters.signed} onValueChange={(v) => update("signed", v === "all" ? "" : v)}>
              <SelectTrigger data-testid="filter-signed">
                <SelectValue placeholder="Any" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Any</SelectItem>
                {boolOptions.map((o) => (
                  <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-1.5">
            <Label className="text-xs text-muted-foreground">Submitted</Label>
            <Select value={filters.submitted} onValueChange={(v) => update("submitted", v === "all" ? "" : v)}>
              <SelectTrigger data-testid="filter-submitted">
                <SelectValue placeholder="Any" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Any</SelectItem>
                {boolOptions.map((o) => (
                  <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>
      )}
    </div>
  );
}

export { EMPTY_FILTERS };
