import { useState, useEffect } from "react";
import { Sun, Moon, Monitor } from "lucide-react";
import { Button } from "../shared/Button";

interface SettingsPanelProps {
  onClose: () => void;
  onSave: (settings: { theme: string; autoLockMinutes: number; clipboardClearSeconds: number }) => Promise<void>;
}

export function SettingsPanel({ onClose, onSave }: SettingsPanelProps) {
  const [theme, setTheme] = useState("system");
  const [autoLockMinutes, setAutoLockMinutes] = useState(5);
  const [clipboardClearSeconds, setClipboardClearSeconds] = useState(30);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const root = document.documentElement;
    if (theme === "dark" || (theme === "system" && window.matchMedia("(prefers-color-scheme: dark)").matches)) {
      root.classList.add("dark");
    } else {
      root.classList.remove("dark");
    }
  }, [theme]);

  const handleSave = async () => {
    setLoading(true);
    try {
      await onSave({ theme, autoLockMinutes, clipboardClearSeconds });
      onClose();
    } catch {}
    setLoading(false);
  };

  return (
    <div className="space-y-5">
      <div className="space-y-2">
        <label className="label">Theme</label>
        <div className="flex gap-2">
          {[
            { value: "light", icon: Sun, label: "Light" },
            { value: "dark", icon: Moon, label: "Dark" },
            { value: "system", icon: Monitor, label: "System" },
          ].map(({ value, icon: Icon, label }) => (
            <button
              key={value}
              onClick={() => setTheme(value)}
              className={`flex flex-1 items-center justify-center gap-2 rounded-lg border p-3 text-sm font-medium transition-colors ${
                theme === value
                  ? "border-vault-500 bg-vault-50 text-vault-700 dark:bg-vault-950 dark:text-vault-300"
                  : "border-gray-200 hover:bg-gray-50 dark:border-gray-700 dark:hover:bg-gray-800"
              }`}
            >
              <Icon size={18} />
              {label}
            </button>
          ))}
        </div>
      </div>

      <div className="space-y-1">
        <label className="label">Auto-lock after</label>
        <select
          value={autoLockMinutes}
          onChange={(e) => setAutoLockMinutes(Number(e.target.value))}
          className="input"
        >
          <option value={1}>1 minute</option>
          <option value={5}>5 minutes</option>
          <option value={15}>15 minutes</option>
          <option value={30}>30 minutes</option>
          <option value={0}>Never</option>
        </select>
      </div>

      <div className="space-y-1">
        <label className="label">Clear clipboard after</label>
        <select
          value={clipboardClearSeconds}
          onChange={(e) => setClipboardClearSeconds(Number(e.target.value))}
          className="input"
        >
          <option value={15}>15 seconds</option>
          <option value={30}>30 seconds</option>
          <option value={60}>60 seconds</option>
          <option value={0}>Never</option>
        </select>
      </div>

      <div className="flex justify-end gap-2 pt-2">
        <Button variant="secondary" onClick={onClose}>
          Cancel
        </Button>
        <Button onClick={handleSave} disabled={loading}>
          {loading ? "Saving..." : "Save"}
        </Button>
      </div>
    </div>
  );
}
