import { stations } from "@/lib/metro-operations";
import { apiRequest } from "@/lib/api-config";

import { useState } from "react";
import Layout from "@/components/layout/Layout";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  AlertCircle,
  Check,
  MessageSquare,
  Star,
  ThumbsUp,
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";

// Star rating component
const StarRating = ({ rating, setRating }: { rating: number; setRating: (value: number) => void }) => {
  return (
    <div role="group" aria-label="Your rating" className="flex flex-wrap gap-1">
      {[1, 2, 3, 4, 5].map((star) => (
        <button
          key={star}
          type="button"
          className="grid h-11 w-11 place-items-center rounded-lg focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-700"
          aria-label={star === 1 ? "1 star" : `${star} stars`}
          aria-pressed={star === rating}
          onClick={() => setRating(star)}
        >
          <Star
            aria-hidden="true"
            className={`h-8 w-8 ${
              star <= rating ? "text-yellow-400 fill-yellow-400" : "text-gray-300"
            }`}
          />
        </button>
      ))}
    </div>
  );
};

const FeedbackPage = () => {
  const { toast } = useToast();
  const [submitting, setSubmitting] = useState(false);
  const [activeTab, setActiveTab] = useState("review");
  const [rating, setRating] = useState(0);
  
  const [reviewForm, setReviewForm] = useState({
    comment: "",
  });
  
  const [complaintForm, setComplaintForm] = useState({
    location: "",
    title: "",
    description: "",
    urgency: "medium",
  });
  
  const [suggestionForm, setSuggestionForm] = useState({
    title: "",
    description: "",
  });
  
  const submit = async (path: string, data: object, onSuccess: () => void) => {
    setSubmitting(true);
    try {
      await apiRequest(path, { method: "POST", body: JSON.stringify(data) });
      onSuccess();
    } catch (error) {
      toast({ title: "Could not submit", description: (error as Error).message, variant: "destructive" });
    } finally {
      setSubmitting(false);
    }
  };

  const handleReviewSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    if (!rating) {
      toast({ title: "Select a rating", variant: "destructive" });
      return;
    }
    return submit("feedback/", { rating, comment: reviewForm.comment }, () => {
      toast({ title: "Review saved" });
      setRating(0);
      setReviewForm({ comment: "" });
    });
  };

  const handleComplaintSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    return submit("complaints/", complaintForm, () => {
      toast({ title: "Complaint saved" });
      setComplaintForm({ location: "", title: "", description: "", urgency: "medium" });
    });
  };

  const handleSuggestionSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    return submit("suggestions/", suggestionForm, () => {
      toast({ title: "Suggestion saved" });
      setSuggestionForm({ title: "", description: "" });
    });
  };

  return (
    <Layout isLoggedIn={true}>
      <div className="metro-page">
        <div className="mb-8">
          <h1 className="metro-page-title">Feedback & Suggestions</h1>
          <p className="mt-2 text-gray-600">Share your experience and help us improve</p>
        </div>
        
        <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
          <TabsList className="grid w-full md:w-auto grid-cols-3">
            <TabsTrigger value="review">
              <ThumbsUp className="h-4 w-4 mr-2" /> Review
            </TabsTrigger>
            <TabsTrigger value="complaint">
              <AlertCircle className="h-4 w-4 mr-2" /> Complaint
            </TabsTrigger>
            <TabsTrigger value="suggestion">
              <MessageSquare className="h-4 w-4 mr-2" /> Suggestion
            </TabsTrigger>
          </TabsList>
          
          <TabsContent value="review">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <Card className="md:col-span-2">
                <CardHeader>
                  <CardTitle>Share Your Experience</CardTitle>
                  <CardDescription>
                    Tell us about your journey with Dhaka Metro Rail
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <form onSubmit={handleReviewSubmit} className="space-y-6">
                    <div className="space-y-3">
                      <p className="text-sm font-medium">Your rating</p>
                      <StarRating rating={rating} setRating={setRating} />
                    </div>
                    
                    <div className="space-y-3">
                      <Label htmlFor="comment">Comments (optional)</Label>
                      <Textarea
                        id="comment"
                        placeholder="Share your experience with us..."
                        className="min-h-[120px]"
                        value={reviewForm.comment}
                        onChange={(e) => setReviewForm({ comment: e.target.value })}
                      />
                    </div>
                    
                    <div className="flex justify-end">
                      <Button type="submit" disabled={submitting} className="bg-metro-green">
                        Submit Review
                      </Button>
                    </div>
                  </form>
                </CardContent>
              </Card>
              
              <Card className="h-fit">
                <CardHeader>
                  <CardTitle>Why Your Review Matters</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    <div className="flex items-start">
                      <div className="mt-1 mr-4 rounded-full bg-green-100 p-1">
                        <Check className="h-4 w-4 text-metro-green" />
                      </div>
                      <p className="text-sm text-gray-600">
                        Your feedback helps us improve our services and passenger experience
                      </p>
                    </div>
                    
                    <div className="flex items-start">
                      <div className="mt-1 mr-4 rounded-full bg-green-100 p-1">
                        <Check className="h-4 w-4 text-metro-green" />
                      </div>
                      <p className="text-sm text-gray-600">
                        We review all feedback to identify areas for improvement
                      </p>
                    </div>
                    
                    <div className="flex items-start">
                      <div className="mt-1 mr-4 rounded-full bg-green-100 p-1">
                        <Check className="h-4 w-4 text-metro-green" />
                      </div>
                      <p className="text-sm text-gray-600">
                        Your constructive criticism helps Dhaka Metro serve you better
                      </p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>
          </TabsContent>
          
          <TabsContent value="complaint">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <Card className="md:col-span-2">
                <CardHeader>
                  <CardTitle>File a Complaint</CardTitle>
                  <CardDescription>
                    Let us know about any issues you experienced
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <form onSubmit={handleComplaintSubmit} className="space-y-6">
                    <label className="grid gap-2 text-sm font-medium">Station (optional)
                      <select className="min-h-11 rounded-xl border border-input bg-card px-3" value={complaintForm.location}
                        onChange={event => setComplaintForm(current => ({ ...current, location: event.target.value }))}>
                        <option value="">No station specified</option>
                        {stations.map(([name]) => <option key={name} value={name}>{name}</option>)}
                      </select>
                    </label>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      <div className="space-y-3">
                        <Label htmlFor="complaint-title">Subject</Label>
                        <Input
                          id="complaint-title"
                          placeholder="Brief title for your complaint"
                          value={complaintForm.title}
                          onChange={(e) => setComplaintForm({...complaintForm, title: e.target.value})}
                          required
                        />
                      </div>
                      
                      <div className="space-y-3">
                        <Label htmlFor="urgency">Urgency Level</Label>
                        <Select 
                          value={complaintForm.urgency}
                          onValueChange={(value) => setComplaintForm({...complaintForm, urgency: value})}
                        >
                          <SelectTrigger id="urgency">
                            <SelectValue placeholder="Select urgency level" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="low">Low - General Feedback</SelectItem>
                            <SelectItem value="medium">Medium - Requires Attention</SelectItem>
                            <SelectItem value="high">High - Urgent Issue</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                    </div>
                    
                    <div className="space-y-3">
                      <Label htmlFor="complaint-description">Description</Label>
                      <Textarea
                        id="complaint-description"
                        placeholder="Please provide detailed information about the issue..."
                        className="min-h-[150px]"
                        value={complaintForm.description}
                        onChange={(e) => setComplaintForm({...complaintForm, description: e.target.value})}
                        required
                      />
                    </div>
                    
                    <div className="flex justify-end">
                      <Button type="submit" disabled={submitting} className="bg-metro-green">
                        Submit Complaint
                      </Button>
                    </div>
                  </form>
                </CardContent>
              </Card>
              
              <Card className="h-fit">
                <CardHeader>
                  <CardTitle>Complaint Information</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4 text-sm text-gray-600">
                    <p>
                      All complaints are reviewed by our customer service team within 24-48 hours.
                    </p>
                    <p>
                      For urgent matters requiring immediate attention, please call our customer 
                      service hotline at +880 1234-567890.
                    </p>
                    <p>
                      Please provide as much detail as possible to help us address your concerns effectively.
                    </p>
                  </div>
                </CardContent>
              </Card>
            </div>
          </TabsContent>
          
          <TabsContent value="suggestion">
            <Card>
              <CardHeader>
                <CardTitle>Make a Suggestion</CardTitle>
                <CardDescription>
                  Share your ideas on how we can improve our services
                </CardDescription>
              </CardHeader>
              <CardContent>
                <form onSubmit={handleSuggestionSubmit} className="space-y-6">
                  <div className="space-y-3">
                    <Label htmlFor="suggestion-title">Suggestion Title</Label>
                    <Input
                      id="suggestion-title"
                      placeholder="Brief title for your suggestion"
                      value={suggestionForm.title}
                      onChange={(e) => setSuggestionForm({...suggestionForm, title: e.target.value})}
                      required
                    />
                  </div>
                  
                  <div className="space-y-3">
                    <Label htmlFor="suggestion-description">Description</Label>
                    <Textarea
                      id="suggestion-description"
                      placeholder="Please describe your suggestion in detail..."
                      className="min-h-[150px]"
                      value={suggestionForm.description}
                      onChange={(e) => setSuggestionForm({...suggestionForm, description: e.target.value})}
                      required
                    />
                  </div>
                  
                  <div className="flex justify-end">
                    <Button type="submit" disabled={submitting} className="bg-metro-green">
                      Submit Suggestion
                    </Button>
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

export default FeedbackPage;
