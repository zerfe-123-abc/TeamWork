import { Link } from "react-router-dom";
import { ArrowLeft, Compass } from "lucide-react";
import { getButtonClasses } from "../utils/uiClasses";

const NotFound = () => {
  return (
    <div className="min-h-screen bg-[#F8FAFC] flex flex-col justify-center items-center px-4 sm:px-6 text-center">
      <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-indigo-50 border border-indigo-200 text-indigo-600 mb-4 shadow-xs">
        <Compass className="h-8 w-8" strokeWidth={2} aria-hidden="true" />
      </div>
      <p className="text-xs font-bold uppercase tracking-wider text-indigo-600">
        404 Error
      </p>
      <h1 className="mt-2 text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl">
        Page Not Found
      </h1>
      <p className="mt-2 max-w-md text-sm text-slate-600 leading-relaxed">
        The destination you are trying to access does not exist or may have been relocated within the workspace.
      </p>
      <div className="mt-6 flex items-center gap-3">
        <Link
          to="/"
          className={getButtonClasses({ variant: "primary", size: "md" })}
        >
          <ArrowLeft className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
          <span>Return to Dashboard</span>
        </Link>
      </div>
    </div>
  );
};

export default NotFound;
