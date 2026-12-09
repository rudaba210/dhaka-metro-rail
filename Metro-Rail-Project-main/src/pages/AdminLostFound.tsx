import { itemCategories } from "@/lib/metro-operations";
import { reportStatuses, type LostReport, type ReportStatus } from "@/lib/rider-language";
import { apiRequest } from "@/lib/api-config";
import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { format } from "date-fns";

// UI Components
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  CardFooter,
} from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCaption,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogFooter,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@/components/ui/tabs";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { toast } from "react-hot-toast";
import { 
  Search, 
  Filter, 
  Download, 
  MoreHorizontal, 
  CheckCircle, 
  XCircle, 
  MapPin, 
  Calendar, 
  Upload, 
  Image as ImageIcon,
  Plus 
} from "lucide-react";
import Layout from "@/components/layout/Layout";

// Types
interface LostItem {
  id: string;
  title: string;
  description: string;
  imageUrl: string | null;
  location: string;
  date: string | null;
  status: "claimed" | "unclaimed";
  postedBy?: {
    id: string;
    name: string;
  };

}

type FoundRecord = {
  id: number; title: string; description: string; image_url: string | null;
  location: string; found_at: string | null; status: LostItem["status"]; posted_by_name: string;
};
const readItem = (record: FoundRecord): LostItem => ({
  id: String(record.id), title: record.title, description: record.description,
  imageUrl: record.image_url, location: record.location, date: record.found_at,
  status: record.status, postedBy: { id: "", name: record.posted_by_name },
});

const AdminLostFound: React.FC = () => {
  const navigate = useNavigate();
  const [isLoading, setIsLoading] = useState(true);
  const [reports, setReports] = useState<LostReport[]>([]);
  const [loadError, setLoadError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [lostItems, setLostItems] = useState<LostItem[]>([]);
  const [userData, setUserData] = useState<any>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [activeTab, setActiveTab] = useState("items");
  const [selectedItem, setSelectedItem] = useState<LostItem | null>(null);
  const [isDetailsDialogOpen, setIsDetailsDialogOpen] = useState(false);
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false);
  
  // New item form state
  const [newItem, setNewItem] = useState({
    category: "other",
    title: "",
    description: "",
    location: "",
    imageFile: null as File | null,
    imagePreview: ""
  });

  // Check if user is logged in and is admin
  useEffect(() => {
    const userDataStr = localStorage.getItem("user");
    if (!userDataStr) {
      toast.error("Please login to access admin panel");
      navigate("/login");
      return;
    }

    try {
      const parsedUserData = JSON.parse(userDataStr);
      setUserData(parsedUserData);
      
      // Check if user is admin
      if (!parsedUserData.isAdmin) {
        toast.error("You do not have permission to access the admin panel");
        navigate("/dashboard");
        return;
      }
      
      setIsAdmin(true);
    } catch (error) {
      console.error("Error parsing user data:", error);
      toast.error("Error loading user data");
      navigate("/login");
    }
  }, [navigate]);

  // Fetch all lost items
  useEffect(() => {
    if (!userData || !isAdmin) return;

    const controller = new AbortController();
    const options = { signal: controller.signal };
    Promise.all([
      apiRequest<FoundRecord[]>("lost-items/", options),
      apiRequest<LostReport[]>("admin/lost-reports/", options),
    ]).then(([items, userReports]) => {
      setLostItems(items.map(readItem));
      setReports(userReports);
    }).catch((error: Error) => {
      if (!controller.signal.aborted) setLoadError(error.message);
    }).finally(() => {
      if (!controller.signal.aborted) setIsLoading(false);
    });
    return () => controller.abort();
  }, [userData, isAdmin]);

  // Filter lost items based on search term and status
  const filteredItems = lostItems.filter((item) => {
    const matchesSearch =
      item.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
      item.description.toLowerCase().includes(searchTerm.toLowerCase()) ||
      item.location.toLowerCase().includes(searchTerm.toLowerCase());

    const matchesStatus =
      statusFilter === "all" || item.status === statusFilter;

    return matchesSearch && matchesStatus;
  });

  // Format date string
  const formatDate = (dateString: string | null) => {
    return dateString ? format(new Date(dateString), "PPP p") : "Date unavailable";
  };

  const handleStatusChange = async (itemId: string, status: LostItem["status"]) => {
    try {
      const updated = readItem(await apiRequest<FoundRecord>(`lost-items/${itemId}/`, {
        method: "PATCH", body: JSON.stringify({ status }),
      }));
      setLostItems(current => current.map(item => item.id === itemId ? updated : item));
      setSelectedItem(current => current?.id === itemId ? updated : current);
      toast.success(`Item marked ${status}`);
    } catch (error) {
      toast.error((error as Error).message);
    }
  };

  const updateReport = async (id: number, status: ReportStatus) => {
    try {
      const updated = await apiRequest<LostReport>(`admin/lost-reports/${id}/`, {
        method: "PATCH", body: JSON.stringify({ status }),
      });
      setReports(current => current.map(report => report.id === id ? updated : report));
      toast.success("Report status saved");
    } catch (error) {
      toast.error((error as Error).message);
    }
  };

  // Export to CSV
  const exportToCSV = () => {
    let csvContent = "ID,Title,Description,Location,Date,Status\n";
    
    filteredItems.forEach((item) => {
      csvContent += `${item.id},${item.title},"${item.description}",${item.location},${item.date},${item.status}\n`;
    });
    
    // Create download link
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute("download", `lost-items-${new Date().toISOString()}.csv`);
    link.style.visibility = "hidden";
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Handle viewing item details
  const viewItemDetails = (item: LostItem) => {
    setSelectedItem(item);
    setIsDetailsDialogOpen(true);
  };

  // Handle image upload
  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      setNewItem({
        ...newItem,
        imageFile: file,
        imagePreview: URL.createObjectURL(file)
      });
    }
  };

  // Handle form input changes
  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setNewItem({
      ...newItem,
      [name]: value
    });
  };

  useEffect(() => {
    const preview = newItem.imagePreview;
    return () => {
      if (preview) URL.revokeObjectURL(preview);
    };
  }, [newItem.imagePreview]);

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setSubmitting(true);
    try {
      const data = new FormData();
      data.append("title", newItem.title);
      data.append("category", newItem.category);
      data.append("description", newItem.description);
      data.append("location", newItem.location);
      data.append("status", "unclaimed");
      if (newItem.imageFile) data.append("image_url", newItem.imageFile);
      const item = readItem(await apiRequest<FoundRecord>("lost-items/", { method: "POST", body: data }));
      setLostItems(current => [item, ...current]);
      setNewItem({ category: "other", title: "", description: "", location: "", imageFile: null, imagePreview: "" });
      setIsAddDialogOpen(false);
      toast.success("Found item saved");
    } catch (error) {
      toast.error((error as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  // Status badge component
  const StatusBadge = ({ status }: { status: string }) => {
    if (status === "claimed") {
      return (
        <Badge className="bg-green-500 text-white">
          <CheckCircle className="w-3 h-3 mr-1" />
          Claimed
        </Badge>
      );
    }
    return (
      <Badge variant="outline" className="text-blue-500 border-blue-500">
        <XCircle className="w-3 h-3 mr-1" />
        Unclaimed
      </Badge>
    );
  };

  // Loading state
  if (isLoading) {
    return (
      <Layout isLoggedIn={true}>
        <div className="metro-page">
          <Card>
            <CardHeader>
              <CardTitle className="text-2xl">Admin Dashboard</CardTitle>
              <CardDescription>Loading lost & found data...</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {[1, 2, 3, 4].map((i) => (
                <div key={i} className="flex flex-col space-y-2">
                  <Skeleton className="h-4 w-[250px]" />
                  <Skeleton className="h-4 w-full" />
                </div>
              ))}
            </CardContent>
          </Card>
        </div>
      </Layout>
    );
  }

  return (
    <Layout isLoggedIn={true}>
      <div className="metro-page">
        <div className="mb-6 flex flex-wrap items-start justify-between gap-4">
          <div>
            <h1 className="metro-page-title">Lost & Found Management</h1>
            <p className="mt-2 text-gray-600">Manage lost items and post new found items</p>
          </div>
          <Button 
            onClick={() => setIsAddDialogOpen(true)}
            className="bg-metro-green"
          >
            <Plus className="mr-2 h-4 w-4" />
            Add New Found Item
          </Button>
        </div>

        {loadError && <p role="alert" className="mb-4 text-destructive">{loadError}</p>}
        <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
          <div className="flex flex-col md:flex-row md:justify-between md:items-center gap-4">
            <TabsList className="grid w-full md:w-auto grid-cols-2">
              <TabsTrigger value="items">Lost Items</TabsTrigger>
              <TabsTrigger value="reports">User Reports</TabsTrigger>
            </TabsList>
            
            <div className="flex flex-col md:flex-row gap-2">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={16} />
                <Input
                  placeholder="Search items..."
                  className="pl-9 w-full md:w-64"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                />
              </div>
              <Select
                value={statusFilter}
                onValueChange={setStatusFilter}
              >
                <SelectTrigger className="w-[180px]">
                  <Filter className="h-4 w-4 mr-2" />
                  <SelectValue placeholder="Filter by status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Items</SelectItem>
                  <SelectItem value="unclaimed">Unclaimed</SelectItem>
                  <SelectItem value="claimed">Claimed</SelectItem>
                </SelectContent>
              </Select>
              <Button
                variant="outline"
                onClick={exportToCSV}
                disabled={filteredItems.length === 0}
              >
                <Download className="h-4 w-4 mr-2" />
                Export
              </Button>
            </div>
          </div>
          
          <TabsContent value="items" className="space-y-6">
            <Card>
              <CardContent className="p-0">
                {filteredItems.length > 0 ? (
                  <Table className="min-w-[720px]">
                    <TableCaption>
                      List of {statusFilter === "all" ? "all" : statusFilter} lost items
                    </TableCaption>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Image</TableHead>
                        <TableHead>Title</TableHead>
                        <TableHead>Location</TableHead>
                        <TableHead>Date Found</TableHead>
                        <TableHead>Status</TableHead>
                        <TableHead>Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {filteredItems.map((item) => (
                        <TableRow key={item.id}>
                          <TableCell>
                            <div className="h-12 w-12 rounded-md overflow-hidden">
                              <img 
                                src={item.imageUrl ?? undefined}
                                alt={item.title} 
                                className="h-full w-full object-cover" 
                              />
                            </div>
                          </TableCell>
                          <TableCell className="font-medium">{item.title}</TableCell>
                          <TableCell>
                            <div className="flex items-center">
                              <MapPin className="h-4 w-4 mr-1 text-gray-500" />
                              {item.location}
                            </div>
                          </TableCell>
                          <TableCell>
                            <div className="flex items-center">
                              <Calendar className="h-4 w-4 mr-1 text-gray-500" />
                              {formatDate(item.date)}
                            </div>
                          </TableCell>
                          <TableCell>
                            <StatusBadge status={item.status} />
                          </TableCell>
                          <TableCell>
                            <DropdownMenu>
                              <DropdownMenuTrigger asChild>
                                <Button variant="ghost" className="h-8 w-8 p-0">
                                  <MoreHorizontal className="h-4 w-4" />
                                </Button>
                              </DropdownMenuTrigger>
                              <DropdownMenuContent align="end">
                                <DropdownMenuLabel>Actions</DropdownMenuLabel>
                                <DropdownMenuItem onClick={() => viewItemDetails(item)}>
                                  View Details
                                </DropdownMenuItem>
                                <DropdownMenuSeparator />
                                {item.status === "unclaimed" ? (
                                  <DropdownMenuItem onClick={() => handleStatusChange(item.id, "claimed")}>
                                    Mark as Claimed
                                  </DropdownMenuItem>
                                ) : (
                                  <DropdownMenuItem onClick={() => handleStatusChange(item.id, "unclaimed")}>
                                    Mark as Unclaimed
                                  </DropdownMenuItem>
                                )}
                              </DropdownMenuContent>
                            </DropdownMenu>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                ) : (
                  <div className="text-center py-12">
                    <p className="text-gray-500">No lost items found matching your criteria.</p>
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>
          
          <TabsContent value="reports" className="space-y-6">
            <Card>
              <CardContent className="p-6">
                {reports.length ? (
                  <Table className="min-w-[720px]">
                    <TableHeader><TableRow>
                      <TableHead>Item</TableHead><TableHead>Location</TableHead>
                      <TableHead>Date lost</TableHead><TableHead>Contact</TableHead><TableHead>Status</TableHead>
                    </TableRow></TableHeader>
                    <TableBody>
                      {reports.map(report => <TableRow key={report.id}>
                        <TableCell><strong>{report.title}</strong><p>{report.description}</p><p className="text-muted-foreground">{report.reference}</p></TableCell>
                        <TableCell>{report.location || "Not provided"}</TableCell>
                        <TableCell>{report.date || "Not provided"}</TableCell>
                        <TableCell>{report.contact}</TableCell>
                        <TableCell><select aria-label={`Status for ${report.reference}`} value={report.status}
                          onChange={event => void updateReport(report.id, event.target.value as ReportStatus)}
                          className="min-h-11 rounded-xl border border-input bg-card px-3">
                          {(Object.entries(reportStatuses)).map(([value, labels]) =>
                            <option key={value} value={value}>{labels.en}</option>)}
                        </select></TableCell>
                      </TableRow>)}
                    </TableBody>
                  </Table>
                ) : <p className="py-12 text-center text-muted-foreground">No lost item reports yet.</p>}
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
      
      {/* Details Dialog */}
      <Dialog
        open={isDetailsDialogOpen}
        onOpenChange={setIsDetailsDialogOpen}
      >
        <DialogContent className="max-w-md">
          {selectedItem && (
            <>
              <DialogHeader>
                <DialogTitle>{selectedItem.title}</DialogTitle>
                <DialogDescription>
                  Item details and information
                </DialogDescription>
              </DialogHeader>
              
              <div className="space-y-4 py-2">
                <div className="h-48 w-full rounded-md overflow-hidden mb-4">
                  <img 
                    src={selectedItem.imageUrl ?? undefined}
                    alt={selectedItem.title} 
                    className="h-full w-full object-cover" 
                  />
                </div>
                
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label className="text-sm text-gray-500">Location</Label>
                    <p className="font-medium">{selectedItem.location}</p>
                  </div>
                  
                  <div>
                    <Label className="text-sm text-gray-500">Date Found</Label>
                    <p className="font-medium">{formatDate(selectedItem.date)}</p>
                  </div>
                  
                  <div>
                    <Label className="text-sm text-gray-500">Status</Label>
                    <div className="mt-1">
                      <StatusBadge status={selectedItem.status} />
                    </div>
                  </div>
                  
                  <div>
                    <Label className="text-sm text-gray-500">Posted By</Label>
                    <p className="font-medium">{selectedItem.postedBy?.name || "N/A"}</p>
                  </div>
                </div>
                
                <div>
                  <Label className="text-sm text-gray-500">Description</Label>
                  <p className="mt-1">{selectedItem.description}</p>
                </div>
                
              </div>
              
              <DialogFooter>
                <Button 
                  variant="outline" 
                  onClick={() => setIsDetailsDialogOpen(false)}
                >
                  Close
                </Button>
                
                {selectedItem.status === "unclaimed" ? (
                  <Button 
                    onClick={() => {
                      handleStatusChange(selectedItem.id, "claimed");
                      setIsDetailsDialogOpen(false);
                    }}
                  >
                    Mark as Claimed
                  </Button>
                ) : (
                  <Button 
                    variant="outline"
                    onClick={() => {
                      handleStatusChange(selectedItem.id, "unclaimed");
                      setIsDetailsDialogOpen(false);
                    }}
                  >
                    Mark as Unclaimed
                  </Button>
                )}
              </DialogFooter>
            </>
          )}
        </DialogContent>
      </Dialog>
      
      {/* Add New Item Dialog */}
      <Dialog
        open={isAddDialogOpen}
        onOpenChange={setIsAddDialogOpen}
      >
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Add New Found Item</DialogTitle>
            <DialogDescription>
              Enter the details of the item found in the metro station
            </DialogDescription>
          </DialogHeader>
          
          <form onSubmit={handleSubmit} className="space-y-4 py-2">
            <label className="grid gap-2 text-sm font-medium">Item category
              <select className="min-h-11 rounded-xl border border-input bg-card px-3" value={newItem.category}
                onChange={event => setNewItem(current => ({ ...current, category: event.target.value }))}>
                {itemCategories.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
              </select>
            </label>
            <div className="space-y-2">
              <Label htmlFor="title">Item Title</Label>
              <Input
                id="title"
                name="title"
                placeholder="e.g., Black Wallet, Blue Backpack"
                value={newItem.title}
                onChange={handleInputChange}
                required
              />
            </div>
            
            <div className="space-y-2">
              <Label htmlFor="location">Location Found</Label>
              <Input
                id="location"
                name="location"
                placeholder="e.g., Uttara North Station, Train Car #5"
                value={newItem.location}
                onChange={handleInputChange}
                required
              />
            </div>
            
            <div className="space-y-2">
              <Label htmlFor="description">Item Description</Label>
              <Textarea
                id="description"
                name="description"
                placeholder="Detailed description of the item..."
                className="min-h-[80px]"
                value={newItem.description}
                onChange={handleInputChange}
                required
              />
            </div>
            
            <div className="space-y-2">
              <Label htmlFor="image">Item Image</Label>
              <div className="mt-1 flex items-center">
                <label className="block">
                  <span className="sr-only">Choose image</span>
                  <input 
                    id="image"
                    type="file" 
                    accept="image/jpeg,image/png,image/webp"
                    className="hidden"
                    onChange={handleImageChange}
                  />
                  <div className="flex gap-2">
                    <Button 
                      type="button" 
                      variant="outline"
                      onClick={() => document.getElementById('image')?.click()}
                    >
                      <Upload className="h-4 w-4 mr-2" />
                      Upload Image
                    </Button>
                    {newItem.imageFile && (
                      <span className="text-sm text-gray-500 self-center">
                        {newItem.imageFile.name}
                      </span>
                    )}
                  </div>
                </label>
              </div>
              
              {newItem.imagePreview && (
                <div className="mt-2 h-40 w-full overflow-hidden rounded-md border">
                  <img 
                    src={newItem.imagePreview} 
                    alt="Preview" 
                    className="h-full w-full object-cover"
                  />
                </div>
              )}
              
              {!newItem.imagePreview && (
                <div className="mt-2 h-40 w-full rounded-md border border-dashed flex items-center justify-center">
                  <div className="text-center">
                    <ImageIcon className="mx-auto h-10 w-10 text-gray-400" />
                    <p className="mt-1 text-sm text-gray-500">
                      No image uploaded
                    </p>
                  </div>
                </div>
              )}
            </div>
            
            <DialogFooter className="pt-4">
              <Button 
                type="button" 
                variant="outline" 
                onClick={() => setIsAddDialogOpen(false)}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={submitting}>
                Add Item
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </Layout>
  );
};

export default AdminLostFound; 