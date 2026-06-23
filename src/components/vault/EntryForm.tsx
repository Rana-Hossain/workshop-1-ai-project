import { useState, useEffect } from "react";
import { Input } from "../shared/Input";
import { Button } from "../shared/Button";
import { PasswordStrength } from "../shared/PasswordStrength";
import type { Entry, EntryInput } from "../../types";

interface EntryFormProps {
  entry?: Entry | null;
  onSave: (input: EntryInput) => Promise<void>;
  onCancel: () => void;
  onGeneratePassword: () => Promise<string>;
}

export function EntryForm({ entry, onSave, onCancel, onGeneratePassword }: EntryFormProps) {
  const [title, setTitle] = useState(entry?.title || "");
  const [username, setUsername] = useState(entry?.username || "");
  const [password, setPassword] = useState(entry?.password || "");
  const [url, setUrl] = useState(entry?.url || "");
  const [notes, setNotes] = useState(entry?.notes || "");
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    if (entry) {
      setTitle(entry.title);
      setUsername(entry.username);
      setPassword(entry.password);
      setUrl(entry.url || "");
      setNotes(entry.notes || "");
    }
  }, [entry]);

  const validate = (): boolean => {
    const newErrors: Record<string, string> = {};
    if (!title.trim()) newErrors.title = "Title is required";
    if (!username.trim()) newErrors.username = "Username is required";
    if (!password) newErrors.password = "Password is required";
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;

    setLoading(true);
    try {
      await onSave({
        title: title.trim(),
        username: username.trim(),
        password,
        url: url.trim() || undefined,
        notes: notes.trim() || undefined,
      });
    } catch {
      setLoading(false);
    }
  };

  const handleGenerate = async () => {
    try {
      const pwd = await onGeneratePassword();
      setPassword(pwd);
    } catch {}
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <Input
        label="Title"
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        placeholder="e.g. GitHub"
        error={errors.title}
        autoFocus
      />

      <Input
        label="Username"
        value={username}
        onChange={(e) => setUsername(e.target.value)}
        placeholder="user@example.com"
        error={errors.username}
      />

      <div className="space-y-1">
        <div className="flex items-end gap-2">
          <div className="flex-1">
            <Input
              label="Password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter or generate a password"
              error={errors.password}
            />
          </div>
          <Button
            type="button"
            variant="secondary"
            size="sm"
            onClick={handleGenerate}
            className="mb-[1px]"
          >
            Generate
          </Button>
        </div>
        {password && <PasswordStrength password={password} />}
      </div>

      <Input
        label="URL (optional)"
        value={url}
        onChange={(e) => setUrl(e.target.value)}
        placeholder="https://github.com"
      />

      <div className="space-y-1">
        <label className="label">Notes (optional)</label>
        <textarea
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          placeholder="Any additional notes..."
          rows={3}
          className="input resize-none"
        />
      </div>

      <div className="flex justify-end gap-2 pt-2">
        <Button type="button" variant="secondary" onClick={onCancel}>
          Cancel
        </Button>
        <Button type="submit" disabled={loading}>
          {loading ? "Saving..." : entry ? "Update" : "Save"}
        </Button>
      </div>
    </form>
  );
}
