import { useMemo, useState, type FormEvent } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { Building2, Edit3, Plus, Search } from "lucide-react";
import { toast } from "sonner";
import { SeatLayoutBuilder } from "@/components/tiqora/SeatLayoutBuilder";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { TiqoraApiError } from "@/lib/tiqora/api";
import { cities } from "@/lib/tiqora/catalog";
import {
  buildSeatsFromTemplate,
  defaultLayoutTemplate,
  loadVenueLayoutTemplate,
  saveVenueLayoutTemplate,
  type VenueSeatLayoutTemplate,
} from "@/lib/tiqora/seat-layout";
import type { Venue } from "@/lib/tiqora/types";
import { useTiqora } from "@/lib/tiqora/use-tiqora";

export const Route = createFileRoute("/admin/venues")({
  head: () => ({
    meta: [{ title: "Admin Venues & Seat Layouts — Tiqora" }],
  }),
  component: AdminVenuesPage,
});

function AdminVenuesPage() {
  const { api } = useTiqora();
  const queryClient = useQueryClient();

  const venuesQuery = useQuery({
    queryKey: ["admin-venues", api.mode],
    queryFn: () => api.admin.venues(),
  });

  const [editingId, setEditingId] = useState<string | undefined>(undefined);
  const [name, setName] = useState("");
  const [city, setCity] = useState(cities[0] ?? "New York");
  const [address, setAddress] = useState("");
  const [kind, setKind] = useState("Cinema");
  const [timezone, setTimezone] = useState("America/New_York");
  const [active, setActive] = useState(true);
  const [layout, setLayout] = useState<VenueSeatLayoutTemplate>(() => defaultLayoutTemplate("new"));
  const [listSearch, setListSearch] = useState("");
  const [listCityFilter, setListCityFilter] = useState("all");

  const filteredVenues = useMemo(() => {
    const q = listSearch.trim().toLowerCase();
    return (venuesQuery.data ?? []).filter((v) => {
      if (
        listCityFilter !== "all" &&
        v.city.trim().toLowerCase() !== listCityFilter.toLowerCase()
      ) {
        return false;
      }
      if (!q) return true;
      return (
        v.name.toLowerCase().includes(q) ||
        v.city.toLowerCase().includes(q) ||
        v.address.toLowerCase().includes(q) ||
        v.kind.toLowerCase().includes(q)
      );
    });
  }, [venuesQuery.data, listSearch, listCityFilter]);

  function resetForm() {
    setEditingId(undefined);
    setName("");
    setCity(cities[0] ?? "New York");
    setAddress("");
    setKind("Cinema");
    setTimezone("America/New_York");
    setActive(true);
    setLayout(defaultLayoutTemplate("new"));
  }

  function startEdit(venue: Venue) {
    setEditingId(venue.id);
    setName(venue.name);
    setCity(venue.city);
    setAddress(venue.address);
    setKind(venue.kind);
    setTimezone(venue.timezone);
    setActive(venue.active);
    setLayout(loadVenueLayoutTemplate(venue.id));
  }

  const saveMutation = useMutation({
    mutationFn: async () => {
      const seatCount = buildSeatsFromTemplate(layout).length;
      const saved = await api.admin.saveVenue({
        ...(editingId ? { id: editingId } : {}),
        name: name.trim(),
        city,
        address: address.trim() || "Address to be confirmed",
        kind: kind.trim() || "Venue",
        timezone,
        capacity: seatCount,
        active,
      });
      saveVenueLayoutTemplate({ ...layout, venueId: saved.id });
      return saved;
    },
    onSuccess: (saved) => {
      void queryClient.invalidateQueries({ queryKey: ["admin-venues"] });
      void queryClient.invalidateQueries({ queryKey: ["all-venues"] });
      void queryClient.invalidateQueries({ queryKey: ["home-venues"] });
      toast.success(`Saved venue "${saved.name}" and its seat layout.`);
      resetForm();
    },
    onError: (err) => {
      toast.error(err instanceof TiqoraApiError ? err.message : "Could not save venue.");
    },
  });

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (name.trim().length < 2) {
      toast.error("Venue name must be at least 2 characters.");
      return;
    }
    saveMutation.mutate();
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-xl font-bold">Venues &amp; Seat Layouts</h2>
          <p className="text-xs text-muted-foreground">
            Step 1 of inventory setup: define cinemas/halls and draw row × seat layouts.
          </p>
        </div>
        {editingId && (
          <Button type="button" variant="outline" size="sm" onClick={resetForm} className="gap-1">
            <Plus className="h-4 w-4" />
            New Venue
          </Button>
        )}
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <Building2 className="h-4 w-4 text-primary" />
            {editingId ? "Edit Venue & Layout" : "Create Venue & Layout"}
          </CardTitle>
          <CardDescription>
            Example: AMC Lincoln Square 13, Screen 2 — rows A–M, 14 seats each, Recliner $32 /
            Classic $18.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              <div className="space-y-1">
                <Label htmlFor="venue-name">Venue Name</Label>
                <Input
                  id="venue-name"
                  placeholder="AMC Lincoln Square 13"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                />
              </div>

              <div className="space-y-1">
                <Label>City</Label>
                <Select value={city} onValueChange={setCity}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {cities.map((c) => (
                      <SelectItem key={c} value={c}>
                        {c}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1">
                <Label htmlFor="venue-kind">Venue Type</Label>
                <Input
                  id="venue-kind"
                  placeholder="Cinema / Theatre / Open-air"
                  value={kind}
                  onChange={(e) => setKind(e.target.value)}
                />
              </div>

              <div className="space-y-1 sm:col-span-2">
                <Label htmlFor="venue-address">Street Address</Label>
                <Input
                  id="venue-address"
                  placeholder="1998 Broadway, New York, NY 10023"
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                />
              </div>

              <div className="space-y-1">
                <Label htmlFor="venue-tz">Timezone</Label>
                <Input
                  id="venue-tz"
                  value={timezone}
                  onChange={(e) => setTimezone(e.target.value)}
                />
              </div>
            </div>

            <SeatLayoutBuilder template={layout} onChange={setLayout} />

            <div className="flex flex-wrap items-center gap-3">
              <Button type="submit" disabled={saveMutation.isPending}>
                {saveMutation.isPending
                  ? "Saving..."
                  : editingId
                    ? "Update Venue & Layout"
                    : "Save Venue & Layout"}
              </Button>
              {editingId && (
                <Button type="button" variant="ghost" onClick={resetForm}>
                  Cancel Edit
                </Button>
              )}
            </div>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <CardTitle className="text-base">Configured Venues ({filteredVenues.length})</CardTitle>
          <div className="flex flex-wrap gap-2">
            <div className="relative">
              <Search className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
              <Input
                aria-label="Search admin venues"
                placeholder="Search venues..."
                value={listSearch}
                onChange={(e) => setListSearch(e.target.value)}
                className="h-8 w-44 pl-8 text-xs"
              />
            </div>
            <Select value={listCityFilter} onValueChange={setListCityFilter}>
              <SelectTrigger aria-label="Filter admin venues by city" className="h-8 w-40 text-xs">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All cities</SelectItem>
                {cities.map((c) => (
                  <SelectItem key={c} value={c}>
                    {c}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Name</TableHead>
                <TableHead>City</TableHead>
                <TableHead>Type</TableHead>
                <TableHead className="text-right">Capacity</TableHead>
                <TableHead className="text-right">Action</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredVenues.map((v) => (
                <TableRow key={v.id}>
                  <TableCell>
                    <div className="font-medium">{v.name}</div>
                    <div className="text-xs text-muted-foreground">{v.address}</div>
                  </TableCell>
                  <TableCell>{v.city}</TableCell>
                  <TableCell>
                    <Badge variant="outline">{v.kind}</Badge>
                  </TableCell>
                  <TableCell className="text-right">{v.capacity}</TableCell>
                  <TableCell className="text-right">
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => startEdit(v)}
                      className="gap-1"
                    >
                      <Edit3 className="h-3.5 w-3.5" />
                      Edit
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
