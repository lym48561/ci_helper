import { NavLink } from "react-router-dom";
import { Clock3, ChartNoAxesCombined } from "lucide-react";
import Header from "./Header";

export default function MainLayout({ children }) {
  return (
    <div className="app-container min-h-screen">
      <Header />

      <div className="mx-auto max-w-screen-2xl px-4 py-6 md:px-8">
        <nav
          aria-label="Primary navigation"
          className="mb-6 flex flex-wrap gap-2 border-b border-[var(--border-color)] pb-3"
        >
          <NavLink
            to="/working-hour"
            className={({ isActive }) =>
              `nav-link w-fit ${isActive ? "nav-link-active" : ""}`
            }
          >
            <Clock3 size={18} />
            <span>Working Hour</span>
          </NavLink>

          <NavLink
            to="/model-analysis"
            className={({ isActive }) =>
              `nav-link w-fit ${isActive ? "nav-link-active" : ""}`
            }
          >
            <ChartNoAxesCombined size={18} />
            <span>Model Analysis</span>
          </NavLink>
        </nav>

        <main className="min-w-0">{children}</main>
      </div>
    </div>
  );
}
