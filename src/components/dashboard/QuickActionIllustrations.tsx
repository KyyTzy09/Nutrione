export function ScanIllustration() {
  return (
    <svg
      viewBox="0 0 160 112"
      fill="none"
      className="w-full max-w-[112px] h-auto max-h-20 mx-auto text-[#141413] dark:text-[#D9D8D0]"
      aria-hidden="true"
    >
      {/* Frame corners */}
      <path
        d="M28 32V20H40M120 20H132V32M132 80V92H120M40 92H28V80"
        stroke="currentColor"
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {/* Plate outer & inner */}
      <circle
        cx="80"
        cy="56"
        r="28"
        fill="var(--secondary)"
        stroke="currentColor"
        strokeWidth="2.2"
      />
      <circle
        cx="80"
        cy="56"
        r="17"
        fill="#FFE766"
        stroke="currentColor"
        strokeWidth="2"
      />
      {/* Scan line */}
      <path
        d="M44 56H116"
        stroke="currentColor"
        strokeWidth="2"
        strokeDasharray="5 5"
        strokeLinecap="round"
        strokeOpacity="0.8"
      />
      {/* Small nutrition card badge */}
      <rect
        x="104"
        y="62"
        width="34"
        height="22"
        rx="6"
        fill="var(--secondary)"
        stroke="currentColor"
        strokeWidth="2.2"
      />
      <path
        d="M111 73L116 77L129 68"
        stroke="#FFE766"
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function AssistantIllustration() {
  return (
    <svg
      viewBox="0 0 160 112"
      fill="none"
      className="w-full max-w-[112px] h-auto max-h-20 mx-auto text-[#141413] dark:text-[#D9D8D0]"
      aria-hidden="true"
    >
      {/* Hanging line */}
      <path
        d="M20 24C55 38 105 38 140 24"
        stroke="currentColor"
        strokeWidth="2"
        strokeOpacity="0.65"
        strokeLinecap="round"
      />
      {/* Left chat card */}
      <rect
        x="30"
        y="34"
        width="44"
        height="38"
        rx="8"
        transform="rotate(-8 30 34)"
        fill="var(--secondary)"
        stroke="currentColor"
        strokeWidth="2.2"
      />
      <path
        d="M40 50H60M40 58H54"
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinecap="round"
        transform="rotate(-8 30 34)"
      />
      {/* Center yellow card */}
      <rect
        x="62"
        y="32"
        width="42"
        height="40"
        rx="8"
        fill="#FFE766"
        stroke="currentColor"
        strokeWidth="2.2"
      />
      <path
        d="M83 43L86 50L93 52L86 55L83 62L80 55L73 52L80 50L83 43Z"
        fill="#141413"
      />
      {/* Right card */}
      <rect
        x="96"
        y="34"
        width="38"
        height="34"
        rx="8"
        transform="rotate(7 96 34)"
        fill="var(--secondary)"
        stroke="currentColor"
        strokeWidth="2.2"
      />
      {/* Sync loop arrows */}
      <path
        d="M72 86C75 91 85 91 89 85M89 85L84 84M89 85L89 90"
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function ConsultIllustration() {
  return (
    <svg
      viewBox="0 0 160 112"
      fill="none"
      className="w-full max-w-[112px] h-auto max-h-20 mx-auto text-[#141413] dark:text-[#D9D8D0]"
      aria-hidden="true"
    >
      {/* Window */}
      <rect
        x="34"
        y="18"
        width="92"
        height="62"
        rx="10"
        fill="var(--secondary)"
        stroke="currentColor"
        strokeWidth="2.2"
      />
      <path d="M34 33H126" stroke="currentColor" strokeWidth="2" />
      <circle cx="46" cy="25.5" r="2.2" fill="currentColor" />
      <circle cx="54" cy="25.5" r="2.2" fill="currentColor" />
      <path
        d="M48 48H92M48 58H78"
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinecap="round"
      />
      {/* Yellow chat bubble overlapping bottom-left */}
      <path
        d="M24 62H76C80.4 62 84 65.6 84 70V84C84 88.4 80.4 92 76 92H44L32 100V92H24C19.6 92 16 88.4 16 84V70C16 65.6 19.6 62 24 62Z"
        fill="#FFE766"
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinejoin="round"
      />
      <circle cx="38" cy="77" r="2.8" fill="#141413" />
      <circle cx="50" cy="77" r="2.8" fill="#141413" />
      <circle cx="62" cy="77" r="2.8" fill="#141413" />
      {/* Right overlapping bubble */}
      <rect
        x="90"
        y="58"
        width="46"
        height="26"
        rx="8"
        fill="var(--secondary)"
        stroke="currentColor"
        strokeWidth="2.2"
      />
      <path
        d="M100 71H126"
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinecap="round"
      />
    </svg>
  );
}
