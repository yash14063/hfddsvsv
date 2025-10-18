import React, { useState, useEffect, useContext } from "react";
import { useNavigate } from "react-router-dom";
import { AuthContext } from "@/App";
import axios from "axios";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Shield,
  ArrowLeft,
  CheckCircle,
  AlertTriangle,
  XCircle,
  HelpCircle,
  Clock,
  Loader2,
} from "lucide-react";
import { format } from "date-fns";

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const History = () => {
  const navigate = useNavigate();
  const { token } = useContext(AuthContext);
  const [verifications, setVerifications] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchHistory();
  }, []);

  const fetchHistory = async () => {
    try {
      const response = await axios.get(`${API}/verifications/history`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      setVerifications(response.data);
    } catch (error) {
      toast.error("Failed to load history");
    } finally {
      setLoading(false);
    }
  };

  const getVerdictIcon = (verdict) => {
    switch (verdict) {
      case "Verified":
        return <CheckCircle className="w-5 h-5" />;
      case "Suspicious":
        return <AlertTriangle className="w-5 h-5" />;
      case "False":
        return <XCircle className="w-5 h-5" />;
      default:
        return <HelpCircle className="w-5 h-5" />;
    }
  };

  const getVerdictColor = (verdict) => {
    switch (verdict) {
      case "Verified":
        return "text-green-600 bg-green-50";
      case "Suspicious":
        return "text-orange-600 bg-orange-50";
      case "False":
        return "text-red-600 bg-red-50";
      default:
        return "text-gray-600 bg-gray-50";
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-orange-50 via-white to-green-50">
      {/* Navigation */}
      <nav className="bg-white/80 backdrop-blur-md border-b border-gray-200 sticky top-0 z-50">
        <div className="container mx-auto px-6 py-4 flex justify-between items-center">
          <div className="flex items-center gap-4">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => navigate("/dashboard")}
              className="flex items-center gap-2"
              data-testid="back-button"
            >
              <ArrowLeft className="w-4 h-4" />
              Back
            </Button>
            <div className="flex items-center gap-2">
              <Shield className="w-8 h-8 text-orange-600" />
              <span className="text-2xl font-bold bg-gradient-to-r from-orange-600 to-green-600 bg-clip-text text-transparent">
                BharatFact
              </span>
            </div>
          </div>
        </div>
      </nav>

      <main className="container mx-auto px-6 py-12 max-w-5xl">
        <div className="mb-8">
          <h1 className="text-4xl font-bold mb-2">Verification History</h1>
          <p className="text-gray-600">Your past fact-checks and verifications</p>
        </div>

        {loading ? (
          <div className="bg-white rounded-3xl shadow-xl p-12 text-center" data-testid="loading-history">
            <Loader2 className="w-12 h-12 animate-spin text-orange-600 mx-auto mb-4" />
            <p className="text-gray-600">Loading history...</p>
          </div>
        ) : verifications.length === 0 ? (
          <div className="bg-white rounded-3xl shadow-xl p-12 text-center" data-testid="empty-history">
            <Clock className="w-16 h-16 text-gray-300 mx-auto mb-4" />
            <h3 className="text-xl font-bold mb-2">No Verifications Yet</h3>
            <p className="text-gray-600 mb-6">Start verifying content to see your history here</p>
            <Button
              onClick={() => navigate("/dashboard")}
              className="bg-gradient-to-r from-orange-500 to-orange-600 hover:from-orange-600 hover:to-orange-700 text-white"
              data-testid="go-to-dashboard-button"
            >
              Start Verifying
            </Button>
          </div>
        ) : (
          <div className="space-y-4" data-testid="history-list">
            {verifications.map((verification) => (
              <div
                key={verification.id}
                className="bg-white rounded-2xl shadow-lg p-6 border border-gray-100 hover:shadow-xl transition-all duration-300"
                data-testid={`verification-${verification.id}`}
              >
                <div className="flex items-start justify-between mb-4">
                  <div
                    className={`flex items-center gap-2 px-4 py-2 rounded-full ${getVerdictColor(
                      verification.verdict
                    )}`}
                  >
                    {getVerdictIcon(verification.verdict)}
                    <span className="font-bold">{verification.verdict}</span>
                  </div>
                  <div className="flex items-center gap-4 text-sm text-gray-500">
                    <span className="font-bold text-lg" data-testid={`score-${verification.id}`}>
                      {verification.truth_score}/100
                    </span>
                    <span data-testid={`timestamp-${verification.id}`}>
                      {format(new Date(verification.timestamp), "MMM dd, yyyy HH:mm")}
                    </span>
                  </div>
                </div>
                <div className="mb-3">
                  <p className="text-sm text-gray-500 mb-1">Claim:</p>
                  <p className="font-medium text-gray-900">{verification.claim}</p>
                </div>
                <div className="mb-3">
                  <p className="text-sm text-gray-500 mb-1">Explanation:</p>
                  <p className="text-gray-700">{verification.explanation}</p>
                </div>
                {verification.sentiment_analysis && (
                  <div className="flex gap-3 mt-4 flex-wrap">
                    <span className="text-xs bg-blue-50 text-blue-700 px-3 py-1 rounded-full">
                      Tone: {verification.sentiment_analysis.tone}
                    </span>
                    <span className="text-xs bg-orange-50 text-orange-700 px-3 py-1 rounded-full">
                      Risk: {verification.sentiment_analysis.risk_level}
                    </span>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </main>
    </div>
  );
};

export default History;