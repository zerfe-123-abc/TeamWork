import { Route, Routes } from "react-router-dom";

import AppLayout from "../layouts/AppLayout";

import ProtectedRoute from "../routes/ProtectedRoutes";
import PublicRoute from "../routes/PublicRoutes";

import Welcome from "../pages/Welcome";
import Dashboard from "../pages/Dashboard";
import Profile from "../pages/Profile";
import Login from "../pages/Login";
import Register from "../pages/Register";
import Projects from "../pages/Projects";
import ProjectDetails from "../pages/ProjectDetails";
import Tasks from "../pages/Tasks";
import TaskDetails from "../pages/TaskDetails";
import Team from "../pages/Team";
import Notifications from "../pages/Notifications";
import Activity from "../pages/Activity";
import NotFound from "../pages/NotFound";

import AcceptInvite from "../pages/AcceptInvite";
const AppRoutes = () => {
  return (
    <Routes>

      {/* Public routes */}
      <Route element={<PublicRoute />}>
        <Route path="/" element={<Welcome />} />
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
      </Route>
      <Route  path="/join" element={<AcceptInvite />} />

      {/* Protected application routes */}
      <Route element={<ProtectedRoute />}>
        <Route element={<AppLayout />}>

          <Route path="/dashboard" element={<Dashboard />} />

          <Route path="/profile" element={<Profile />} />
          <Route
            path="/projects"
            element={<Projects />}
          />

          <Route
            path="/projects/:projectId"
            element={<ProjectDetails />}
          />

          <Route
            path="/tasks"
            element={<Tasks />}
          />

          <Route
            path="/tasks/:taskId"
            element={<TaskDetails />}
          />

          <Route
            path="/team"
            element={<Team />}
          />

          <Route
            path="/notifications"
            element={<Notifications />}
          />

          <Route
            path="/activity"
            element={<Activity />}
          />

        </Route>
      </Route>

      {/* Catch-all */}
      <Route path="*" element={<NotFound />} />

    </Routes>
  );
};

export default AppRoutes;