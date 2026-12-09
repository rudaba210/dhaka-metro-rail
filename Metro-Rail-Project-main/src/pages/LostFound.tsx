import { itemCategories } from "@/lib/metro-operations";
import RiderLanguageSelect from "@/components/layout/RiderLanguageSelect";
import { reportStatuses, useRiderLanguage, type LostReport } from "@/lib/rider-language";
import { apiRequest } from "@/lib/api-config";

import { useEffect, useState } from "react";
import Layout from "@/components/layout/Layout";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Search, MapPin, Clock } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

const lostItemsData = [
  {
    id: "L001",
    title: "Black Wireless Headphones",
    description: "Black over-ear headphones found near the ticket gates.",
    location: "Shahbagh Station",
    imageUrl: `${import.meta.env.BASE_URL}images/lost-found/headphones.webp`,
    date: "2026-12-08",
  },
  {
    id: "L002",
    title: "Stainless Steel Water Bottle",
    description: "Silver reusable bottle with a screw-top lid, found beside a platform bench.",
    location: "Mirpur 10 Station",
    imageUrl: `${import.meta.env.BASE_URL}images/lost-found/bottle.webp`,
    date: "2026-12-06",
  },
  {
    id: "L003",
    title: "Black Folding Umbrella",
    description: "Compact black umbrella with a wrist strap, found near the station entrance.",
    location: "Bangladesh Secretariat Station",
    imageUrl: `${import.meta.env.BASE_URL}images/lost-found/umbrella.webp`,
    date: "2026-12-04",
  },
  {
    id: "L004",
    title: "Blue Hardcover Notebook",
    description: "Plain blue notebook found in the concourse seating area.",
    location: "Uttara Center Station",
    imageUrl: `${import.meta.env.BASE_URL}images/lost-found/notebook.webp`,
    date: "2026-12-02",
  },
];

type FoundItem = { id: string; title: string; description: string; location: string; imageUrl: string | null; date: string | null };
type FoundItemRecord = { id: number; title: string; description: string; location: string; image_url: string | null; found_at: string | null };

const LostFoundItem = ({ item, sample }: { item: FoundItem; sample: boolean }) => {
  const [showDetails, setShowDetails] = useState(false);
  const foundDate = new Intl.DateTimeFormat("en", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });
  const dateLabel = item.date ? foundDate.format(new Date(item.date)) : "Date unavailable";
  
  return (
    <Card className="flex flex-col overflow-hidden">
      <div className="h-48 overflow-hidden border-b bg-white">
        {item.imageUrl ? <img
          src={item.imageUrl} 
          alt={sample ? `Illustrative photo of ${item.title.toLowerCase()}` : item.title}
          loading="lazy"
          className="h-full w-full object-contain p-3"
        /> : <div className="grid h-full place-items-center text-sm text-muted-foreground">No photo available</div>}
      </div>
      <CardContent className="flex flex-1 flex-col p-4">
        <h3 className="font-semibold text-lg mb-1">{item.title}</h3>
        <div className="flex items-center text-sm text-gray-500 mb-2">
          <MapPin className="h-3.5 w-3.5 mr-1" />
          <span>{item.location}</span>
        </div>
        <div className="flex items-center text-sm text-gray-500 mb-3">
          <Clock className="h-3.5 w-3.5 mr-1" />
          <time dateTime={item.date ?? undefined}>{dateLabel}</time>
        </div>
        <p className="text-sm text-gray-600 line-clamp-2 mb-4">{item.description}</p>
        <Button 
          variant="outline"
          className="mt-auto w-full"
          onClick={() => setShowDetails(true)}
        >
          View Details
        </Button>
      </CardContent>
      
      <Dialog open={showDetails} onOpenChange={setShowDetails}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>{item.title}</DialogTitle>
            <DialogDescription>{sample ? "Sample listing with an illustrative photo" : "Found item details"}</DialogDescription>
          </DialogHeader>
          
          <div className="space-y-4 py-4">
            {item.imageUrl && <div className="h-56 overflow-hidden rounded-lg">
              <img 
                src={item.imageUrl} 
                alt={item.title} 
                className="h-full w-full object-contain p-3"
              />
            </div>}
            
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label className="text-gray-500">Location Found</Label>
                <p className="font-medium">{item.location}</p>
              </div>
              <div>
                <Label className="text-gray-500">Date Found</Label>
                <time className="font-medium" dateTime={item.date ?? undefined}>{dateLabel}</time>
              </div>
            </div>
            
            <div>
              <Label className="text-gray-500">Description</Label>
              <p className="text-gray-800">{item.description}</p>
            </div>
            
            <p className="rounded-xl bg-muted p-4 text-sm text-muted-foreground">
              {sample ? "This listing is for demonstration." : "Ask staff at the station listed above for assistance. Be ready to describe the item."}
            </p>
          </div>
          
          <DialogFooter>
            <Button onClick={() => setShowDetails(false)}>Close</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </Card>
  );
};

const LostFoundPage = () => {
  const { toast } = useToast();
  const { language, selectLanguage } = useRiderLanguage();
  const bn = language === "bn";
  const [tab, setTab] = useState("found");
  const [reports, setReports] = useState<LostReport[]>([]);
  const [reportError, setReportError] = useState("");
  const [reportsLoading, setReportsLoading] = useState(false);

  useEffect(() => {
    if (tab !== "reports") return;
    const controller = new AbortController();
    setReportsLoading(true);
    setReportError("");
    apiRequest<LostReport[]>("lost-reports/", { signal: controller.signal })
      .then(setReports)
      .catch((error: Error) => {
        if (!controller.signal.aborted) setReportError(error.message);
      })
      .finally(() => {
        if (!controller.signal.aborted) setReportsLoading(false);
      });
    return () => controller.abort();
  }, [tab]);
  const [searchTerm, setSearchTerm] = useState("");
  const [reportFormData, setReportFormData] = useState({
    category: "other",
    title: "",
    description: "",
    location: "",
    date: "",
    contact: "",
  });
  const [items, setItems] = useState<FoundItem[] | null>(null);
  const [loadError, setLoadError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    apiRequest<FoundItemRecord[]>("lost-items/", { signal: controller.signal })
      .then(records => setItems(records.map(record => ({
        id: String(record.id), title: record.title, description: record.description,
        location: record.location, imageUrl: record.image_url, date: record.found_at,
      }))))
      .catch((error: Error) => {
        if (!controller.signal.aborted) setLoadError(error.message);
      });
    return () => controller.abort();
  }, []);

  const sample = items?.length === 0;
  const query = searchTerm.trim().toLowerCase();
  const filteredItems = (sample ? lostItemsData : items ?? []).filter(item =>
    [item.title, item.description, item.location].some(value => value.toLowerCase().includes(query))
  );

  const handleReportSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setSubmitting(true);
    try {
      const report = await apiRequest<LostReport>("lost-reports/", {
        method: "POST",
        body: JSON.stringify({ ...reportFormData, date: reportFormData.date || null }),
      });
      setReports(current => [report, ...current]);
      setTab("reports");
      toast({ title: bn ? "রিপোর্ট জমা হয়েছে" : "Lost item report saved", description: report.reference });
      setReportFormData({ category: "other", title: "", description: "", location: "", date: "", contact: "" });
    } catch (error) {
      toast({ title: "Could not save report", description: (error as Error).message, variant: "destructive" });
    } finally {
      setSubmitting(false);
    }
  };

  const handleReportFormChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setReportFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  return (
    <Layout isLoggedIn={true}>
      <div className="metro-page" lang={language}>
        <div className="mb-8 flex flex-wrap items-start justify-between gap-4">
          <div>
            <h1 className="metro-page-title">{bn ? "হারানো ও প্রাপ্তি" : "Lost & Found"}</h1>
            <p className="mt-2 text-muted-foreground">{bn ? "?????? ????? ??????, ??????? ???? ?? ??????? ??????" : "Find an item, report a loss, or track your report."}</p>
          </div>
          <RiderLanguageSelect language={language} onChange={selectLanguage} />
        </div>

        <Tabs value={tab} onValueChange={setTab} className="space-y-6">
          <div className="flex flex-col md:flex-row md:justify-between md:items-center gap-4">
            <TabsList className="grid w-full md:w-auto grid-cols-3">
              <TabsTrigger value="found">{bn ? "পাওয়া জিনিস" : "Found Items"}</TabsTrigger>
              <TabsTrigger value="report">{bn ? "রিপোর্ট করুন" : "Report Lost Item"}</TabsTrigger>
              <TabsTrigger value="reports">{bn ? "আমার রিপোর্ট" : "My reports"}</TabsTrigger>
            </TabsList>
            
            {tab === "found" && <div className="relative w-full md:w-72">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={16} />
              <Input
                aria-label="Search found items"
                placeholder={bn ? "পাওয়া জিনিস খুঁজুন…" : "Search found items..."}
                className="pl-9"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>}
          </div>
          
          <TabsContent value="found" className="space-y-4">
            {sample && <p className="text-sm text-muted-foreground">No live listings. These examples use illustrative photos.</p>}
            {loadError ? <p role="alert" className="text-destructive">{loadError}</p> : items === null ? (
              <p role="status" className="text-muted-foreground">Loading found items?</p>
            ) : filteredItems.length > 0 ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {filteredItems.map((item) => (
                  <LostFoundItem key={item.id} item={item} sample={sample} />
                ))}
              </div>
            ) : (
              <div className="text-center p-12 bg-gray-50 rounded-lg">
                <p className="text-gray-500">No items found matching your search.</p>
                <Button variant="link" onClick={() => setSearchTerm("")}>
                  Clear search
                </Button>
              </div>
            )}
          </TabsContent>
          
          <TabsContent value="reports">
            {reportsLoading ? <p role="status">{bn ? "লোড হচ্ছে…" : "Loading reports…"}</p> :
              reportError ? <p role="alert" className="text-destructive">{reportError}</p> :
              reports.length ? <ul className="grid gap-3 sm:grid-cols-2">
                {reports.map(report => <li key={report.id} className="rounded-3xl border bg-card p-5">
                  <p className="text-sm font-medium text-muted-foreground">{report.reference}</p>
                  <h2 className="mt-1 text-xl font-semibold">{report.title}</h2>
                  <p className="mt-1 text-sm text-muted-foreground">{report.location}</p>
                  <p className="mt-3 inline-flex rounded-full bg-accent px-3 py-1 text-sm font-semibold">{reportStatuses[report.status][language]}</p>
                  {report.match_station && <p className="mt-2 text-sm">{bn ? "সম্ভাব্য মিলের জন্য এই স্টেশনের কর্মীদের সঙ্গে যোগাযোগ করুন:" : "Ask station staff about the possible match at"} {report.match_station}.</p>}
                </li>)}
              </ul> : <p className="rounded-3xl border bg-card p-6">{bn ? "এখনও কোনো রিপোর্ট নেই।" : "You haven’t submitted any reports yet."}</p>}
          </TabsContent>

          <TabsContent value="report">
            <Card>
              <CardHeader>
                <CardTitle>{bn ? "হারানো জিনিসের রিপোর্ট" : "Report a Lost Item"}</CardTitle>
                <CardDescription>
                  Fill out the form below to report something you've lost on the metro
                </CardDescription>
              </CardHeader>
              <CardContent>
                <form onSubmit={handleReportSubmit} className="space-y-6">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="space-y-2">
                      <Label htmlFor="title">{bn ? "জিনিসের নাম" : "Item Name"}</Label>
                      <Input
                        id="title"
                        name="title"
                        placeholder="e.g., Blue Wallet"
                        value={reportFormData.title}
                        onChange={handleReportFormChange}
                        required
                      />
                    </div>
                    
                    <div className="space-y-2">
                      <Label htmlFor="location">Last Seen Location</Label>
                      <Input
                        id="location"
                        name="location"
                        placeholder="e.g., Uttara North Station"
                        value={reportFormData.location}
                        onChange={handleReportFormChange}
                        required
                      />
                    </div>
                    
                    <div className="space-y-2">
                      <Label htmlFor="date">{bn ? "হারানোর তারিখ" : "Date Lost"}</Label>
                      <Input
                        id="date"
                        name="date"
                        type="date"
                        value={reportFormData.date}
                        onChange={handleReportFormChange}
                        required
                      />
                    </div>
                    
                    <div className="space-y-2">
                      <Label htmlFor="contact">{bn ? "যোগাযোগের নম্বর" : "Contact Number"}</Label>
                      <Input
                        id="contact"
                        name="contact"
                        placeholder="Your phone number"
                        value={reportFormData.contact}
                        onChange={handleReportFormChange}
                        required
                      />
                    </div>
                  </div>
                  
                  <div className="space-y-2">
                    <Label htmlFor="description">{bn ? "জিনিসের বিবরণ" : "Item Description"}</Label>
                    <Textarea
                      id="description"
                      name="description"
                      placeholder="Provide a detailed description of the lost item..."
                      className="min-h-[120px]"
                      value={reportFormData.description}
                      onChange={handleReportFormChange}
                      required
                    />
                  </div>
                  
                  <label className="grid gap-2 text-sm font-medium">
                    {bn ? "জিনিসের ধরন" : "Item category"}
                    <select className="min-h-11 rounded-xl border border-input bg-card px-3" value={reportFormData.category}
                      onChange={event => setReportFormData(current => ({ ...current, category: event.target.value }))}>
                      {itemCategories.map(([value, english, bangla]) => <option key={value} value={value}>{bn ? bangla : english}</option>)}
                    </select>
                  </label>
                  <div className="flex justify-end">
                    <Button type="submit" disabled={submitting}>{submitting ? (bn ? "জমা হচ্ছে…" : "Saving…") : (bn ? "রিপোর্ট জমা দিন" : "Submit Report")}</Button>
                  </div>
                </form>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </Layout>
  );
};

export default LostFoundPage;
