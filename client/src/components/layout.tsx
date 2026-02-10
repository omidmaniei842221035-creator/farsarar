import { Link, useLocation } from "wouter";
import { LayoutDashboard, Users, History, Settings, Bot, GraduationCap, Brain, HardDrive } from "lucide-react";
import { clsx } from "clsx";

export function Layout({ children }: { children: React.ReactNode }) {
  const [location] = useLocation();

  const navItems = [
    { label: "داشبورد", href: "/", icon: LayoutDashboard },
    { label: "آموزش اپراتور", href: "/training", icon: GraduationCap },
    { label: "یادگیری AI", href: "/learning", icon: Brain },
    { label: "پشتیبان‌گیری", href: "/backup", icon: HardDrive },
  ];

  return (
    <div className="min-h-screen bg-gray-50 flex">
      {/* Sidebar */}
      <aside className="w-64 bg-white border-r border-border hidden md:flex flex-col sticky top-0 h-screen">
        <div className="p-6 flex items-center gap-3">
          <div className="w-10 h-10 bg-primary rounded-xl flex items-center justify-center text-primary-foreground shadow-lg shadow-primary/20">
            <Bot size={24} strokeWidth={2.5} />
          </div>
          <div>
            <h1 className="font-display font-bold text-xl leading-none">DebtAI</h1>
            <p className="text-xs text-muted-foreground mt-1">Intelligent Collections</p>
          </div>
        </div>

        <nav className="flex-1 px-4 py-6 space-y-1">
          {navItems.map((item) => {
            const isActive = location === item.href;
            return (
              <Link key={item.href} href={item.href} className={clsx(
                "flex items-center gap-3 px-4 py-3 rounded-lg text-sm font-medium transition-all duration-200",
                isActive 
                  ? "bg-primary/5 text-primary" 
                  : "text-muted-foreground hover:bg-gray-100 hover:text-foreground"
              )}>
                <item.icon size={18} />
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="p-4 border-t border-border">
          <div className="bg-gradient-to-br from-gray-900 to-gray-800 rounded-xl p-4 text-white shadow-xl">
            <h4 className="font-medium text-sm">System Status</h4>
            <div className="flex items-center gap-2 mt-2">
              <span className="w-2 h-2 rounded-full bg-green-400 animate-pulse" />
              <span className="text-xs text-gray-300">AI Engine Online</span>
            </div>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 min-w-0">
        <header className="bg-white border-b border-border h-16 flex items-center px-8 justify-between md:hidden">
           <div className="flex items-center gap-2">
             <Bot className="text-primary" />
             <span className="font-display font-bold">DebtAI</span>
           </div>
        </header>
        <div className="p-4 md:p-8 max-w-7xl mx-auto">
          {children}
        </div>
      </main>
    </div>
  );
}
