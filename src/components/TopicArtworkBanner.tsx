"use client";

import {
  Atom,
  BookOpen,
  Brain,
  Compass,
  Cpu,
  Globe,
  Landmark,
  Leaf,
  Palette,
  Scale,
  Sparkles,
} from "lucide-react";
import { getCategoryColorClasses } from "@/lib/categories";

interface TopicArtworkBannerProps {
  title: string;
  category: string;
  imageUrl?: string | null;
  className?: string;
  compact?: boolean;
  children?: React.ReactNode;
}

function getDisciplineArtwork(category: string) {
  const lower = category.toLowerCase();

  if (
    lower.includes("hist") ||
    lower.includes("war") ||
    lower.includes("ancient") ||
    lower.includes("empire") ||
    lower.includes("archaeo")
  ) {
    return { Icon: Landmark, pattern: "arches", accent: "#f59e0b" };
  }
  if (
    lower.includes("bio") ||
    lower.includes("ecol") ||
    lower.includes("med") ||
    lower.includes("botan") ||
    lower.includes("zool") ||
    lower.includes("nature") ||
    lower.includes("food")
  ) {
    return { Icon: Leaf, pattern: "organic", accent: "#10b981" };
  }
  if (lower.includes("phil") || lower.includes("ethic") || lower.includes("logic")) {
    return { Icon: Compass, pattern: "rings", accent: "#8b5cf6" };
  }
  if (lower.includes("relig") || lower.includes("myth") || lower.includes("theol")) {
    return { Icon: Sparkles, pattern: "mandala", accent: "#f43f5e" };
  }
  if (
    lower.includes("phys") ||
    lower.includes("astro") ||
    lower.includes("space") ||
    lower.includes("chem") ||
    lower.includes("quantum")
  ) {
    return { Icon: Atom, pattern: "orbits", accent: "#38bdf8" };
  }
  if (lower.includes("psych") || lower.includes("neuro") || lower.includes("mind")) {
    return { Icon: Brain, pattern: "waves", accent: "#e879f9" };
  }
  if (
    lower.includes("art") ||
    lower.includes("music") ||
    lower.includes("archit") ||
    lower.includes("film")
  ) {
    return { Icon: Palette, pattern: "bauhaus", accent: "#fb923c" };
  }
  if (lower.includes("lit") || lower.includes("lang") || lower.includes("poet")) {
    return { Icon: BookOpen, pattern: "arches", accent: "#f97316" };
  }
  if (
    lower.includes("econ") ||
    lower.includes("polit") ||
    lower.includes("law") ||
    lower.includes("soci")
  ) {
    return { Icon: Scale, pattern: "grid", accent: "#14b8a6" };
  }
  if (lower.includes("tech") || lower.includes("math") || lower.includes("comput")) {
    return { Icon: Cpu, pattern: "grid", accent: "#60a5fa" };
  }
  return { Icon: Globe, pattern: "orbits", accent: "#818cf8" };
}

export function TopicArtworkBanner({
  title,
  category,
  imageUrl,
  className = "",
  compact = false,
  children,
}: TopicArtworkBannerProps) {
  const colors = getCategoryColorClasses(category);
  const { Icon, pattern, accent } = getDisciplineArtwork(category);

  return (
    <div
      className={`relative w-full overflow-hidden bg-gradient-to-br ${colors.gradient} ${className}`}
    >
      {imageUrl ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={imageUrl}
          alt={title}
          className="w-full h-full object-cover object-center opacity-90"
        />
      ) : (
        <div className="absolute inset-0 overflow-hidden select-none pointer-events-none">
          {/* Subtle dot grid texture */}
          <div
            className="absolute inset-0 opacity-20"
            style={{
              backgroundImage:
                "radial-gradient(rgba(255,255,255,0.45) 1px, transparent 1px)",
              backgroundSize: "18px 18px",
            }}
          />

          {/* Soft ambient glow */}
          <div
            className="absolute -top-12 -right-12 w-72 h-72 rounded-full blur-3xl opacity-35"
            style={{ backgroundColor: accent }}
          />
          <div
            className="absolute -bottom-16 -left-10 w-64 h-64 rounded-full blur-3xl opacity-25"
            style={{ backgroundColor: "#ffffff" }}
          />

          {/* Editorial Geometric SVG Artwork tailored to discipline */}
          <svg
            className="absolute inset-0 w-full h-full opacity-25"
            viewBox="0 0 800 320"
            preserveAspectRatio="xMidYMid slice"
            fill="none"
          >
            {pattern === "arches" && (
              <>
                <path
                  d="M120 320 V150 A110 110 0 0 1 340 150 V320"
                  stroke="white"
                  strokeWidth="1.5"
                />
                <path
                  d="M460 320 V130 A130 130 0 0 1 720 130 V320"
                  stroke="white"
                  strokeWidth="1.5"
                />
                <circle cx="590" cy="130" r="78" stroke="white" strokeDasharray="4 6" strokeWidth="1.2" />
                <line x1="0" y1="240" x2="800" y2="240" stroke="white" strokeOpacity="0.4" />
              </>
            )}
            {pattern === "orbits" && (
              <>
                <ellipse cx="560" cy="150" rx="220" ry="72" transform="rotate(-18 560 150)" stroke="white" strokeWidth="1.4" />
                <ellipse cx="560" cy="150" rx="160" ry="120" transform="rotate(24 560 150)" stroke="white" strokeDasharray="4 6" strokeWidth="1.2" />
                <circle cx="560" cy="150" r="46" stroke="white" strokeWidth="1.5" />
                <circle cx="670" cy="95" r="7" fill="white" />
                <circle cx="430" cy="195" r="5" fill="white" />
                <circle cx="200" cy="85" r="3" fill="white" />
                <circle cx="280" cy="130" r="2" fill="white" />
              </>
            )}
            {pattern === "rings" && (
              <>
                <circle cx="540" cy="160" r="140" stroke="white" strokeWidth="1.4" />
                <circle cx="620" cy="160" r="140" stroke="white" strokeWidth="1.4" />
                <circle cx="580" cy="160" r="70" stroke="white" strokeDasharray="5 5" strokeWidth="1.2" />
                <line x1="360" y1="160" x2="780" y2="160" stroke="white" strokeOpacity="0.5" />
              </>
            )}
            {pattern === "mandala" && (
              <>
                <circle cx="580" cy="155" r="120" stroke="white" strokeWidth="1.4" />
                <circle cx="580" cy="155" r="85" stroke="white" strokeDasharray="3 5" strokeWidth="1.4" />
                <rect x="495" y="70" width="170" height="170" transform="rotate(45 580 155)" stroke="white" strokeWidth="1.2" />
                <rect x="495" y="70" width="170" height="170" stroke="white" strokeOpacity="0.6" strokeWidth="1.2" />
              </>
            )}
            {pattern === "organic" && (
              <>
                <path d="M380 320 C430 190 540 120 760 50" stroke="white" strokeWidth="1.8" />
                <path d="M440 320 C490 210 590 150 780 100" stroke="white" strokeDasharray="4 6" strokeWidth="1.2" />
                <circle cx="580" cy="120" r="55" stroke="white" strokeWidth="1.3" />
                <circle cx="660" cy="185" r="85" stroke="white" strokeOpacity="0.6" strokeWidth="1.2" />
                <circle cx="505" cy="195" r="32" stroke="white" strokeWidth="1.2" />
              </>
            )}
            {pattern === "waves" && (
              <>
                <path d="M0 130 Q 160 50 320 130 T 640 130 T 960 130" stroke="white" strokeWidth="1.5" />
                <path d="M0 175 Q 160 95 320 175 T 640 175 T 960 175" stroke="white" strokeOpacity="0.7" strokeWidth="1.4" />
                <path d="M0 220 Q 160 140 320 220 T 640 220 T 960 220" stroke="white" strokeOpacity="0.45" strokeWidth="1.2" />
              </>
            )}
            {pattern === "bauhaus" && (
              <>
                <rect x="460" y="36" width="130" height="130" stroke="white" strokeWidth="1.5" />
                <circle cx="640" cy="180" r="95" stroke="white" strokeWidth="1.5" />
                <polygon points="390,260 475,110 560,260" stroke="white" strokeOpacity="0.7" strokeWidth="1.3" />
              </>
            )}
            {pattern === "grid" && (
              <>
                <path d="M420 0 V320 M500 0 V320 M580 0 V320 M660 0 V320 M740 0 V320" stroke="white" strokeOpacity="0.35" />
                <path d="M360 70 H800 M360 140 H800 M360 210 H800" stroke="white" strokeOpacity="0.35" />
                <rect x="500" y="70" width="160" height="140" stroke="white" strokeWidth="1.6" />
                <circle cx="580" cy="140" r="36" stroke="white" strokeDasharray="4 4" strokeWidth="1.3" />
              </>
            )}
          </svg>

          {/* Subtle floating discipline emblem on right side */}
          {!compact && (
            <div className="absolute right-8 top-1/2 -translate-y-1/2 w-24 h-24 rounded-3xl bg-white/10 border border-white/15 backdrop-blur-md flex items-center justify-center text-white/80 shadow-lg">
              <Icon className="w-11 h-11" strokeWidth={1.5} />
            </div>
          )}
        </div>
      )}

      {/* Editorial readability scrim */}
      <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/25 to-black/15" />

      {children}
    </div>
  );
}
