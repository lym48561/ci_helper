import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { ThemeProvider } from "./context/ThemeContext";
import MainLayout from "./components/layout/MainLayout";
import WorkingHour from "./pages/WorkingHour";
import ModelAnalysis from "./pages/ModelAnalysis";

function App() {
  return (
    <ThemeProvider>
      <BrowserRouter>
        <MainLayout>
          <Routes>
            <Route path="/" element={<Navigate to="/working-hour" replace />} />
            <Route path="/working-hour" element={<WorkingHour />} />
            <Route path="/model-analysis" element={<ModelAnalysis />} />
            <Route path="*" element={<Navigate to="/working-hour" replace />} />
          </Routes>
        </MainLayout>
      </BrowserRouter>
    </ThemeProvider>
  );
}

export default App;
