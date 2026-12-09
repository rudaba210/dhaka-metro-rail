import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Clock, Download, ExternalLink } from "lucide-react";
import Layout from "@/components/layout/Layout";
import ServiceAlerts from "@/components/layout/ServiceAlerts";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { stations } from "@/lib/metro-operations";
import {
  directions, getServiceDay, nextDepartures, officialTimetableUrl, serviceDays,
  terminalHours, timetable, timetableChecked, type Direction, type ServiceDay,
} from "@/lib/train-timetable";

const lastStation = stations.length - 1;
const dhakaTime = new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Dhaka", timeStyle: "short" });
const dhakaDate = new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Dhaka", dateStyle: "full" });
const selectStyle = "w-full min-h-11 rounded-xl border border-input bg-card px-3";

export default function Schedule() {
  const [now, setNow] = useState(Date.now);
  const [direction, setDirection] = useState<Direction>("southbound");
  const [station, setStation] = useState(0);
  const [viewDay, setViewDay] = useState<ServiceDay | null>(null);

  useEffect(() => {
    const syncClock = () => setNow(Date.now());
    const timer = window.setInterval(syncClock, 15_000);
    window.addEventListener("focus", syncClock);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener("focus", syncClock);
    };
  }, []);

  const today = getServiceDay(now);
  const selectedDay = viewDay ?? today;
  const origin = direction === "southbound" ? 0 : lastStation;
  const destination = direction === "southbound" ? lastStation : 0;
  const departures = nextDepartures(now, direction, Math.abs(station - origin));
  const bands = timetable[selectedDay][direction];
  const csv = [
    "Day,Direction,From (Dhaka time),Until (Dhaka time),Minutes between trains",
    ...bands.map(([from, until, interval]) => [serviceDays[selectedDay], directions[direction], from, until, interval].join(",")),
  ].join("\r\n");

  const selectDirection = (value: Direction) => {
    setStation(current => current === 0 || current === lastStation ? (value === "southbound" ? 0 : lastStation) : current);
    setDirection(value);
  };

  return (
    <Layout>
      <div className="metro-page">
        <header className="mb-7 flex flex-wrap items-start justify-between gap-4">
          <div>
            <h1 className="metro-page-title">Train schedule</h1>
            <p className="mt-2 text-muted-foreground">MRT Line 6 · Times in Dhaka</p>
          </div>
          <Button asChild><Link to="/trip-planner">Plan a trip</Link></Button>
        </header>

        <ServiceAlerts />

        <Card className="mb-5">
          <CardHeader>
            <CardTitle className="flex items-center gap-2"><Clock aria-hidden="true" className="size-5 text-primary" /> Upcoming departures</CardTitle>
            <CardDescription>{dhakaDate.format(now)} · {dhakaTime.format(now)} Dhaka time</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-sm font-semibold" htmlFor="schedule-direction">Direction</label>
                <select id="schedule-direction" className={selectStyle} value={direction} onChange={event => selectDirection(event.target.value as Direction)}>
                  {Object.entries(directions).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-sm font-semibold" htmlFor="boarding-station">Boarding station</label>
                <select id="boarding-station" className={selectStyle} value={station} onChange={event => setStation(Number(event.target.value))}>
                  {stations.map(([name], index) => index !== destination && <option key={name} value={index}>{name}</option>)}
                </select>
              </div>
            </div>
            <ol aria-label="Upcoming estimated departures" className="mt-4 grid gap-2 sm:grid-cols-3">
              {departures.map(({ time, tomorrow }, index) => {
                const minutes = Math.ceil((time - now) / 60_000);
                return (
                  <li key={time} className={`rounded-2xl p-4 ${index === 0 ? "bg-accent" : "bg-muted/60"}`}>
                    <p className="text-xs font-semibold">{tomorrow ? "Tomorrow" : index === 0 ? "Next estimate" : "Later today"}</p>
                    <p className="mt-1 text-3xl font-semibold tabular-nums">≈ {dhakaTime.format(time)}</p>
                    {!tomorrow && <p className="text-sm text-muted-foreground">{minutes <= 1 ? "Due soon" : `About ${minutes} min`}</p>}
                  </li>
                );
              })}
            </ol>
            <p className="mt-4 text-sm text-muted-foreground">Estimates use published service intervals and average travel time between stations. Allow extra time and check station notices for closures or holiday changes.</p>
          </CardContent>
        </Card>

        <Card className="mb-5">
          <CardHeader>
            <CardTitle>Today's terminal departures</CardTitle>
            <CardDescription>First and last trains under the regular {serviceDays[today]} timetable.</CardDescription>
          </CardHeader>
          <CardContent className="grid gap-3 sm:grid-cols-2">
            {(Object.entries(directions) as [Direction, string][]).map(([key, label]) => {
              const { first, last } = terminalHours(today, key);
              return <div className="rounded-2xl bg-muted/60 p-4" key={key}>
                <h3 className="text-sm font-semibold">{label}</h3>
                <p className="mt-1 text-xl font-semibold tabular-nums">{first}–{last}</p>
              </div>;
            })}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex-row flex-wrap items-center justify-between gap-3">
            <div>
              <CardTitle>Published timetable</CardTitle>
              <CardDescription className="mt-1">{directions[direction]} · Terminal departure intervals</CardDescription>
            </div>
            <Button asChild variant="outline">
              <a href={`data:text/csv;charset=utf-8,${encodeURIComponent(csv)}`} download={`mrt-line-6-${selectedDay}-${direction}.csv`}>
                <Download aria-hidden="true" /> Download timetable CSV
              </a>
            </Button>
          </CardHeader>
          <CardContent>
            <Tabs value={selectedDay} onValueChange={value => setViewDay(value as ServiceDay)}>
              <TabsList aria-label="Timetable day" className="mb-4 grid w-full grid-cols-3 sm:w-fit">
                {Object.entries(serviceDays).map(([key, label]) => <TabsTrigger key={key} value={key}>{label}</TabsTrigger>)}
              </TabsList>
              <TabsContent value={selectedDay} className="metro-data-scroll border">
                <table className="w-full text-left text-sm">
                  <thead className="bg-muted/60">
                    <tr><th scope="col" className="p-3">From</th><th scope="col" className="p-3">Until</th><th scope="col" className="p-3">Train interval</th></tr>
                  </thead>
                  <tbody>
                    {bands.map(([from, until, interval]) => <tr key={from} className="border-t tabular-nums">
                      <td className="p-3">{from}</td><td className="p-3">{until}</td><td className="p-3">{interval} min</td>
                    </tr>)}
                  </tbody>
                </table>
              </TabsContent>
            </Tabs>
            <p className="mt-4 flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
              Checked {timetableChecked}.
              <a href={officialTimetableUrl} className="inline-flex items-center gap-1 font-semibold text-primary underline">
                Official DMTCL timetable <ExternalLink aria-hidden="true" className="size-3" />
              </a>
            </p>
          </CardContent>
        </Card>
      </div>
    </Layout>
  );
}
