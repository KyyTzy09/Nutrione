export function NutriOneLogo({ className = "h-8 w-8" }: { className?: string }) {
  return (
    <img
      src="/logo.webp"
      alt="NutriOne Logo"
      className={`${className} object-contain select-none`}
    />
  );
}
