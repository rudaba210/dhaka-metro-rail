import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import Layout from "@/components/layout/Layout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { apiRequest } from "@/lib/api-config";
import { alertKinds, stations, type ServiceAlert } from "@/lib/metro-operations";
import type { LostReport } from "@/lib/rider-language";

const caseKinds = { report: "Lost report", complaint: "Complaint", item: "Unclaimed item" } as const;
type WorkCase = { kind: keyof typeof caseKinds; id: number; title: string; location: string; status: string; description: string; assigned_to: number | null };
type WorkData = { cases: WorkCase[]; staff: { id: number; name: string; email: string }[] };
type Match = { report: LostReport; candidates: { id: number; title: string; location: string; reasons: string[] }[] };
type AlertDraft = Omit<ServiceAlert, "id" | "enabled">;

const selectClass = "min-h-11 max-w-full rounded-xl border border-input bg-card px-3";
const displayDate = new Intl.DateTimeFormat("en", {
  dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Dhaka",
});
const stationKey = (location: string) => location.trim().toLowerCase().replace(/\s+station$/, "").replace("shahbagh", "shahbag");

const dhakaInputTime = (date: Date) => new Date(date.getTime() + 6 * 60 * 60 * 1000).toISOString().slice(0, 16);
const newDraft = (): AlertDraft => ({
  title: "", message: "", kind: "delay", stations: [],
  starts_at: dhakaInputTime(new Date()),
  ends_at: dhakaInputTime(new Date(Date.now() + 2 * 60 * 60 * 1000)),
});

export default function AdminOperations() {
  const [tab, setTab] = useState("work");
  const [work, setWork] = useState<WorkData | null>(null);
  const [matches, setMatches] = useState<Match[] | null>(null);
  const [alerts, setAlerts] = useState<ServiceAlert[] | null>(null);
  const [station, setStation] = useState("all");
  const [kind, setKind] = useState("all");
  const [alertDraft, setAlertDraft] = useState(newDraft);
  const [editingAlert, setEditingAlert] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    const options = { signal: controller.signal };
    setError("");
    setNotice("");
    const request = tab === "alerts"
      ? apiRequest<ServiceAlert[]>("admin/service-alerts/", options).then(setAlerts)
      : tab === "matches"
        ? apiRequest<Match[]>("admin/lost-matches/", options).then(setMatches)
        : apiRequest<WorkData>("admin/work-queue/", options).then(setWork);
    request.catch((failure: Error) => { if (!controller.signal.aborted) setError(failure.message); });
    return () => controller.abort();
  }, [tab]);

  const runAction = async (action: () => Promise<void>, message: string) => {
    setBusy(true);
    setError("");
    setNotice("");
    try {
      await action();
      setNotice(message);
    } catch (failure) {
      setError((failure as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const assignCase = (record: WorkCase, assigned_to: number | null) => runAction(async () => {
    await apiRequest("admin/work-queue/", {
      method: "PATCH", body: JSON.stringify({ kind: record.kind, id: record.id, assigned_to }),
    });
    setWork(current => current && ({ ...current, cases: current.cases.map(item =>
      item.kind === record.kind && item.id === record.id ? { ...item, assigned_to } : item) }));
  }, "Assignment saved.");

  const confirmMatch = (report: number, item: number) => runAction(async () => {
    await apiRequest("admin/lost-matches/", { method: "POST", body: JSON.stringify({ report, item }) });
    setMatches(current => current?.filter(match => match.report.id !== report) ?? null);
  }, "Match confirmed. The rider can see it in My reports.");

  const saveAlert = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    return runAction(async () => {
      const saved = await apiRequest<ServiceAlert>(editingAlert ? `admin/service-alerts/${editingAlert}/` : "admin/service-alerts/", {
        method: editingAlert ? "PATCH" : "POST",
        body: JSON.stringify({ ...alertDraft, starts_at: alertDraft.starts_at + "+06:00", ends_at: alertDraft.ends_at + "+06:00" }),
      });
      setAlerts(current => [saved, ...(current || []).filter(alert => alert.id !== saved.id)]);
      setAlertDraft(newDraft());
      setEditingAlert(null);
    }, "Service alert saved.");
  };

  const visibleCases = work?.cases.filter(record => (kind === "all" || record.kind === kind)
    && (station === "all" || stationKey(record.location) === station));
  const locations = [...new Map(work?.cases.map(record => [stationKey(record.location), record.location || "Unspecified station"])).entries()]
    .sort((left, right) => left[1].localeCompare(right[1]));

  return (
    <Layout isLoggedIn>
      <div className="metro-page">
        <h1 className="metro-page-title">Metro operations</h1>
        <p className="mb-6 mt-2 text-muted-foreground">Manage the rider support queue and publish service notices.</p>
        <Tabs value={tab} onValueChange={setTab}>
          <TabsList className="mb-4 grid w-full grid-cols-3 sm:w-fit">
            <TabsTrigger value="work" disabled={busy}>Work queue</TabsTrigger>
            <TabsTrigger value="matches" disabled={busy}>Lost &amp; Found matches</TabsTrigger>
            <TabsTrigger value="alerts" disabled={busy}>Service alerts</TabsTrigger>
          </TabsList>
          {error && <p role="alert" className="mb-4 rounded-xl border bg-card p-4 text-destructive">{error}</p>}
          {notice && <p role="status" className="mb-4 rounded-xl bg-accent p-4">{notice}</p>}
          <TabsContent value="work">
            <div className="mb-4 flex flex-wrap gap-3">
              <label className="grid gap-1 text-sm font-medium">Station
                <select aria-label="Station" value={station} onChange={event => setStation(event.target.value)} className={selectClass}>
                  <option value="all">All stations</option>
                  {locations.map(([key, label]) => <option key={key} value={key}>{label}</option>)}
                </select>
              </label>
              <label className="grid gap-1 text-sm font-medium">Case type
                <select aria-label="Case type" value={kind} onChange={event => setKind(event.target.value)} className={selectClass}>
                  <option value="all">All cases</option>
                  {Object.entries(caseKinds).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
                </select>
              </label>
            </div>
            {visibleCases?.length ? <ul className="grid gap-2">
              {visibleCases.map(record => <li key={`${record.kind}-${record.id}`} className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border bg-card p-4">
                <div>
                  <p className="text-sm text-muted-foreground">{caseKinds[record.kind]} · {record.location || "Station unspecified"}</p>
                  <h2 className="font-semibold">{record.title}</h2>
                  <p className="text-sm text-muted-foreground">{record.description}</p>
                  {record.kind !== "complaint" && <Link to="/admin/lost-found" className="text-sm text-primary underline">Open Lost &amp; Found</Link>}
                </div>
                <label className="grid gap-1 text-sm font-medium">Assigned to
                  <select aria-label={`Assign ${record.title}`} className={selectClass} disabled={busy} value={record.assigned_to ?? ""}
                    onChange={event => void assignCase(record, event.target.value ? Number(event.target.value) : null)}>
                    <option value="">Unassigned</option>
                    {record.assigned_to && !work.staff.some(member => member.id === record.assigned_to) &&
                      <option value={record.assigned_to} disabled>Inactive staff member</option>}
                    {work.staff.map(member => <option key={member.id} value={member.id}>{member.name || member.email}</option>)}
                  </select>
                </label>
              </li>)}
            </ul> : <p className="rounded-2xl border bg-card p-5">{work ? "No open cases match these filters." : "Loading work queue…"}</p>}
          </TabsContent>
          <TabsContent value="matches" className="space-y-3">
            <p className="text-sm text-muted-foreground">Two or more matching signals are required. Confirm a candidate to notify the rider in My reports.</p>
            {matches?.length ? matches.map(({report, candidates}) => <section key={report.id} className="rounded-3xl border bg-card p-5">
              <p className="text-xs font-semibold text-muted-foreground">{report.reference} · {report.location}</p>
              <h2 className="text-lg font-semibold">{report.title}</h2>
              <p className="text-sm text-muted-foreground">{report.description}</p>
              <ul className="mt-4 grid gap-2">
                {candidates.map(item => <li key={item.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-muted p-3">
                  <div><p className="font-medium">{item.title}</p><p className="text-sm">{item.location} · {item.reasons.join(", ")}</p></div>
                  <Button variant="outline" disabled={busy} onClick={() => void confirmMatch(report.id, item.id)}>Confirm possible match</Button>
                </li>)}
              </ul>
            </section>) : <p className="rounded-2xl border bg-card p-5">{matches ? "No reports have matching candidates." : "Loading suggested matches…"}</p>}
          </TabsContent>
          <TabsContent value="alerts" className="grid gap-4 lg:grid-cols-[1fr_1fr] lg:items-start">
            <form onSubmit={saveAlert} className="grid gap-4 rounded-3xl border bg-card p-5">
              <h2 className="text-lg font-semibold">{editingAlert ? "Edit service alert" : "Schedule a service alert"}</h2>
              <label className="grid gap-1 text-sm font-medium">Title
                <Input maxLength={120} value={alertDraft.title} required onChange={event => setAlertDraft({...alertDraft, title: event.target.value})} />
              </label>
              <label className="grid gap-1 text-sm font-medium">Alert type
                <select className={selectClass} value={alertDraft.kind} onChange={event => setAlertDraft({...alertDraft, kind: event.target.value as ServiceAlert["kind"]})}>
                  {Object.entries(alertKinds).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
                </select>
              </label>
              <label className="grid gap-1 text-sm font-medium">Message
                <Textarea required maxLength={1000} value={alertDraft.message} onChange={event => setAlertDraft({...alertDraft, message: event.target.value})} />
              </label>
              <div className="grid gap-3 sm:grid-cols-2">
                <label className="grid min-w-0 gap-1 text-sm font-medium">Starts (Dhaka time)
                  <Input type="datetime-local" required value={alertDraft.starts_at} onChange={event => setAlertDraft({...alertDraft, starts_at: event.target.value})} />
                </label>
                <label className="grid min-w-0 gap-1 text-sm font-medium">Ends (Dhaka time)
                  <Input type="datetime-local" required value={alertDraft.ends_at} onChange={event => setAlertDraft({...alertDraft, ends_at: event.target.value})} />
                </label>
              </div>
              <fieldset className="grid gap-2">
                <legend className="text-sm font-semibold">Affected stations</legend>
                <p className="text-xs text-muted-foreground">Leave all unchecked for a line-wide alert.</p>
                <div className="grid grid-cols-2 gap-1">
                  {stations.map(([name]) => <label key={name} className="flex min-h-8 items-center gap-2 text-sm">
                    <input type="checkbox" checked={alertDraft.stations.includes(name)} onChange={event => setAlertDraft({
                      ...alertDraft, stations: event.target.checked ? [...alertDraft.stations, name] : alertDraft.stations.filter(value => value !== name),
                    })} />{name}
                  </label>)}
                </div>
              </fieldset>
              <div className="flex flex-wrap gap-2">
                <Button disabled={busy} type="submit">Save alert</Button>
                {editingAlert && <Button variant="outline" disabled={busy} type="button" onClick={() => { setEditingAlert(null); setAlertDraft(newDraft()); }}>Cancel edit</Button>}
              </div>
            </form>
            <div className="grid gap-2">
              {alerts?.length ? alerts.map(alert => <article key={alert.id} className="rounded-2xl border bg-card p-4">
                <p className="text-xs font-semibold text-muted-foreground">{alertKinds[alert.kind]} · {
                  !alert.enabled ? "Disabled" : Date.parse(alert.ends_at) <= Date.now() ? "Expired" : Date.parse(alert.starts_at) > Date.now() ? "Scheduled" : "Active"
                }</p>
                <h2 className="font-semibold">{alert.title}</h2>
                <p className="text-sm">{alert.message}</p>
                <p className="mt-1 text-xs text-muted-foreground">{alert.stations.join(", ") || "All stations"} · {displayDate.format(new Date(alert.starts_at))} – {displayDate.format(new Date(alert.ends_at))}</p>
                <div className="mt-3 flex flex-wrap gap-2">
                  <Button disabled={busy} variant="outline" size="sm" onClick={() => {
                    setEditingAlert(alert.id);
                    setAlertDraft({ title: alert.title, message: alert.message, kind: alert.kind, stations: alert.stations,
                      starts_at: dhakaInputTime(new Date(alert.starts_at)), ends_at: dhakaInputTime(new Date(alert.ends_at)) });
                  }}>Edit</Button>
                  <Button disabled={busy} variant="outline" size="sm" onClick={() => void runAction(async () => {
                    const updated = await apiRequest<ServiceAlert>(`admin/service-alerts/${alert.id}/`, {
                      method: "PATCH", body: JSON.stringify({ enabled: !alert.enabled }),
                    });
                    setAlerts(current => current?.map(item => item.id === updated.id ? updated : item) ?? null);
                  }, "Alert updated.")}>{alert.enabled ? "Disable" : "Enable"}</Button>
                </div>
              </article>) : <p className="rounded-2xl border bg-card p-5">{alerts ? "No service alerts scheduled." : "Loading service alerts…"}</p>}
            </div>
          </TabsContent>
        </Tabs>
      </div>
    </Layout>
  );
}
