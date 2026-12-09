
import { ReactNode } from "react";
import { TooltipProvider } from "@/components/ui/tooltip";
import Header from "./Header";
import Footer from "./Footer";

interface LayoutProps {
  children: ReactNode;
  isLoggedIn?: boolean;
}

const Layout = ({ children, isLoggedIn = Boolean(localStorage.getItem("token") && localStorage.getItem("user")) }: LayoutProps) => {
  return (
    <TooltipProvider>
      <div className="flex min-h-screen flex-col bg-background">
        <a href="#main-content" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-3 focus:z-50 focus:rounded-full focus:bg-white focus:px-4 focus:py-2">Skip to content</a>
        <Header isLoggedIn={isLoggedIn} />
        <main id="main-content" className="min-w-0 flex-grow">
          {children}
        </main>
        <Footer />
      </div>
    </TooltipProvider>
  );
};

export default Layout;
