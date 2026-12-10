export default function DashboardLoading() {
  return (
    <div className="min-h-screen bg-canvas flex items-center justify-center p-6">
      <div className="rounded border border-line bg-white px-6 py-5 text-center shadow-subtle">
        <div
          className="mx-auto h-6 w-6 animate-spin rounded-full border-2 border-line border-t-teal"
          aria-hidden="true"
        />
        <p className="mt-3 text-sm font-medium text-muted">Loading workspace...</p>
      </div>
    </div>
  );
}
