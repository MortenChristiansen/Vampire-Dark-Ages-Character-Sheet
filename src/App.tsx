import { useEffect, useMemo, useRef, useState } from "react";
import AbilityRow from "./components/AbilityRow";
import DotRating from "./components/DotRating";
import Field from "./components/Field";
import SquareRating from "./components/SquareRating";
import { openJsonFile, saveJsonFile, saveJsonFileAs } from "./lib/fileSystem";
import {
  coerceSheet,
  defaultSheet,
  type CharacterSheet,
  type DotValue,
  type HealthLevel,
} from "./model/sheet";

const prettyJson = (value: unknown) => JSON.stringify(value, null, 2) + "\n";

export default function App() {
  const [openedName, setOpenedName] = useState<string | null>(null);
  const [fileHandle, setFileHandle] = useState<FileSystemFileHandle | null>(
    null
  );
  const [sheet, setSheet] = useState<CharacterSheet>(() => defaultSheet());
  const [status, setStatus] = useState<
    "idle" | "dirty" | "saving" | "saved" | "error"
  >("idle");
  const [lastError, setLastError] = useState<string | null>(null);

  const serialized = useMemo(() => prettyJson(sheet), [sheet]);
  const saveTimer = useRef<number | null>(null);

  useEffect(() => {
    setStatus((s) => (s === "idle" ? "idle" : "dirty"));
    if (!fileHandle) return;

    if (saveTimer.current) window.clearTimeout(saveTimer.current);
    saveTimer.current = window.setTimeout(async () => {
      try {
        setStatus("saving");
        await saveJsonFile(fileHandle, serialized);
        setStatus("saved");
        setLastError(null);
      } catch (e) {
        setStatus("error");
        setLastError(e instanceof Error ? e.message : String(e));
      }
    }, 200);

    return () => {
      if (saveTimer.current) window.clearTimeout(saveTimer.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [serialized, fileHandle]);

  const openFile = async () => {
    try {
      const { file, text } = await openJsonFile();
      const parsed = text.trim().length ? JSON.parse(text) : {};
      setSheet(coerceSheet(parsed));
      setOpenedName(file.name);
      setFileHandle(file.handle);
      setStatus("saved");
      setLastError(null);
    } catch (e) {
      setStatus("error");
      setLastError(e instanceof Error ? e.message : String(e));
    }
  };

  const newSheet = () => {
    setSheet(defaultSheet());
    setOpenedName(null);
    setFileHandle(null);
    setStatus("idle");
    setLastError(null);
  };

  const saveAs = async () => {
    try {
      const name = openedName ?? "character.json";
      const opened = await saveJsonFileAs(name, serialized);
      setOpenedName(opened.name);
      setFileHandle(opened.handle);
      setStatus("saved");
      setLastError(null);
    } catch (e) {
      // Fallback download path throws intentionally; treat as "saved" best-effort.
      setStatus("saved");
      if (e instanceof Error) setLastError(e.message);
    }
  };

  const setHeader = (key: keyof CharacterSheet["header"], value: string) => {
    setSheet((s) => ({ ...s, header: { ...s.header, [key]: value } }));
  };

  const setVirtue = (
    key: keyof CharacterSheet["advantages"]["virtues"],
    dots: DotValue
  ) => {
    setSheet((s) => ({
      ...s,
      advantages: {
        ...s.advantages,
        virtues: {
          ...s.advantages.virtues,
          [key]: { ...s.advantages.virtues[key], dots },
        },
      },
    }));
  };

  const setOther = (
    key: keyof CharacterSheet["otherTraits"],
    value: string
  ) => {
    setSheet((s) => ({
      ...s,
      otherTraits: { ...s.otherTraits, [key]: value },
    }));
  };

  const setHealth = (level: HealthLevel) => {
    setSheet((s) => ({ ...s, health: { level } }));
  };

  return (
    <div className="min-h-screen bg-zinc-100 p-4 text-zinc-900">
      <div className="mx-auto mb-4 flex max-w-6xl flex-wrap items-center justify-between gap-2">
        <div className="min-w-0">
          <div className="text-sm font-semibold">
            Vampire: The Dark Ages — Character Sheet
          </div>
          <div className="text-xs text-zinc-600">
            File:{" "}
            <span className="font-medium text-zinc-800">
              {openedName ?? "(not saved)"}{" "}
            </span>
            <span className="ml-2">Status: {status}</span>
            {lastError ? (
              <span className="ml-2 text-red-700">({lastError})</span>
            ) : null}
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button
            className="rounded border border-zinc-300 bg-white px-3 py-1.5 text-sm"
            onClick={openFile}
          >
            Open
          </button>
          <button
            className="rounded border border-zinc-300 bg-white px-3 py-1.5 text-sm"
            onClick={saveAs}
          >
            Save As
          </button>
          <button
            className="rounded border border-zinc-300 bg-white px-3 py-1.5 text-sm"
            onClick={newSheet}
          >
            New
          </button>
        </div>
      </div>

      <div className="mx-auto max-w-6xl rounded border border-zinc-300 bg-white p-4 shadow-sm">
        <div className="mb-3 text-center">
          <div className="text-2xl font-bold tracking-wide">VAMPIRE</div>
          <div className="text-sm font-semibold tracking-widest text-zinc-700">
            THE DARK AGES
          </div>
        </div>

        <div className="grid gap-3 md:grid-cols-3">
          <div className="space-y-2">
            <Field
              label="NAME"
              value={sheet.header.name}
              onChange={(v) => setHeader("name", v)}
            />
            <Field
              label="PLAYER"
              value={sheet.header.player}
              onChange={(v) => setHeader("player", v)}
            />
            <Field
              label="CHRONICLE"
              value={sheet.header.chronicle}
              onChange={(v) => setHeader("chronicle", v)}
            />
          </div>
          <div className="space-y-2">
            <Field
              label="NATURE"
              value={sheet.header.nature}
              onChange={(v) => setHeader("nature", v)}
            />
            <Field
              label="DEMEANOR"
              value={sheet.header.demeanor}
              onChange={(v) => setHeader("demeanor", v)}
            />
            <Field
              label="CONCEPT"
              value={sheet.header.concept}
              onChange={(v) => setHeader("concept", v)}
            />
          </div>
          <div className="space-y-2">
            <Field
              label="CLAN"
              value={sheet.header.clan}
              onChange={(v) => setHeader("clan", v)}
            />
            <Field
              label="GENERATION"
              value={sheet.header.generation}
              onChange={(v) => setHeader("generation", v)}
            />
            <Field
              label="SIRE"
              value={sheet.header.sire}
              onChange={(v) => setHeader("sire", v)}
            />
          </div>
        </div>

        <div className="my-4 border-t border-zinc-300" />

        <div className="mb-1 text-center text-lg font-bold tracking-wide">
          ATTRIBUTES
        </div>
        <div className="grid gap-4 md:grid-cols-3">
          <section>
            <div className="mb-2 text-center text-sm font-bold tracking-wide">
              PHYSICAL
            </div>
            <div className="space-y-1">
              <AbilityRow
                item={sheet.attributes.physical.strength}
                onChange={(next) =>
                  setSheet((s) => ({
                    ...s,
                    attributes: {
                      ...s.attributes,
                      physical: { ...s.attributes.physical, strength: next },
                    },
                  }))
                }
              />
              <AbilityRow
                item={sheet.attributes.physical.dexterity}
                onChange={(next) =>
                  setSheet((s) => ({
                    ...s,
                    attributes: {
                      ...s.attributes,
                      physical: { ...s.attributes.physical, dexterity: next },
                    },
                  }))
                }
              />
              <AbilityRow
                item={sheet.attributes.physical.stamina}
                onChange={(next) =>
                  setSheet((s) => ({
                    ...s,
                    attributes: {
                      ...s.attributes,
                      physical: { ...s.attributes.physical, stamina: next },
                    },
                  }))
                }
              />
            </div>
          </section>

          <section>
            <div className="mb-2 text-center text-sm font-bold tracking-wide">
              SOCIAL
            </div>
            <div className="space-y-1">
              <AbilityRow
                item={sheet.attributes.social.charisma}
                onChange={(next) =>
                  setSheet((s) => ({
                    ...s,
                    attributes: {
                      ...s.attributes,
                      social: { ...s.attributes.social, charisma: next },
                    },
                  }))
                }
              />
              <AbilityRow
                item={sheet.attributes.social.manipulation}
                onChange={(next) =>
                  setSheet((s) => ({
                    ...s,
                    attributes: {
                      ...s.attributes,
                      social: { ...s.attributes.social, manipulation: next },
                    },
                  }))
                }
              />
              <AbilityRow
                item={sheet.attributes.social.appearance}
                onChange={(next) =>
                  setSheet((s) => ({
                    ...s,
                    attributes: {
                      ...s.attributes,
                      social: { ...s.attributes.social, appearance: next },
                    },
                  }))
                }
              />
            </div>
          </section>

          <section>
            <div className="mb-2 text-center text-sm font-bold tracking-wide">
              MENTAL
            </div>
            <div className="space-y-1">
              <AbilityRow
                item={sheet.attributes.mental.perception}
                onChange={(next) =>
                  setSheet((s) => ({
                    ...s,
                    attributes: {
                      ...s.attributes,
                      mental: { ...s.attributes.mental, perception: next },
                    },
                  }))
                }
              />
              <AbilityRow
                item={sheet.attributes.mental.intelligence}
                onChange={(next) =>
                  setSheet((s) => ({
                    ...s,
                    attributes: {
                      ...s.attributes,
                      mental: { ...s.attributes.mental, intelligence: next },
                    },
                  }))
                }
              />
              <AbilityRow
                item={sheet.attributes.mental.wits}
                onChange={(next) =>
                  setSheet((s) => ({
                    ...s,
                    attributes: {
                      ...s.attributes,
                      mental: { ...s.attributes.mental, wits: next },
                    },
                  }))
                }
              />
            </div>
          </section>
        </div>

        <div className="my-4 border-t border-zinc-300" />

        <div className="mb-1 text-center text-lg font-bold tracking-wide">
          ABILITIES
        </div>
        <div className="grid gap-4 md:grid-cols-3">
          <section>
            <div className="mb-2 text-center text-sm font-bold tracking-wide">
              TALENTS
            </div>
            {sheet.abilities.talents.map((it, idx) => (
              <AbilityRow
                key={it.label}
                item={it}
                onChange={(next) =>
                  setSheet((s) => {
                    const copy = [...s.abilities.talents];
                    copy[idx] = next;
                    return {
                      ...s,
                      abilities: { ...s.abilities, talents: copy },
                    };
                  })
                }
              />
            ))}
          </section>
          <section>
            <div className="mb-2 text-center text-sm font-bold tracking-wide">
              SKILLS
            </div>
            {sheet.abilities.skills.map((it, idx) => (
              <AbilityRow
                key={it.label}
                item={it}
                onChange={(next) =>
                  setSheet((s) => {
                    const copy = [...s.abilities.skills];
                    copy[idx] = next;
                    return {
                      ...s,
                      abilities: { ...s.abilities, skills: copy },
                    };
                  })
                }
              />
            ))}
          </section>
          <section>
            <div className="mb-2 text-center text-sm font-bold tracking-wide">
              KNOWLEDGES
            </div>
            {sheet.abilities.knowledges.map((it, idx) => (
              <AbilityRow
                key={it.label}
                item={it}
                onChange={(next) =>
                  setSheet((s) => {
                    const copy = [...s.abilities.knowledges];
                    copy[idx] = next;
                    return {
                      ...s,
                      abilities: { ...s.abilities, knowledges: copy },
                    };
                  })
                }
              />
            ))}
          </section>
        </div>

        <div className="my-4 border-t border-zinc-300" />

        <div className="mb-1 text-center text-lg font-bold tracking-wide">
          ADVANTAGES
        </div>
        <div className="grid gap-4 md:grid-cols-3">
          <section>
            <div className="mb-2 text-center text-sm font-bold tracking-wide">
              DISCIPLINES
            </div>
            {sheet.advantages.disciplines.map((it, idx) => (
              <AbilityRow
                key={it.label}
                item={it}
                onChange={(next) =>
                  setSheet((s) => {
                    const copy = [...s.advantages.disciplines];
                    copy[idx] = next;
                    return {
                      ...s,
                      advantages: { ...s.advantages, disciplines: copy },
                    };
                  })
                }
              />
            ))}
          </section>

          <section>
            <div className="mb-2 text-center text-sm font-bold tracking-wide">
              BACKGROUNDS
            </div>
            {sheet.advantages.backgrounds.map((it, idx) => (
              <AbilityRow
                key={it.label}
                item={it}
                onChange={(next) =>
                  setSheet((s) => {
                    const copy = [...s.advantages.backgrounds];
                    copy[idx] = next;
                    return {
                      ...s,
                      advantages: { ...s.advantages, backgrounds: copy },
                    };
                  })
                }
              />
            ))}
          </section>

          <section>
            <div className="mb-2 text-center text-sm font-bold tracking-wide">
              VIRTUES
            </div>
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <div className="text-sm">
                  {sheet.advantages.virtues.conscience.label}
                </div>
                <DotRating
                  ariaLabel={sheet.advantages.virtues.conscience.label}
                  value={sheet.advantages.virtues.conscience.dots}
                  onChange={(v) => setVirtue("conscience", v as DotValue)}
                />
              </div>
              <div className="flex items-center justify-between gap-2">
                <div className="text-sm">
                  {sheet.advantages.virtues.selfControl.label}
                </div>
                <DotRating
                  ariaLabel={sheet.advantages.virtues.selfControl.label}
                  value={sheet.advantages.virtues.selfControl.dots}
                  onChange={(v) => setVirtue("selfControl", v as DotValue)}
                />
              </div>
              <div className="flex items-center justify-between gap-2">
                <div className="text-sm">
                  {sheet.advantages.virtues.courage.label}
                </div>
                <DotRating
                  ariaLabel={sheet.advantages.virtues.courage.label}
                  value={sheet.advantages.virtues.courage.dots}
                  onChange={(v) => setVirtue("courage", v as DotValue)}
                />
              </div>
            </div>
          </section>
        </div>

        <div className="my-4 border-t border-zinc-300" />

        <div className="grid gap-4 md:grid-cols-3">
          <section className="md:col-span-1">
            <div className="mb-2 text-center text-sm font-bold tracking-wide">
              OTHER TRAITS
            </div>
            <div className="space-y-2">
              <label className="grid grid-cols-[140px_1fr] items-center gap-2">
                <span className="text-xs font-semibold">Heraldry</span>
                <input
                  className="rounded border border-zinc-300 bg-sky-100 px-2 py-1 text-sm"
                  value={sheet.otherTraits.heraldry}
                  onChange={(e) => setOther("heraldry", e.target.value)}
                />
              </label>
              <label className="grid grid-cols-[140px_1fr] items-center gap-2">
                <span className="text-xs font-semibold">Cainite Lore</span>
                <input
                  className="rounded border border-zinc-300 bg-sky-100 px-2 py-1 text-sm"
                  value={sheet.otherTraits.cainiteLore}
                  onChange={(e) => setOther("cainiteLore", e.target.value)}
                />
              </label>
              <label className="grid grid-cols-[140px_1fr] items-center gap-2">
                <span className="text-xs font-semibold">Blush of Health</span>
                <input
                  className="rounded border border-zinc-300 bg-sky-100 px-2 py-1 text-sm"
                  value={sheet.otherTraits.blushOfHealth}
                  onChange={(e) => setOther("blushOfHealth", e.target.value)}
                />
              </label>
              <label className="grid grid-cols-[140px_1fr] items-center gap-2">
                <span className="text-xs font-semibold">Permanent Wound</span>
                <input
                  className="rounded border border-zinc-300 bg-sky-100 px-2 py-1 text-sm"
                  value={sheet.otherTraits.permanentWound}
                  onChange={(e) => setOther("permanentWound", e.target.value)}
                />
              </label>

              <label className="grid grid-cols-[140px_1fr] items-center gap-2">
                <span className="text-xs font-semibold">Auspice</span>
                <input
                  className="rounded border border-zinc-300 bg-sky-100 px-2 py-1 text-sm"
                  value={sheet.otherTraits.auspice}
                  onChange={(e) => setOther("auspice", e.target.value)}
                />
              </label>
              <label className="grid grid-cols-[140px_1fr] items-center gap-2">
                <span className="text-xs font-semibold">
                  Alternative Identity
                </span>
                <input
                  className="rounded border border-zinc-300 bg-sky-100 px-2 py-1 text-sm"
                  value={sheet.otherTraits.alternativeIdentity}
                  onChange={(e) =>
                    setOther("alternativeIdentity", e.target.value)
                  }
                />
              </label>
              <label className="grid grid-cols-[140px_1fr] items-center gap-2">
                <span className="text-xs font-semibold">Domain Security</span>
                <input
                  className="rounded border border-zinc-300 bg-sky-100 px-2 py-1 text-sm"
                  value={sheet.otherTraits.domainSecurity}
                  onChange={(e) => setOther("domainSecurity", e.target.value)}
                />
              </label>
              <label className="grid grid-cols-[140px_1fr] items-center gap-2">
                <span className="text-xs font-semibold">Allies</span>
                <input
                  className="rounded border border-zinc-300 bg-sky-100 px-2 py-1 text-sm"
                  value={sheet.otherTraits.allies}
                  onChange={(e) => setOther("allies", e.target.value)}
                />
              </label>
              <label className="grid grid-cols-[140px_1fr] items-center gap-2">
                <span className="text-xs font-semibold">Status</span>
                <input
                  className="rounded border border-zinc-300 bg-sky-100 px-2 py-1 text-sm"
                  value={sheet.otherTraits.status}
                  onChange={(e) => setOther("status", e.target.value)}
                />
              </label>
            </div>
          </section>

          <section className="md:col-span-1">
            <div className="mb-2 text-center text-sm font-bold tracking-wide">
              ROAD
            </div>
            <div className="space-y-3">
              <label className="grid grid-cols-[90px_1fr] items-center gap-2">
                <span className="text-xs font-semibold">Path</span>
                <input
                  className="rounded border border-zinc-300 bg-sky-100 px-2 py-1 text-sm"
                  value={sheet.road.path}
                  onChange={(e) =>
                    setSheet((s) => ({
                      ...s,
                      road: { ...s.road, path: e.target.value },
                    }))
                  }
                />
              </label>
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold">Rating</span>
                <DotRating
                  ariaLabel="Road rating"
                  value={sheet.road.rating}
                  onChange={(v) =>
                    setSheet((s) => ({
                      ...s,
                      road: { ...s.road, rating: v as DotValue },
                    }))
                  }
                />
              </div>
              <label className="grid grid-cols-[90px_1fr] items-center gap-2">
                <span className="text-xs font-semibold">Aura</span>
                <input
                  className="rounded border border-zinc-300 bg-sky-100 px-2 py-1 text-sm"
                  value={sheet.road.aura}
                  onChange={(e) =>
                    setSheet((s) => ({
                      ...s,
                      road: { ...s.road, aura: e.target.value },
                    }))
                  }
                />
              </label>

              <div className="border-t border-zinc-200 pt-3">
                <div className="mb-1 text-center text-sm font-bold tracking-wide">
                  WILLPOWER
                </div>
                <SquareRating
                  ariaLabel="Willpower"
                  value={sheet.willpower}
                  max={10}
                  onChange={(v) =>
                    setSheet((s) => ({ ...s, willpower: v as any }))
                  }
                />
              </div>

              <div className="border-t border-zinc-200 pt-3">
                <div className="mb-1 text-center text-sm font-bold tracking-wide">
                  BLOOD POOL
                </div>
                <SquareRating
                  ariaLabel="Blood pool"
                  value={sheet.bloodPool.current}
                  max={sheet.bloodPool.max}
                  onChange={(v) =>
                    setSheet((s) => ({
                      ...s,
                      bloodPool: { ...s.bloodPool, current: v },
                    }))
                  }
                />
              </div>
            </div>
          </section>

          <section className="md:col-span-1">
            <div className="mb-2 text-center text-sm font-bold tracking-wide">
              HEALTH
            </div>
            <div className="space-y-1">
              {(
                [
                  { key: "healthy", label: "Healthy", penalty: "" },
                  { key: "bruised", label: "Bruised", penalty: "-0" },
                  { key: "hurt", label: "Hurt", penalty: "-1" },
                  { key: "injured", label: "Injured", penalty: "-1" },
                  { key: "wounded", label: "Wounded", penalty: "-2" },
                  { key: "mauled", label: "Mauled", penalty: "-2" },
                  { key: "crippled", label: "Crippled", penalty: "-5" },
                  { key: "incapacitated", label: "Incapacitated", penalty: "" },
                ] as const
              ).map((row) => (
                <label
                  key={row.key}
                  className="grid grid-cols-[1fr_40px_24px] items-center gap-2 rounded px-1 py-1"
                >
                  <span className="text-sm">{row.label}</span>
                  <span className="text-xs text-zinc-600">{row.penalty}</span>
                  <input
                    type="radio"
                    name="health"
                    checked={sheet.health.level === row.key}
                    onChange={() => setHealth(row.key)}
                  />
                </label>
              ))}
            </div>

            <div className="mt-4 border-t border-zinc-200 pt-3">
              <div className="mb-2 text-center text-sm font-bold tracking-wide">
                WEAKNESS
              </div>
              <textarea
                className="h-24 w-full resize-none rounded border border-zinc-300 bg-sky-100 px-2 py-1 text-sm"
                value={sheet.weakness}
                onChange={(e) =>
                  setSheet((s) => ({ ...s, weakness: e.target.value }))
                }
              />
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
