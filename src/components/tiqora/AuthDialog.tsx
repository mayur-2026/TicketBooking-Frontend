import { useEffect, useState, type FormEvent } from "react";
import { CheckCircle2, KeyRound, Mail, UserPlus } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { TiqoraApiError } from "@/lib/tiqora/api";
import { useTiqora, type AuthTab } from "@/lib/tiqora/use-tiqora";

export function AuthDialog() {
  const { api, authOpen, authDefaultTab, closeAuthModal, completeAuthSuccess } = useTiqora();

  const [tab, setTab] = useState<AuthTab>(authDefaultTab);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Login state
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  // Registration state (email + password only)
  const [regEmail, setRegEmail] = useState("");
  const [regPassword, setRegPassword] = useState("");
  const [confirmationNotice, setConfirmationNotice] = useState<string | null>(null);

  useEffect(() => {
    if (authOpen) {
      setTab(authDefaultTab);
      setError(null);
      setConfirmationNotice(null);
    }
  }, [authOpen, authDefaultTab]);

  function extractError(err: unknown): string {
    if (err instanceof TiqoraApiError) return err.message;
    if (err instanceof Error) return err.message;
    return "Something went wrong. Please try again.";
  }

  async function handleEmailLogin(e: FormEvent) {
    e.preventDefault();
    setError(null);
    if (!email.includes("@") || password.trim().length < 8) {
      setError("Enter a valid email address and a password of at least 8 characters.");
      return;
    }
    setSubmitting(true);
    try {
      const user = await api.auth.login(email.trim(), password);
      toast.success(`Signed in as ${user.displayName}.`);
      completeAuthSuccess(user);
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
        toast.success("Account created successfully.");
        completeAuthSuccess(result.user);
      } else {
        setConfirmationNotice(result.message);
        toast.success("Account created! Check your email confirmation link to finish signing in.");
      }
    } catch (err) {
      setError(extractError(err));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Dialog open={authOpen} onOpenChange={(open) => (!open ? closeAuthModal() : undefined)}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-xl">
            <KeyRound className="h-5 w-5 text-primary" />
            Customer Sign in
          </DialogTitle>
          <DialogDescription>
            Sign in or create a customer account with your email and password.
          </DialogDescription>
        </DialogHeader>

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
            setTab(value as AuthTab);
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
            <form onSubmit={handleEmailLogin} className="space-y-3">
              <div className="space-y-1.5">
                <Label htmlFor="login-email">Email</Label>
                <Input
                  id="login-email"
                  type="email"
                  placeholder="you@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  disabled={submitting}
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="login-password">Password</Label>
                <Input
                  id="login-password"
                  type="password"
                  placeholder="At least 8 characters"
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
                  <Label htmlFor="reg-email">Email</Label>
                  <Input
                    id="reg-email"
                    type="email"
                    placeholder="you@example.com"
                    value={regEmail}
                    onChange={(e) => setRegEmail(e.target.value)}
                    disabled={submitting}
                    required
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="reg-password">Password</Label>
                  <Input
                    id="reg-password"
                    type="password"
                    placeholder="Minimum 8 characters"
                    value={regPassword}
                    onChange={(e) => setRegPassword(e.target.value)}
                    disabled={submitting}
                    required
                  />
                </div>
                <Button type="submit" className="w-full" disabled={submitting}>
                  {submitting ? "Creating account..." : "Create Account"}
                </Button>
              </form>
            )}
          </TabsContent>
        </Tabs>
      </DialogContent>
    </Dialog>
  );
}
