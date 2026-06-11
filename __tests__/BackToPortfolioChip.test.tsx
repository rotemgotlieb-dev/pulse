import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import {
  BackToPortfolioChip,
  isFromPortfolio,
} from "@/components/home/BackToPortfolioChip";

describe("isFromPortfolio", () => {
  it("is true only when from=portfolio", () => {
    expect(isFromPortfolio(new URLSearchParams("from=portfolio"))).toBe(true);
    expect(isFromPortfolio(new URLSearchParams("from=elsewhere"))).toBe(false);
    expect(isFromPortfolio(new URLSearchParams(""))).toBe(false);
  });

  it("tolerates a null param bag", () => {
    expect(isFromPortfolio(null)).toBe(false);
  });
});

describe("BackToPortfolioChip", () => {
  it("renders nothing when not arriving from the portfolio", () => {
    const { container } = render(<BackToPortfolioChip show={false} />);
    expect(container).toBeEmptyDOMElement();
  });

  it("renders a labeled link to the portfolio when shown", () => {
    render(<BackToPortfolioChip show />);
    const link = screen.getByRole("link", { name: /back to portfolio/i });
    expect(link).toBeInTheDocument();
    expect(link).toHaveAttribute("href", "https://rotemgotlieb.com");
  });

  it("honors an explicit portfolio href override", () => {
    render(<BackToPortfolioChip show href="https://example.com/work" />);
    expect(
      screen.getByRole("link", { name: /back to portfolio/i }),
    ).toHaveAttribute("href", "https://example.com/work");
  });
});
