import { useState } from "react";
import { Lock, Eye, EyeOff } from "lucide-react";
import { Button } from "../shared/Button";
import { Input } from "../shared/Input";
import { PasswordStrength } from "../shared/PasswordStrength";

interface SetupScreenProps {
  onCreate: (password: string) => Promise<void>;
}

export function SetupScreen({ onCreate }: SetupScreenProps) {
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    if (password.length < 8) {
      setError("Password must be at least 8 characters");
      return;
    }
    if (password !== confirmPassword) {
      setError("Passwords do not match");
      return;
    }

    setLoading(true);
    try {
      await onCreate(password);
    } catch (err) {
      setError(typeof err === "string" ? err : "Failed to create vault");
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
          <h1 className="text-2xl font-bold">Create Your Vault</h1>
          <p className="text-sm text-gray-500 dark:text-gray-400">
            Choose a strong master password to encrypt your vault
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="relative">
            <Input
              label="Master Password"
              type={showPassword ? "text" : "password"}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter a strong password"
              autoFocus
              error={error && !error.includes("match") ? error : undefined}
            />
            <button
              type="button"
              onClick={() => setShowPassword(!showPassword)}
              className="absolute right-3 top-[38px] text-gray-400 hover:text-gray-600"
            >
              {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
            </button>
          </div>

          {password && <PasswordStrength password={password} />}

          <Input
            label="Confirm Password"
            type={showPassword ? "text" : "password"}
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            placeholder="Re-enter your password"
            error={
              error.includes("match")
                ? error
                : confirmPassword && password !== confirmPassword
                ? "Passwords do not match"
                : undefined
            }
          />

          {error && error.includes("match") && (
            <p className="text-xs text-red-500">{error}</p>
          )}

          <Button
            type="submit"
            className="w-full"
            disabled={loading || !password || !confirmPassword}
          >
            {loading ? "Creating..." : "Create Vault"}
          </Button>
        </form>
      </div>
    </div>
  );
}
