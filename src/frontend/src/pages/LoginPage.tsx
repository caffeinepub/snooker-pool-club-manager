import { Button } from "@/components/ui/button";
import { Loader2, LogIn, ShieldCheck } from "lucide-react";
import { motion } from "motion/react";
import { PoolTableSVG } from "../components/PoolTableSVG";
import { useInternetIdentity } from "../hooks/useInternetIdentity";

interface LoginPageProps {
  onLoginSuccess: () => void;
}

export function LoginPage({ onLoginSuccess }: LoginPageProps) {
  const { login, isLoggingIn, isLoginSuccess, loginStatus } =
    useInternetIdentity();

  if (isLoginSuccess) {
    setTimeout(onLoginSuccess, 500);
  }

  return (
    <div className="flex flex-col items-center justify-center min-h-[60vh] text-center space-y-6">
      <motion.div
        initial={{ opacity: 0, y: -16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
        className="space-y-2"
      >
        <div
          className="w-20 h-20 rounded-full flex items-center justify-center mx-auto mb-4"
          style={{
            background: "oklch(0.723 0.193 142.5 / 0.12)",
            border: "1.5px solid oklch(0.723 0.193 142.5 / 0.4)",
          }}
        >
          <ShieldCheck
            size={36}
            style={{ color: "oklch(0.723 0.193 142.5)" }}
          />
        </div>
        <h1 className="text-2xl font-bold text-foreground">Admin Login</h1>
        <p className="text-sm text-muted-foreground max-w-xs">
          Sign in with Internet Identity to access the admin panel and manage
          tables.
        </p>
      </motion.div>

      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.4, delay: 0.1 }}
        className="rounded-2xl p-8 border space-y-5 w-full max-w-sm"
        style={{
          background: "oklch(0.155 0.016 220)",
          borderColor: "oklch(0.22 0.018 218)",
        }}
      >
        <PoolTableSVG width={200} height={125} className="mx-auto" />

        <div className="space-y-3">
          <Button
            className="w-full font-semibold gap-2"
            onClick={login}
            disabled={isLoggingIn}
            data-ocid="login.submit_button"
            style={{
              background: "oklch(0.725 0.185 145)",
              color: "oklch(0.09 0.01 230)",
            }}
          >
            {isLoggingIn ? (
              <Loader2 size={16} className="animate-spin" />
            ) : (
              <LogIn size={16} />
            )}
            {isLoggingIn ? "Connecting..." : "Sign In with Internet Identity"}
          </Button>

          {loginStatus === "loginError" && (
            <p
              className="text-xs text-destructive text-center"
              data-ocid="login.error_state"
            >
              Login failed. Please try again.
            </p>
          )}
        </div>
      </motion.div>

      <motion.p
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.4, delay: 0.2 }}
        className="text-xs text-muted-foreground max-w-xs"
      >
        Internet Identity provides secure, passwordless authentication on the
        Internet Computer.
      </motion.p>
    </div>
  );
}
