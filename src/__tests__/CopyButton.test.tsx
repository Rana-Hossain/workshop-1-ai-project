import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import { CopyButton } from "../components/shared/CopyButton";

describe("CopyButton", () => {
  it("renders and calls onCopy when clicked", async () => {
    const onCopy = vi.fn().mockResolvedValue(undefined);
    render(<CopyButton text="test" onCopy={onCopy} />);
    const btn = screen.getByTitle("Copy to clipboard");
    btn.click();
    expect(onCopy).toHaveBeenCalledWith("test");
  });
});
