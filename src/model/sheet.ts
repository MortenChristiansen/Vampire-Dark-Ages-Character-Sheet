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

export type AbilityItem = {
  label: string;
  specialty: string;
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
  otherTraits: {
    heraldry: string;
    cainiteLore: string;
    blushOfHealth: string;
    permanentWound: string;
    auspice: string;
    alternativeIdentity: string;
    domainSecurity: string;
    allies: string;
    status: string;
  };
  road: {
    path: string;
    rating: DotValue;
    aura: string;
  };
  willpower: TenValue;
  bloodPool: {
    current: number;
    max: number;
  };
  health: {
    level: HealthLevel;
  };
  weakness: string;
};

const ability = (label: string): AbilityItem => ({
  label,
  specialty: "",
  dots: 0,
});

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
    ],
  },
  advantages: {
    disciplines: [
      ability("Fortitude"),
      ability("Potence"),
      ability("Celerity"),
      ability("Dominate"),
      ability("Presence"),
    ],
    backgrounds: [
      ability("Retainers"),
      ability("Resources"),
      ability("Mentor"),
      ability("Herd"),
      ability("Influence"),
    ],
    virtues: {
      conscience: ability("Conscience/Conviction"),
      selfControl: ability("Self-Control/Instinct"),
      courage: ability("Courage"),
    },
  },
  otherTraits: {
    heraldry: "",
    cainiteLore: "",
    blushOfHealth: "",
    permanentWound: "",
    auspice: "",
    alternativeIdentity: "",
    domainSecurity: "",
    allies: "",
    status: "",
  },
  road: {
    path: "",
    rating: 0,
    aura: "",
  },
  willpower: 0,
  bloodPool: {
    current: 0,
    max: 20,
  },
  health: {
    level: "healthy",
  },
  weakness: "",
});

export const coerceSheet = (maybe: unknown): CharacterSheet => {
  if (!maybe || typeof maybe !== "object") return defaultSheet();
  const s = maybe as Partial<CharacterSheet>;
  if (!s.meta || s.meta.version !== 1)
    return { ...defaultSheet(), ...(s as any) };
  return { ...defaultSheet(), ...(s as any) };
};
