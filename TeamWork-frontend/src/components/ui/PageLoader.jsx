function PageLoader({ message = "Loading..." }) {
  return (
    <div
      className="flex min-h-[320px] sm:min-h-[400px] items-center justify-center px-4"
      role="status"
      aria-live="polite"
    >
      <div className="text-center">
        <div
          className="mx-auto mb-4 h-10 w-10 animate-spin rounded-full border-4 border-slate-200 border-t-indigo-600"
          aria-hidden="true"
        />
        <p className="text-sm font-medium text-slate-600">{message}</p>
      </div>
    </div>
  );
}

export default PageLoader;
