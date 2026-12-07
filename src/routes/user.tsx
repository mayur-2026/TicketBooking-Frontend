import { useEffect, useState, type FormEvent } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { CheckCircle2, LogOut, Mail, Ticket, User, UserPlus } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { TiqoraApiError } from "@/lib/tiqora/api";
import { useTiqora } from "@/lib/tiqora/use-tiqora";

interface UserSearch {
  tab?: "login" | "register" | undefined;
  redirect?: string | undefined;
}

export const Route = createFileRoute("/user")({
  validateSearch: (search: Record<string, unknown>): UserSearch => ({
    tab: search["tab"] === "register" ? "register" : "login",
    redirect: typeof search["redirect"] === "string" ? search["redirect"] : undefined,
  }),
  head: () => ({
    meta: [
      { title: "User Sign In & Sign Up — Tiqora" },
      { name: "description", content: "Sign in or create a Tiqora customer account." },
    ],
  }),
  component: UserAuthPage,
});

function UserAuthPage() {
  const { tab: initialTab, redirect } = Route.useSearch();
  const { api, user, authLoading, completeAuthSuccess, logout } = useTiqora();
  const navigate = useNavigate();

  const [tab, setTab] = useState<"login" | "register">(initialTab ?? "login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [regEmail, setRegEmail] = useState("");
  const [regPassword, setRegPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirmationNotice, setConfirmationNotice] = useState<string | null>(null);

  useEffect(() => {
    if (initialTab) setTab(initialTab);
  }, [initialTab]);

  function extractError(err: unknown): string {
    if (err instanceof TiqoraApiError) return err.message;
    if (err instanceof Error) return err.message;
    return "Something went wrong. Please try again.";
  }

  function finishUserAuth(authenticatedUser: Parameters<typeof completeAuthSuccess>[0]) {
    completeAuthSuccess(authenticatedUser);
    const target = redirect && redirect.startsWith("/") ? redirect : "/";
    void navigate({ to: target });
  }

  async function handleLogin(e: FormEvent) {
    e.preventDefault();
    setError(null);
    if (!email.includes("@") || password.trim().length < 8) {
      setError("Enter a valid email address and a password of at least 8 characters.");
      return;
    }
    setSubmitting(true);
    try {
      const signedIn = await api.auth.login(email.trim(), password);
      toast.success(`Welcome back, ${signedIn.displayName}!`);
      finishUserAuth(signedIn);
    } catch (err) {
      setError(extractError(err));
    } finally {
      setSubmitting(false);
    }
  }

  async function handleRegister(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setConfirmationNotice(null);
    if (!regEmail.includes("@") || regPassword.length < 8) {
      setError("Enter a valid email address and a password of at least 8 characters.");
      return;
    }
    setSubmitting(true);
    try {
      const result = await api.auth.register({
        email: regEmail.trim(),
        password: regPassword,
      });
      if (result.status === "authenticated") {
        toast.success("Account created successfully!");
        finishUserAuth(result.user);
      } else {
        setConfirmationNotice(result.message);
        toast.success("Account created! Check your email link to finish signing in.");
      }
    } catch (err) {
      setError(extractError(err));
    } finally {
      setSubmitting(false);
    }
  }

  async function handleLogout() {
    await logout();
    toast.success("Signed out.");
  }

  if (authLoading) {
    return (
      <div className="mx-auto max-w-md px-4 py-16 text-center text-sm text-muted-foreground sm:px-6">
        Checking user session...
      </div>
    );
  }

  if (user) {
    return (
      <div className="mx-auto max-w-md px-4 py-12 sm:px-6">
        <Card>
          <CardHeader className="text-center">
            <div className="mx-auto mb-2 flex h-11 w-11 items-center justify-center rounded-full bg-primary/10 text-primary">
              <User className="h-5 w-5" />
            </div>
            <CardTitle className="text-xl font-bold">{user.displayName}</CardTitle>
            <CardDescription>{user.email}</CardDescription>
            <div className="pt-2">
              <Badge variant="secondary">{user.role}</Badge>
            </div>
          </CardHeader>
          <CardContent className="space-y-3">
            {redirect && redirect.startsWith("/") && (
              <Button className="w-full" onClick={() => void navigate({ to: redirect })}>
                Continue Where You Left Off
              </Button>
            )}
            <Button asChild className="w-full gap-2" variant={redirect ? "outline" : "default"}>
              <Link to="/bookings">
                <Ticket className="h-4 w-4" />
                My Bookings &amp; QR Tickets
              </Link>
            </Button>
            <Button asChild variant="outline" className="w-full">
              <Link to="/explore">Browse Events &amp; Movies</Link>
            </Button>
            <Button
              type="button"
              variant="ghost"
              className="w-full gap-2 text-destructive hover:text-destructive"
              onClick={() => void handleLogout()}
            >
              <LogOut className="h-4 w-4" />
              Sign out
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-md px-4 py-12 sm:px-6">
      <Card>
        <CardHeader className="space-y-1 text-center">
          <div className="mx-auto mb-2 flex h-11 w-11 items-center justify-center rounded-full bg-primary/10 text-primary">
            <User className="h-5 w-5" />
          </div>
          <CardTitle className="text-2xl font-bold">Tiqora User Account</CardTitle>
          <CardDescription>
            Sign in or create an account with your email and password to book tickets.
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
              setConfirmationNotice(null);
              setTab(value as "login" | "register");
            }}
          >
            <TabsList className="grid w-full grid-cols-2">
              <TabsTrigger value="login" className="gap-1.5">
                <Mail className="h-3.5 w-3.5" />
                Sign in
              </TabsTrigger>
              <TabsTrigger value="register" className="gap-1.5">
                <UserPlus className="h-3.5 w-3.5" />
                Sign up
              </TabsTrigger>
            </TabsList>

            <TabsContent value="login" className="mt-4">
              <form onSubmit={handleLogin} className="space-y-3">
                <div className="space-y-1.5">
                  <Label htmlFor="user-login-email">Email</Label>
                  <Input
                    id="user-login-email"
                    type="email"
                    placeholder="you@example.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    disabled={submitting}
                    required
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="user-login-password">Password</Label>
                  <Input
                    id="user-login-password"
                    type="password"
                    placeholder="Minimum 8 characters"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    disabled={submitting}
                    required
                  />
                </div>
                <Button type="submit" className="w-full" disabled={submitting}>
                  {submitting ? "Signing in..." : "Sign in"}
                </Button>
              </form>
            </TabsContent>

            <TabsContent value="register" className="mt-4 space-y-3">
              {confirmationNotice ? (
                <div className="space-y-3">
                  <div className="rounded-lg border border-emerald-500/30 bg-emerald-50 p-3 text-xs text-emerald-950 dark:bg-emerald-950/40 dark:text-emerald-100">
                    <div className="flex items-center gap-1.5 font-semibold">
                      <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                      Account created
                    </div>
                    <p className="mt-1">{confirmationNotice}</p>
                  </div>
                  <Button
                    type="button"
                    variant="outline"
                    className="w-full"
                    onClick={() => {
                      setEmail(regEmail);
                      setConfirmationNotice(null);
                      setTab("login");
                    }}
                  >
                    Go to Sign in
                  </Button>
                </div>
              ) : (
                <form onSubmit={handleRegister} className="space-y-3">
                  <div className="space-y-1.5">
                    <Label htmlFor="user-reg-email">Email</Label>
                    <Input
                      id="user-reg-email"
                      type="email"
                      placeholder="you@example.com"
                      value={regEmail}
                      onChange={(e) => setRegEmail(e.target.value)}
                      disabled={submitting}
                      required
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="user-reg-password">Password</Label>
                    <Input
                      id="user-reg-password"
                      type="password"
                      placeholder="Minimum 8 characters"
                      value={regPassword}
                      onChange={(e) => setRegPassword(e.target.value)}
                      disabled={submitting}
                      required
                    />
                  </div>
                  <Button type="submit" className="w-full" disabled={submitting}>
                    {submitting ? "Creating account..." : "Create User Account"}
                  </Button>
                </form>
              )}
            </TabsContent>
          </Tabs>

          <div className="border-t pt-3 text-center">
            <Button asChild variant="ghost" size="sm">
              <Link to="/admin">Organizer? Go to Admin Login</Link>
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
