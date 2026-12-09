import { Link, NavLink } from "react-router-dom";
import { Menu, X, User, LogOut, Home, LayoutDashboard, CreditCard, MessageSquare, FileText, ChevronDown, Shield, TrainFront } from "lucide-react";
import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { 
  DropdownMenu, 
  DropdownMenuContent, 
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
  DropdownMenuLabel 
} from "@/components/ui/dropdown-menu";

const Header = ({ isLoggedIn = false }: { isLoggedIn?: boolean }) => {
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [userData, setUserData] = useState<any>(null);
  
  useEffect(() => {
    if (isLoggedIn) {
      const userDataStr = localStorage.getItem('user');
      if (userDataStr) {
        try {
          const userData = JSON.parse(userDataStr);
          setUserData(userData);
        } catch (error) {
          console.error('Error parsing user data:', error);
        }
      }
    }
  }, [isLoggedIn]);

  const isAdmin = userData?.isAdmin || userData?.is_admin || false;

  return (
    <header className="sticky top-0 z-40 border-b border-[#e3e8e4] bg-white/95 backdrop-blur-xl">
      <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-8">
        <div className="flex h-16 items-center justify-between gap-4">
          <div className="flex items-center">
            <Link to="/" className="inline-flex shrink-0 items-center gap-2.5 rounded-lg">
              <div className="grid h-9 w-9 place-items-center rounded-[11px] bg-[#17483b] text-white">
                <TrainFront aria-hidden="true" className="h-5 w-5" />
              </div>
              <span className="whitespace-nowrap text-base font-semibold tracking-tight text-[#162b24]">Dhaka Metro</span>
            </Link>
          </div>
          
          {/* Desktop Navigation */}
          <nav aria-label="Main navigation" className="hidden items-center gap-5 whitespace-nowrap text-sm font-medium lg:flex xl:gap-7">
            {isLoggedIn ? (
              /* Logged-in Navigation Links */
              <>
                <NavLink end to="/" className="rounded-md py-2 text-[#53635b] hover:text-emerald-800 aria-[current=page]:font-semibold aria-[current=page]:text-emerald-900">Home</NavLink>
                <NavLink end to="/dashboard" className="rounded-md py-2 text-[#53635b] hover:text-emerald-800 aria-[current=page]:font-semibold aria-[current=page]:text-emerald-900">Dashboard</NavLink>
                <NavLink end to="/journeys" className="rounded-md py-2 text-[#53635b] hover:text-emerald-800 aria-[current=page]:font-semibold aria-[current=page]:text-emerald-900">My Journeys</NavLink>
                <NavLink end to="/payments" className="rounded-md py-2 text-[#53635b] hover:text-emerald-800 aria-[current=page]:font-semibold aria-[current=page]:text-emerald-900">Payments</NavLink>
                <NavLink end to="/lost-found" className="rounded-md py-2 text-[#53635b] hover:text-emerald-800 aria-[current=page]:font-semibold aria-[current=page]:text-emerald-900">Lost & Found</NavLink>
                <NavLink end to="/feedback" className="rounded-md py-2 text-[#53635b] hover:text-emerald-800 aria-[current=page]:font-semibold aria-[current=page]:text-emerald-900">Feedback</NavLink>
                {isAdmin && (
                  <DropdownMenu>
                    <DropdownMenuTrigger className="text-metro-green hover:text-metro-green-dark font-medium flex items-center">
                      <Shield className="mr-1 h-4 w-4" />
                      Admin
                      <ChevronDown className="ml-1 h-4 w-4" />
                    </DropdownMenuTrigger>
                    <DropdownMenuContent>
                      <DropdownMenuLabel>Admin Panel</DropdownMenuLabel>
                      <DropdownMenuItem asChild><Link to="/admin/operations">Metro operations</Link></DropdownMenuItem>
                      <DropdownMenuItem asChild>
                        <Link to="/admin/journeys" className="w-full">Journey Management</Link>
                      </DropdownMenuItem>
                      <DropdownMenuItem asChild>
                        <Link to="/admin/lost-found" className="w-full">Lost & Found</Link>
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                )}
              </>
            ) : (
              /* Logged-out Navigation Links */
              <>
                <NavLink end to="/" className="rounded-md py-2 text-[#53635b] hover:text-emerald-800 aria-[current=page]:font-semibold aria-[current=page]:text-emerald-900">Home</NavLink>
                <NavLink end to="/about" className="rounded-md py-2 text-[#53635b] hover:text-emerald-800 aria-[current=page]:font-semibold aria-[current=page]:text-emerald-900">About</NavLink>
                <NavLink end to="/services" className="rounded-md py-2 text-[#53635b] hover:text-emerald-800 aria-[current=page]:font-semibold aria-[current=page]:text-emerald-900">Services</NavLink>
                <NavLink end to="/schedule" className="rounded-md py-2 text-[#53635b] hover:text-emerald-800 aria-[current=page]:font-semibold aria-[current=page]:text-emerald-900">Schedule</NavLink>
              </>
            )}
          </nav>
          
          {/* User Actions Area */}
          <div className="hidden items-center lg:flex">
            {isLoggedIn ? (
              /* Logged-in User Menu */
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" aria-label="Account menu" className="relative h-10 w-10 rounded-full">
                    <User className="h-5 w-5" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-56">
                  <div className="px-2 py-1.5 border-b">
                    <p className="text-sm font-medium">{userData?.name || 'User'}</p>
                    <p className="text-xs text-muted-foreground truncate">{userData?.email || ''}</p>
                  </div>
                  <DropdownMenuItem asChild>
                    <Link to="/" className="inline-flex shrink-0 items-center gap-2.5 rounded-lg">
                      <Home className="mr-2 h-4 w-4" />
                      <span>Home</span>
                    </Link>
                  </DropdownMenuItem>
                  <DropdownMenuItem asChild>
                    <Link to="/dashboard" className="flex items-center">
                      <LayoutDashboard className="mr-2 h-4 w-4" />
                      <span>Dashboard</span>
                    </Link>
                  </DropdownMenuItem>
                  <DropdownMenuItem asChild>
                    <Link to="/payments" className="flex items-center">
                      <CreditCard className="mr-2 h-4 w-4" />
                      <span>Payments</span>
                    </Link>
                  </DropdownMenuItem>
                  <DropdownMenuItem asChild>
                    <Link to="/journeys" className="flex items-center">
                      <FileText className="mr-2 h-4 w-4" />
                      <span>My Journeys</span>
                    </Link>
                  </DropdownMenuItem>
                  <DropdownMenuItem asChild>
                    <Link to="/feedback" className="flex items-center">
                      <MessageSquare className="mr-2 h-4 w-4" />
                      <span>Feedback</span>
                    </Link>
                  </DropdownMenuItem>
                  {isAdmin && (
                    <>
                      <DropdownMenuSeparator />
                      <DropdownMenuLabel>Admin Controls</DropdownMenuLabel>
                      <DropdownMenuItem asChild><Link to="/admin/operations">Metro operations</Link></DropdownMenuItem>
                      <DropdownMenuItem asChild>
                        <Link to="/admin/journeys" className="flex items-center">
                          <Shield className="mr-2 h-4 w-4" />
                          <span>Journey Management</span>
                        </Link>
                      </DropdownMenuItem>
                      <DropdownMenuItem asChild>
                        <Link to="/admin/lost-found" className="flex items-center">
                          <Shield className="mr-2 h-4 w-4" />
                          <span>Lost & Found Management</span>
                        </Link>
                      </DropdownMenuItem>
                    </>
                  )}
                  <DropdownMenuSeparator />
                  <DropdownMenuItem asChild>
                    <Link to="/logout" className="flex items-center">
                      <LogOut className="mr-2 h-4 w-4" />
                      <span>Log out</span>
                    </Link>
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            ) : (
              /* Logged-out Action Buttons */
              <div className="flex items-center gap-2">
                <Button asChild variant="ghost" className="rounded-full px-4"><Link to="/login">Sign in</Link></Button>
                <Button asChild className="rounded-full bg-[#17483b] px-4 text-white hover:bg-[#22624f]"><Link to="/register">Create account</Link></Button>
              </div>
            )}
          </div>
          
          {/* Mobile Menu Button */}
          <div className="lg:hidden flex items-center">
            <button
              onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
              aria-label={isMobileMenuOpen ? "Close menu" : "Open menu"} aria-expanded={isMobileMenuOpen} className="grid h-11 w-11 place-items-center rounded-full text-[#162b24] hover:bg-[#f0f4f1] focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-700"
            >
              {isMobileMenuOpen ? (
                <X className="h-6 w-6" aria-hidden="true" />
              ) : (
                <Menu className="h-6 w-6" aria-hidden="true" />
              )}
            </button>
          </div>
        </div>
      </div>
      
      {/* Mobile Menu */}
      {isMobileMenuOpen && (
        <div className="max-h-[calc(100dvh-4rem)] overflow-y-auto border-t bg-white motion-safe:animate-fade-in lg:hidden">
          <div className="px-2 pt-2 pb-3 space-y-1 sm:px-3">
            {isLoggedIn ? (
              /* Logged-in Mobile Links */
              <>
                <Link
                  to="/"
                  className="block px-3 py-2 rounded-md text-base font-medium text-gray-700 hover:text-gray-900 hover:bg-gray-50"
                  onClick={() => setIsMobileMenuOpen(false)}
                >
                  Home
                </Link>
                <Link
                  to="/dashboard"
                  className="block px-3 py-2 rounded-md text-base font-medium text-gray-700 hover:text-gray-900 hover:bg-gray-50"
                  onClick={() => setIsMobileMenuOpen(false)}
                >
                  Dashboard
                </Link>
                <Link
                  to="/journeys"
                  className="block px-3 py-2 rounded-md text-base font-medium text-gray-700 hover:text-gray-900 hover:bg-gray-50"
                  onClick={() => setIsMobileMenuOpen(false)}
                >
                  My Journeys
                </Link>
                <Link
                  to="/payments"
                  className="block px-3 py-2 rounded-md text-base font-medium text-gray-700 hover:text-gray-900 hover:bg-gray-50"
                  onClick={() => setIsMobileMenuOpen(false)}
                >
                  Payments
                </Link>
                <Link
                  to="/lost-found"
                  className="block px-3 py-2 rounded-md text-base font-medium text-gray-700 hover:text-gray-900 hover:bg-gray-50"
                  onClick={() => setIsMobileMenuOpen(false)}
                >
                  Lost & Found
                </Link>
                <Link
                  to="/feedback"
                  className="block px-3 py-2 rounded-md text-base font-medium text-gray-700 hover:text-gray-900 hover:bg-gray-50"
                  onClick={() => setIsMobileMenuOpen(false)}
                >
                  Feedback
                </Link>
                {isAdmin && (
                  <>
                    <div className="pt-1 border-t border-gray-200">
                      <p className="px-3 py-1 text-xs font-semibold text-gray-500 uppercase tracking-wider">
                        Admin Controls
                      </p>
                    </div>
                    <Link to="/admin/operations" className="block rounded-md px-3 py-2 font-medium text-metro-green" onClick={() => setIsMobileMenuOpen(false)}>Metro operations</Link>
                    <Link
                      to="/admin/journeys"
                      className="block px-3 py-2 rounded-md text-base font-medium text-metro-green hover:bg-gray-50"
                      onClick={() => setIsMobileMenuOpen(false)}
                    >
                      Journey Management
                    </Link>
                    <Link
                      to="/admin/lost-found"
                      className="block px-3 py-2 rounded-md text-base font-medium text-metro-green hover:bg-gray-50"
                      onClick={() => setIsMobileMenuOpen(false)}
                    >
                      Lost & Found Management
                    </Link>
                  </>
                )}
                <div className="pt-4 mt-4 border-t border-gray-200">
                  <Link
                    to="/logout"
                    className="block px-3 py-2 rounded-md text-base font-medium text-red-600 hover:text-red-800 hover:bg-gray-50"
                    onClick={() => setIsMobileMenuOpen(false)}
                  >
                    Log out
                  </Link>
                </div>
              </>
            ) : (
              /* Logged-out Mobile Links */
              <>
                <Link
                  to="/"
                  className="block px-3 py-2 rounded-md text-base font-medium text-gray-700 hover:text-gray-900 hover:bg-gray-50"
                  onClick={() => setIsMobileMenuOpen(false)}
                >
                  Home
                </Link>
                <Link
                  to="/about"
                  className="block px-3 py-2 rounded-md text-base font-medium text-gray-700 hover:text-gray-900 hover:bg-gray-50"
                  onClick={() => setIsMobileMenuOpen(false)}
                >
                  About
                </Link>
                <Link
                  to="/services"
                  className="block px-3 py-2 rounded-md text-base font-medium text-gray-700 hover:text-gray-900 hover:bg-gray-50"
                  onClick={() => setIsMobileMenuOpen(false)}
                >
                  Services
                </Link>
                <Link
                  to="/schedule"
                  className="block px-3 py-2 rounded-md text-base font-medium text-gray-700 hover:text-gray-900 hover:bg-gray-50"
                  onClick={() => setIsMobileMenuOpen(false)}
                >
                  Schedule
                </Link>
                <div className="pt-4 mt-4 border-t border-gray-200">
                  <Link
                    to="/login"
                    className="block px-3 py-2 rounded-md text-base font-medium bg-metro-blue text-white"
                    onClick={() => setIsMobileMenuOpen(false)}
                  >
                    Login
                  </Link>
                  <Link
                    to="/register"
                    className="block px-3 py-2 rounded-md text-base font-medium bg-metro-green text-white mt-1"
                    onClick={() => setIsMobileMenuOpen(false)}
                  >
                    Register
                  </Link>
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </header>
  );
};

export default Header;
