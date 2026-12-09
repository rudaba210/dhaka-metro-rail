import { API_ORIGIN } from "@/lib/api-config";
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import Layout from "@/components/layout/Layout";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";

const Login = () => {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const { toast } = useToast();
  const navigate = useNavigate();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    
    // Debug log
    
    try {
      const response = await fetch(`${API_ORIGIN}/api/auth/login/`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ 
          email, 
          password 
        }),
      });
      
      // Debug response status
      
      if (response.ok) {
        const data = await response.json();
        
        // Ensure user data is properly formatted
        const userData = {
          ...data.user,
          // Ensure consistent property naming for admin status
          isAdmin: data.user.is_admin || false
        };
        
        // Store token in localStorage
        localStorage.setItem('token', data.token);
        localStorage.setItem('user', JSON.stringify(userData));
        
        toast({
          title: "Login successful",
          description: "Welcome back to Dhaka Metro Rail",
        });
        navigate('/dashboard');
      } else {
        // For debugging: print the error response
        const errorText = await response.text();
        
        try {
          const errorData = JSON.parse(errorText);
          toast({
            title: "Login failed",
            description: errorData.detail || "Invalid email or password. Please try again.",
            variant: "destructive",
          });
        } catch (e) {
          toast({
            title: "Login failed",
            description: "Invalid email or password. Please try again.",
            variant: "destructive",
          });
        }
      }
    } catch (error) {
      toast({
        title: "Login failed",
        description: "Network error. Please try again later.",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Layout>
      <div className="metro-page max-w-lg sm:max-w-lg lg:max-w-lg">
        <div className="metro-auth-card">
          <div className="text-center mb-8">
            <h1 className="metro-page-title">Sign In</h1>
            <p className="mt-2 text-gray-600">Enter your credentials to access your account</p>
          </div>
          
          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="space-y-2">
              <label htmlFor="email" className="block text-sm font-medium text-gray-700">
                Email address
              </label>
              <Input
                id="email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="your@email.com"
                autoComplete="email"
                className="metro-input"
                required
              />
            </div>
            
            <div className="space-y-2">
              <label htmlFor="password" className="block text-sm font-medium text-gray-700">
                Password
              </label>
              <Input
                id="password"
                type="password"
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="metro-input"
                required
              />
            </div>
            
            <Button 
              type="submit" 
              className="w-full bg-metro-green hover:bg-opacity-90"
              disabled={isLoading}
            >
              {isLoading ? "Signing in..." : "Sign In"}
            </Button>
          </form>
          
          <div className="mt-6 text-center">
            <p className="text-gray-600">
              Don't have an account?{" "}
              <Link to="/register" className="text-metro-green hover:underline">
                Create one
              </Link>
            </p>
          </div>
        </div>
      </div>
    </Layout>
  );
};

export default Login;
