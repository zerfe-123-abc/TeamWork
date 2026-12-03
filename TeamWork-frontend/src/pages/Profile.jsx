import { useState } from "react";
import {
    LockKeyhole,
    Mail,
    User,
    AlertCircle,
    Eye,
    EyeOff,
} from "lucide-react";
import apiClient from "../api/client";
import Alert from "../components/ui/Alert";
import Avatar from "../components/ui/Avatar";
import Button from "../components/ui/Button";
import PageHeader from "../components/ui/PageHeader";
import { useAuth } from "../context/useAuth";
import { LABEL_CLASSES, getInputClasses } from "../utils/uiClasses";

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const ProfileContent = ({ user, updateUser }) => {
    const [profileForm, setProfileForm] = useState({
        name: user?.name || "",
        email: user?.email || "",
    });

    const [passwordForm, setPasswordForm] = useState({
        currentPassword: "",
        newPassword: "",
        confirmPassword: "",
    });

    const [showCurrentPassword, setShowCurrentPassword] = useState(false);
    const [showNewPassword, setShowNewPassword] = useState(false);
    const [showConfirmPassword, setShowConfirmPassword] = useState(false);

    const [profileSaving, setProfileSaving] = useState(false);
    const [passwordSaving, setPasswordSaving] = useState(false);

    const [profileMessage, setProfileMessage] = useState({
        type: "",
        text: "",
    });

    const [passwordMessage, setPasswordMessage] = useState({
        type: "",
        text: "",
    });

    const handleProfileChange = (event) => {
        const { name, value } = event.target;

        setProfileForm((prev) => ({
            ...prev,
            [name]: value,
        }));

        setProfileMessage({
            type: "",
            text: "",
        });
    };

    const handlePasswordChange = (event) => {
        const { name, value } = event.target;

        setPasswordForm((prev) => ({
            ...prev,
            [name]: value,
        }));

        setPasswordMessage({
            type: "",
            text: "",
        });
    };

    const handleProfileSubmit = async (event) => {
        event.preventDefault();

        const name = profileForm.name.trim();
        const email = profileForm.email.trim().toLowerCase();

        if (!name || !email) {
            setProfileMessage({
                type: "error",
                text: "Name and email are required.",
            });
            return;
        }

        if (!EMAIL_REGEX.test(email)) {
            setProfileMessage({
                type: "error",
                text: "Please enter a valid email address.",
            });
            return;
        }

        try {
            setProfileSaving(true);
            setProfileMessage({ type: "", text: "" });

            const response = await apiClient.patch("/auth/profile", {
                name,
                email,
            });

            const updatedUser = response.data?.user;

            if (updatedUser) {
                updateUser(updatedUser);
                setProfileForm({
                    name: updatedUser.name || "",
                    email: updatedUser.email || "",
                });
            }

            setProfileMessage({
                type: "success",
                text: "Profile updated successfully.",
            });
        } catch (error) {
            setProfileMessage({
                type: "error",
                text: error.message || "Failed to update your profile.",
            });
        } finally {
            setProfileSaving(false);
        }
    };

    const handlePasswordSubmit = async (event) => {
        event.preventDefault();

        const {
            currentPassword,
            newPassword,
            confirmPassword,
        } = passwordForm;

        if (!currentPassword || !newPassword || !confirmPassword) {
            setPasswordMessage({
                type: "error",
                text: "Please fill in all password fields.",
            });
            return;
        }

        if (newPassword.length < 6) {
            setPasswordMessage({
                type: "error",
                text: "New password must be at least 6 characters.",
            });
            return;
        }

        if (newPassword === currentPassword) {
            setPasswordMessage({
                type: "error",
                text: "New password must be different from your current password.",
            });
            return;
        }

        if (newPassword !== confirmPassword) {
            setPasswordMessage({
                type: "error",
                text: "New password and confirmation do not match.",
            });
            return;
        }

        try {
            setPasswordSaving(true);
            setPasswordMessage({ type: "", text: "" });

            await apiClient.patch("/auth/password", {
                currentPassword,
                newPassword,
            });

            setPasswordForm({
                currentPassword: "",
                newPassword: "",
                confirmPassword: "",
            });

            setPasswordMessage({
                type: "success",
                text: "Password changed successfully.",
            });
        } catch (error) {
            setPasswordMessage({
                type: "error",
                text: error.message || "Failed to change your password.",
            });
        } finally {
            setPasswordSaving(false);
        }
    };

    const handleProfileCancel = () => {
        if (!user) return;

        setProfileForm({
            name: user.name || "",
            email: user.email || "",
        });

        setProfileMessage({
            type: "",
            text: "",
        });
    };

    const renderMessage = (message) => {
        if (!message.text) return null;

        return (
            <Alert
                variant={message.type === "success" ? "success" : "error"}
                message={message.text}
            />
        );
    };

    return (
        <div className="mx-auto max-w-4xl space-y-6">

            {/* Page Header */}
            <PageHeader
                title="My Profile"
                description="Manage your personal information and account security."
                className="mb-0"
            />

            {/* Profile Overview */}
            <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
                <div className="h-20 bg-gradient-to-r from-[#1E1B4B] via-indigo-900 to-indigo-600" />

                <div className="px-5 pb-6 sm:px-7">
                    <div className="-mt-10 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">

                        <div className="flex items-end gap-4">

                            {/* Avatar */}
                            <Avatar
                                name={user.name || "User"}
                                colorKey={user.id || user._id || user.name}
                                size="xl"
                                className="!h-20 !w-20 !text-2xl border-4 border-white shadow-md"
                            />

                            {/* User information */}
                            <div className="min-w-0 pb-1">
                                <h2 className="truncate text-lg font-bold text-slate-900">
                                    {user.name}
                                </h2>

                                <p className="truncate text-sm text-slate-600">
                                    {user.email}
                                </p>
                            </div>

                        </div>
                    </div>
                </div>
            </section>

            {/* Personal Information */}
            <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs sm:p-7">

                <div className="mb-6">
                    <h2 className="text-base font-semibold text-slate-900">
                        Personal Information
                    </h2>

                    <p className="mt-1 text-sm text-slate-600">
                        Update the information associated with your account.
                    </p>
                </div>

                <form
                    onSubmit={handleProfileSubmit}
                    className="space-y-5"
                    noValidate
                >

                    {/* Name */}
                    <div>
                        <label
                            htmlFor="name"
                            className={LABEL_CLASSES}
                        >
                            Full name
                        </label>

                        <div className="relative">
                            <User className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" strokeWidth={2} aria-hidden="true" />

                            <input
                                id="name"
                                name="name"
                                type="text"
                                autoComplete="name"
                                value={profileForm.name}
                                onChange={handleProfileChange}
                                className={getInputClasses({ className: "py-2.5 pl-10 pr-3" })}
                                placeholder="Your full name"
                            />
                        </div>
                    </div>

                    {/* Email */}
                    <div>
                        <label
                            htmlFor="email"
                            className={LABEL_CLASSES}
                        >
                            Email address
                        </label>

                        <div className="relative">
                            <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" strokeWidth={2} aria-hidden="true" />

                            <input
                                id="email"
                                name="email"
                                type="email"
                                autoComplete="email"
                                value={profileForm.email}
                                onChange={handleProfileChange}
                                className={getInputClasses({ className: "py-2.5 pl-10 pr-3" })}
                                placeholder="you@example.com"
                            />
                        </div>
                    </div>

                    {renderMessage(profileMessage)}

                    {/* Buttons */}
                    <div className="flex flex-col-reverse gap-2.5 border-t border-slate-100 pt-5 sm:flex-row sm:justify-end sm:gap-3">

                        <Button
                            type="button"
                            variant="secondary"
                            size="md"
                            onClick={handleProfileCancel}
                        >
                            Cancel
                        </Button>

                        <Button
                            type="submit"
                            variant="primary"
                            size="md"
                            loading={profileSaving}
                            loadingText="Saving..."
                        >
                            Save Changes
                        </Button>

                    </div>
                </form>
            </section>

            {/* Change Password */}
            <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs sm:p-7">

                <div className="mb-6">
                    <div className="flex items-center gap-3">

                        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600">
                            <LockKeyhole className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
                        </div>

                        <div>
                            <h2 className="text-base font-semibold text-slate-900">
                                Change Password
                            </h2>

                            <p className="text-sm text-slate-600">
                                Keep your account secure with a strong password.
                            </p>
                        </div>

                    </div>
                </div>

                <form
                    onSubmit={handlePasswordSubmit}
                    className="space-y-5"
                >

                    {/* Current Password */}
                    <div>
                        <label
                            htmlFor="currentPassword"
                            className={LABEL_CLASSES}
                        >
                            Current password
                        </label>

                        <div className="relative">
                            <input
                                id="currentPassword"
                                name="currentPassword"
                                type={showCurrentPassword ? "text" : "password"}
                                autoComplete="current-password"
                                value={passwordForm.currentPassword}
                                onChange={handlePasswordChange}
                                className={getInputClasses({ className: "py-2.5 pr-10" })}
                                placeholder="Enter your current password"
                            />
                            <button
                                type="button"
                                onClick={() => setShowCurrentPassword((prev) => !prev)}
                                className="absolute inset-y-0 right-0 flex items-center rounded-r-lg px-3 text-slate-400 hover:text-slate-600 focus:outline-none focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-indigo-600 cursor-pointer"
                                aria-label={showCurrentPassword ? "Hide current password" : "Show current password"}
                            >
                                {showCurrentPassword ? (
                                    <EyeOff className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
                                ) : (
                                    <Eye className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
                                )}
                            </button>
                        </div>
                    </div>

                    {/* New Password */}
                    <div>
                        <label
                            htmlFor="newPassword"
                            className={LABEL_CLASSES}
                        >
                            New password
                        </label>

                        <div className="relative">
                            <input
                                id="newPassword"
                                name="newPassword"
                                type={showNewPassword ? "text" : "password"}
                                autoComplete="new-password"
                                value={passwordForm.newPassword}
                                onChange={handlePasswordChange}
                                className={getInputClasses({ className: "py-2.5 pr-10" })}
                                placeholder="Enter a new password"
                            />
                            <button
                                type="button"
                                onClick={() => setShowNewPassword((prev) => !prev)}
                                className="absolute inset-y-0 right-0 flex items-center rounded-r-lg px-3 text-slate-400 hover:text-slate-600 focus:outline-none focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-indigo-600 cursor-pointer"
                                aria-label={showNewPassword ? "Hide new password" : "Show new password"}
                            >
                                {showNewPassword ? (
                                    <EyeOff className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
                                ) : (
                                    <Eye className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
                                )}
                            </button>
                        </div>
                    </div>

                    {/* Confirm Password */}
                    <div>
                        <label
                            htmlFor="confirmPassword"
                            className={LABEL_CLASSES}
                        >
                            Confirm new password
                        </label>

                        <div className="relative">
                            <input
                                id="confirmPassword"
                                name="confirmPassword"
                                type={showConfirmPassword ? "text" : "password"}
                                autoComplete="new-password"
                                value={passwordForm.confirmPassword}
                                onChange={handlePasswordChange}
                                className={getInputClasses({ className: "py-2.5 pr-10" })}
                                placeholder="Confirm your new password"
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
                    </div>

                    {renderMessage(passwordMessage)}

                    {/* Button */}
                    <div className="flex justify-end border-t border-slate-100 pt-5">
                        <Button
                            type="submit"
                            variant="primary"
                            size="md"
                            loading={passwordSaving}
                            loadingText="Changing..."
                        >
                            Change Password
                        </Button>
                    </div>

                </form>
            </section>

        </div>
    );
};

const Profile = () => {
    const { user, updateUser, isLoading } = useAuth();

    if (isLoading) {
        return (
            <div className="mx-auto max-w-4xl">
                <div className="h-8 w-40 animate-pulse rounded bg-slate-200" />

                <div className="mt-6 overflow-hidden rounded-2xl border border-slate-200 bg-white">
                    <div className="h-32 animate-pulse bg-slate-100" />

                    <div className="p-6">
                        <div className="h-5 w-48 animate-pulse rounded bg-slate-200" />

                        <div className="mt-6 space-y-4">
                            <div className="h-10 animate-pulse rounded-lg bg-slate-100" />
                            <div className="h-10 animate-pulse rounded-lg bg-slate-100" />
                        </div>
                    </div>
                </div>
            </div>
        );
    }

    if (!user) {
        return (
            <div className="mx-auto max-w-4xl">
                <div className="rounded-2xl border border-red-200 bg-white p-8 text-center shadow-xs">
                    <AlertCircle className="mx-auto h-10 w-10 text-red-500" strokeWidth={2} aria-hidden="true" />

                    <h2 className="mt-4 text-lg font-semibold text-slate-900">
                        Unable to load profile
                    </h2>

                    <p className="mt-1 text-sm text-slate-600">
                        Please refresh the page and try again.
                    </p>
                </div>
            </div>
        );
    }

    return (
        <ProfileContent
            key={user.id || user._id}
            user={user}
            updateUser={updateUser}
        />
    );
};

export default Profile;
