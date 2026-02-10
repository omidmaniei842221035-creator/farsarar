import { Switch, Route } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import Dashboard from "@/pages/dashboard";
import CallInterface from "@/pages/call-interface";
import Training from "@/pages/training";
import CustomerProfile from "@/pages/customer-profile";
import LearningDashboard from "@/pages/learning-dashboard";
import CustomerAnalytics from "@/pages/customer-analytics";
import PodcastLearning from "@/pages/podcast-learning";
import Backup from "@/pages/backup";
import NotFound from "@/pages/not-found";

function Router() {
  return (
    <Switch>
      <Route path="/" component={Dashboard} />
      <Route path="/call/:id" component={CallInterface} />
      <Route path="/training" component={Training} />
      <Route path="/customer/:id" component={CustomerProfile} />
      <Route path="/learning" component={LearningDashboard} />
      <Route path="/analytics" component={CustomerAnalytics} />
      <Route path="/podcast-learning" component={PodcastLearning} />
      <Route path="/backup" component={Backup} />
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <Toaster />
        <Router />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
