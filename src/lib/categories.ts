export interface CategoryOption {
  id: string;
  label: string;
  shortLabel: string;
  accent: string;
  vitalPages?: string[];
  wikiCategories?: string[];
}

export const CATEGORY_OPTIONS: CategoryOption[] = [
  {
    id: "random",
    label: "Completely Random",
    shortLabel: "Random",
    accent: "indigo",
  },
  {
    id: "history",
    label: "History",
    shortLabel: "History",
    accent: "amber",
    vitalPages: ["Wikipedia:Vital articles/Level 4/History"],
  },
  {
    id: "biology",
    label: "Biology & Nature",
    shortLabel: "Biology",
    accent: "emerald",
    vitalPages: ["Wikipedia:Vital articles/Level 4/Biology and health sciences"],
  },
  {
    id: "philosophy",
    label: "Philosophy",
    shortLabel: "Philosophy",
    accent: "violet",
    wikiCategories: [
      "Category:Philosophical_schools_and_traditions",
      "Category:Epistemology",
      "Category:Metaphysics",
    ],
  },
  {
    id: "religion",
    label: "World Religions",
    shortLabel: "World Religions",
    accent: "rose",
    wikiCategories: [
      "Category:Comparative_mythology",
      "Category:Theology",
      "Category:Religious_beliefs_and_doctrines",
    ],
    vitalPages: ["Wikipedia:Vital articles/Level 4/Philosophy and religion"],
  },
  {
    id: "physics",
    label: "Physics & Space",
    shortLabel: "Physics & Space",
    accent: "sky",
    vitalPages: ["Wikipedia:Vital articles/Level 4/Physical sciences"],
  },
  {
    id: "psychology",
    label: "Psychology & Mind",
    shortLabel: "Psychology",
    accent: "fuchsia",
    wikiCategories: [
      "Category:Cognitive_psychology",
      "Category:Cognitive_biases",
      "Category:Neuroscience",
    ],
  },
  {
    id: "arts",
    label: "Art & Culture",
    shortLabel: "Art & Culture",
    accent: "orange",
    vitalPages: ["Wikipedia:Vital articles/Level 4/Arts"],
  },
  {
    id: "society",
    label: "Economics & Society",
    shortLabel: "Economics & Society",
    accent: "teal",
    vitalPages: ["Wikipedia:Vital articles/Level 4/Society and social sciences"],
  },
  {
    id: "technology",
    label: "Math & Tech",
    shortLabel: "Math & Tech",
    accent: "blue",
    vitalPages: [
      "Wikipedia:Vital articles/Level 4/Mathematics",
      "Wikipedia:Vital articles/Level 4/Technology",
    ],
  },
];

export function getCategoryColorClasses(category: string): {
  badge: string;
  bar: string;
  gradient: string;
} {
  const lower = category.toLowerCase();
  if (lower.includes("hist") || lower.includes("war") || lower.includes("ancient") || lower.includes("archaeo")) {
    return {
      badge: "bg-amber-500/12 text-amber-700 dark:text-amber-300 border-amber-500/25",
      bar: "bg-amber-500",
      gradient: "from-amber-600/80 via-orange-700/70 to-stone-900/90",
    };
  }
  if (lower.includes("bio") || lower.includes("ecol") || lower.includes("med") || lower.includes("botan") || lower.includes("zool") || lower.includes("genet") || lower.includes("nature")) {
    return {
      badge: "bg-emerald-500/12 text-emerald-700 dark:text-emerald-300 border-emerald-500/25",
      bar: "bg-emerald-500",
      gradient: "from-emerald-600/80 via-teal-800/75 to-slate-900/90",
    };
  }
  if (lower.includes("phil") || lower.includes("ethic") || lower.includes("logic")) {
    return {
      badge: "bg-violet-500/12 text-violet-700 dark:text-violet-300 border-violet-500/25",
      bar: "bg-violet-500",
      gradient: "from-violet-600/80 via-indigo-800/75 to-slate-950/90",
    };
  }
  if (lower.includes("relig") || lower.includes("myth") || lower.includes("theol")) {
    return {
      badge: "bg-rose-500/12 text-rose-700 dark:text-rose-300 border-rose-500/25",
      bar: "bg-rose-500",
      gradient: "from-rose-600/80 via-purple-900/75 to-slate-950/90",
    };
  }
  if (lower.includes("phys") || lower.includes("astro") || lower.includes("space") || lower.includes("chem") || lower.includes("quantum")) {
    return {
      badge: "bg-sky-500/12 text-sky-700 dark:text-sky-300 border-sky-500/25",
      bar: "bg-sky-500",
      gradient: "from-sky-600/80 via-indigo-900/80 to-slate-950/90",
    };
  }
  if (lower.includes("psych") || lower.includes("neuro") || lower.includes("cognit")) {
    return {
      badge: "bg-fuchsia-500/12 text-fuchsia-700 dark:text-fuchsia-300 border-fuchsia-500/25",
      bar: "bg-fuchsia-500",
      gradient: "from-fuchsia-600/80 via-purple-900/75 to-slate-950/90",
    };
  }
  if (lower.includes("art") || lower.includes("music") || lower.includes("lit") || lower.includes("archit") || lower.includes("film")) {
    return {
      badge: "bg-orange-500/12 text-orange-700 dark:text-orange-300 border-orange-500/25",
      bar: "bg-orange-500",
      gradient: "from-orange-600/80 via-rose-800/75 to-slate-950/90",
    };
  }
  if (lower.includes("econ") || lower.includes("polit") || lower.includes("law") || lower.includes("soci")) {
    return {
      badge: "bg-teal-500/12 text-teal-700 dark:text-teal-300 border-teal-500/25",
      bar: "bg-teal-500",
      gradient: "from-teal-600/80 via-cyan-900/75 to-slate-950/90",
    };
  }
  return {
    badge: "bg-indigo-500/12 text-indigo-700 dark:text-indigo-300 border-indigo-500/25",
    bar: "bg-indigo-500",
    gradient: "from-indigo-600/80 via-slate-800/80 to-slate-950/90",
  };
}
