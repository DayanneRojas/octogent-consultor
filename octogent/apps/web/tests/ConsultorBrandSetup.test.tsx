import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { ConsultorBrandSetup } from "../src/components/consultor/ConsultorBrandSetup";

describe("ConsultorBrandSetup", () => {
  afterEach(() => {
    cleanup();
  });

  it("disables the submit button while the brand name is empty", () => {
    render(<ConsultorBrandSetup onSubmit={vi.fn()} />);

    const cta = screen.getByRole("button", { name: "Empezar" });
    expect(cta).toBeDisabled();
  });

  it("calls onSubmit with the trimmed brand name and ignores empty submissions", async () => {
    const onSubmit = vi.fn().mockResolvedValue({ ok: true });
    render(<ConsultorBrandSetup onSubmit={onSubmit} />);

    const input = screen.getByLabelText("Nombre de tu consultoría");
    fireEvent.change(input, { target: { value: "  Acme Consulting  " } });

    const cta = screen.getByRole("button", { name: "Empezar" });
    expect(cta).not.toBeDisabled();
    fireEvent.click(cta);

    await waitFor(() => {
      expect(onSubmit).toHaveBeenCalledTimes(1);
    });
    expect(onSubmit).toHaveBeenCalledWith("Acme Consulting");
  });

  it("shows an error message when the submit promise resolves to a falsy value", async () => {
    const onSubmit = vi.fn().mockResolvedValue(null);
    render(<ConsultorBrandSetup onSubmit={onSubmit} />);

    fireEvent.change(screen.getByLabelText("Nombre de tu consultoría"), {
      target: { value: "Acme" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Empezar" }));

    await waitFor(() => {
      expect(screen.getByRole("alert")).toHaveTextContent(
        "No pudimos guardar el nombre. Intentá de nuevo.",
      );
    });
  });
});
