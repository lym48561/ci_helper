import { Sun, Moon } from "lucide-react";
import { useTheme } from "../../context/ThemeContext";

export default function Header() {
  const { resolvedTheme, toggleTheme } = useTheme();

  return (
    <header className="app-header sticky top-0 z-50">
      <div className="flex h-16 items-center justify-between px-5 md:px-8">
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-violet-500 text-sm font-bold text-white">
            CI
          </div>

          <div>
            <h1 className="font-bold text-base">CI Helper</h1>
            <p className="text-xs text-muted">Manufacturing Tools</p>
          </div>
        </div>

        <button
          onClick={toggleTheme}
          className="flex h-10 w-10 items-center justify-center rounded-full border border-[var(--border-color)] bg-[var(--surface)] transition hover:bg-[var(--surface-secondary)]"
          aria-label="Toggle theme"
          title="Toggle dark/light theme"
        >
          {resolvedTheme === "dark" ? <Sun size={19} /> : <Moon size={19} />}
        </button>
      </div>
    </header>
  );
}
