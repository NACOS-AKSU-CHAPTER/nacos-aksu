import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { Link, NavLink, useLocation } from "react-router-dom";
import { ArrowRight, ChevronDown, FileText, LayoutDashboard, LogIn, Menu, Users, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { useAuth } from "@/hooks/useAuth";

interface NavChild {
  to: string;
  label: string;
  desc: string;
  icon: typeof Users;
}

interface NavItem {
  to: string;
  label: string;
  children?: NavChild[];
}

const navItems: NavItem[] = [
  { to: "/", label: "Home" },
  { to: "/about", label: "About" },
  {
    to: "/executives",
    label: "Executives",
    children: [
      {
        to: "/executives",
        label: "Executive Board",
        desc: "Meet the current leadership team",
        icon: Users,
      },
      {
        to: "/executives/manifestos",
        label: "Executive Manifestos",
        desc: "Vision, pledges & action plans",
        icon: FileText,
      },
    ],
  },
  { to: "/studies", label: "Studies" },
  { to: "/events", label: "Events & News" },
  { to: "/gallery", label: "Gallery" },
  { to: "/contact", label: "Contact" },
];

export const Navbar = () => {
  const [open, setOpen] = useState(false);
  const [execMenuOpen, setExecMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [indicator, setIndicator] = useState<{ left: number; width: number; visible: boolean }>({
    left: 0,
    width: 0,
    visible: false,
  });

  const navRef = useRef<HTMLElement | null>(null);
  const linkRefs = useRef<Record<string, HTMLElement | null>>({});
  const execCloseTimer = useRef<number | null>(null);
  const location = useLocation();
  const { user } = useAuth();

  const updateIndicator = useCallback(() => {
    const activeItem = navItems.find((item) =>
      item.to === "/"
        ? location.pathname === "/"
        : location.pathname.startsWith(item.to)
    );
    const activeEl = activeItem ? linkRefs.current[activeItem.to] : null;
    if (!activeEl) {
      setIndicator((prev) => (prev.visible ? { ...prev, visible: false } : prev));
      return;
    }

    setIndicator({
      left: activeEl.offsetLeft,
      width: activeEl.offsetWidth,
      visible: true,
    });
  }, [location.pathname]);

  useLayoutEffect(() => {
    updateIndicator();
  }, [updateIndicator]);

  useEffect(() => {
    window.addEventListener("resize", updateIndicator);
    return () => window.removeEventListener("resize", updateIndicator);
  }, [updateIndicator]);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    setOpen(false);
    setExecMenuOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        setExecMenuOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const openExecDropdown = () => {
    if (execCloseTimer.current) window.clearTimeout(execCloseTimer.current);
    setExecMenuOpen(true);
  };

  const scheduleCloseExecDropdown = () => {
    if (execCloseTimer.current) window.clearTimeout(execCloseTimer.current);
    execCloseTimer.current = window.setTimeout(() => setExecMenuOpen(false), 140);
  };

  return (
    <header
      className={cn(
        "sticky top-0 z-50 w-full border-b backdrop-blur-lg transition-all duration-300",
        scrolled
          ? "bg-background/95 border-border shadow-sm"
          : "bg-background/80 border-border/50"
      )}
    >
      <div className="container mx-auto container-px flex h-16 items-center justify-between gap-4">
        <Link to="/" className="flex items-center gap-2.5 group shrink-0">
          <img
            src="/logo.png"
            alt="NACOS AKSU Logo"
            className="h-9 w-9 object-contain transition-transform duration-300 group-hover:scale-105"
          />
          <div className="leading-tight">
            <div className="font-display font-bold text-base tracking-tight text-foreground">
              NACOS
            </div>
            <div className="text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
              AKSU Chapter
            </div>
          </div>
        </Link>

        <nav
          ref={navRef}
          aria-label="Main navigation"
          className="relative hidden lg:flex items-center gap-1 rounded-full bg-secondary/70 p-1 border border-border/60"
        >
          <span
            aria-hidden
            className={cn(
              "pointer-events-none absolute top-1 bottom-1 left-0 rounded-full bg-background shadow-sm transition-all duration-300 ease-out",
              indicator.visible ? "opacity-100" : "opacity-0"
            )}
            style={{
              transform: `translateX(${indicator.left}px)`,
              width: `${indicator.width}px`,
            }}
          />
          {navItems.map((item) => {
            if (item.children) {
              const isExecActive = location.pathname.startsWith(item.to);
              return (
                <div
                  key={item.to}
                  ref={(el) => {
                    linkRefs.current[item.to] = el;
                  }}
                  className="relative z-10"
                  onMouseEnter={openExecDropdown}
                  onMouseLeave={scheduleCloseExecDropdown}
                >
                  <button
                    type="button"
                    aria-expanded={execMenuOpen}
                    aria-haspopup="menu"
                    onClick={() => setExecMenuOpen((prev) => !prev)}
                    className={cn(
                      "inline-flex items-center gap-1 px-3.5 py-1.5 text-sm font-medium rounded-full transition-colors duration-200",
                      isExecActive
                        ? "text-primary font-semibold"
                        : "text-muted-foreground hover:text-foreground"
                    )}
                  >
                    {item.label}
                    <ChevronDown
                      className={cn(
                        "h-3.5 w-3.5 transition-transform duration-200",
                        execMenuOpen && "rotate-180"
                      )}
                    />
                  </button>

                  {execMenuOpen && (
                    <div
                      role="menu"
                      className="absolute left-0 top-full mt-2.5 w-64 rounded-2xl border border-border bg-background/95 backdrop-blur-lg p-2 shadow-xl animate-page-enter"
                    >
                      {item.children.map((sub) => {
                        const subActive = location.pathname === sub.to;
                        return (
                          <Link
                            key={sub.to}
                            to={sub.to}
                            role="menuitem"
                            onClick={() => setExecMenuOpen(false)}
                            className={cn(
                              "flex items-start gap-3 rounded-xl px-3 py-2.5 transition-colors",
                              subActive
                                ? "bg-accent-soft text-primary"
                                : "hover:bg-secondary/80 text-foreground"
                            )}
                          >
                            <div
                              className={cn(
                                "h-8 w-8 rounded-lg flex items-center justify-center shrink-0 mt-0.5",
                                subActive
                                  ? "bg-primary text-primary-foreground"
                                  : "bg-secondary text-accent"
                              )}
                            >
                              <sub.icon className="h-4 w-4" />
                            </div>
                            <div className="min-w-0">
                              <div className="text-sm font-semibold leading-tight">{sub.label}</div>
                              <div className="text-[11px] text-muted-foreground mt-0.5 leading-snug">
                                {sub.desc}
                              </div>
                            </div>
                          </Link>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            }

            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === "/"}
                ref={(el) => {
                  linkRefs.current[item.to] = el;
                }}
                className={({ isActive }) =>
                  cn(
                    "relative z-10 px-3.5 py-1.5 text-sm font-medium rounded-full transition-colors duration-200",
                    isActive
                      ? "text-primary font-semibold"
                      : "text-muted-foreground hover:text-foreground"
                  )
                }
              >
                {item.label}
              </NavLink>
            );
          })}
        </nav>

        <div className="hidden lg:flex items-center gap-2 shrink-0">
          {user ? (
            <Button asChild variant="outline" size="sm" className="rounded-full">
              <Link to="/dashboard">
                <LayoutDashboard className="h-4 w-4 mr-1.5" />
                Dashboard
              </Link>
            </Button>
          ) : (
            <Button asChild variant="ghost" size="sm" className="rounded-full">
              <Link to="/auth">
                <LogIn className="h-4 w-4 mr-1.5" />
                Sign in
              </Link>
            </Button>
          )}
          <Button asChild variant="hero" size="sm" className="rounded-full px-4">
            <Link to="/contact">
              Join NACOS
              <ArrowRight className="h-3.5 w-3.5 ml-1" />
            </Link>
          </Button>
        </div>

        <button
          type="button"
          className="lg:hidden inline-flex items-center justify-center h-10 w-10 rounded-lg border border-border/60 bg-secondary/50 hover:bg-secondary transition-colors"
          onClick={() => setOpen((prev) => !prev)}
          aria-label="Toggle menu"
          aria-expanded={open}
        >
          <span className="transition-transform duration-200">
            {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </span>
        </button>
      </div>

      <div
        className={cn(
          "lg:hidden grid transition-all duration-300 ease-out",
          open ? "grid-rows-[1fr] opacity-100 border-t border-border" : "grid-rows-[0fr] opacity-0 pointer-events-none"
        )}
      >
        <div className="overflow-hidden bg-background/95 backdrop-blur-lg">
          <nav
            aria-label="Mobile navigation"
            className="container mx-auto container-px py-4 flex flex-col gap-1"
          >
            {navItems.map((item) => {
              if (item.children) {
                return (
                  <div key={item.to} className="space-y-1">
                    <div className="px-3.5 pt-2 pb-1 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                      {item.label}
                    </div>
                    <div className="pl-3 space-y-1">
                      {item.children.map((sub) => (
                        <NavLink
                          key={sub.to}
                          to={sub.to}
                          end
                          onClick={() => setOpen(false)}
                          className={({ isActive }) =>
                            cn(
                              "flex items-center gap-2.5 px-3.5 py-2 text-sm font-medium rounded-lg transition-colors duration-200",
                              isActive
                                ? "text-primary bg-accent-soft font-semibold"
                                : "text-muted-foreground hover:text-foreground hover:bg-secondary"
                            )
                          }
                        >
                          <sub.icon className="h-4 w-4 shrink-0" />
                          <span>{sub.label}</span>
                        </NavLink>
                      ))}
                    </div>
                  </div>
                );
              }

              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.to === "/"}
                  onClick={() => setOpen(false)}
                  className={({ isActive }) =>
                    cn(
                      "px-3.5 py-2.5 text-sm font-medium rounded-lg transition-colors duration-200",
                      isActive
                        ? "text-primary bg-accent-soft font-semibold"
                        : "text-muted-foreground hover:text-foreground hover:bg-secondary"
                    )
                  }
                >
                  {item.label}
                </NavLink>
              );
            })}

            <div className="my-2 border-t border-border/60" />

            <div className="grid grid-cols-2 gap-2 pt-1">
              {user ? (
                <Button asChild variant="outline" size="sm" className="rounded-lg">
                  <Link to="/dashboard" onClick={() => setOpen(false)}>
                    <LayoutDashboard className="h-4 w-4 mr-1.5" />
                    Dashboard
                  </Link>
                </Button>
              ) : (
                <Button asChild variant="outline" size="sm" className="rounded-lg">
                  <Link to="/auth" onClick={() => setOpen(false)}>
                    <LogIn className="h-4 w-4 mr-1.5" />
                    Sign in
                  </Link>
                </Button>
              )}
              <Button asChild variant="hero" size="sm" className="rounded-lg">
                <Link to="/contact" onClick={() => setOpen(false)}>
                  Join NACOS
                  <ArrowRight className="h-3.5 w-3.5 ml-1" />
                </Link>
              </Button>
            </div>
          </nav>
        </div>
      </div>
    </header>
  );
};
