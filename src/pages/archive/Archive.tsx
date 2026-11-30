import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Search, SlidersHorizontal, FolderOpen } from "lucide-react";

const Archive = () => {
  const [query, setQuery] = useState("");
  const navigate = useNavigate();

  useEffect(() => {
    document.title = "Project Archive — NACOS AKSU";
  }, []);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = query.trim();
    if (!trimmed) {
      navigate("/archive/results");
      return;
    }
    navigate(`/archive/results?q=${encodeURIComponent(trimmed)}`);
  };

  return (
    <section className="w-full max-w-2xl mx-auto min-h-[72vh] flex justify-center items-center flex-col px-4 py-16">
      <div className="w-full space-y-6">
        <div className="flex flex-col items-center text-center space-y-4">
          <img
            src="/logo.png"
            alt="NACOS AKSU Logo"
            className="w-24 h-24 object-contain"
          />
          <div>
            <h1 className="text-2xl md:text-3xl font-bold font-display text-foreground">
              Final Year Project Archive
            </h1>
            <p className="text-sm text-muted-foreground mt-1">
              Faculty of Computing and Information Technology (AKSU)
            </p>
          </div>
        </div>

        <div className="w-full space-y-4">
          <form
            onSubmit={handleSearch}
            className="flex border border-border rounded-lg overflow-hidden bg-background shadow-sm focus-within:ring-2 focus-within:ring-primary/30 focus-within:border-primary transition"
          >
            <input
              className="flex-1 pl-4 py-3 text-sm bg-transparent outline-none text-foreground placeholder:text-muted-foreground"
              type="text"
              placeholder="Search topic, student or supervisor"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
            <button
              type="button"
              onClick={() => navigate("/archive/filter")}
              className="py-3 px-3.5 border-l border-border text-muted-foreground hover:text-primary hover:bg-secondary/50 transition"
              title="Filter projects"
              aria-label="Filter projects"
            >
              <SlidersHorizontal size={18} />
            </button>
            <button
              type="submit"
              className="py-3 px-5 text-primary-foreground bg-primary hover:bg-primary/90 transition flex items-center justify-center"
              aria-label="Search archive"
            >
              <Search size={18} />
            </button>
          </form>

          <div className="flex items-center justify-center gap-4 text-xs text-muted-foreground">
            <button
              type="button"
              onClick={() => navigate("/archive/results")}
              className="inline-flex items-center gap-1.5 text-primary hover:underline font-medium"
            >
              <FolderOpen size={14} />
              Browse all projects
            </button>
            <span>·</span>
            <span>We stand as Giants!</span>
          </div>
        </div>
      </div>
    </section>
  );
};

export default Archive;
