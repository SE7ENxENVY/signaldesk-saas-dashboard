// @vitest-environment jsdom
import { describe, expect, it, vi } from "vitest";
import { render, screen, fireEvent, cleanup } from "@testing-library/react";
import { afterEach } from "vitest";
import "@testing-library/jest-dom/vitest";
import { RangeSelect, StatusBadge } from "../../src/components/ui";
afterEach(cleanup);
describe("dashboard controls", () => {
  it("exposes the date range and reports changes", () => {
    const onChange = vi.fn();
    render(<RangeSelect value={30} onChange={onChange}/>);
    const select = screen.getByLabelText("Date range");
    expect(select).toHaveValue("30");
    fireEvent.change(select, { target: { value: "7" } });
    expect(onChange).toHaveBeenCalledWith(7);
  });
  it("communicates status with text", () => {
    render(<StatusBadge status="At risk"/>);
    expect(screen.getByText("At risk")).toHaveClass("at-risk");
  });
});
