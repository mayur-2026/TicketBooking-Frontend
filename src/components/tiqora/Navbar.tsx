import { type FormEvent } from "react";
import { Link, useNavigate, useRouterState } from "@tanstack/react-router";
import { LogOut, MapPin, Search, Shield, Ticket, User } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { cities } from "@/lib/tiqora/catalog";
import { useTiqora } from "@/lib/tiqora/use-tiqora";

const NAV_LINKS = [
  { label: "Explore", to: "/explore" },
  { label: "Movies", to: "/movies" },
  { label: "Shows", to: "/shows" },
  { label: "Events", to: "/events" },
  { label: "Concerts", to: "/concerts" },
] as const;

export function Navbar() {
  const { city, setCity, searchQuery, setSearchQuery, user, authLoading, adminUser, logout } =
    useTiqora();
  const navigate = useNavigate();
  const pathname = useRouterState({ select: (state) => state.location.pathname });
  const isAdminRoute = pathname.startsWith("/admin");

  function handleSearchSubmit(e: FormEvent) {
    e.preventDefault();
    const trimmed = searchQuery.trim();
    void navigate({
      to: "/explore",
      search: {
        q: trimmed || undefined,
        city: city !== "all" ? city : undefined,
      },
    });
  }

  function handleCityChange(nextCity: string) {
    setCity(nextCity);
    if (typeof window !== "undefined" && window.location.pathname === "/explore") {
      void navigate({
        to: "/explore",
        search: {
          q: searchQuery.trim() || undefined,
          city: nextCity !== "all" ? nextCity : undefined,
        },
        replace: true,
      });
    }
  }

  async function handleLogout() {
    await logout();
    toast.success("Signed out.");
  }

  return (
    <header className="sticky top-0 z-40 border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/80">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
        <div className="flex items-center gap-4">
          <Link
            to="/"
            className="flex items-center gap-2 font-display text-xl font-bold tracking-tight"
          >
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary text-primary-foreground shadow-sm">
              <Ticket className="h-4 w-4" />
            </span>
            <span>Tiqora</span>
          </Link>

          <div className="flex items-center gap-1.5">
            <MapPin className="h-4 w-4 text-primary" />
            <Select value={city} onValueChange={handleCityChange}>
              <SelectTrigger
                aria-label="Select city"
                className="h-8 w-[145px] border-border/80 bg-secondary/40 text-xs font-medium"
              >
                <SelectValue placeholder="Choose city" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All US Cities</SelectItem>
                {cities.map((cityName) => (
                  <SelectItem key={cityName} value={cityName}>
                    {cityName}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>

        <form
          onSubmit={handleSearchSubmit}
          className="order-3 w-full md:order-2 md:max-w-md md:flex-1"
        >
          <div className="relative flex gap-2">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                type="search"
                aria-label="Search movies, shows, events, concerts, or venues"
                placeholder={
                  city === "all"
                    ? "Search movies, shows, events across the US..."
                    : `Search movies, shows, events in ${city}...`
                }
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="h-9 pl-9 pr-3 text-sm"
              />
            </div>
            <Button type="submit" variant="secondary" size="sm" className="h-9 shrink-0">
              Search
            </Button>
          </div>
        </form>

        <div className="order-2 flex items-center gap-2 md:order-3">
          {!isAdminRoute && (
            <>
              <Button asChild variant="ghost" size="sm" className="hidden sm:inline-flex gap-1.5">
                <Link to="/bookings">
                  <Ticket className="h-4 w-4 text-primary" />
                  My Bookings
                </Link>
              </Button>

              {adminUser && (
                <Button
                  asChild
                  variant="outline"
                  size="sm"
                  className="hidden sm:inline-flex gap-1.5"
                >
                  <Link to="/admin">
                    <Shield className="h-4 w-4 text-primary" />
                    Admin Panel
                  </Link>
                </Button>
              )}

              {authLoading ? (
                <Button variant="outline" size="sm" disabled>
                  Checking session...
                </Button>
              ) : user ? (
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button variant="outline" size="sm" className="gap-2">
                      <User className="h-4 w-4 text-primary" />
                      <span className="max-w-[120px] truncate">{user.displayName}</span>
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end" className="w-56">
                    <DropdownMenuLabel className="space-y-0.5">
                      <div className="text-sm font-semibold">{user.displayName}</div>
                      <div className="text-xs font-normal text-muted-foreground">
                        {user.email || user.phone} · {user.role}
                      </div>
                    </DropdownMenuLabel>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem asChild>
                      <Link to="/user">
                        <User className="mr-2 h-4 w-4" />
                        User Account
                      </Link>
                    </DropdownMenuItem>
                    <DropdownMenuItem asChild>
                      <Link to="/bookings">
                        <Ticket className="mr-2 h-4 w-4" />
                        My Bookings
                      </Link>
                    </DropdownMenuItem>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem onSelect={() => void handleLogout()}>
                      <LogOut className="mr-2 h-4 w-4" />
                      Sign out
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              ) : (
                <Button asChild size="sm">
                  <Link to="/user">Sign in</Link>
                </Button>
              )}
            </>
          )}
        </div>
      </div>

      <nav aria-label="Primary categories" className="border-t bg-secondary/25 px-4 py-1.5 sm:px-6">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-2 overflow-x-auto">
          <div className="flex items-center gap-1">
            {NAV_LINKS.map((item) => (
              <Link
                key={item.to}
                to={item.to}
                activeProps={{
                  className: "bg-primary/10 text-primary font-semibold",
                }}
                className="rounded-md px-3 py-1 text-xs font-medium text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground sm:text-sm"
              >
                {item.label}
              </Link>
            ))}
          </div>
          <Link
            to="/bookings"
            activeProps={{
              className: "bg-primary/10 text-primary font-semibold",
            }}
            className="shrink-0 rounded-md px-2.5 py-1 text-xs font-medium text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground sm:hidden"
          >
            My Bookings
          </Link>
        </div>
      </nav>
    </header>
  );
}
