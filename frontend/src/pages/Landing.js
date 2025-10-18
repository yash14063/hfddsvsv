import React, { useState, useContext } from "react";
import { useNavigate } from "react-router-dom";
import { AuthContext } from "@/App";
import axios from "axios";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { CheckCircle, AlertTriangle, Shield, Globe, Zap, Users } from "lucide-react";

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const Landing = () => {
  const navigate = useNavigate();
  const { login } = useContext(AuthContext);
  const [showAuth, setShowAuth] = useState(false);
  const [isLogin, setIsLogin] = useState(true);
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    email: "",
    password: "",
    name: "",
    preferred_language: "en",
  });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);

    try {
      const endpoint = isLogin ? "/auth/login" : "/auth/register";
      const payload = isLogin
        ? { email: formData.email, password: formData.password }
        : formData;

      const response = await axios.post(`${API}${endpoint}`, payload);
      login(response.data.access_token, response.data.user);
      toast.success(isLogin ? "Welcome back!" : "Account created successfully!");
      navigate("/dashboard");
    } catch (error) {
      toast.error(error.response?.data?.detail || "Authentication failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-orange-50 via-white to-green-50">
      {/* Hero Section */}
      <nav className="px-6 py-4 flex justify-between items-center">
        <div className="flex items-center gap-2">
          <Shield className="w-8 h-8 text-orange-600" />
          <span className="text-2xl font-bold bg-gradient-to-r from-orange-600 to-green-600 bg-clip-text text-transparent">
            BharatFact
          </span>
        </div>
        <Button
          onClick={() => setShowAuth(true)}
          className="bg-gradient-to-r from-orange-500 to-orange-600 hover:from-orange-600 hover:to-orange-700 text-white px-6 rounded-full"
          data-testid="login-button"
        >
          Login / Sign Up
        </Button>
      </nav>

      <main className="container mx-auto px-6 py-20">
        <div className="max-w-6xl mx-auto">
          {/* Hero Content */}
          <div className="text-center mb-16 animate-fade-in">
            <div className="inline-flex items-center gap-2 bg-orange-100 text-orange-700 px-4 py-2 rounded-full mb-6 text-sm font-medium">
              <Zap className="w-4 h-4" />
              AI-Powered Misinformation Shield
            </div>
            <h1 className="text-5xl sm:text-6xl lg:text-7xl font-bold mb-6 leading-tight">
              Stop
              <span className="bg-gradient-to-r from-orange-600 to-green-600 bg-clip-text text-transparent">
                {" "}Fake News{" "}
              </span>
              <br />
              Before It Spreads
            </h1>
            <p className="text-lg sm:text-xl text-gray-600 mb-8 max-w-3xl mx-auto">
              BharatFact uses advanced AI agents to verify viral messages, fact-check claims,
              and protect your community from misinformation — in your native language.
            </p>
            <div className="flex gap-4 justify-center flex-wrap">
              <Button
                onClick={() => setShowAuth(true)}
                size="lg"
                className="bg-gradient-to-r from-orange-500 to-orange-600 hover:from-orange-600 hover:to-orange-700 text-white px-8 rounded-full text-lg h-14"
                data-testid="get-started-button"
              >
                Get Started Free
              </Button>
              <Button
                variant="outline"
                size="lg"
                className="border-2 border-orange-300 text-orange-700 hover:bg-orange-50 px-8 rounded-full text-lg h-14"
                data-testid="learn-more-button"
              >
                Learn More
              </Button>
            </div>
          </div>

          {/* Features Grid */}
          <div className="grid md:grid-cols-3 gap-8 mb-16">
            <div className="glass p-8 rounded-2xl border border-orange-100 hover:shadow-xl transition-all duration-300" data-testid="feature-instant-verification">
              <div className="w-12 h-12 bg-gradient-to-br from-orange-400 to-orange-500 rounded-xl flex items-center justify-center mb-4">
                <Zap className="w-6 h-6 text-white" />
              </div>
              <h3 className="text-xl font-bold mb-2">Instant Verification</h3>
              <p className="text-gray-600">
                Get fact-checks in seconds using multiple AI agents working in parallel
              </p>
            </div>

            <div className="glass p-8 rounded-2xl border border-green-100 hover:shadow-xl transition-all duration-300" data-testid="feature-multilingual">
              <div className="w-12 h-12 bg-gradient-to-br from-green-400 to-green-500 rounded-xl flex items-center justify-center mb-4">
                <Globe className="w-6 h-6 text-white" />
              </div>
              <h3 className="text-xl font-bold mb-2">Multilingual Support</h3>
              <p className="text-gray-600">
                Available in English, Hindi, Marathi, Tamil — more languages coming soon
              </p>
            </div>

            <div className="glass p-8 rounded-2xl border border-orange-100 hover:shadow-xl transition-all duration-300" data-testid="feature-context-aware">
              <div className="w-12 h-12 bg-gradient-to-br from-orange-400 to-green-500 rounded-xl flex items-center justify-center mb-4">
                <Users className="w-6 h-6 text-white" />
              </div>
              <h3 className="text-xl font-bold mb-2">Context-Aware</h3>
              <p className="text-gray-600">
                Specialized for Indian contexts, local events, and regional misinformation
              </p>
            </div>
          </div>

          {/* How It Works */}
          <div className="bg-white rounded-3xl p-12 shadow-lg border border-gray-100">
            <h2 className="text-3xl font-bold text-center mb-12">How BharatFact Works</h2>
            <div className="grid md:grid-cols-4 gap-8">
              {[
                { step: "1", title: "Submit Content", desc: "Paste any message or link" },
                { step: "2", title: "AI Analysis", desc: "4 specialized agents verify" },
                { step: "3", title: "Truth Score", desc: "Get 0-100 credibility rating" },
                { step: "4", title: "Explanation", desc: "Understand why in your language" },
              ].map((item, idx) => (
                <div key={idx} className="text-center" data-testid={`step-${item.step}`}>
                  <div className="w-16 h-16 bg-gradient-to-br from-orange-400 to-green-500 rounded-full flex items-center justify-center text-white text-2xl font-bold mx-auto mb-4">
                    {item.step}
                  </div>
                  <h4 className="font-bold mb-2">{item.title}</h4>
                  <p className="text-sm text-gray-600">{item.desc}</p>
                </div>
              ))}
            </div>
          </div>

          {/* Trusted By */}
          <div className="text-center mt-16">
            <p className="text-gray-500 mb-4">Trusted by users across India</p>
            <div className="flex justify-center gap-8 flex-wrap opacity-50">
              <div className="text-2xl font-bold">🛡️ Secure</div>
              <div className="text-2xl font-bold">⚡ Fast</div>
              <div className="text-2xl font-bold">🌐 Multilingual</div>
              <div className="text-2xl font-bold">🤖 AI-Powered</div>
            </div>
          </div>
        </div>
      </main>

      {/* Auth Dialog */}
      <Dialog open={showAuth} onOpenChange={setShowAuth}>
        <DialogContent className="sm:max-w-md" data-testid="auth-dialog">
          <DialogHeader>
            <DialogTitle className="text-2xl font-bold">
              {isLogin ? "Welcome Back" : "Create Account"}
            </DialogTitle>
            <DialogDescription>
              {isLogin
                ? "Login to continue verifying facts"
                : "Join thousands protecting their communities"}
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSubmit} className="space-y-4">
            {!isLogin && (
              <div>
                <Label htmlFor="name">Full Name</Label>
                <Input
                  id="name"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  required={!isLogin}
                  placeholder="Enter your name"
                  data-testid="input-name"
                />
              </div>
            )}
            <div>
              <Label htmlFor="email">Email</Label>
              <Input
                id="email"
                type="email"
                value={formData.email}
                onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                required
                placeholder="your@email.com"
                data-testid="input-email"
              />
            </div>
            <div>
              <Label htmlFor="password">Password</Label>
              <Input
                id="password"
                type="password"
                value={formData.password}
                onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                required
                placeholder="Enter password"
                data-testid="input-password"
              />
            </div>
            {!isLogin && (
              <div>
                <Label htmlFor="language">Preferred Language</Label>
                <Select
                  value={formData.preferred_language}
                  onValueChange={(value) =>
                    setFormData({ ...formData, preferred_language: value })
                  }
                >
                  <SelectTrigger data-testid="select-language">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="en">English</SelectItem>
                    <SelectItem value="hi">Hindi (हिन्दी)</SelectItem>
                    <SelectItem value="mr">Marathi (मराठी)</SelectItem>
                    <SelectItem value="ta">Tamil (தமிழ்)</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            )}
            <Button
              type="submit"
              className="w-full bg-gradient-to-r from-orange-500 to-orange-600 hover:from-orange-600 hover:to-orange-700 text-white"
              disabled={loading}
              data-testid="submit-auth-button"
            >
              {loading ? "Please wait..." : isLogin ? "Login" : "Sign Up"}
            </Button>
            <p className="text-center text-sm">
              {isLogin ? "Don't have an account? " : "Already have an account? "}
              <button
                type="button"
                onClick={() => setIsLogin(!isLogin)}
                className="text-orange-600 hover:underline font-medium"
                data-testid="toggle-auth-mode"
              >
                {isLogin ? "Sign Up" : "Login"}
              </button>
            </p>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default Landing;