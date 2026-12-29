import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { Navigate, Route, Routes } from "react-router";
import { HistoryPage } from "@/features/history/HistoryPage";
import { PracticePage } from "@/features/practice/PracticePage";
import { PracticeProvider } from "@/features/practice/PracticeProvider";
import { ProgressPage } from "@/features/progress/ProgressPage";
import { SettingsPage } from "@/features/settings/SettingsPage";
import { StartPage } from "@/features/start/StartPage";
import { SummaryPage } from "@/features/summary/SummaryPage";
import { api } from "@/shared/api";
import { DEMO } from "@/shared/demo";
import { Layout, Logo } from "./Layout";

const STARTED = "fluye.started";

export function App() {
  const [started, setStarted] = useState(() => DEMO || localStorage.getItem(STARTED) !== null);
  const health = useQuery({
    queryKey: ["health"],
    queryFn: api.health,
    retry: false,
    refetchInterval: (query) => (query.state.data?.status === "ok" && !query.state.error ? 15_000 : 1_000),
  });
  const ready = health.data?.status === "ok";
  // Once inside, a lost connection does not take the user out of the page.
  const [entered, setEntered] = useState(false);
  if (ready && started && !entered) setEntered(true);

  if (!entered) {
    return (
      <div className="mx-auto max-w-6xl px-6 py-5">
        <Logo />
        <StartPage
          health={health.data ?? null} offline={health.isError} micTest={!started}
          onStart={() => {
            localStorage.setItem(STARTED, "1");
            setStarted(true);
          }}
        />
      </div>
    );
  }
  return (
    <PracticeProvider>
      <Routes>
        <Route element={<Layout health={health.data ?? null} offline={health.isError} />}>
          <Route index element={<PracticePage />} />
          <Route path="sesion/:id" element={<SummaryPage />} />
          <Route path="historial/:id?" element={<HistoryPage />} />
          <Route path="progreso" element={<ProgressPage />} />
          <Route path="ajustes" element={<SettingsPage health={health.data ?? null} />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Route>
      </Routes>
    </PracticeProvider>
  );
}
