import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { LandingPage } from "../src/pages/LandingPage";

test("landing page shows the product heading", () => {
  render(
    <QueryClientProvider client={new QueryClient()}>
      <MemoryRouter>
        <LandingPage />
      </MemoryRouter>
    </QueryClientProvider>,
  );
  expect(screen.getByText("Build a Resume That Represents Your Potential.")).toBeInTheDocument();
});
