
import { useEffect, useState } from "react";
import {
    LockKeyhole,
    Mail,
    User,
    CheckCircle2,
    AlertCircle,
} from "lucide-react";
import apiClient from "../api/client";

const getInitials = (name = "") =>
    name
        .split(" ")
        .filter(Boolean)
        .map((part) => part[0])
        .join("")
        .slice(0, 2)
        .toUpperCase() || "U";

const getAvatarColor = (name = "") => {
    const colors = [
        "bg-indigo-600",
        "bg-purple-600",
        "bg-emerald-600",
        "bg-amber-600",
        "bg-rose-600",
    ];

    const index = (name || "user").length % colors.length;
    return colors[index];
};

const Profile = () => {
    const [user, setUser] = useState(null);

    const [profileForm, setProfileForm] = useState({
        name: "",
        email: "",
    });

    const [passwordForm, setPasswordForm] = useState({
        currentPassword: "",
        newPassword: "",
        confirmPassword: "",
    });

    const [loading, setLoading] = useState(true);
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

    // Load current user
    useEffect(() => {
        const loadProfile = async () => {
            try {
                setLoading(true);

                const response = await apiClient.get("/auth/me");

                const currentUser = response.data.user;

                setUser(currentUser);

                setProfileForm({
                    name: currentUser.name || "",
                    email: currentUser.email || "",
                });
            } catch (error) {
                setProfileMessage({
                    type: "error",
                    text:
                        error.response?.data?.message ||
                        "Failed to load your profile.",
                });
            } finally {
                setLoading(false);
            }
        };

        loadProfile();
    }, []);

    // Profile input changes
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

    // Password input changes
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

    // Update name and email
    const handleProfileSubmit = async (event) => {
        event.preventDefault();

        const name = profileForm.name.trim();
        const email = profileForm.email.trim();

        if (!name || !email) {
            setProfileMessage({
                type: "error",
                text: "Name and email are required.",
            });

            return;
        }

        try {
            setProfileSaving(true);

            setProfileMessage({
                type: "",
                text: "",
            });

            const response = await apiClient.patch("/auth/profile", {
                name,
                email,
            });

            const updatedUser = response.data.user;

            setUser(updatedUser);

            setProfileForm({
                name: updatedUser.name,
                email: updatedUser.email,
            });

            setProfileMessage({
                type: "success",
                text: "Profile updated successfully.",
            });
        } catch (error) {
            setProfileMessage({
                type: "error",
                text:
                    error.response?.data?.message ||
                    "Failed to update your profile.",
            });
        } finally {
            setProfileSaving(false);
        }
    };

    // Change password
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

        if (newPassword !== confirmPassword) {
            setPasswordMessage({
                type: "error",
                text: "New password and confirmation do not match.",
            });

            return;
        }

        try {
            setPasswordSaving(true);

            setPasswordMessage({
                type: "",
                text: "",
            });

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
                text:
                    error.response?.data?.message ||
                    "Failed to change your password.",
            });
        } finally {
            setPasswordSaving(false);
        }
    };

    // Reset profile form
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

    // Success/error message
    const renderMessage = (message) => {
        if (!message.text) return null;

        const isSuccess = message.type === "success";

        return (
            <div
                className={`flex items-center gap-2 rounded-lg px-3 py-2.5 text-sm ${isSuccess
                    ? "bg-emerald-50 text-emerald-700"
                    : "bg-red-50 text-red-700"
                    }`}
            >
                {isSuccess ? (
                    <CheckCircle2 className="h-4 w-4 shrink-0" />
                ) : (
                    <AlertCircle className="h-4 w-4 shrink-0" />
                )}

                <span>{message.text}</span>
            </div>
        );
    };

    // Loading state
    if (loading) {
        return (
            <div className="min-h-full bg-gray-50 px-4 py-6 sm:px-6 lg:px-8">
                <div className="mx-auto max-w-4xl">
                    <div className="h-8 w-40 animate-pulse rounded bg-gray-200" />

                    <div className="mt-6 overflow-hidden rounded-2xl border border-gray-200 bg-white">
                        <div className="h-32 animate-pulse bg-gray-100" />

                        <div className="p-6">
                            <div className="h-5 w-48 animate-pulse rounded bg-gray-200" />

                            <div className="mt-6 space-y-4">
                                <div className="h-10 animate-pulse rounded-lg bg-gray-100" />
                                <div className="h-10 animate-pulse rounded-lg bg-gray-100" />
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        );
    }

    // Error state
    if (!user) {
        return (
            <div className="min-h-full bg-gray-50 px-4 py-10 sm:px-6">
                <div className="mx-auto max-w-4xl">
                    <div className="rounded-2xl border border-red-200 bg-white p-8 text-center">
                        <AlertCircle className="mx-auto h-10 w-10 text-red-500" />

                        <h2 className="mt-4 text-lg font-semibold text-gray-900">
                            Unable to load profile
                        </h2>

                        <p className="mt-1 text-sm text-gray-500">
                            Please refresh the page and try again.
                        </p>
                    </div>
                </div>
            </div>
        );
    }

    return (
        <div className="min-h-full bg-gray-50 px-4 py-6 sm:px-6 lg:px-8">
            <div className="mx-auto max-w-4xl">

                {/* Page Header */}
                <div className="mb-6">
                    <h1 className="text-2xl font-bold tracking-tight text-gray-900">
                        My Profile
                    </h1>

                    <p className="mt-1 text-sm text-gray-500">
                        Manage your personal information and account security.
                    </p>
                </div>

                {/* Profile Overview */}
                <section className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm">
                    <div className="h-24 bg-gradient-to-r from-indigo-600 to-purple-600" />

                    <div className="px-5 pb-6 sm:px-7">
                        <div className="-mt-10 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">

                            <div className="flex items-end gap-4">

                                {/* Avatar */}
                                <div
                                    className={`flex h-20 w-20 shrink-0 items-center justify-center rounded-2xl border-4 border-white text-2xl font-bold text-white shadow-md ${getAvatarColor(
                                        user.name
                                    )}`}
                                >
                                    {getInitials(user.name)}
                                </div>

                                {/* User information */}
                                <div className="pb-1">
                                    <h2 className="text-lg font-bold text-gray-900">
                                        {user.name}
                                    </h2>

                                    <p className="text-sm text-gray-500">
                                        {user.email}
                                    </p>
                                </div>

                            </div>
                        </div>
                    </div>
                </section>

                {/* Personal Information */}
                <section className="mt-6 rounded-2xl border border-gray-200 bg-white p-5 shadow-sm sm:p-7">

                    <div className="mb-6">
                        <h2 className="text-base font-semibold text-gray-900">
                            Personal Information
                        </h2>

                        <p className="mt-1 text-sm text-gray-500">
                            Update the information associated with your account.
                        </p>
                    </div>

                    <form
                        onSubmit={handleProfileSubmit}
                        className="space-y-5"
                    >

                        {/* Name */}
                        <div>
                            <label
                                htmlFor="name"
                                className="mb-1.5 block text-sm font-medium text-gray-700"
                            >
                                Full name
                            </label>

                            <div className="relative">
                                <User className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />

                                <input
                                    id="name"
                                    name="name"
                                    type="text"
                                    value={profileForm.name}
                                    onChange={handleProfileChange}
                                    className="w-full rounded-lg border border-gray-300 bg-white py-2.5 pl-10 pr-3 text-sm text-gray-900 outline-none transition placeholder:text-gray-400 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
                                    placeholder="Your full name"
                                />
                            </div>
                        </div>

                        {/* Email */}
                        <div>
                            <label
                                htmlFor="email"
                                className="mb-1.5 block text-sm font-medium text-gray-700"
                            >
                                Email address
                            </label>

                            <div className="relative">
                                <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />

                                <input
                                    id="email"
                                    name="email"
                                    type="email"
                                    value={profileForm.email}
                                    onChange={handleProfileChange}
                                    className="w-full rounded-lg border border-gray-300 bg-white py-2.5 pl-10 pr-3 text-sm text-gray-900 outline-none transition placeholder:text-gray-400 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
                                    placeholder="you@example.com"
                                />
                            </div>
                        </div>

                        {renderMessage(profileMessage)}

                        {/* Buttons */}
                        <div className="flex flex-col-reverse gap-2 border-t border-gray-100 pt-5 sm:flex-row sm:justify-end">

                            <button
                                type="button"
                                onClick={handleProfileCancel}
                                className="rounded-lg border border-gray-300 px-4 py-2.5 text-sm font-medium text-gray-700 transition hover:bg-gray-50"
                            >
                                Cancel
                            </button>

                            <button
                                type="submit"
                                disabled={profileSaving}
                                className="rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-60"
                            >
                                {profileSaving ? "Saving..." : "Save Changes"}
                            </button>

                        </div>
                    </form>
                </section>

                {/* Change Password */}
                <section className="mt-6 rounded-2xl border border-gray-200 bg-white p-5 shadow-sm sm:p-7">

                    <div className="mb-6">
                        <div className="flex items-center gap-2">

                            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-indigo-50">
                                <LockKeyhole className="h-4 w-4 text-indigo-600" />
                            </div>

                            <div>
                                <h2 className="text-base font-semibold text-gray-900">
                                    Change Password
                                </h2>

                                <p className="text-sm text-gray-500">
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
                                className="mb-1.5 block text-sm font-medium text-gray-700"
                            >
                                Current password
                            </label>

                            <input
                                id="currentPassword"
                                name="currentPassword"
                                type="password"
                                value={passwordForm.currentPassword}
                                onChange={handlePasswordChange}
                                className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2.5 text-sm text-gray-900 outline-none transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
                                placeholder="Enter your current password"
                            />
                        </div>

                        {/* New Password */}
                        <div>
                            <label
                                htmlFor="newPassword"
                                className="mb-1.5 block text-sm font-medium text-gray-700"
                            >
                                New password
                            </label>

                            <input
                                id="newPassword"
                                name="newPassword"
                                type="password"
                                value={passwordForm.newPassword}
                                onChange={handlePasswordChange}
                                className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2.5 text-sm text-gray-900 outline-none transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
                                placeholder="Enter a new password"
                            />
                        </div>

                        {/* Confirm Password */}
                        <div>
                            <label
                                htmlFor="confirmPassword"
                                className="mb-1.5 block text-sm font-medium text-gray-700"
                            >
                                Confirm new password
                            </label>

                            <input
                                id="confirmPassword"
                                name="confirmPassword"
                                type="password"
                                value={passwordForm.confirmPassword}
                                onChange={handlePasswordChange}
                                className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2.5 text-sm text-gray-900 outline-none transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
                                placeholder="Confirm your new password"
                            />
                        </div>

                        {renderMessage(passwordMessage)}

                        {/* Button */}
                        <div className="flex justify-end border-t border-gray-100 pt-5">
                            <button
                                type="submit"
                                disabled={passwordSaving}
                                className="rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-60"
                            >
                                {passwordSaving
                                    ? "Changing..."
                                    : "Change Password"}
                            </button>
                        </div>

                    </form>
                </section>

            </div>
        </div>
    );
};

export default Profile;

