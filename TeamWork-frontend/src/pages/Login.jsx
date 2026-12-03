import { useEffect, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { ArrowLeft, Eye, EyeOff } from "lucide-react";
import Alert from "../components/ui/Alert";
import Button from "../components/ui/Button";
import { useAuth } from "../context/useAuth";
import { FIELD_ERROR_CLASSES, LABEL_CLASSES, getInputClasses } from "../utils/uiClasses";

const Login = () => {
  const [formData, setFormData] = useState({
    email: "",
    password: "",
  });

  const [fieldErrors, setFieldErrors] = useState({});
  const [errorMessage, setErrorMessage] = useState("");
  const [successMessage, setSuccessMessage] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { login } = useAuth();

  const urlInviteCode = searchParams.get("code")?.trim() || "";
  const [storedInviteCode] = useState(
    () => localStorage.getItem("pendingInviteCode") || ""
  );
  const inviteCode = urlInviteCode || storedInviteCode;

  useEffect(() => {
    if (urlInviteCode) {
      localStorage.setItem("pendingInviteCode", urlInviteCode);
    }
  }, [urlInviteCode]);

  function handleChange(e) {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));

    if (fieldErrors[name]) {
      setFieldErrors((prev) => ({
        ...prev,
        [name]: "",
      }));
    }

    if (errorMessage) {
      setErrorMessage("");
    }
  }

  function validate() {
    const errors = {};

    if (!formData.email.trim()) {
      errors.email = "Email address is required.";
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email.trim())) {
      errors.email = "Please enter a valid email address.";
    }

    if (!formData.password) {
      errors.password = "Password is required.";
    }

    return errors;
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setErrorMessage("");
    setSuccessMessage("");

    const errors = validate();
    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      setErrorMessage("Please fill in all required fields correctly.");
      return;
    }

    setIsSubmitting(true);

    try {
      await login({
        email: formData.email.trim(),
        password: formData.password,
      });

      const pendingCode = inviteCode || localStorage.getItem("pendingInviteCode");
      if (pendingCode) {
        navigate(`/join?code=${encodeURIComponent(pendingCode)}`, { replace: true });
        return;
      }

      navigate("/dashboard", { replace: true });
    } catch (error) {
      setErrorMessage(error.message || "Invalid credentials. Please verify your email and password.");
    } finally {
      setIsSubmitting(false);
    }

  }



  return (
    <div className="min-h-screen bg-[#F8FAFC] flex flex-col justify-center py-12 px-4 sm:px-6 lg:px-8">
      <div className="sm:mx-auto sm:w-full sm:max-w-md">
        <div className="flex justify-center">
          <Link
            to="/"
            className="flex items-center gap-2.5 group rounded-lg focus:outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600"
          >
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-indigo-600 text-white font-bold text-lg shadow-xs transition group-hover:bg-indigo-700">
              TF
            </div>
            <span className="text-2xl font-bold text-slate-900 tracking-tight">TeamFlow</span>
          </Link>
        </div>
        <h1 className="mt-4 text-center text-2xl font-bold tracking-tight text-slate-900">
          Sign in to your account
        </h1>
        <p className="mt-1 text-center text-sm text-slate-600">
          Welcome back! Access your projects and tasks.
        </p>
      </div>

      <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-md">
        <div className="bg-white py-8 px-6 shadow-xs border border-slate-200 rounded-2xl sm:px-10 space-y-6">

          {inviteCode && (
            <Alert variant="info" className="text-xs">
              Sign in with your invited email address to accept your team invitation.
            </Alert>
          )}

          {/* Success Banner */}
          {successMessage && (
            <Alert variant="success" title="Success" message={successMessage} />
          )}

          {/* Error Banner */}
          {errorMessage && (
            <Alert variant="error" title="Sign in error" message={errorMessage} />
          )}

          <form onSubmit={handleSubmit} className="space-y-4" noValidate>
            {/* Email */}
            <div>
              <label htmlFor="email" className={LABEL_CLASSES}>
                Email Address
              </label>
              <input
                id="email"
                type="email"
                name="email"
                value={formData.email}
                onChange={handleChange}
                placeholder="you@example.com"
                autoComplete="email"
                required
                aria-invalid={fieldErrors.email ? "true" : undefined}
                aria-describedby={fieldErrors.email ? "login-email-error" : undefined}
                className={getInputClasses({
                  hasError: Boolean(fieldErrors.email),
                  className: "py-2.5",
                })}
              />
              {fieldErrors.email && (
                <p id="login-email-error" role="alert" className={FIELD_ERROR_CLASSES}>
                  {fieldErrors.email}
                </p>
              )}
            </div>

            {/* Password */}
            <div>
              <label htmlFor="password" className={LABEL_CLASSES}>
                Password
              </label>
              <div className="relative">
                <input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  name="password"
                  value={formData.password}
                  onChange={handleChange}
                  placeholder="••••••••"
                  autoComplete="current-password"
                  required
                  aria-invalid={fieldErrors.password ? "true" : undefined}
                  aria-describedby={fieldErrors.password ? "login-password-error" : undefined}
                  className={getInputClasses({
                    hasError: Boolean(fieldErrors.password),
                    className: "py-2.5 pr-10",
                  })}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="absolute inset-y-0 right-0 flex items-center rounded-r-lg px-3 text-slate-400 hover:text-slate-600 focus:outline-none focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-indigo-600 cursor-pointer"
                  aria-label={showPassword ? "Hide password" : "Show password"}
                >
                  {showPassword ? (
                    <EyeOff className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
                  ) : (
                    <Eye className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
                  )}
                </button>
              </div>
              {fieldErrors.password && (
                <p id="login-password-error" role="alert" className={FIELD_ERROR_CLASSES}>
                  {fieldErrors.password}
                </p>
              )}
            </div>

            <div className="pt-2">
              <Button
                type="submit"
                variant="primary"
                size="lg"
                loading={isSubmitting}
                loadingText="Signing in..."
                className="w-full"
              >
                Sign In
              </Button>
            </div>
          </form>

          <div className="border-t border-slate-200 pt-5 text-center text-sm text-slate-600 space-y-3">
            <p>
              Don&apos;t have an account?{" "}
              <Link
                to={inviteCode ? `/register?code=${encodeURIComponent(inviteCode)}` : "/register"}
                className="rounded font-semibold text-indigo-600 hover:text-indigo-700 transition focus:outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600"
              >
                Sign up
              </Link>
            </p>
            <div>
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
      </div>
    </div>
  );
};

export default Login;