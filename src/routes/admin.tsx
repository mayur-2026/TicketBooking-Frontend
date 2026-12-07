import { useState, type FormEvent } from "react";
import { createFileRoute, Link, Outlet } from "@tanstack/react-router";
import {
  BarChart3,
  Building2,
  CalendarClock,
  Film,
  LayoutDashboard,
  Lock,
  LogOut,
  Shield,
  TicketCheck,
  UserPlus,
} from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { TiqoraApiError } from "@/lib/tiqora/api";
import { useTiqora } from "@/lib/tiqora/use-tiqora";

export const Route = createFileRoute("/admin")({
  head: () => ({
    meta: [
      { title: "Admin Console — Tiqora" },
      { name: "description", content: "Manage venues, events, shows, bookings, and reports." },
    ],
  }),
  component: AdminLayout,
});

const ADMIN_NAV = [
  { label: "Dashboard", to: "/admin", icon: LayoutDashboard, exact: true },
  { label: "Venues & Layouts", to: "/admin/venues", icon: Building2, exact: false },
  { label: "Events", to: "/admin/events", icon: Film, exact: false },
  { label: "Shows", to: "/admin/shows", icon: CalendarClock, exact: false },
  { label: "Bookings & Refunds", to: "/admin/bookings", icon: TicketCheck, exact: false },
  { label: "Reports", to: "/admin/reports", icon: BarChart3, exact: false },
] as const;

function AdminLayout() {
  const { adminUser, adminAuthLoading, loginAdmin, registerAdmin, logoutAdmin } = useTiqora();

  const [tab, setTab] = useState<"login" | "register">("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [regEmail, setRegEmail] = useState("");
  const [regPassword, setRegPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleAdminLogin(e: FormEvent) {
    e.preventDefault();
    setError(null);
    if (!email.includes("@") || password.length < 8) {
      setError("Enter a valid admin email and a password of at least 8 characters.");
      return;
    }
    setSubmitting(true);
    try {
      const signedIn = await loginAdmin(email.trim(), password);
      toast.success(`Signed in to Admin Portal as ${signedIn.displayName}.`);
    } catch (err) {
      setError(
        err instanceof TiqoraApiError
          ? err.message
          : err instanceof Error
            ? err.message
            : "Could not sign in to Admin Portal.",
      );
    } finally {
      setSubmitting(false);
    }
  }

  async function handleAdminRegister(e: FormEvent) {
    e.preventDefault();
    setError(null);
    if (!regEmail.includes("@") || regPassword.length < 8) {
      setError("Enter a valid email address and a password of at least 8 characters.");
      return;
    }
    setSubmitting(true);
    try {
      const created = await registerAdmin({
        email: regEmail.trim(),
        password: regPassword,
      });
      toast.success(`Admin account created for ${created.email}.`);
    } catch (err) {
      setError(
        err instanceof TiqoraApiError
          ? err.message
          : err instanceof Error
            ? err.message
            : "Could not create Admin account.",
      );
    } finally {
      setSubmitting(false);
    }
  }

  async function handleAdminLogout() {
    await logoutAdmin();
    toast.success("Signed out of Admin Portal.");
  }

  if (adminAuthLoading) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-12 text-sm text-muted-foreground sm:px-6">
        Verifying admin session...
      </div>
    );
  }

  if (!adminUser || (adminUser.role !== "ADMIN" && adminUser.role !== "SUPER_ADMIN")) {
    return (
      <div className="mx-auto max-w-md px-4 py-12 sm:px-6">
        <Card>
          <CardHeader className="space-y-1 text-center">
            <div className="mx-auto mb-2 flex h-11 w-11 items-center justify-center rounded-full bg-primary/10 text-primary">
              <Lock className="h-5 w-5" />
            </div>
            <CardTitle className="text-2xl font-bold">Tiqora Admin Portal</CardTitle>
            <CardDescription>
              Isolated Admin authentication. Customer sessions do not apply here.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {error && (
              <div
                role="alert"
                className="rounded-md border border-destructive/40 bg-destructive/10 px-3 py-2 text-sm text-destructive"
              >
                {error}
              </div>
            )}

            <Tabs
              value={tab}
              onValueChange={(value) => {
                setError(null);
                setTab(value as "login" | "register");
              }}
            >
              <TabsList className="grid w-full grid-cols-2">
                <TabsTrigger value="login" className="gap-1.5">
                  <Shield className="h-3.5 w-3.5" />
                  Admin Sign in
                </TabsTrigger>
                <TabsTrigger value="register" className="gap-1.5">
                  <UserPlus className="h-3.5 w-3.5" />
                  Admin Sign up
                </TabsTrigger>
              </TabsList>

              <TabsContent value="login" className="mt-4">
                <form onSubmit={handleAdminLogin} className="space-y-3">
                  <div className="space-y-1.5">
                    <Label htmlFor="admin-login-email">Admin email</Label>
                    <Input
                      id="admin-login-email"
                      type="email"
                      placeholder="admin@tiqora.in"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      disabled={submitting}
                      required
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="admin-login-password">Password</Label>
                    <Input
                      id="admin-login-password"
                      type="password"
                      placeholder="Minimum 8 characters"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      disabled={submitting}
                      required
                    />
                  </div>
                  <Button type="submit" className="w-full" disabled={submitting}>
                    {submitting ? "Signing in..." : "Sign in to Admin"}
                  </Button>
                </form>
              </TabsContent>

              <TabsContent value="register" className="mt-4">
                <form onSubmit={handleAdminRegister} className="space-y-3">
                  <div className="space-y-1.5">
                    <Label htmlFor="admin-reg-email">Admin email</Label>
                    <Input
                      id="admin-reg-email"
                      type="email"
                      placeholder="admin@tiqora.in"
                      value={regEmail}
                      onChange={(e) => setRegEmail(e.target.value)}
                      disabled={submitting}
                      required
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="admin-reg-password">Password</Label>
                    <Input
                      id="admin-reg-password"
                      type="password"
                      placeholder="Minimum 8 characters"
                      value={regPassword}
                      onChange={(e) => setRegPassword(e.target.value)}
                      disabled={submitting}
                      required
                    />
                  </div>
                  <Button type="submit" className="w-full" disabled={submitting}>
                    {submitting ? "Creating admin..." : "Create Admin Account"}
                  </Button>
                </form>
              </TabsContent>
            </Tabs>

            <div className="flex flex-wrap justify-center gap-2 border-t pt-3">
              <Button asChild variant="ghost" size="sm">
                <Link to="/user">User Login (/user)</Link>
              </Button>
              <Button asChild variant="ghost" size="sm">
                <Link to="/">Back to Home</Link>
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3 border-b pb-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-xl font-extrabold tracking-tight sm:text-2xl">
              Tiqora Admin Panel
            </h1>
            <Badge>{adminUser.role}</Badge>
          </div>
          <p className="text-xs text-muted-foreground">
            Signed in as {adminUser.email}. Setup order: Venue → Event → Shows.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button asChild variant="outline" size="sm">
            <Link to="/">View Customer Site</Link>
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="gap-1.5"
            onClick={() => void handleAdminLogout()}
          >
            <LogOut className="h-4 w-4" />
            Sign out Admin
          </Button>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        <aside className="lg:col-span-3">
          <nav
            aria-label="Admin sections"
            className="flex flex-row gap-1 overflow-x-auto lg:flex-col"
          >
            {ADMIN_NAV.map((item) => {
              const Icon = item.icon;
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  activeOptions={{ exact: item.exact }}
                  activeProps={{
                    className: "bg-primary text-primary-foreground font-semibold shadow-sm",
                  }}
                  className="flex shrink-0 items-center gap-2.5 rounded-lg px-3 py-2 text-sm text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
                >
                  <Icon className="h-4 w-4" />
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </nav>
        </aside>

        <div className="min-w-0 lg:col-span-9">
          <Outlet />
        </div>
      </div>
    </div>
  );
}
