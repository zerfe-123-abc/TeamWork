import { useEffect, useRef, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import {
  ArrowLeft,
  CheckCircle2,
  Loader2,
  LogIn,
  UserPlus,
  Users,
  XCircle,
} from "lucide-react";
import apiClient from "../api/client";
import Button from "../components/ui/Button";
import { useAuth } from "../context/useAuth";
import { getButtonClasses } from "../utils/uiClasses";

const getErrorHeading = (status, message = "") => {
  const lower = message.toLowerCase();
  if (status === 403) return "Different Account Required";
  if (lower.includes("cancelled")) return "Invitation Cancelled";
  if (lower.includes("expired")) return "Invitation Expired";
  if (lower.includes("already been accepted")) return "Invitation Already Accepted";
  if (lower.includes("already a member")) return "Already a Team Member";
  if (lower.includes("archived")) return "Team Is Archived";
  return "Invitation Unavailable";
};

const AcceptInvite = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { isAuthenticated, isLoading, logout } = useAuth();

  const urlCode = searchParams.get("code")?.trim() || "";
  const [storedCode] = useState(
    () => localStorage.getItem("pendingInviteCode") || ""
  );
  const code = urlCode || storedCode;

  const [status, setStatus] = useState("loading");
  const [errorStatus, setErrorStatus] = useState(null);
  const [message, setMessage] = useState("Verifying your invitation...");

  const hasRequested = useRef(false);

  useEffect(() => {
    if (isLoading || !code) {
      return;
    }

    if (!isAuthenticated) {
      localStorage.setItem("pendingInviteCode", code);
      return;
    }

    if (hasRequested.current) return;
    hasRequested.current = true;

    let timerId = null;

    const processInvitation = async () => {
      try {
        const res = await apiClient.post(
          `/teams/invitations/${encodeURIComponent(code)}/accept`
        );

        localStorage.removeItem("pendingInviteCode");

        const joinedTeamId =
          res?.data?.member?.team?._id ||
          res?.data?.member?.team?.id ||
          res?.data?.member?.team;
        if (joinedTeamId) {
          localStorage.setItem("selectedTeamId", joinedTeamId);
        }

        setStatus("success");
        setMessage("Invitation accepted! Taking you to your team...");

        timerId = setTimeout(() => {
          navigate("/team", { replace: true });
        }, 1200);
      } catch (error) {
        if (error.status !== 403) {
          localStorage.removeItem("pendingInviteCode");
        }
        setStatus("error");
        setErrorStatus(error.status || null);
        setMessage(
          error.message ||
            "Failed to accept invitation. The link may be invalid or expired."
        );
      }
    };

    processInvitation();

    return () => {
      if (timerId) {
        clearTimeout(timerId);
      }
    };
  }, [code, isAuthenticated, isLoading, navigate]);

  const handleSwitchAccount = () => {
    if (code) {
      localStorage.setItem("pendingInviteCode", code);
    }
    logout();
    navigate(code ? `/login?code=${encodeURIComponent(code)}` : "/login", {
      replace: true,
    });
  };

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F8FAFC] p-4">
        <div className="max-w-md w-full rounded-2xl border border-slate-200 bg-white p-8 shadow-sm text-center">
          <div className="flex flex-col items-center gap-4 text-slate-600">
            <Loader2 className="h-10 w-10 animate-spin text-indigo-600" strokeWidth={2} aria-hidden="true" />
            <p className="text-sm font-medium text-slate-700">Checking your session...</p>
          </div>
        </div>
      </div>
    );
  }

  if (!code) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F8FAFC] p-4">
        <div className="max-w-md w-full rounded-2xl border border-slate-200 bg-white p-8 shadow-sm text-center">
          <div className="flex flex-col items-center gap-4">
            <XCircle className="h-14 w-14 text-red-500" strokeWidth={2} aria-hidden="true" />
            <h1 className="text-xl font-bold text-slate-900">Missing Invitation Code</h1>
            <p className="text-sm font-medium text-red-600">
              No invitation code was found in this link.
            </p>
            <Button
              type="button"
              variant="primary"
              size="md"
              onClick={() => navigate(isAuthenticated ? "/team" : "/", { replace: true })}
              className="mt-2"
            >
              {isAuthenticated ? "Go to Teams" : "Back to Home"}
            </Button>
          </div>
        </div>
      </div>
    );
  }

  if (!isAuthenticated) {
    const encodedCode = encodeURIComponent(code);

    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F8FAFC] p-4">
        <div className="max-w-md w-full rounded-2xl border border-slate-200 bg-white p-8 shadow-sm text-center space-y-5">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-600">
            <Users className="h-7 w-7" strokeWidth={2} aria-hidden="true" />
          </div>

          <div className="space-y-2">
            <h1 className="text-2xl font-bold text-slate-900">Team Invitation</h1>
            <p className="text-sm text-slate-600 leading-relaxed">
              Sign in with the invited email address, or create an account to accept
              your team invitation.
            </p>
          </div>

          <div className="space-y-3 pt-2">
            <Link
              to={`/login?code=${encodedCode}`}
              className={getButtonClasses({ variant: "primary", size: "lg", className: "w-full" })}
            >
              <LogIn className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
              <span>Sign In to Accept</span>
            </Link>

            <Link
              to={`/register?code=${encodedCode}`}
              className={getButtonClasses({ variant: "secondary", size: "lg", className: "w-full" })}
            >
              <UserPlus className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
              <span>Create Account</span>
            </Link>
          </div>

          <div className="pt-2 border-t border-slate-100">
            <Link
              to="/"
              className="rounded text-xs font-medium text-slate-500 hover:text-slate-800 transition inline-flex items-center gap-1 focus:outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600"
            >
              <ArrowLeft className="h-3.5 w-3.5" strokeWidth={2} aria-hidden="true" />
              <span>Back to Home</span>
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-[#F8FAFC] p-4">
      <div className="max-w-md w-full rounded-2xl border border-slate-200 bg-white p-8 shadow-sm text-center">
        {status === "loading" && (
          <div className="flex flex-col items-center gap-4 text-slate-600">
            <Loader2 className="h-10 w-10 animate-spin text-indigo-600" strokeWidth={2} aria-hidden="true" />
            <p className="text-sm font-medium text-slate-700">{message}</p>
          </div>
        )}

        {status === "success" && (
          <div className="flex flex-col items-center gap-4">
            <CheckCircle2 className="h-14 w-14 text-emerald-500" strokeWidth={2} aria-hidden="true" />
            <h1 className="text-xl font-bold text-slate-900">Welcome to the Team!</h1>
            <p className="text-sm font-medium text-emerald-700">{message}</p>
            <Button
              type="button"
              variant="primary"
              size="md"
              onClick={() => navigate("/team", { replace: true })}
              className="mt-2"
            >
              Go to Team
            </Button>
          </div>
        )}

        {status === "error" && (
          <div className="flex flex-col items-center gap-4">
            <XCircle className="h-14 w-14 text-red-500" strokeWidth={2} aria-hidden="true" />
            <h1 className="text-xl font-bold text-slate-900">
              {getErrorHeading(errorStatus, message)}
            </h1>
            <p className="text-sm font-medium text-red-600">{message}</p>

            <div className="mt-2 flex flex-wrap items-center justify-center gap-3">
              {errorStatus === 403 && (
                <Button
                  type="button"
                  variant="primary"
                  size="md"
                  onClick={handleSwitchAccount}
                >
                  Sign Out &amp; Switch Account
                </Button>
              )}

              <Button
                type="button"
                variant="secondary"
                size="md"
                onClick={() => navigate("/team", { replace: true })}
              >
                Go to Teams
              </Button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default AcceptInvite;
