import React, { useState, useContext } from "react";
import { useNavigate } from "react-router-dom";
import { AuthContext } from "@/App";
import axios from "axios";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Shield,
  LogOut,
  History,
  CheckCircle,
  AlertTriangle,
  XCircle,
  HelpCircle,
  Loader2,
  ExternalLink,
  TrendingUp,
} from "lucide-react";

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const Dashboard = () => {
  const navigate = useNavigate();
  const { user, token, logout } = useContext(AuthContext);
  const [content, setContent] = useState("");
  const [language, setLanguage] = useState(user?.preferred_language || "en");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);

  const handleVerify = async () => {
    if (!content.trim()) {
      toast.error("Please enter some content to verify");
      return;
    }

    setLoading(true);
    setResult(null);

    try {
      const response = await axios.post(
        `${API}/verify`,
        {
          content: content.trim(),
          language,
          content_type: "text",
        },
        {
          headers: { Authorization: `Bearer ${token}` },
        }
      );
      setResult(response.data);
      toast.success("Verification complete!");
    } catch (error) {
      toast.error(error.response?.data?.detail || "Verification failed");
    } finally {
      setLoading(false);
    }
  };

  const getVerdictIcon = (verdict) => {
    switch (verdict) {
      case "Verified":
        return <CheckCircle className="w-8 h-8" />;
      case "Suspicious":
        return <AlertTriangle className="w-8 h-8" />;
      case "False":
        return <XCircle className="w-8 h-8" />;
      default:
        return <HelpCircle className="w-8 h-8" />;
    }
  };

  const getVerdictClass = (verdict) => {
    switch (verdict) {
      case "Verified":
        return "badge-verified";
      case "Suspicious":
        return "badge-suspicious";
      case "False":
        return "badge-false";
      default:
        return "badge-unverifiable";
    }
  };

  const getTruthColor = (score) => {
    if (score >= 70) return "#10b981";
    if (score >= 40) return "#f59e0b";
    return "#ef4444";
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-orange-50 via-white to-green-50">
      {/* Navigation */}
      <nav className="bg-white/80 backdrop-blur-md border-b border-gray-200 sticky top-0 z-50" data-testid="dashboard-nav">
        <div className="container mx-auto px-6 py-4 flex justify-between items-center">
          <div className="flex items-center gap-2">
            <Shield className="w-8 h-8 text-orange-600" />
            <span className="text-2xl font-bold bg-gradient-to-r from-orange-600 to-green-600 bg-clip-text text-transparent">
              BharatFact
            </span>
          </div>
          <div className="flex items-center gap-4">
            <span className="text-sm text-gray-600" data-testid="user-name">Hi, {user?.name}</span>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => navigate("/history")}
              className="flex items-center gap-2"
              data-testid="history-button"
            >
              <History className="w-4 h-4" />
              History
            </Button>
            <Button
              variant="ghost"
              size="sm"
              onClick={logout}
              className="flex items-center gap-2 text-red-600 hover:text-red-700 hover:bg-red-50"
              data-testid="logout-button"
            >
              <LogOut className="w-4 h-4" />
              Logout
            </Button>
          </div>
        </div>
      </nav>

      <main className="container mx-auto px-6 py-12 max-w-5xl">
        {/* Verification Form */}
        <div className="bg-white rounded-3xl shadow-xl p-8 mb-8 border border-gray-100" data-testid="verification-form">
          <div className="mb-6">
            <h1 className="text-3xl font-bold mb-2">Verify Content</h1>
            <p className="text-gray-600">
              Paste any message, forward, or claim you want to fact-check
            </p>
          </div>

          <div className="space-y-4">
            <div>
              <Label htmlFor="content" className="text-base">Content to Verify</Label>
              <Textarea
                id="content"
                value={content}
                onChange={(e) => setContent(e.target.value)}
                placeholder="Paste the message, news, or claim here...\n\nExample: 'Breaking: Government announces 5000 rupees for all citizens tomorrow'"
                className="min-h-[160px] mt-2 text-base"
                data-testid="input-content"
              />
            </div>

            <div className="flex gap-4 items-end">
              <div className="flex-1">
                <Label htmlFor="language" className="text-base">Language for Explanation</Label>
                <Select value={language} onValueChange={setLanguage}>
                  <SelectTrigger className="mt-2" data-testid="select-language">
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
              <Button
                onClick={handleVerify}
                disabled={loading || !content.trim()}
                className="bg-gradient-to-r from-orange-500 to-orange-600 hover:from-orange-600 hover:to-orange-700 text-white px-8 h-11"
                data-testid="verify-button"
              >
                {loading ? (
                  <>
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    Verifying...
                  </>
                ) : (
                  "Verify Now"
                )}
              </Button>
            </div>
          </div>
        </div>

        {/* Loading State */}
        {loading && (
          <div className="bg-white rounded-3xl shadow-xl p-12 text-center" data-testid="loading-indicator">
            <div className="animate-spin rounded-full h-16 w-16 border-b-4 border-orange-600 mx-auto mb-4"></div>
            <h3 className="text-xl font-bold mb-2">AI Agents Working...</h3>
            <p className="text-gray-600">Extracting claims, verifying facts, analyzing sentiment</p>
          </div>
        )}

        {/* Results */}
        {result && !loading && (
          <div className="animate-fade-in space-y-6" data-testid="verification-results">
            {/* Truth Score Card */}
            <div className="bg-white rounded-3xl shadow-xl p-8 border border-gray-100">
              <div className="flex flex-col md:flex-row items-center gap-8">
                {/* Score Circle */}
                <div className="relative">
                  <svg className="w-40 h-40 transform -rotate-90">
                    <circle
                      cx="80"
                      cy="80"
                      r="70"
                      stroke="#f3f4f6"
                      strokeWidth="12"
                      fill="none"
                    />
                    <circle
                      cx="80"
                      cy="80"
                      r="70"
                      stroke={getTruthColor(result.truth_score)}
                      strokeWidth="12"
                      fill="none"
                      strokeDasharray={`${(result.truth_score / 100) * 440} 440`}
                      strokeLinecap="round"
                      className="score-circle"
                    />
                  </svg>
                  <div className="absolute inset-0 flex flex-col items-center justify-center">
                    <span className="text-4xl font-bold" data-testid="truth-score">{result.truth_score}</span>
                    <span className="text-sm text-gray-500">Truth Score</span>
                  </div>
                </div>

                {/* Verdict */}
                <div className="flex-1 text-center md:text-left">
                  <div
                    className={`inline-flex items-center gap-3 ${getVerdictClass(
                      result.verdict
                    )} text-white px-6 py-3 rounded-full mb-4`}
                    data-testid="verdict-badge"
                  >
                    {getVerdictIcon(result.verdict)}
                    <span className="text-xl font-bold">{result.verdict}</span>
                  </div>
                  <h2 className="text-2xl font-bold mb-2" data-testid="claim-text">Claim:</h2>
                  <p className="text-lg text-gray-700 mb-4">{result.claim}</p>
                  <div className="flex items-start gap-2 bg-gray-50 p-4 rounded-xl">
                    <TrendingUp className="w-5 h-5 text-gray-500 mt-1 flex-shrink-0" />
                    <p className="text-gray-700" data-testid="explanation-text">{result.explanation}</p>
                  </div>
                </div>
              </div>
            </div>

            {/* Sentiment Analysis */}
            <div className="bg-white rounded-3xl shadow-xl p-8 border border-gray-100" data-testid="sentiment-analysis">
              <h3 className="text-xl font-bold mb-4">Sentiment & Context Analysis</h3>
              <div className="grid md:grid-cols-3 gap-4">
                <div className="bg-gradient-to-br from-blue-50 to-blue-100 p-4 rounded-xl">
                  <p className="text-sm text-gray-600 mb-1">Emotional Tone</p>
                  <p className="text-lg font-bold text-blue-900" data-testid="sentiment-tone">
                    {result.sentiment_analysis.tone}
                  </p>
                </div>
                <div className="bg-gradient-to-br from-orange-50 to-orange-100 p-4 rounded-xl">
                  <p className="text-sm text-gray-600 mb-1">Risk Level</p>
                  <p className="text-lg font-bold text-orange-900" data-testid="sentiment-risk">
                    {result.sentiment_analysis.risk_level}
                  </p>
                </div>
                <div className="bg-gradient-to-br from-purple-50 to-purple-100 p-4 rounded-xl">
                  <p className="text-sm text-gray-600 mb-1">Potential Impact</p>
                  <p className="text-sm font-medium text-purple-900" data-testid="sentiment-impact">
                    {result.sentiment_analysis.potential_impact}
                  </p>
                </div>
              </div>
              {result.sentiment_analysis.emotional_keywords?.length > 0 && (
                <div className="mt-4">
                  <p className="text-sm text-gray-600 mb-2">Emotional Keywords:</p>
                  <div className="flex flex-wrap gap-2">
                    {result.sentiment_analysis.emotional_keywords.map((keyword, idx) => (
                      <span
                        key={idx}
                        className="bg-gray-100 text-gray-700 px-3 py-1 rounded-full text-sm"
                      >
                        {keyword}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Sources */}
            <div className="bg-white rounded-3xl shadow-xl p-8 border border-gray-100">
              <h3 className="text-xl font-bold mb-4">Recommended Sources to Verify</h3>
              <div className="space-y-3">
                {result.sources.map((source, idx) => (
                  <div
                    key={idx}
                    className="flex items-center gap-3 p-3 bg-gray-50 rounded-xl hover:bg-gray-100 transition-colors"
                    data-testid={`source-${idx}`}
                  >
                    <ExternalLink className="w-5 h-5 text-orange-600 flex-shrink-0" />
                    <span className="text-gray-700">{source}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Empty State */}
        {!result && !loading && (
          <div className="bg-white rounded-3xl shadow-xl p-12 text-center border border-gray-100">
            <Shield className="w-16 h-16 text-gray-300 mx-auto mb-4" />
            <h3 className="text-xl font-bold mb-2">Ready to Verify</h3>
            <p className="text-gray-600">Enter content above to start fact-checking</p>
          </div>
        )}
      </main>
    </div>
  );
};

export default Dashboard;