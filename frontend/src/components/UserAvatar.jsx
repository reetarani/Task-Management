const UserAvatar = ({ user, size = "md", className = "" }) => {
  const name = user?.name || "User";
  const picture = user?.profilePicture;

  const sizes = {
    sm: "h-8 w-8 text-xs",
    md: "h-10 w-10 text-sm",
    lg: "h-12 w-12 text-base",
  };

  const initials = name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join("") || "U";

  return (
    <div
      title={name}
      className={`shrink-0 overflow-hidden rounded-full flex items-center justify-center bg-gradient-to-br from-indigo-500 to-violet-600 text-white font-bold ${sizes[size] || sizes.md} ${className}`}
    >
      {picture ? (
        <img
          src={picture}
          alt={`${name}'s profile`}
          className="h-full w-full object-cover"
        />
      ) : (
        initials
      )}
    </div>
  );
};

export default UserAvatar;