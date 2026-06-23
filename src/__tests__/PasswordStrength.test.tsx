import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import { PasswordStrength } from "../components/shared/PasswordStrength";

describe("PasswordStrength", () => {
  it("renders nothing for empty password", () => {
    const { container } = render(<PasswordStrength password="" />);
    expect(container.innerHTML).toBe("");
  });

  it("shows Weak for short password", () => {
    render(<PasswordStrength password="abc" />);
    expect(screen.getByText("Weak")).toBeDefined();
  });

  it("shows Good for medium-complex password", () => {
    render(<PasswordStrength password="Abcd1234!@#$" />);
    expect(screen.getByText("Good")).toBeDefined();
  });

  it("shows Strong for very complex password", () => {
    render(<PasswordStrength password="Abcd1234!@#$%^&*" />);
    expect(screen.getByText("Strong")).toBeDefined();
  });
});
