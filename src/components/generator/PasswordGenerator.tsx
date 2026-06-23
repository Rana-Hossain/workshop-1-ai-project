import { useState } from "react";
import { RefreshCw, Copy } from "lucide-react";
import { Button } from "../shared/Button";
import { CopyButton } from "../shared/CopyButton";

interface PasswordGeneratorProps {
  onGenerate: (options?: { passphrase?: boolean }) => Promise<string>;
  onCopy: (text: string) => Promise<void>;
  onClose: () => void;
}

type Mode = "character" | "passphrase";

export function PasswordGenerator({ onGenerate, onCopy, onClose }: PasswordGeneratorProps) {
  const [mode, setMode] = useState<Mode>("character");
  const [length, setLength] = useState(20);
  const [useUppercase, setUseUppercase] = useState(true);
  const [useLowercase, setUseLowercase] = useState(true);
  const [useNumbers, setUseNumbers] = useState(true);
  const [useSymbols, setUseSymbols] = useState(true);
  const [wordCount, setWordCount] = useState(4);
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);

  const generate = async () => {
    setLoading(true);
    try {
      const pwd = await onGenerate({
        passphrase: mode === "passphrase",
        ...(mode === "character"
          ? { length, use_uppercase: useUppercase, use_lowercase: useLowercase, use_numbers: useNumbers, use_symbols: useSymbols }
          : { word_count: wordCount }),
      });
      setPassword(pwd);
    } catch {}
    setLoading(false);
  };

  return (
    <div className="space-y-4">
      <div className="flex gap-2">
        <Button
          variant={mode === "character" ? "primary" : "secondary"}
          size="sm"
          onClick={() => setMode("character")}
        >
          Character
        </Button>
        <Button
          variant={mode === "passphrase" ? "primary" : "secondary"}
          size="sm"
          onClick={() => setMode("passphrase")}
        >
          Passphrase
        </Button>
      </div>

      {mode === "character" ? (
        <div className="space-y-3">
          <div className="space-y-1">
            <label className="label">
              Length: {length}
            </label>
            <input
              type="range"
              min={8}
              max={64}
              value={length}
              onChange={(e) => setLength(Number(e.target.value))}
              className="w-full accent-vault-600"
            />
            <div className="flex justify-between text-xs text-gray-400">
              <span>8</span>
              <span>64</span>
            </div>
          </div>

          <div className="space-y-2">
            {[
              { label: "Uppercase (A-Z)", value: useUppercase, set: setUseUppercase },
              { label: "Lowercase (a-z)", value: useLowercase, set: setUseLowercase },
              { label: "Numbers (0-9)", value: useNumbers, set: setUseNumbers },
              { label: "Symbols (!@#$%)", value: useSymbols, set: setUseSymbols },
            ].map(({ label, value, set }) => (
              <label key={label} className="flex items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  checked={value}
                  onChange={(e) => set(e.target.checked)}
                  className="rounded border-gray-300 text-vault-600 focus:ring-vault-500"
                />
                {label}
              </label>
            ))}
          </div>
        </div>
      ) : (
        <div className="space-y-1">
          <label className="label">
            Words: {wordCount}
          </label>
          <input
            type="range"
            min={3}
            max={8}
            value={wordCount}
            onChange={(e) => setWordCount(Number(e.target.value))}
            className="w-full accent-vault-600"
          />
          <div className="flex justify-between text-xs text-gray-400">
            <span>3</span>
            <span>8</span>
          </div>
        </div>
      )}

      <Button onClick={generate} className="w-full" disabled={loading}>
        <RefreshCw size={16} className={loading ? "animate-spin" : ""} />
        Generate
      </Button>

      {password && (
        <div className="space-y-2">
          <div className="flex items-center gap-2 rounded-lg bg-gray-50 p-3 dark:bg-gray-800">
            <code className="flex-1 text-sm break-all select-all font-mono">
              {password}
            </code>
            <CopyButton text={password} onCopy={onCopy} />
          </div>
          <p className="text-xs text-gray-400 text-center">
            Click the copy icon to copy to clipboard
          </p>
        </div>
      )}
    </div>
  );
}
