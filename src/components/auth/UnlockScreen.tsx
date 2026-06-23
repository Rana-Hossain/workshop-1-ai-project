import { useState, useRef } from "react";
import { Lock, Eye, EyeOff } from "lucide-react";
import { Button } from "../shared/Button";
import { Input } from "../shared/Input";

interface UnlockScreenProps {
  onUnlock: (password: string) => Promise<void>;
}

export function UnlockScreen({ onUnlock }: UnlockScreenProps) {
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [attempts, setAttempts] = useState(0);
  const [cooldown, setCooldown] = useState(0);
  const cooldownRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    if (!password) {
      setError("Password is required");
      return;
    }

    if (cooldown > 0) return;

    setLoading(true);
    try {
      await onUnlock(password);
    } catch (err) {
      const newAttempts = attempts + 1;
      setAttempts(newAttempts);
      if (newAttempts >= 3) {
        const delay = Math.min(1000 * (newAttempts - 2), 5000);
        setCooldown(Math.ceil(delay / 1000));
        cooldownRef.current = setInterval(() => {
          setCooldown((prev) => {
            if (prev <= 1) {
              if (cooldownRef.current) clearInterval(cooldownRef.current);
              return 0;
            }
            return prev - 1;
          });
        }, 1000);
      }
      setError("Wrong password. Please try again.");
      setPassword("");
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center p-4">
      <div className="w-full max-w-sm space-y-6">
        <div className="text-center space-y-2">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-vault-100 dark:bg-vault-900">
            <Lock className="text-vault-600 dark:text-vault-300" size={24} />
          </div>
          <h1 className="text-2xl font-bold">Unlock Vault</h1>
          <p className="text-sm text-gray-500 dark:text-gray-400">
            Enter your master password to continue
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="relative">
            <Input
              label="Master Password"
              type={showPassword ? "text" : "password"}
              value={password}
              onChange={(e) => {
                setPassword(e.target.value);
                if (error) setError("");
              }}
              placeholder="Enter your master password"
              autoFocus
              error={error || undefined}
            />
            <button
              type="button"
              onClick={() => setShowPassword(!showPassword)}
              className="absolute right-3 top-[38px] text-gray-400 hover:text-gray-600"
            >
              {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
            </button>
          </div>

          <Button type="submit" className="w-full" disabled={loading || !password || cooldown > 0}>
            {loading ? "Unlocking..." : cooldown > 0 ? `Wait ${cooldown}s...` : "Unlock"}
          </Button>

          {attempts >= 3 && (
            <p className="text-xs text-center text-gray-400">
              {cooldown > 0
                ? `Too many attempts. Try again in ${cooldown}s.`
                : "Multiple failed attempts. Try again."}
            </p>
          )}
        </form>
      </div>
    </div>
  );
}
