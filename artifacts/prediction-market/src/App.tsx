import { useEffect } from "react";
import { Switch, Route, Router as WouterRouter } from "wouter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { ThemeProvider } from "@/contexts/ThemeContext";
import Layout from "@/components/Layout";
import NotFound from "@/pages/not-found";
import HomePage from "@/pages/home";
import MarketDetailPage from "@/pages/market-detail";
import CreatePage from "@/pages/create";
import PortfolioPage from "@/pages/portfolio";
import ResolvePage from "@/pages/resolve";
import AdminPage from "@/pages/admin";
import LeaderboardPage from "@/pages/leaderboard";
import RewardsPage from "@/pages/rewards";
import DocsPage from "@/pages/docs";
import ApiDocsPage from "@/pages/api-docs";
import TermsPage from "@/pages/terms";
import HelpPage from "@/pages/help";
import RoadmapPage from "@/pages/roadmap";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      refetchOnWindowFocus: false,
    },
  },
});

function ReferralCapture() {
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const ref = params.get("ref");
    if (ref && ref.length > 10) {
      localStorage.setItem("cashmarket_ref", ref);
    }
  }, []);
  return null;
}

function Router() {
  return (
    <Layout>
      <Switch>
        <Route path="/" component={HomePage} />
        <Route path="/markets/:id" component={MarketDetailPage} />
        <Route path="/create" component={CreatePage} />
        <Route path="/portfolio" component={PortfolioPage} />
        <Route path="/resolve/:id" component={ResolvePage} />
        <Route path="/admin" component={AdminPage} />
        <Route path="/leaderboard" component={LeaderboardPage} />
        <Route path="/rewards" component={RewardsPage} />
        <Route path="/docs" component={DocsPage} />
        <Route path="/api-docs" component={ApiDocsPage} />
        <Route path="/terms" component={TermsPage} />
        <Route path="/help" component={HelpPage} />
        <Route path="/roadmap" component={RoadmapPage} />
        <Route component={NotFound} />
      </Switch>
    </Layout>
  );
}

function App() {
  return (
    <ThemeProvider>
      <QueryClientProvider client={queryClient}>
        <TooltipProvider>
          <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, "")}>
            <ReferralCapture />
            <Router />
          </WouterRouter>
          <Toaster />
        </TooltipProvider>
      </QueryClientProvider>
    </ThemeProvider>
  );
}

export default App;
