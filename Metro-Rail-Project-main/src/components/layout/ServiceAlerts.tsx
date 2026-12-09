import { useEffect, useState } from "react";
import { Bell } from "lucide-react";
import { apiRequest } from "@/lib/api-config";
import { alertKinds, type ServiceAlert } from "@/lib/metro-operations";
import type { RiderLanguage } from "@/lib/rider-language";

export default function ServiceAlerts({ route, language = "en" }: {
  route?: readonly string[];
  language?: RiderLanguage;
}) {
  const [alerts, setAlerts] = useState<ServiceAlert[]>([]);
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    const controller = new AbortController();
    const load = () => {
      setNow(Date.now());
      apiRequest<ServiceAlert[]>("service-alerts/", { signal: controller.signal }).then(setAlerts)
        .catch(() => { /* Keep the last successful response until another refresh. */ });
    };
    load();
    const timer = window.setInterval(load, 30_000);
    return () => { controller.abort(); window.clearInterval(timer); };
  }, []);

  useEffect(() => {
    const nextExpiry = Math.min(...alerts.map(alert => Date.parse(alert.ends_at)).filter(expiry => expiry > now));
    if (!Number.isFinite(nextExpiry)) return;
    const timer = window.setTimeout(() => setNow(Date.now()), Math.min(nextExpiry - Date.now() + 5, 2_147_483_647));
    return () => window.clearTimeout(timer);
  }, [alerts, now]);

  const visible = alerts.filter(alert => Date.parse(alert.ends_at) > now
    && (!route || !alert.stations.length || alert.stations.some(station => route.includes(station))));
  if (!visible.length) return null;
  const bn = language === "bn";

  return (
    <section aria-label={bn ? "সেবা সংক্রান্ত সতর্কতা" : "Service alerts"} className="mb-4 space-y-2" aria-live="polite">
      {visible.map(alert => <article key={alert.id} className="flex gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-amber-950">
        <Bell aria-hidden="true" className="mt-1 size-5 shrink-0" />
        <div>
          <p className="text-xs font-semibold">{alertKinds[alert.kind]}</p>
          <h2 className="font-semibold">{alert.title}</h2>
          <p className="text-sm">{alert.message}</p>
          <p className="mt-1 text-xs">{alert.stations.join(" · ") || (bn ? "সব স্টেশন" : "All stations")}</p>
        </div>
      </article>)}
    </section>
  );
}
