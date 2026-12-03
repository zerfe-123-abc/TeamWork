import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { ArrowLeft, ArrowRight, Eye, EyeOff } from "lucide-react";
import apiClient from "../api/client";
import Alert from "../components/ui/Alert";
import Button from "../components/ui/Button";
import { FIELD_ERROR_CLASSES, LABEL_CLASSES, getInputClasses } from "../utils/uiClasses";

const Register = () => {
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    password: "",
    confirmPassword: "",
  });

  const [fieldErrors, setFieldErrors] = useState({});
  const [errorMessage, setErrorMessage] = useState("");
  const [successMessage, setSuccessMessage] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [searchParams] = useSearchParams();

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

    if (!formData.name.trim()) {
      errors.name = "Full name is required.";
    }

    if (!formData.email.trim()) {
      errors.email = "Email address is required.";
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email.trim())) {
      errors.email = "Please enter a valid email address.";
    }

    if (!formData.password) {
      errors.password = "Password is required.";
    } else if (formData.password.length < 6) {
      errors.password = "Password must be at least 6 characters long.";
    }

    if (!formData.confirmPassword) {
      errors.confirmPassword = "Confirm password is required.";
    } else if (formData.password !== formData.confirmPassword) {
      errors.confirmPassword = "Passwords do not match.";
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
      if (errors.confirmPassword && formData.password !== formData.confirmPassword) {
        setErrorMessage("Passwords do not match. Please ensure both passwords match.");
      } else {
        setErrorMessage("Please fill out all required fields correctly.");
      }
      return;
    }

    setIsSubmitting(true);

    try {
      await apiClient.post("/auth/register", {
        name: formData.name,
        email: formData.email,
        password: formData.password
      });
      setSuccessMessage(
        `Account created successfully for ${formData.name}! You can now sign in.`
      );
      setFormData({
        name: "",
        email: "",
        password: "",
        confirmPassword: "",
      });
      setFieldErrors({});
    } catch (error) {
      setErrorMessage(error.message || "Something went wrong. Please try again later.");
    } finally {
      setIsSubmitting(false)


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
          Create your account
        </h1>
        <p className="mt-1 text-center text-sm text-slate-600">
          Get started with your team workspace today.
        </p>
      </div>

      <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-md">
        <div className="bg-white py-8 px-6 shadow-xs border border-slate-200 rounded-2xl sm:px-10 space-y-6">
          {inviteCode && (
            <Alert variant="info" className="text-xs">
              Create an account using your invited email address, then sign in to join the team.
            </Alert>
          )}
          {/* Success Banner */}
          {successMessage && (
            <Alert variant="success" title="Registration Successful">
              <p>{successMessage}</p>
              <div className="mt-2.5">
                <Link
                  to={inviteCode ? `/login?code=${encodeURIComponent(inviteCode)}` : "/login"}
                  className="inline-flex items-center gap-1 rounded text-xs font-semibold text-indigo-700 hover:text-indigo-900 transition focus:outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600"
                >
                  <span>Proceed to Sign in</span>
                  <ArrowRight className="h-3.5 w-3.5" strokeWidth={2} aria-hidden="true" />
                </Link>
              </div>
            </Alert>
          )}

          {/* Error Banner */}
          {errorMessage && (
            <Alert variant="error" title="Action Required" message={errorMessage} />
          )}

          <form onSubmit={handleSubmit} className="space-y-4" noValidate>
            {/* Name */}
            <div>
              <label htmlFor="name" className={LABEL_CLASSES}>
                Full Name
              </label>
              <input
                id="name"
                type="text"
                name="name"
                value={formData.name}
                onChange={handleChange}
                placeholder="Rahel Gedefaw"
                autoComplete="name"
                required
                aria-invalid={fieldErrors.name ? "true" : undefined}
                aria-describedby={fieldErrors.name ? "register-name-error" : undefined}
                className={getInputClasses({
                  hasError: Boolean(fieldErrors.name),
                  className: "py-2.5",
                })}
              />
              {fieldErrors.name && (
                <p id="register-name-error" role="alert" className={FIELD_ERROR_CLASSES}>
                  {fieldErrors.name}
                </p>
              )}
            </div>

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
                aria-describedby={fieldErrors.email ? "register-email-error" : undefined}
                className={getInputClasses({
                  hasError: Boolean(fieldErrors.email),
                  className: "py-2.5",
                })}
              />
              {fieldErrors.email && (
                <p id="register-email-error" role="alert" className={FIELD_ERROR_CLASSES}>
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
                  autoComplete="new-password"
                  required
                  aria-invalid={fieldErrors.password ? "true" : undefined}
                  aria-describedby={fieldErrors.password ? "register-password-error" : undefined}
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
                <p id="register-password-error" role="alert" className={FIELD_ERROR_CLASSES}>
                  {fieldErrors.password}
                </p>
              )}
            </div>

            {/* Confirm Password */}
            <div>
              <label htmlFor="confirmPassword" className={LABEL_CLASSES}>
                Confirm Password
              </label>
              <div className="relative">
                <input
                  id="confirmPassword"
                  type={showConfirmPassword ? "text" : "password"}
                  name="confirmPassword"
                  value={formData.confirmPassword}
                  onChange={handleChange}
                  placeholder="••••••••"
                  autoComplete="new-password"
                  required
                  aria-invalid={fieldErrors.confirmPassword ? "true" : undefined}
                  aria-describedby={
                    fieldErrors.confirmPassword ? "register-confirm-error" : undefined
                  }
                  className={getInputClasses({
                    hasError: Boolean(fieldErrors.confirmPassword),
                    className: "py-2.5 pr-10",
                  })}
                />
                <button
                  type="button"
                  onClick={() => setShowConfirmPassword((prev) => !prev)}
                  className="absolute inset-y-0 right-0 flex items-center rounded-r-lg px-3 text-slate-400 hover:text-slate-600 focus:outline-none focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-indigo-600 cursor-pointer"
                  aria-label={showConfirmPassword ? "Hide confirm password" : "Show confirm password"}
                >
                  {showConfirmPassword ? (
                    <EyeOff className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
                  ) : (
                    <Eye className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
                  )}
                </button>
              </div>
              {fieldErrors.confirmPassword && (
                <p id="register-confirm-error" role="alert" className={FIELD_ERROR_CLASSES}>
                  {fieldErrors.confirmPassword}
                </p>
              )}
            </div>

            <div className="pt-2">
              <Button
                type="submit"
                variant="primary"
                size="lg"
                loading={isSubmitting}
                loadingText="Creating account..."
                className="w-full"
              >
                Create Account
              </Button>
            </div>
          </form>

          <div className="border-t border-slate-200 pt-5 text-center text-sm text-slate-600 space-y-3">
            <p>
              Already have an account?{" "}
              <Link
                to={inviteCode ? `/login?code=${encodeURIComponent(inviteCode)}` : "/login"}
                className="rounded font-semibold text-indigo-600 hover:text-indigo-700 transition focus:outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600"
              >
                Sign in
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

export default Register;