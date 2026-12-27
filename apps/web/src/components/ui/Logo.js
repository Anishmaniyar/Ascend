export default function Logo({ className = "h-7 w-7" }) {
  return (
    <span
      className={`logo-mark ${className}`.trim()}
      aria-hidden="true"
    />
  );
}
