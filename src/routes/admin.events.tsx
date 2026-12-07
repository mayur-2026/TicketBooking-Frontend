import { useMemo, useState, type ChangeEvent, type FormEvent } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { Edit3, Film, Plus, Search } from "lucide-react";
import { toast } from "sonner";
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
import { Textarea } from "@/components/ui/textarea";
import { TiqoraApiError } from "@/lib/tiqora/api";
import { cities } from "@/lib/tiqora/catalog";
import type { EventListing, ListingCategory } from "@/lib/tiqora/types";
import { useTiqora } from "@/lib/tiqora/use-tiqora";

export const Route = createFileRoute("/admin/events")({
  head: () => ({
    meta: [{ title: "Admin Events — Tiqora" }],
  }),
  component: AdminEventsPage,
});

const CATEGORY_LABELS: Record<ListingCategory, string> = {
  movies: "Movie",
  shows: "Theatre",
  events: "Event",
  concerts: "Concert",
};

function AdminEventsPage() {
  const { api } = useTiqora();
  const queryClient = useQueryClient();

  const eventsQuery = useQuery({
    queryKey: ["admin-events", api.mode],
    queryFn: () => api.admin.events(),
  });

  const [editingId, setEditingId] = useState<string | undefined>(undefined);
  const [title, setTitle] = useState("");
  const [category, setCategory] = useState<ListingCategory>("movies");
  const [city, setCity] = useState(cities[0] ?? "New York");
  const [language, setLanguage] = useState("English");
  const [durationMinutes, setDurationMinutes] = useState("135");
  const [format, setFormat] = useState("2D · IMAX");
  const [startsOn, setStartsOn] = useState("2026-12-10");
  const [priceFrom, setPriceFrom] = useState("25");
  const [imageUrl, setImageUrl] = useState("/images/after-the-rain.png");
  const [artistsText, setArtistsText] = useState("");
  const [description, setDescription] = useState("");
  const [status, setStatus] = useState<EventListing["status"]>("published");
  const [featured, setFeatured] = useState(false);
  const [listSearch, setListSearch] = useState("");
  const [listCityFilter, setListCityFilter] = useState("all");

  const filteredEvents = useMemo(() => {
    const q = listSearch.trim().toLowerCase();
    return (eventsQuery.data ?? []).filter((ev) => {
      if (
        listCityFilter !== "all" &&
        ev.city.trim().toLowerCase() !== listCityFilter.toLowerCase()
      ) {
        return false;
      }
      if (!q) return true;
      return (
        ev.title.toLowerCase().includes(q) ||
        ev.city.toLowerCase().includes(q) ||
        ev.categoryLabel.toLowerCase().includes(q)
      );
    });
  }, [eventsQuery.data, listSearch, listCityFilter]);

  function resetForm() {
    setEditingId(undefined);
    setTitle("");
    setCategory("movies");
    setCity(cities[0] ?? "New York");
    setLanguage("English");
    setDurationMinutes("135");
    setFormat("2D · IMAX");
    setStartsOn("2026-12-10");
    setPriceFrom("25");
    setImageUrl("/images/after-the-rain.png");
    setArtistsText("");
    setDescription("");
    setStatus("published");
    setFeatured(false);
  }

  function startEdit(ev: EventListing) {
    setEditingId(ev.id);
    setTitle(ev.title);
    setCategory(ev.category);
    setCity(ev.city);
    setLanguage(ev.language);
    setDurationMinutes(ev.durationMinutes ? String(ev.durationMinutes) : "");
    setFormat(ev.format);
    setStartsOn(ev.startsOn);
    setPriceFrom(String(ev.priceFrom));
    setImageUrl(ev.imageUrl);
    setArtistsText(ev.artists.join(", "));
    setDescription(ev.description);
    setStatus(ev.status);
    setFeatured(ev.featured);
  }

  function handlePosterUpload(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      toast.error("Please select a valid image file (PNG, JPG, WebP).");
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      toast.error("Image must be under 2 MB for local preview.");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        setImageUrl(reader.result);
        toast.success("Poster preview loaded.");
      }
    };
    reader.onerror = () => toast.error("Failed to read image file.");
    reader.readAsDataURL(file);
  }

  const saveMutation = useMutation({
    mutationFn: (payload: Parameters<typeof api.admin.saveEvent>[0]) =>
      api.admin.saveEvent(payload),
    onSuccess: (saved) => {
      void queryClient.invalidateQueries({ queryKey: ["admin-events"] });
      void queryClient.invalidateQueries({ queryKey: ["events-catalog"] });
      void queryClient.invalidateQueries({ queryKey: ["home-events"] });
      toast.success(`Saved "${saved.title}" (${saved.status}).`);
      resetForm();
    },
    onError: (err) => {
      toast.error(err instanceof TiqoraApiError ? err.message : "Could not save event.");
    },
  });

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (title.trim().length < 2 || description.trim().length < 10) {
      toast.error("Enter a title and a description of at least 10 characters.");
      return;
    }
    const parsedDuration = Number(durationMinutes);
    saveMutation.mutate({
      ...(editingId ? { id: editingId } : {}),
      title: title.trim(),
      category,
      categoryLabel: CATEGORY_LABELS[category],
      city,
      language: language.trim() || "English",
      durationMinutes:
        Number.isFinite(parsedDuration) && parsedDuration > 0 ? parsedDuration : null,
      format: format.trim() || "Live",
      startsOn,
      priceFrom: Math.max(0, Number(priceFrom) || 0),
      imageUrl: imageUrl.trim() || "/images/city-colors.png",
      artists: artistsText
        .split(",")
        .map((a) => a.trim())
        .filter(Boolean),
      description: description.trim(),
      status,
      featured,
    });
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-xl font-bold">Events &amp; Movies</h2>
          <p className="text-xs text-muted-foreground">
            Step 2 of inventory setup: create movies, theatre shows, events, and concerts.
          </p>
        </div>
        {editingId && (
          <Button type="button" variant="outline" size="sm" onClick={resetForm} className="gap-1">
            <Plus className="h-4 w-4" />
            New Event
          </Button>
        )}
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <Film className="h-4 w-4 text-primary" />
            {editingId ? "Edit Event" : "Create Event"}
          </CardTitle>
          <CardDescription>
            Published events can be scheduled into shows right away.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              <div className="space-y-1">
                <Label htmlFor="ev-title">Title</Label>
                <Input
                  id="ev-title"
                  placeholder="Midnight Echo / Summer Tour"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  required
                />
              </div>

              <div className="space-y-1">
                <Label>Category</Label>
                <Select value={category} onValueChange={(v) => setCategory(v as ListingCategory)}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="movies">Movie</SelectItem>
                    <SelectItem value="shows">Theatre / Show</SelectItem>
                    <SelectItem value="events">Event / Festival</SelectItem>
                    <SelectItem value="concerts">Concert</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1">
                <Label>Primary City</Label>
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
                <Label htmlFor="ev-lang">Language</Label>
                <Input
                  id="ev-lang"
                  value={language}
                  onChange={(e) => setLanguage(e.target.value)}
                />
              </div>

              <div className="space-y-1">
                <Label htmlFor="ev-format">Format</Label>
                <Input
                  id="ev-format"
                  placeholder="2D · IMAX / Live"
                  value={format}
                  onChange={(e) => setFormat(e.target.value)}
                />
              </div>

              <div className="space-y-1">
                <Label htmlFor="ev-price">Starting Price ($)</Label>
                <Input
                  id="ev-price"
                  type="number"
                  min={0}
                  value={priceFrom}
                  onChange={(e) => setPriceFrom(e.target.value)}
                />
              </div>

              <div className="space-y-1">
                <Label htmlFor="ev-date">Starts On</Label>
                <Input
                  id="ev-date"
                  type="date"
                  value={startsOn}
                  onChange={(e) => setStartsOn(e.target.value)}
                />
              </div>

              <div className="space-y-1">
                <Label htmlFor="ev-duration">Duration (mins)</Label>
                <Input
                  id="ev-duration"
                  type="number"
                  min={0}
                  value={durationMinutes}
                  onChange={(e) => setDurationMinutes(e.target.value)}
                />
              </div>

              <div className="space-y-1">
                <Label>Status</Label>
                <Select
                  value={status}
                  onValueChange={(v) => setStatus(v as EventListing["status"])}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="published">Published</SelectItem>
                    <SelectItem value="draft">Draft</SelectItem>
                    <SelectItem value="archived">Archived</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1">
                <Label htmlFor="ev-artists">Cast / Artists (comma separated)</Label>
                <Input
                  id="ev-artists"
                  placeholder="Claire Bennett, Marcus Reed"
                  value={artistsText}
                  onChange={(e) => setArtistsText(e.target.value)}
                />
              </div>
              <div className="space-y-1">
                <Label htmlFor="ev-poster-upload">Poster URL or Upload Preview</Label>
                <div className="flex gap-2">
                  <Input
                    value={imageUrl}
                    onChange={(e) => setImageUrl(e.target.value)}
                    placeholder="/images/after-the-rain.png"
                  />
                  <Input
                    id="ev-poster-upload"
                    type="file"
                    accept="image/*"
                    onChange={handlePosterUpload}
                    className="w-40 text-xs"
                  />
                </div>
              </div>
            </div>

            <div className="space-y-1">
              <Label htmlFor="ev-desc">Description</Label>
              <Textarea
                id="ev-desc"
                rows={3}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                required
              />
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <Button type="submit" disabled={saveMutation.isPending}>
                {saveMutation.isPending ? "Saving..." : editingId ? "Update Event" : "Save Event"}
              </Button>
              <Button
                type="button"
                variant={featured ? "secondary" : "outline"}
                size="sm"
                onClick={() => setFeatured((f) => !f)}
              >
                {featured ? "★ Featured on Home" : "Mark Featured"}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <CardTitle className="text-base">All Events ({filteredEvents.length})</CardTitle>
          <div className="flex flex-wrap gap-2">
            <div className="relative">
              <Search className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
              <Input
                aria-label="Search admin events"
                placeholder="Search events..."
                value={listSearch}
                onChange={(e) => setListSearch(e.target.value)}
                className="h-8 w-44 pl-8 text-xs"
              />
            </div>
            <Select value={listCityFilter} onValueChange={setListCityFilter}>
              <SelectTrigger aria-label="Filter admin events by city" className="h-8 w-40 text-xs">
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
                <TableHead>Title</TableHead>
                <TableHead>Category</TableHead>
                <TableHead>City</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Action</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredEvents.map((ev) => (
                <TableRow key={ev.id}>
                  <TableCell className="font-medium">{ev.title}</TableCell>
                  <TableCell>{ev.categoryLabel}</TableCell>
                  <TableCell>{ev.city}</TableCell>
                  <TableCell>
                    <Badge variant={ev.status === "published" ? "default" : "secondary"}>
                      {ev.status}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-right space-x-1">
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() =>
                        saveMutation.mutate({
                          ...ev,
                          status: ev.status === "published" ? "draft" : "published",
                        })
                      }
                    >
                      {ev.status === "published" ? "Unpublish" : "Publish"}
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => startEdit(ev)}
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
