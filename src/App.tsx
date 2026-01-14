import { useEffect, useMemo, useRef, useState } from "react";
import AbilityRow from "./components/AbilityRow";
import DotRating from "./components/DotRating";
import Field from "./components/Field";
import SquareRating from "./components/SquareRating";
import {
  ensureReadWritePermission,
  openJsonFile,
  readTextFromHandle,
  saveJsonFile,
  saveJsonFileAs,
} from "./lib/fileSystem";
import { getBookmark, upsertBookmark } from "./lib/bookmarks";
import {
  coerceSheet,
  defaultSheet,
  type CharacterSheet,
  type DamageState,
  type DotValue,
  type HealthLevel,
  type TenValue,
} from "./model/sheet";

const prettyJson = (value: unknown) => JSON.stringify(value, null, 2) + "\n";

const getQueryParam = (key: string): string | null => {
  const url = new URL(window.location.href);
  return url.searchParams.get(key);
};

const setQueryParam = (key: string, value: string | null) => {
  const url = new URL(window.location.href);
  if (value === null) url.searchParams.delete(key);
  else url.searchParams.set(key, value);
  window.history.replaceState({}, "", url.toString());
};

const MajorHeader = ({ title }: { title: string }) => (
  <div className="my-4 flex items-center gap-3">
    <div className="h-px flex-1 bg-zinc-700" />
    <div className="font-eagle text-center text-lg font-normal tracking-wide">
      {title}
    </div>
    <div className="h-px flex-1 bg-zinc-700" />
  </div>
);

const ColumnHeader = ({
  title,
  className,
}: {
  title: string;
  className?: string;
}) => (
  <div className={"mb-2 flex items-center gap-2 " + (className ?? "")}>
    <div className="h-px flex-1 bg-zinc-800" />
    <div className="font-eagle text-center text-sm font-normal tracking-wide">
      {title}
    </div>
    <div className="h-px flex-1 bg-zinc-800" />
  </div>
);

export default function App() {
  const [openedName, setOpenedName] = useState<string | null>(null);
  const [fileHandle, setFileHandle] = useState<FileSystemFileHandle | null>(
    null
  );
  const [bookmarkId, setBookmarkId] = useState<string | null>(() => {
    if (typeof window === "undefined") return null;
    return getQueryParam("sheet");
  });
  const [sheet, setSheet] = useState<CharacterSheet>(() => defaultSheet());
  const [topBarOpen, setTopBarOpen] = useState(false);
  const [status, setStatus] = useState<
    "idle" | "dirty" | "saving" | "saved" | "error"
  >("idle");
  const [lastError, setLastError] = useState<string | null>(null);

  const serialized = useMemo(() => prettyJson(sheet), [sheet]);
  const saveTimer = useRef<number | null>(null);
  const topBarHover = useRef(false);
  const topBarHideTimer = useRef<number | null>(null);

  useEffect(() => {
    const sheetId = getQueryParam("sheet");
    if (!sheetId) return;

    let cancelled = false;
    (async () => {
      try {
        const record = await getBookmark(sheetId);
        if (!record) {
          if (cancelled) return;
          setStatus("error");
          setLastError(
            "Bookmark not found on this device/browser. Use Open to select the JSON file again."
          );
          setBookmarkId(sheetId);
          return;
        }

        const ok = await ensureReadWritePermission(record.handle);
        if (!ok) {
          if (cancelled) return;
          setStatus("error");
          setLastError(
            "Permission to reopen the bookmarked file was not granted. Click Open to reselect it."
          );
          setBookmarkId(sheetId);
          setOpenedName(record.name);
          return;
        }

        const { name, text } = await readTextFromHandle(record.handle);
        const parsed = text.trim().length ? JSON.parse(text) : {};
        if (cancelled) return;
        setSheet(coerceSheet(parsed));
        setOpenedName(name);
        setFileHandle(record.handle);
        setBookmarkId(sheetId);
        setStatus("saved");
        setLastError(null);
      } catch (e) {
        if (cancelled) return;
        setStatus("error");
        setLastError(e instanceof Error ? e.message : String(e));
      }
    })();

    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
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
  }, [serialized, fileHandle]);

  useEffect(() => {
    const OPEN_Y = 8;
    const CLOSE_Y = 140;
    const HIDE_DELAY_MS = 150;

    const show = () => {
      if (topBarHideTimer.current) {
        window.clearTimeout(topBarHideTimer.current);
        topBarHideTimer.current = null;
      }
      setTopBarOpen(true);
    };

    const scheduleHide = () => {
      if (topBarHideTimer.current) window.clearTimeout(topBarHideTimer.current);
      topBarHideTimer.current = window.setTimeout(() => {
        if (!topBarHover.current) setTopBarOpen(false);
      }, HIDE_DELAY_MS);
    };

    const onMove = (e: MouseEvent) => {
      if (e.clientY <= OPEN_Y) {
        show();
        return;
      }
      if (!topBarHover.current && e.clientY >= CLOSE_Y) {
        scheduleHide();
      }
    };

    window.addEventListener("mousemove", onMove);
    return () => {
      window.removeEventListener("mousemove", onMove);
      if (topBarHideTimer.current) {
        window.clearTimeout(topBarHideTimer.current);
        topBarHideTimer.current = null;
      }
    };
  }, []);

  const openFile = async () => {
    try {
      const { file, text } = await openJsonFile();
      const parsed = text.trim().length ? JSON.parse(text) : {};
      setSheet(coerceSheet(parsed));
      setOpenedName(file.name);
      setFileHandle(file.handle);

      const nextId = await upsertBookmark(bookmarkId, {
        name: file.name,
        handle: file.handle,
      });
      setBookmarkId(nextId);
      setQueryParam("sheet", nextId);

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
    setBookmarkId(null);
    setQueryParam("sheet", null);
    setStatus("idle");
    setLastError(null);
  };

  const saveAs = async () => {
    try {
      const name = openedName ?? "character.json";
      const opened = await saveJsonFileAs(name, serialized);
      setOpenedName(opened.name);
      setFileHandle(opened.handle);

      const nextId = await upsertBookmark(bookmarkId, {
        name: opened.name,
        handle: opened.handle,
      });
      setBookmarkId(nextId);
      setQueryParam("sheet", nextId);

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

  const setOtherTrait = (
    idx: number,
    next: Partial<CharacterSheet["otherTraits"][number]>
  ) => {
    setSheet((s) => {
      const copy = [...s.otherTraits];
      const prev = copy[idx];
      if (!prev) return s;
      copy[idx] = { ...prev, ...next };
      return { ...s, otherTraits: copy };
    });
  };

  const setHealthDamage = (level: HealthLevel, state: DamageState) => {
    setSheet((s) => ({
      ...s,
      health: {
        ...s.health,
        damage: { ...s.health.damage, [level]: state },
      },
    }));
  };

  return (
    <div className="min-h-screen bg-zinc-950 p-4 text-zinc-100">
      <div
        className={
          "fixed inset-x-0 top-0 z-50 transform-gpu transition-transform duration-200 ease-out " +
          (topBarOpen ? "translate-y-0" : "-translate-y-full")
        }
        onMouseEnter={() => {
          topBarHover.current = true;
          setTopBarOpen(true);
        }}
        onMouseLeave={() => {
          topBarHover.current = false;
          setTopBarOpen(false);
        }}
        onFocusCapture={() => setTopBarOpen(true)}
      >
        <div className="border-b border-zinc-800 bg-zinc-950/80 shadow-md shadow-black/40 backdrop-blur">
          <div className="mx-auto flex max-w-[980px] flex-wrap items-center justify-between gap-2 px-4 py-2">
            <div className="min-w-0">
              <div className="text-sm font-semibold">
                Vampire: The Dark Ages — Character Sheet
              </div>
              <div className="text-xs text-zinc-400">
                File:{" "}
                <span className="font-medium text-zinc-200">
                  {openedName ?? "(not saved)"}{" "}
                </span>
                <span className="ml-2">Status: {status}</span>
                {lastError ? (
                  <span className="ml-2 text-red-400">({lastError})</span>
                ) : null}
              </div>
            </div>
            <div className="flex items-center gap-2">
              <button
                className="rounded border border-zinc-700 bg-zinc-900 px-3 py-1.5 text-sm text-zinc-100 hover:bg-zinc-800"
                onClick={openFile}
              >
                Open
              </button>
              <button
                className="rounded border border-zinc-700 bg-zinc-900 px-3 py-1.5 text-sm text-zinc-100 hover:bg-zinc-800"
                onClick={saveAs}
              >
                Save As
              </button>
              <button
                className="rounded border border-zinc-700 bg-zinc-900 px-3 py-1.5 text-sm text-zinc-100 hover:bg-zinc-800"
                onClick={newSheet}
              >
                New
              </button>
            </div>
          </div>
        </div>
      </div>

      <div className="mx-auto max-w-[980px] rounded border border-zinc-700 bg-zinc-900 p-4 shadow-sm shadow-black/30">
        <div className="mb-3 text-center">
          <div className="font-fleur text-[38px] leading-[42px] font-normal tracking-wide">
            Vampire
          </div>
          <div className="text-sm font-semibold tracking-widest text-zinc-400">
            THE DARK AGES
          </div>
        </div>

        <div className="grid gap-y-3 gap-x-10 md:grid-cols-3">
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

        <MajorHeader title="ATTRIBUTES" />
        <div className="grid gap-y-3 gap-x-10 md:grid-cols-3">
          <section>
            <ColumnHeader title="PHYSICAL" />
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
            <ColumnHeader title="SOCIAL" />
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
            <ColumnHeader title="MENTAL" />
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

        <MajorHeader title="ABILITIES" />
        <div className="grid gap-y-3 gap-x-10 md:grid-cols-3">
          <section>
            <ColumnHeader title="TALENTS" />
            {sheet.abilities.talents.map((it, idx) => (
              <AbilityRow
                key={idx}
                item={it}
                labelEditable={idx >= 10 || it.label.trim().length === 0}
                labelPlaceholder={idx >= 10 ? "New talent" : undefined}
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
            <ColumnHeader title="SKILLS" />
            {sheet.abilities.skills.map((it, idx) => (
              <AbilityRow
                key={idx}
                item={it}
                labelEditable={idx >= 10 || it.label.trim().length === 0}
                labelPlaceholder={idx >= 10 ? "New skill" : undefined}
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
            <ColumnHeader title="KNOWLEDGES" />
            {sheet.abilities.knowledges.map((it, idx) => (
              <AbilityRow
                key={idx}
                item={it}
                labelEditable={idx >= 10 || it.label.trim().length === 0}
                labelPlaceholder={idx >= 10 ? "New knowledge" : undefined}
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

        <MajorHeader title="ADVANTAGES" />
        <div className="grid gap-y-3 gap-x-10 md:grid-cols-3">
          <section>
            <ColumnHeader title="DISCIPLINES" />
            {sheet.advantages.disciplines.map((it, idx) => (
              <AbilityRow
                key={idx}
                item={it}
                labelEditable
                showSpecialty={false}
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
            <ColumnHeader title="BACKGROUNDS" />
            {sheet.advantages.backgrounds.map((it, idx) => (
              <AbilityRow
                key={idx}
                item={it}
                labelEditable
                showSpecialty={false}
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
            <ColumnHeader title="VIRTUES" />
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

        <div className="my-4 border-t border-zinc-700" />

        <div className="grid gap-y-4 gap-x-10 md:grid-cols-3">
          <section className="md:col-span-1">
            <ColumnHeader title="OTHER TRAITS" />
            <div className="space-y-2">
              {sheet.otherTraits.map((it, idx) => (
                <div
                  key={idx}
                  className="grid grid-cols-[1fr_auto] items-center gap-2"
                >
                  <div className="flex items-center gap-2">
                    <input
                      className="w-full rounded border border-zinc-700 bg-zinc-800 px-2 py-1 text-sm text-zinc-100 placeholder:text-zinc-500"
                      value={it.name}
                      onChange={(e) =>
                        setOtherTrait(idx, { name: e.target.value })
                      }
                    />
                  </div>

                  <DotRating
                    ariaLabel={
                      it.name?.trim().length
                        ? it.name
                        : `Other trait ${idx + 1}`
                    }
                    value={it.dots}
                    onChange={(v) =>
                      setOtherTrait(idx, { dots: v as DotValue })
                    }
                  />
                </div>
              ))}
            </div>
          </section>

          <section className="md:col-span-1">
            <ColumnHeader title="ROAD" />
            <div className="space-y-3">
              <label className="grid grid-cols-[90px_1fr] items-center gap-2">
                <span className="text-xs font-semibold text-zinc-300">
                  Path
                </span>
                <input
                  className="rounded border border-zinc-700 bg-zinc-800 px-2 py-1 text-sm text-zinc-100 placeholder:text-zinc-500"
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
                <span className="text-xs font-semibold text-zinc-300">
                  Rating
                </span>
                <SquareRating
                  ariaLabel="Road rating"
                  value={sheet.road.rating}
                  max={10}
                  onChange={(v) =>
                    setSheet((s) => ({
                      ...s,
                      road: { ...s.road, rating: v as TenValue },
                    }))
                  }
                />
              </div>
              <label className="grid grid-cols-[90px_1fr] items-center gap-2">
                <span className="text-xs font-semibold text-zinc-300">
                  Aura
                </span>
                <input
                  className="rounded border border-zinc-700 bg-zinc-800 px-2 py-1 text-sm text-zinc-100 placeholder:text-zinc-500"
                  value={sheet.road.aura}
                  onChange={(e) =>
                    setSheet((s) => ({
                      ...s,
                      road: { ...s.road, aura: e.target.value },
                    }))
                  }
                />
              </label>

              <div className="border-t border-zinc-700 pt-3">
                <ColumnHeader title="WILLPOWER" className="mb-1" />
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-zinc-300">
                      Permanent
                    </span>
                    <SquareRating
                      ariaLabel="Willpower (permanent)"
                      value={sheet.willpower.permanent}
                      max={10}
                      onChange={(v) =>
                        setSheet((s) => {
                          const permanent = v as TenValue;
                          const current = Math.min(
                            s.willpower.current,
                            permanent
                          ) as TenValue;
                          return {
                            ...s,
                            willpower: { permanent, current },
                          };
                        })
                      }
                    />
                  </div>

                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-zinc-300">
                      Current
                    </span>
                    <SquareRating
                      ariaLabel="Willpower (current)"
                      value={sheet.willpower.current}
                      max={10}
                      onChange={(v) =>
                        setSheet((s) => {
                          const next = Math.min(
                            v,
                            s.willpower.permanent
                          ) as TenValue;
                          return {
                            ...s,
                            willpower: {
                              ...s.willpower,
                              current: next,
                            },
                          };
                        })
                      }
                    />
                  </div>
                </div>
              </div>

              <div className="border-t border-zinc-700 pt-3">
                <ColumnHeader title="BLOOD POOL" className="mb-1" />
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
                <div className="mt-1 text-center text-xs text-zinc-400">
                  {sheet.bloodPool.current}
                </div>
              </div>
            </div>
          </section>

          <section className="md:col-span-1">
            <ColumnHeader title="HEALTH" />
            <div className="space-y-1">
              {(
                [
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
                  className="grid grid-cols-[1fr_40px_70px] items-center gap-2 rounded px-1 py-1"
                >
                  <span className="text-sm">{row.label}</span>
                  <span className="text-xs text-zinc-400">{row.penalty}</span>
                  <select
                    className="rounded border border-zinc-700 bg-zinc-800 px-2 py-1 text-xs text-zinc-100"
                    aria-label={`${row.label} damage type`}
                    value={sheet.health.damage[row.key]}
                    onChange={(e) =>
                      setHealthDamage(row.key, e.target.value as DamageState)
                    }
                  >
                    <option value="none">—</option>
                    <option value="regular">/</option>
                    <option value="aggravated">X</option>
                  </select>
                </label>
              ))}
            </div>

            <div className="mt-4 border-t border-zinc-700 pt-3">
              <ColumnHeader title="WEAKNESS" />
              <textarea
                className="h-12 w-full resize-none rounded border border-zinc-700 bg-zinc-800 px-2 py-1 text-sm text-zinc-100 placeholder:text-zinc-500"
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
