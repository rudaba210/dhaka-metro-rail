import { Link } from "react-router-dom";
import ServiceAlerts from "@/components/layout/ServiceAlerts";
import { apiRequest } from "@/lib/api-config";
import { stations, type SavedRoute } from "@/lib/metro-operations";
import { ArrowLeftRight, Clock, TrainFront } from "lucide-react";
import { useEffect, useState } from "react";
import Layout from "@/components/layout/Layout";
import RiderLanguageSelect from "@/components/layout/RiderLanguageSelect";
import { Button } from "@/components/ui/button";
import { useRiderLanguage } from "@/lib/rider-language";

// Published single-journey fares, from each station to the subsequent stations in the list.
const fares = [
  [20, 20, 30, 30, 40, 40, 50, 60, 60, 70, 80, 80, 90, 90, 100],
  [20, 20, 30, 30, 40, 40, 50, 60, 60, 70, 80, 80, 90, 90],
  [20, 20, 30, 30, 40, 40, 50, 60, 60, 70, 70, 80, 90],
  [20, 20, 20, 30, 30, 40, 50, 50, 60, 60, 70, 80],
  [20, 20, 20, 30, 40, 40, 50, 50, 60, 70, 70],
  [20, 20, 20, 30, 30, 40, 50, 50, 60, 60],
  [20, 20, 20, 30, 40, 40, 50, 50, 60],
  [20, 20, 20, 30, 40, 40, 50, 50],
  [20, 20, 20, 30, 30, 40, 50],
  [20, 20, 20, 30, 40, 40],
  [20, 20, 20, 30, 30],
  [20, 20, 20, 30],
  [20, 20, 20],
  [20, 20],
  [20],
];

export default function TripPlanner() {
  const { language, selectLanguage } = useRiderLanguage();
  const bn = language === "bn";
  const [from, setFrom] = useState(0);
  const [to, setTo] = useState(stations.length - 1);
  const signedIn = Boolean(localStorage.getItem("token"));
  const [saved, setSaved] = useState<SavedRoute[]>([]);
  const [savedError, setSavedError] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!signedIn) return;
    const controller = new AbortController();
    apiRequest<SavedRoute[]>("saved-routes/", { signal: controller.signal }).then(setSaved)
      .catch((error: Error) => { if (!controller.signal.aborted) setSavedError(error.message); });
    return () => controller.abort();
  }, [signedIn]);

  const toggleSaved = async (existing?: SavedRoute) => {
    setSaving(true);
    setSavedError("");
    try {
      if (existing) {
        await apiRequest<void>(`saved-routes/${existing.id}/`, { method: "DELETE" });
        setSaved(current => current.filter(route => route.id !== existing.id));
      } else {
        const route = await apiRequest<SavedRoute>("saved-routes/", {
          method: "POST", body: JSON.stringify({ origin: stations[from][0], destination: stations[to][0] }),
        });
        setSaved(current => current.some(savedRoute => savedRoute.id === route.id) ? current : [...current, route]);
      }
    } catch (error) {
      setSavedError((error as Error).message);
    } finally {
      setSaving(false);
    }
  };

  const start = Math.min(from, to);
  const end = Math.max(from, to);
  const segments = end - start;
  const route = stations.slice(start, end + 1);
  if (from > to) route.reverse();
  const fare = segments ? fares[start][segments - 1] : 0;
  const number = new Intl.NumberFormat(language);
  const savedSelection = saved.find(route => route.origin === stations[from][0] && route.destination === stations[to][0]);

  return (
    <Layout>
      <div className="metro-page" lang={language}>
        <div className="mb-8 flex flex-wrap items-start justify-between gap-4">
          <div>
            <h1 className="metro-page-title">{bn ? "যাত্রা পরিকল্পনা" : "Trip planner"}</h1>
            <p className="mt-2 text-muted-foreground">{bn ? "এমআরটি লাইন ৬-এর স্টপ, ভাড়া ও আনুমানিক সময় দেখুন।" : "See stops, fares, and estimated ride time on MRT Line 6."}</p>
          </div>
          <RiderLanguageSelect language={language} onChange={selectLanguage} />
        </div>
        {saved.length > 0 && <section aria-labelledby="saved-routes-heading" className="mb-4 rounded-3xl border bg-card p-5">
          <h2 id="saved-routes-heading" className="mb-3 text-lg font-semibold">{bn ? "সংরক্ষিত রুট" : "Saved routes"}</h2>
          <div className="flex flex-wrap gap-2">
            {saved.map(({id, origin, destination}) => {
              const originIndex = stations.findIndex(station => station[0] === origin);
              const destinationIndex = stations.findIndex(station => station[0] === destination);
              if (originIndex < 0 || destinationIndex < 0) return null;
              return <Button key={id} type="button" variant="outline" className="h-auto whitespace-normal text-left"
                onClick={() => { setFrom(originIndex); setTo(destinationIndex); }}>
                {stations[originIndex][bn ? 1 : 0]} → {stations[destinationIndex][bn ? 1 : 0]}
              </Button>;
            })}
          </div>
        </section>}
        {segments > 0 && <ServiceAlerts route={route.map(station => station[0])} language={language} />}
        <div className="grid items-start gap-4 lg:grid-cols-[1fr_1.2fr]">
          <section className="rounded-3xl border bg-card p-5 sm:p-7">
            <div className="grid gap-3 sm:grid-cols-[1fr_auto_1fr] sm:items-end">
              {([{ key: "from", value: from, update: setFrom }, { key: "to", value: to, update: setTo }] as const).map(({key, value, update}, index) => (
                <div key={key} className={index ? "sm:col-start-3 sm:row-start-1" : "sm:row-start-1"}>
                  <label className="mb-2 block text-sm font-semibold" htmlFor={key}>{index ? (bn ? "গন্তব্য" : "To") : (bn ? "শুরুর স্টেশন" : "From")}</label>
                  <select id={key} value={value} onChange={event => update(Number(event.target.value))}
                    className="min-h-11 w-full rounded-xl border border-input bg-card px-3 text-sm">
                    {stations.map((station, stationIndex) => <option key={station[0]} value={stationIndex}>{station[bn ? 1 : 0]}</option>)}
                  </select>
                </div>
              ))}
              <Button type="button" variant="outline" className="justify-self-start sm:col-start-2 sm:row-start-1"
                aria-label={bn ? "স্টেশন অদলবদল" : "Swap stations"} onClick={() => { setFrom(to); setTo(from); }}>
                <ArrowLeftRight aria-hidden="true" />
              </Button>
            </div>
            <div className="mt-6 grid gap-3 sm:grid-cols-2" aria-live="polite">
              {segments ? <>
                <div className="rounded-2xl bg-accent p-4"><p className="text-sm font-medium">{bn ? "একক যাত্রার ভাড়া" : "Single-journey fare"}</p><p className="mt-1 text-2xl font-semibold">৳{number.format(fare)}</p></div>
                <div className="rounded-2xl bg-muted p-4"><p className="flex items-center gap-2 text-sm"><Clock className="size-4" aria-hidden="true" />{bn ? "আনুমানিক সময়" : "Estimated ride time"}</p><p className="mt-1 text-2xl font-semibold">{number.format(Math.round(segments * 2.5))} {bn ? "মিনিট" : "min"}</p></div>
              </> : <p className="text-muted-foreground">{bn ? "দুটি আলাদা স্টেশন বেছে নিন।" : "Choose two different stations."}</p>}
            </div>
            {segments > 0 && <div className="mt-4">
              {signedIn ? <Button variant="outline" disabled={saving} onClick={() => void toggleSaved(savedSelection)}>
                {savedSelection ? (bn ? "সংরক্ষিত রুট সরান" : "Remove saved route") : (bn ? "রুট সংরক্ষণ করুন" : "Save route")}
              </Button> : <Link className="text-sm font-semibold text-primary underline" to="/login">
                {bn ? "রুট সংরক্ষণ করতে সাইন ইন করুন" : "Sign in to save routes"}
              </Link>}
              {savedError && <p role="alert" className="mt-2 text-sm text-destructive">{savedError}</p>}
            </div>}
            <p className="mt-5 text-sm text-muted-foreground">{bn ? "প্রতি স্টপে গড়ে ২.৫ মিনিট ধরে হিসাব করা হয়েছে। অপেক্ষার সময় ধরা হয়নি।" : "Ride time assumes 2.5 minutes per segment and excludes waiting."}</p>
            <div className="mt-3 flex flex-wrap gap-x-4 gap-y-2 text-sm font-semibold text-primary">
              <a className="underline" href="https://metropoth.com/blog/dhaka-metro-rail-fare-chart">{bn ? "ভাড়ার উৎস" : "Fare source"}</a>
              <a className="underline" href="https://dmtcl.gov.bd/pages/static-pages/6922df5f933eb65569e218ed">{bn ? "অফিসিয়াল সময়সূচি" : "Official timetable"}</a>
            </div>
          </section>
          <section className="rounded-3xl border bg-card p-5 sm:p-7" aria-labelledby="route-heading">
            <h2 id="route-heading" className="flex items-center gap-2 text-xl font-semibold"><TrainFront className="size-5 text-primary" aria-hidden="true" />{bn ? "রুট ম্যাপ" : "Route map"}</h2>
            {segments > 0 && <ol className="ml-2 mt-4 border-l-2 border-primary/30">
              {route.map((station, index) => <li key={station[0]} className="relative py-2 pl-6 text-sm">
                <span aria-hidden="true" className={`absolute -left-[6px] top-[13px] size-[10px] rounded-full border-2 border-primary ${index === 0 || index === segments ? "bg-primary" : "bg-card"}`} />
                {station[bn ? 1 : 0]}
              </li>)}
            </ol>}
          </section>
        </div>
      </div>
    </Layout>
  );
}
