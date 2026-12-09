import { Link } from "react-router-dom";
import { TrainFront } from "lucide-react";

const Footer = () => (
  <footer className="border-t border-[#e3e8e4] bg-[#f5f6f4]">
    <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-x-8 gap-y-4 px-4 py-7 sm:px-6 lg:px-8">
      <Link to="/" className="inline-flex min-h-11 items-center gap-2 rounded-lg text-sm font-semibold text-[#162b24]">
        <TrainFront aria-hidden="true" className="h-5 w-5 text-[#17483b]" />
        Dhaka Metro
      </Link>
      <nav aria-label="Footer" className="flex flex-wrap items-center gap-x-6 gap-y-1 text-sm text-[#53635b]">
        <Link to="/trip-planner" className="inline-flex min-h-11 items-center hover:underline">Trip planner</Link>
        <Link to="/schedule" className="inline-flex min-h-11 items-center hover:underline">Train schedule</Link>
        <Link to="/services" className="inline-flex min-h-11 items-center hover:underline">Services</Link>
        <Link to="/about" className="inline-flex min-h-11 items-center hover:underline">About</Link>
      </nav>
    </div>
  </footer>
);

export default Footer;
