import { useState } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { AuthProvider, useAuth } from "./context/AuthContext";
import { CurrencyProvider } from "./context/CurrencyContext";
import { Login } from "./pages/Login";
import { Dashboard } from "./pages/Dashboard";
import { Insights } from "./pages/Insights";
import type { TabId } from "./components/layout/TabNavigation";
import "./index.css";

const queryClient = new QueryClient();

function AppContent() {
  const { user, loading } = useAuth();
  const [activeTab, setActiveTab] = useState<TabId>("dashboard");

  // Lift date state to preserve across tab switches
  const [selectedMonth, setSelectedMonth] = useState(
    new Date().toLocaleString("default", { month: "long" }),
  );
  const [selectedYear, setSelectedYear] = useState(new Date().getFullYear());

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-xl text-text-secondary">Loading...</div>
      </div>
    );
  }

  if (!user) {
    return <Login />;
  }

  return activeTab === "dashboard" ? (
    <Dashboard
      activeTab={activeTab}
      onTabChange={setActiveTab}
      selectedMonth={selectedMonth}
      selectedYear={selectedYear}
      onMonthChange={setSelectedMonth}
      onYearChange={setSelectedYear}
    />
  ) : (
    <Insights
      activeTab={activeTab}
      onTabChange={setActiveTab}
      selectedMonth={selectedMonth}
      selectedYear={selectedYear}
      onMonthChange={setSelectedMonth}
      onYearChange={setSelectedYear}
    />
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <CurrencyProvider>
          <AppContent />
        </CurrencyProvider>
      </AuthProvider>
    </QueryClientProvider>
  );
}

export default App;
