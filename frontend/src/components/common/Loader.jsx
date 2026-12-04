
function Loader({ message = "Loading..." }) {
  return (
    <div className="flex items-center justify-center gap-3 py-6">
      <div className="h-6 w-6 animate-spin rounded-full border-4 border-blue-600 border-t-transparent"></div>

      <p className="text-sm text-gray-600">
        {message}
      </p>
    </div>
  );
}

export default Loader;
