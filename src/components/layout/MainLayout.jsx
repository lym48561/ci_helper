import { NavLink } from "react-router-dom";
import { Clock3, ChartNoAxesCombined } from "lucide-react";
import Header from "./Header";

export default function MainLayout({ children }) {
  return (
    <div className="app-container min-h-screen">
      <Header />

      <div className="mx-auto max-w-7xl px-4 py-6 md:px-8">
        <div className="grid grid-cols-1 gap-6 md:grid-cols-[220px_minmax(0,1fr)]">
          <aside className="app-sidebar h-fit rounded-xl p-3">
            <p className="mb-3 px-3 pt-2 text-xs font-semibold uppercase tracking-wider text-muted">
              Tools
            </p>

            {/* Working Hour */}
            <NavLink
              to="/working-hour"
              className={({ isActive }) =>
                `nav-link ${isActive ? "nav-link-active" : ""}`
              }
            >
              <Clock3 size={18} />
              <span>Working Hour</span>
            </NavLink>

            {/* Model Analysis */}
            <NavLink
              to="/model-analysis"
              className={({ isActive }) =>
                `nav-link ${isActive ? "nav-link-active" : ""}`
              }
            >
              <ChartNoAxesCombined size={18} />
              <span>Model Analysis</span>
            </NavLink>
          </aside>

          <main className="min-w-0">{children}</main>
        </div>
      </div>
    </div>
  );
}
