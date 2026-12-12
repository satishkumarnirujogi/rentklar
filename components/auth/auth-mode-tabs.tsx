"use client";

export type AuthMode = "signin" | "signup" | "reset";

interface AuthModeTabsProps {
  mode: AuthMode;
  signInLabel: string;
  signUpLabel: string;
  onSelect: (mode: "signin" | "signup") => void;
}

/** Segmented tab control switching between Sign In and Sign Up modes. */
export function AuthModeTabs({
  mode,
  signInLabel,
  signUpLabel,
  onSelect,
}: AuthModeTabsProps) {
  return (
    <div className="grid grid-cols-2 gap-1 rounded-[8px] border border-[#E5E5E0] bg-[#FAFAF7] p-1">
      <button
        type="button"
        onClick={() => onSelect("signin")}
        aria-pressed={mode !== "signup"}
        className={`h-10 rounded-[6px] text-sm font-medium fade-transition cursor-pointer ${
          mode !== "signup"
            ? "border border-[#E5E5E0] bg-white text-[#1A1A1A]"
            : "text-[#6B6B6B] hover:text-[#1A1A1A]"
        }`}
      >
        {signInLabel}
      </button>
      <button
        type="button"
        onClick={() => onSelect("signup")}
        aria-pressed={mode === "signup"}
        className={`h-10 rounded-[6px] text-sm font-medium fade-transition cursor-pointer ${
          mode === "signup"
            ? "border border-[#E5E5E0] bg-white text-[#1A1A1A]"
            : "text-[#6B6B6B] hover:text-[#1A1A1A]"
        }`}
      >
        {signUpLabel}
      </button>
    </div>
  );
}
