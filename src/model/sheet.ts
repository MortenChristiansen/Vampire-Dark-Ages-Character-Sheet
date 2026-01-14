export type DotValue = 0 | 1 | 2 | 3 | 4 | 5;
export type TenValue = 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10;

export type HealthLevel =
  | "healthy"
  | "bruised"
  | "hurt"
  | "injured"
  | "wounded"
  | "mauled"
  | "crippled"
  | "incapacitated";

export type DamageState = "none" | "regular" | "aggravated";

export type AbilityItem = {
  label: string;
  specialty: string;
  dots: DotValue;
};

export type OtherTraitItem = {
  name: string;
  dots: DotValue;
};

export type CharacterSheet = {
  meta: {
    version: 1;
  };
  header: {
    name: string;
    player: string;
    chronicle: string;
    nature: string;
    demeanor: string;
    concept: string;
    clan: string;
    generation: string;
    sire: string;
  };
  attributes: {
    physical: {
      strength: AbilityItem;
      dexterity: AbilityItem;
      stamina: AbilityItem;
    };
    social: {
      charisma: AbilityItem;
      manipulation: AbilityItem;
      appearance: AbilityItem;
    };
    mental: {
      perception: AbilityItem;
      intelligence: AbilityItem;
      wits: AbilityItem;
    };
  };
  abilities: {
    talents: AbilityItem[];
    skills: AbilityItem[];
    knowledges: AbilityItem[];
  };
  advantages: {
    disciplines: AbilityItem[];
    backgrounds: AbilityItem[];
    virtues: {
      conscience: AbilityItem;
      selfControl: AbilityItem;
      courage: AbilityItem;
    };
  };
  otherTraits: OtherTraitItem[];
  road: {
    path: string;
    rating: TenValue;
    aura: string;
  };
  willpower: {
    permanent: TenValue;
    current: TenValue;
  };
  bloodPool: {
    current: number;
    max: number;
  };
  health: {
    damage: Record<HealthLevel, DamageState>;
  };
  weakness: string;
};

const ability = (label: string): AbilityItem => ({
  label,
  specialty: "",
  dots: 0,
});

const blankAbilityList = (count: number): AbilityItem[] =>
  Array.from({ length: count }, () => ability(""));

const blankOtherTraitList = (count: number): OtherTraitItem[] =>
  Array.from({ length: count }, () => ({ name: "", dots: 0 }));

export const defaultSheet = (): CharacterSheet => ({
  meta: { version: 1 },
  header: {
    name: "",
    player: "",
    chronicle: "",
    nature: "",
    demeanor: "",
    concept: "",
    clan: "",
    generation: "",
    sire: "",
  },
  attributes: {
    physical: {
      strength: ability("Strength"),
      dexterity: ability("Dexterity"),
      stamina: ability("Stamina"),
    },
    social: {
      charisma: ability("Charisma"),
      manipulation: ability("Manipulation"),
      appearance: ability("Appearance"),
    },
    mental: {
      perception: ability("Perception"),
      intelligence: ability("Intelligence"),
      wits: ability("Wits"),
    },
  },
  abilities: {
    talents: [
      ability("Alertness"),
      ability("Athletics"),
      ability("Awareness"),
      ability("Brawl"),
      ability("Empathy"),
      ability("Expression"),
      ability("Intimidation"),
      ability("Leadership"),
      ability("Legerdemain"),
      ability("Subterfuge"),
      ability(""),
      ability(""),
    ],
    skills: [
      ability("Animal Ken"),
      ability("Archery"),
      ability("Commerce"),
      ability("Crafts"),
      ability("Etiquette"),
      ability("Melee"),
      ability("Performance"),
      ability("Ride"),
      ability("Stealth"),
      ability("Survival"),
      ability(""),
      ability(""),
    ],
    knowledges: [
      ability("Academics"),
      ability("Enigmas"),
      ability("Hearth Wisdom"),
      ability("Investigation"),
      ability("Law"),
      ability("Medicine"),
      ability("Occult"),
      ability("Politics"),
      ability("Seneschal"),
      ability("Theology"),
      ability(""),
      ability(""),
    ],
  },
  advantages: {
    disciplines: blankAbilityList(7),
    backgrounds: blankAbilityList(7),
    virtues: {
      conscience: ability("Conscience/Conviction"),
      selfControl: ability("Self-Control/Instinct"),
      courage: ability("Courage"),
    },
  },
  otherTraits: blankOtherTraitList(10),
  road: {
    path: "",
    rating: 0,
    aura: "",
  },
  willpower: {
    permanent: 0,
    current: 0,
  },
  bloodPool: {
    current: 0,
    max: 20,
  },
  health: {
    damage: {
      healthy: "none",
      bruised: "none",
      hurt: "none",
      injured: "none",
      wounded: "none",
      mauled: "none",
      crippled: "none",
      incapacitated: "none",
    },
  },
  weakness: "",
});

export const coerceSheet = (maybe: unknown): CharacterSheet => {
  if (!maybe || typeof maybe !== "object") return defaultSheet();
  const s = maybe as Partial<CharacterSheet> & {
    otherTraits?: unknown;
    willpower?: unknown;
    health?: unknown;
  };

  const base = {
    ...defaultSheet(),
    ...(s as Partial<CharacterSheet>),
  } as CharacterSheet;

  // Ensure these are fixed-length editable lists.
  base.abilities = {
    ...base.abilities,
    talents: coerceFixedAbilityList(s.abilities?.talents, 12),
    skills: coerceFixedAbilityList(s.abilities?.skills, 12),
    knowledges: coerceFixedAbilityList(s.abilities?.knowledges, 12),
  };

  base.advantages = {
    ...base.advantages,
    disciplines: coerceFixedAbilityList(s.advantages?.disciplines, 7),
    backgrounds: coerceFixedAbilityList(s.advantages?.backgrounds, 7),
  };

  base.otherTraits = coerceFixedOtherTraits(s.otherTraits, 10);
  base.willpower = coerceWillpower(s.willpower);
  base.health = coerceHealth(s.health);
  if (!s.meta || s.meta.version !== 1) return base;
  return base;
};

const coerceFixedOtherTraits = (
  maybe: unknown,
  count: number
): OtherTraitItem[] => {
  const blanks = blankOtherTraitList(count);

  if (Array.isArray(maybe)) {
    const parsed = maybe
      .map((it): OtherTraitItem | null => {
        if (!it || typeof it !== "object") return null;
        const obj = it as Record<string, unknown>;
        const name = typeof obj.name === "string" ? obj.name : "";
        const dotsRaw = obj.dots;
        const dotsNum =
          typeof dotsRaw === "number" && Number.isFinite(dotsRaw) ? dotsRaw : 0;
        const dots = Math.max(0, Math.min(5, Math.round(dotsNum))) as DotValue;
        return { name, dots };
      })
      .filter((x): x is OtherTraitItem => !!x);

    const out = [...blanks];
    for (let i = 0; i < count; i++) {
      if (parsed[i]) out[i] = parsed[i];
    }
    return out;
  }

  // Back-compat: previous schema stored otherTraits as a fixed object of strings.
  if (maybe && typeof maybe === "object") {
    const o = maybe as Record<string, unknown>;
    const from = (key: string): string => {
      const raw = o[key];
      const val = typeof raw === "string" ? raw.trim() : "";
      return val;
    };

    const legacy = [
      from("heraldry"),
      from("cainiteLore"),
      from("blushOfHealth"),
      from("permanentWound"),
      from("auspice"),
      from("alternativeIdentity"),
      from("domainSecurity"),
      from("allies"),
      from("status"),
    ].filter((v) => v.length);

    const out = [...blanks];
    for (let i = 0; i < Math.min(count, legacy.length); i++) {
      out[i] = { name: legacy[i] ?? "", dots: 0 };
    }
    return out;
  }

  return blanks;
};

const coerceFixedAbilityList = (
  maybe: unknown,
  count: number
): AbilityItem[] => {
  const blanks = blankAbilityList(count);
  if (!Array.isArray(maybe)) return blanks;

  const out: AbilityItem[] = [];
  for (let i = 0; i < count; i++) {
    const raw = maybe[i];
    if (!raw || typeof raw !== "object") {
      out.push(blanks[i] ?? ability(""));
      continue;
    }

    const obj = raw as Record<string, unknown>;
    const label = typeof obj.label === "string" ? obj.label : "";
    const specialty = typeof obj.specialty === "string" ? obj.specialty : "";
    const dotsRaw = obj.dots;
    const dotsNum = typeof dotsRaw === "number" ? dotsRaw : 0;
    const dots: DotValue =
      dotsNum === 0 ||
      dotsNum === 1 ||
      dotsNum === 2 ||
      dotsNum === 3 ||
      dotsNum === 4 ||
      dotsNum === 5
        ? dotsNum
        : 0;

    out.push({ label, specialty, dots });
  }

  return out;
};

const HEALTH_ORDER: HealthLevel[] = [
  "healthy",
  "bruised",
  "hurt",
  "injured",
  "wounded",
  "mauled",
  "crippled",
  "incapacitated",
];

const coerceHealth = (maybe: unknown): CharacterSheet["health"] => {
  const defaults = defaultSheet().health;

  if (!maybe || typeof maybe !== "object") return defaults;
  const obj = maybe as Record<string, unknown>;

  // New schema: { damage: { [level]: state } }
  if (obj.damage && typeof obj.damage === "object") {
    const dmg = obj.damage as Record<string, unknown>;
    const next = { ...defaults.damage };
    for (const level of HEALTH_ORDER) {
      const raw = dmg[level];
      if (raw === "none" || raw === "regular" || raw === "aggravated") {
        next[level] = raw;
      }
    }
    return { damage: next };
  }

  // Back-compat: previous schema stored the currently selected health level.
  if (typeof obj.level === "string") {
    const level = obj.level as HealthLevel;
    const idx = HEALTH_ORDER.indexOf(level);
    if (idx <= 0) return defaults;

    const next = { ...defaults.damage };
    for (let i = 1; i <= idx; i++) {
      next[HEALTH_ORDER[i]] = "regular";
    }
    return { damage: next };
  }

  return defaults;
};

const clampTen = (n: number): TenValue =>
  Math.max(0, Math.min(10, Math.round(n))) as TenValue;

const coerceWillpower = (maybe: unknown): CharacterSheet["willpower"] => {
  // Back-compat: older schema stored a single TenValue.
  if (typeof maybe === "number" && Number.isFinite(maybe)) {
    const v = clampTen(maybe);
    return { permanent: v, current: v };
  }

  if (maybe && typeof maybe === "object") {
    const obj = maybe as Record<string, unknown>;
    const permRaw = obj.permanent;
    const curRaw = obj.current;

    const permanent =
      typeof permRaw === "number" && Number.isFinite(permRaw)
        ? clampTen(permRaw)
        : 0;
    const currentUnclamped =
      typeof curRaw === "number" && Number.isFinite(curRaw)
        ? clampTen(curRaw)
        : permanent;
    const current = Math.min(currentUnclamped, permanent) as TenValue;

    return { permanent, current };
  }

  return defaultSheet().willpower;
};

// (otherTraits coercion is now handled by coerceFixedOtherTraits)
