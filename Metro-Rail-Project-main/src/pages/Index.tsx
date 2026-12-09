import ServiceAlerts from "@/components/layout/ServiceAlerts";
import { ArrowRight, CalendarDays, CreditCard, MapPin, MessageSquare, TrainFront } from "lucide-react";
import { Link } from "react-router-dom";
import Layout from "@/components/layout/Layout";
import { Button } from "@/components/ui/button";

const services = [
  { title: "My journeys", description: "See your ride history and trip details.", to: "/journeys", icon: TrainFront, color: "bg-emerald-50 text-emerald-800" },
  { title: "Payments", description: "Review fares and past payments.", to: "/payments", icon: CreditCard, color: "bg-sky-50 text-sky-800" },
  { title: "Lost & found", description: "Report a missing item or look for a match.", to: "/lost-found", icon: MapPin, color: "bg-amber-50 text-amber-800" },
  { title: "Feedback", description: "Share your experience or report an issue.", to: "/feedback", icon: MessageSquare, color: "bg-violet-50 text-violet-800" },
];

const Index = () => {
  const isLoggedIn = Boolean(localStorage.getItem("token") && localStorage.getItem("user"));

  return (
    <Layout isLoggedIn={isLoggedIn}>
      <div className="bg-[#f5f6f4]">
        <div className="mx-auto max-w-[1440px] px-4 pt-4 empty:hidden sm:px-6 lg:px-8"><ServiceAlerts /></div>
        <section aria-labelledby="home-title" className="mx-auto max-w-[1440px] px-4 pt-4 sm:px-6 sm:pt-6 lg:px-8">
          <div className="relative isolate flex min-h-[520px] flex-col justify-end overflow-hidden rounded-[28px] bg-[#102722] sm:min-h-[540px] lg:min-h-[610px] lg:justify-center">
            <img
              src={`${import.meta.env.BASE_URL}images/metro-home.webp`}
              alt="A Dhaka Metro Rail train arriving beside a platform of waiting passengers"
              width={1600}
              height={1067}
              fetchPriority="high"
              className="absolute inset-0 -z-20 h-full w-full object-cover object-[52%_48%]"
            />
            <div aria-hidden="true" className="absolute inset-0 -z-10 bg-[linear-gradient(0deg,rgba(5,24,20,.98)_0%,rgba(5,24,20,.88)_24%,rgba(5,24,20,.18)_68%)] lg:bg-[linear-gradient(90deg,rgba(5,24,20,.98)_0%,rgba(5,24,20,.89)_26%,rgba(5,24,20,.32)_59%,transparent_87%)]" />
            <div className="px-6 pb-9 pt-44 text-white sm:px-10 sm:pb-12 lg:px-16 lg:py-16 xl:px-20">
              <p className="mb-4 text-sm font-semibold text-emerald-200">Dhaka Metro Rail</p>
              <h1 id="home-title" className="max-w-[8.5ch] text-[clamp(3.4rem,7.4vw,7rem)] font-semibold leading-[0.94] tracking-[-0.075em]">
                Ride through Dhaka.
              </h1>
              <p className="mt-5 max-w-sm text-base leading-relaxed text-white/85 sm:text-lg">
                Plan your route, know your fare, and see what’s changing before you reach the platform.
              </p>
              <div className="mt-7 flex flex-wrap items-center gap-3">
                <Button asChild className="h-12 gap-2 rounded-full bg-[#d6fae7] px-5 text-sm font-semibold text-[#10382b] hover:bg-white">
                  <Link to="/trip-planner"><CalendarDays aria-hidden="true" /> Plan a trip</Link>
                </Button>
                <Button asChild variant="outline" className="h-12 gap-2 rounded-full border-white/40 bg-black/25 px-5 text-sm font-semibold text-white hover:bg-white hover:text-[#10382b]">
                  <Link to={isLoggedIn ? "/dashboard" : "/register"}>
                    {isLoggedIn ? "Dashboard" : "Create account"} <ArrowRight aria-hidden="true" />
                  </Link>
                </Button>
              </div>
            </div>
          </div>
        </section>

        <section aria-labelledby="services-title" className="mx-auto max-w-[1440px] px-4 pb-14 pt-12 sm:px-6 sm:pb-20 sm:pt-16 lg:px-8">
          <div className="mb-5 flex flex-wrap items-end justify-between gap-3 sm:mb-7">
            <h2 id="services-title" className="text-3xl font-semibold tracking-[-0.045em] text-[#162b24] sm:text-4xl">Passenger services</h2>
            <Link to="/services" className="inline-flex min-h-11 items-center gap-2 rounded-full px-2 text-sm font-semibold text-emerald-800 hover:underline">
              All services <ArrowRight aria-hidden="true" className="h-4 w-4" />
            </Link>
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
            {services.map(({ title, description, to, icon: Icon, color }) => (
              <Link
                key={to}
                to={isLoggedIn ? to : "/login"}
                className="group flex flex-col rounded-3xl border border-[#e3e8e4] bg-white p-5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-700 motion-safe:transition-colors hover:border-emerald-600/50 sm:p-6"
              >
                <div className="mb-5 flex items-center justify-between">
                  <span className={`grid h-11 w-11 place-items-center rounded-[14px] ${color}`}>
                    <Icon aria-hidden="true" className="h-5 w-5" />
                  </span>
                  <ArrowRight aria-hidden="true" className="h-4 w-4 text-[#527268] group-hover:text-emerald-800" />
                </div>
                <h3 className="text-lg font-semibold tracking-tight text-[#162b24]">{title}</h3>
                <p className="mt-1 text-sm leading-relaxed text-[#53635b]">{description}</p>
              </Link>
            ))}
          </div>
        </section>
      </div>
    </Layout>
  );
};

export default Index;
