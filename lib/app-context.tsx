"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { useRouter } from "next/navigation";
import { clearStore, loadStore, newId, saveStore, emptyStore } from "./store";
import { getSessionAccount, getSessionId, restoreSync, signOutLocal } from "./accounts";
import {
  clearPending,
  getSyncAuth,
  hasPending,
  markPending,
  pullRemote,
  pushRemote,
  signOutRemote,
} from "./sync";
import { seedStoreContent } from "./seed";
import { go } from "./site";
import { syncProfile } from "./supabase";
import type {
  Decision,
  DiaryEntry,
  DiaryPhotoInput,
  Edition,
  MediaItem,
  NewDecisionInput,
  NewDiaryEntryInput,
  OnboardingDraft,
  Path,
  PathAssumptions,
  Profile,
  SavedFuture,
  StoreShape,
  TreeNode,
} from "./types";

interface AppContextValue {
  ready: boolean;
  profile: Profile | null;
  decisions: Decision[];
  paths: Path[];
  savedFutures: SavedFuture[];
  diaryEntries: DiaryEntry[];
  media: MediaItem[];
  editions: Edition[];
  treeNodes: TreeNode[];
  /** Set when a write was refused, usually because browser storage is full. */
  storageError: string | null;
  completeOnboarding: (draft: OnboardingDraft) => Promise<Profile>;
  updateProfile: (patch: Partial<Profile>) => Promise<void>;
  createDecision: (input: NewDecisionInput) => { decision: Decision; paths: Path[] };
  updateDecision: (id: string, patch: Partial<Pick<Decision, "title" | "question" | "horizonMonths">>) => void;
  deleteDecision: (id: string) => void;
  updatePath: (id: string, patch: { name?: string; assumptions?: PathAssumptions }) => void;
  pinFuture: (input: {
    decisionId: string;
    pathId: string;
    name: string;
    metrics: SavedFuture["metrics"];
    horizonMonths: number;
  }) => void;
  unpinFuture: (id: string) => void;
  addTreeNode: (input: { decisionId: string; parentId: string; label: string }) => boolean;
  removeTreeNode: (id: string) => void;
  createDiaryEntry: (input: NewDiaryEntryInput) => DiaryEntry | null;
  updateDiaryEntry: (
    id: string,
    patch: Partial<Pick<DiaryEntry, "date" | "title" | "body" | "mood" | "location">>
  ) => boolean;
  deleteDiaryEntry: (id: string) => void;
  addDiaryPhotos: (entryId: string, photos: DiaryPhotoInput[]) => boolean;
  removeDiaryMedia: (mediaId: string) => void;
  createEdition: (month: string) => Edition | null;
  updateEdition: (
    id: string,
    patch: Partial<Pick<Edition, "title" | "theme" | "coverEntryId" | "published">>
  ) => void;
  deleteEdition: (id: string) => void;
  resetAll: () => Promise<void>;
  signOut: () => Promise<void>;
}

const AppContext = createContext<AppContextValue | null>(null);

const FALLBACK_EMAIL = "you@lifeos.local";

function toMedia(entryId: string, photos: DiaryPhotoInput[]): MediaItem[] {
  return photos.map((photo) => ({
    id: newId("med_"),
    entryId,
    kind: "photo",
    storagePath: photo.dataUrl,
    width: photo.width,
    height: photo.height,
    durationSeconds: null,
    caption: "",
  }));
}

export function AppProvider({ children }: { children: ReactNode }) {
  const router = useRouter();
  const [state, setState] = useState<StoreShape | null>(null);
  const [ready, setReady] = useState(false);
  const [storageError, setStorageError] = useState<string | null>(null);
  const stateRef = useRef<StoreShape | null>(null);
  const scopeRef = useRef<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    void (async () => {
      const account = getSessionAccount();
      const scope = account?.id ?? null;
      scopeRef.current = scope;
      let stored = loadStore(scope) ?? emptyStore();

      // Phase 1 stores have demo decisions but no paths. Rebuild the demo content
      // from the saved profile instead of showing a broken detail screen.
      if (stored.profile && stored.decisions.length > 0 && stored.paths.length === 0) {
        const seeded = seedStoreContent(stored.profile);
        const manualDecisions = stored.decisions.filter((item) => !item.isDemo);
        stored = {
          ...stored,
          decisions: [...manualDecisions, ...seeded.decisions],
          paths: seeded.paths,
          savedFutures: stored.savedFutures.length > 0 ? stored.savedFutures : seeded.savedFutures,
        };
      }

      // The account on the server is the shared copy. Read it before the first
      // screen renders, so a new device never shows an empty diary.
      if (account) {
        await restoreSync(account);
        if (getSyncAuth()) {
          if (hasPending(scope)) {
            // A change from this device has not reached the server yet: keep it.
            if (await pushRemote(stored)) clearPending(scope);
          } else {
            const remote = await pullRemote();
            if (remote.status === "ok") {
              stored = remote.store;
              saveStore(stored, scope);
            } else if (remote.status === "empty") {
              if (await pushRemote(stored)) clearPending(scope);
            }
          }
        }
      }

      if (cancelled) return;
      stateRef.current = stored;
      setState(stored);
      setReady(true);
    })();

    return () => {
      cancelled = true;
    };
  }, []);

  const pushTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  /** Send the latest change to the account, after the person stops typing. */
  const schedulePush = useCallback((next: StoreShape) => {
    const accountId = scopeRef.current;
    if (!accountId || !getSyncAuth()) return;
    markPending(accountId);
    if (pushTimer.current) clearTimeout(pushTimer.current);
    pushTimer.current = setTimeout(() => {
      pushTimer.current = null;
      void pushRemote(next).then((ok) => {
        if (ok) clearPending(accountId);
      });
    }, 900);
  }, []);

  // Leaving the page should not leave the last change behind.
  useEffect(() => {
    const flush = () => {
      if (!pushTimer.current) return;
      clearTimeout(pushTimer.current);
      pushTimer.current = null;
      const current = stateRef.current;
      if (!current) return;
      const accountId = scopeRef.current;
      void pushRemote(current).then((ok) => {
        if (ok) clearPending(accountId);
      });
    };
    const onHidden = () => {
      if (document.visibilityState === "hidden") flush();
    };
    window.addEventListener("pagehide", flush);
    document.addEventListener("visibilitychange", onHidden);
    return () => {
      window.removeEventListener("pagehide", flush);
      document.removeEventListener("visibilitychange", onHidden);
      if (pushTimer.current) clearTimeout(pushTimer.current);
    };
  }, []);

  // Coming back to the tab picks up what another device saved.
  useEffect(() => {
    if (!ready) return;
    const refresh = () => {
      if (document.visibilityState !== "visible") return;
      if (pushTimer.current || !getSyncAuth() || hasPending(scopeRef.current)) return;
      const scope = scopeRef.current;
      void pullRemote().then((remote) => {
        if (remote.status !== "ok") return;
        const current = stateRef.current;
        if (!current || JSON.stringify(current) === JSON.stringify(remote.store)) return;
        if (!saveStore(remote.store, scope)) return;
        stateRef.current = remote.store;
        setState(remote.store);
      });
    };
    document.addEventListener("visibilitychange", refresh);
    window.addEventListener("focus", refresh);
    return () => {
      document.removeEventListener("visibilitychange", refresh);
      window.removeEventListener("focus", refresh);
    };
  }, [ready]);

  /**
   * Every change goes through here. If the browser refuses the write, the
   * change is dropped, the last saved state stays, and the person is told.
   */
  const persist = useCallback((next: StoreShape): boolean => {
    const ok = saveStore(next, scopeRef.current);
    if (!ok) {
      setStorageError(
        "This browser is out of space, so the last change was not saved. Delete a photo or another entry to make room, then try again."
      );
      return false;
    }
    setStorageError(null);
    stateRef.current = next;
    setState(next);
    schedulePush(next);
    return true;
  }, [schedulePush]);

  const completeOnboarding = useCallback(async (draft: OnboardingDraft) => {
    const account = getSessionAccount();
    const now = new Date().toISOString();
    const profile: Profile = {
      id: account?.id ?? newId("usr_"),
      name: draft.name.trim() || "Explorer",
      email: account?.email ?? (account ? null : FALLBACK_EMAIL),
      status: draft.status,
      savings: draft.savings,
      monthlyIncome: draft.monthlyIncome,
      monthlyExpenses: draft.monthlyExpenses,
      freeHoursPerDay: draft.freeHoursPerDay,
      skills: draft.skills,
      interests: draft.interests,
      goal: draft.goal.trim(),
      priorities: draft.priorities,
      currency: "INR",
      isDemo: !account,
      createdAt: now,
      updatedAt: now,
    };

    const current = stateRef.current ?? emptyStore();
    const seeded = current.decisions.length > 0 ? null : seedStoreContent(profile);
    const next: StoreShape = {
      ...current,
      profile,
      decisions: current.decisions.length > 0 ? current.decisions : (seeded?.decisions ?? []),
      paths: current.paths.length > 0 ? current.paths : (seeded?.paths ?? []),
      savedFutures: current.savedFutures.length > 0 ? current.savedFutures : (seeded?.savedFutures ?? []),
    };
    persist(next);
    void syncProfile(profile);
    return profile;
  }, [persist]);

  const updateProfile = useCallback(async (patch: Partial<Profile>) => {
    const current = stateRef.current;
    if (!current?.profile) return;
    const updated: Profile = {
      ...current.profile,
      ...patch,
      updatedAt: new Date().toISOString(),
    };
    persist({ ...current, profile: updated });
    void syncProfile(updated);
  }, [persist]);

  const createDecision = useCallback((input: NewDecisionInput) => {
    const current = stateRef.current;
    if (!current?.profile) {
      throw new Error("A profile is required before creating a decision.");
    }
    const now = new Date().toISOString();
    const decision: Decision = {
      id: newId("dec_"),
      profileId: current.profile.id,
      module: input.module,
      title: input.title.trim() || "Untitled decision",
      question: input.question.trim(),
      horizonMonths: input.horizonMonths,
      pathCount: input.paths.length,
      status: "complete",
      isDemo: false,
      createdAt: now,
    };
    const paths: Path[] = input.paths.map((item) => ({
      id: newId("pth_"),
      decisionId: decision.id,
      name: item.name.trim() || "Untitled path",
      description: item.description,
      color: item.color,
      assumptions: item.assumptions,
      isDemo: false,
      createdAt: now,
    }));

    persist({
      ...current,
      decisions: [decision, ...current.decisions],
      paths: [...current.paths, ...paths],
    });
    return { decision, paths };
  }, [persist]);

  const updateDecision = useCallback<AppContextValue["updateDecision"]>((id, patch) => {
    const current = stateRef.current;
    if (!current || !current.decisions.some((item) => item.id === id)) return;
    persist({
      ...current,
      decisions: current.decisions.map((item) => (item.id === id ? { ...item, ...patch } : item)),
    });
  }, [persist]);

  const deleteDecision = useCallback((id: string) => {
    const current = stateRef.current;
    if (!current) return;
    persist({
      ...current,
      decisions: current.decisions.filter((item) => item.id !== id),
      paths: current.paths.filter((item) => item.decisionId !== id),
      savedFutures: current.savedFutures.filter((item) => item.decisionId !== id),
      treeNodes: current.treeNodes.filter((item) => item.decisionId !== id),
    });
  }, [persist]);

  const updatePath = useCallback<AppContextValue["updatePath"]>((id, patch) => {
    const current = stateRef.current;
    if (!current || !current.paths.some((item) => item.id === id)) return;
    persist({
      ...current,
      paths: current.paths.map((item) =>
        item.id === id
          ? {
              ...item,
              name: patch.name ?? item.name,
              assumptions: patch.assumptions ?? item.assumptions,
            }
          : item
      ),
    });
  }, [persist]);

  const pinFuture = useCallback<AppContextValue["pinFuture"]>((input) => {
    const current = stateRef.current;
    if (!current?.profile) return;
    const existing = current.savedFutures.find((item) => item.pathId === input.pathId);
    if (existing) {
      persist({
        ...current,
        savedFutures: current.savedFutures.map((item) =>
          item.id === existing.id
            ? { ...item, metrics: input.metrics, horizonMonths: input.horizonMonths, name: input.name }
            : item
        ),
      });
      return;
    }

    const future: SavedFuture = {
      id: newId("fut_"),
      profileId: current.profile.id,
      decisionId: input.decisionId,
      pathId: input.pathId,
      name: input.name,
      metrics: input.metrics,
      horizonMonths: input.horizonMonths,
      createdAt: new Date().toISOString(),
    };
    persist({ ...current, savedFutures: [future, ...current.savedFutures] });
  }, [persist]);

  const unpinFuture = useCallback((id: string) => {
    const current = stateRef.current;
    if (!current) return;
    persist({
      ...current,
      savedFutures: current.savedFutures.filter((item) => item.id !== id),
    });
  }, [persist]);

  const addTreeNode = useCallback<AppContextValue["addTreeNode"]>((input) => {
    const current = stateRef.current;
    const label = input.label.trim();
    if (!current || !label) return false;
    const node: TreeNode = {
      id: newId("nod_"),
      decisionId: input.decisionId,
      parentId: input.parentId,
      label,
      kind: "future",
      assumptions: {},
      position: { x: 0, y: 0 },
    };
    return persist({ ...current, treeNodes: [...current.treeNodes, node] });
  }, [persist]);

  const removeTreeNode = useCallback((id: string) => {
    const current = stateRef.current;
    if (!current) return;
    persist({
      ...current,
      treeNodes: current.treeNodes.filter((item) => item.id !== id && item.parentId !== id),
    });
  }, [persist]);

  const createDiaryEntry = useCallback<AppContextValue["createDiaryEntry"]>((input) => {
    const current = stateRef.current;
    if (!current?.profile) return null;
    const id = newId("ent_");
    const photos = toMedia(id, input.photos);
    const entry: DiaryEntry = {
      id,
      profileId: current.profile.id,
      date: input.date,
      title: input.title.trim(),
      body: input.body.trim(),
      mood: input.mood,
      location: input.location?.trim() || null,
      mediaIds: photos.map((photo) => photo.id),
      createdAt: new Date().toISOString(),
    };
    const ok = persist({
      ...current,
      diaryEntries: [entry, ...current.diaryEntries],
      media: [...photos, ...current.media],
    });
    return ok ? entry : null;
  }, [persist]);

  const updateDiaryEntry = useCallback<AppContextValue["updateDiaryEntry"]>((id, patch) => {
    const current = stateRef.current;
    if (!current || !current.diaryEntries.some((entry) => entry.id === id)) return false;
    return persist({
      ...current,
      diaryEntries: current.diaryEntries.map((entry) =>
        entry.id === id ? { ...entry, ...patch } : entry
      ),
    });
  }, [persist]);

  const deleteDiaryEntry = useCallback((id: string) => {
    const current = stateRef.current;
    if (!current) return;
    persist({
      ...current,
      diaryEntries: current.diaryEntries.filter((entry) => entry.id !== id),
      media: current.media.filter((item) => item.entryId !== id),
      editions: current.editions.map((edition) =>
        edition.coverEntryId === id ? { ...edition, coverEntryId: null } : edition
      ),
    });
  }, [persist]);

  const addDiaryPhotos = useCallback<AppContextValue["addDiaryPhotos"]>((entryId, photos) => {
    const current = stateRef.current;
    if (!current || !current.diaryEntries.some((entry) => entry.id === entryId)) return false;
    const items = toMedia(entryId, photos);
    if (items.length === 0) return true;
    return persist({
      ...current,
      media: [...items, ...current.media],
      diaryEntries: current.diaryEntries.map((entry) =>
        entry.id === entryId
          ? { ...entry, mediaIds: [...entry.mediaIds, ...items.map((item) => item.id)] }
          : entry
      ),
    });
  }, [persist]);

  const removeDiaryMedia = useCallback((mediaId: string) => {
    const current = stateRef.current;
    if (!current) return;
    const item = current.media.find((media) => media.id === mediaId);
    if (!item) return;
    persist({
      ...current,
      media: current.media.filter((media) => media.id !== mediaId),
      diaryEntries: current.diaryEntries.map((entry) =>
        entry.id === item.entryId
          ? { ...entry, mediaIds: entry.mediaIds.filter((id) => id !== mediaId) }
          : entry
      ),
    });
  }, [persist]);

  const createEdition = useCallback<AppContextValue["createEdition"]>((month) => {
    const current = stateRef.current;
    if (!current?.profile) return null;
    const existing = current.editions.find((edition) => edition.month === month);
    if (existing) return existing;
    const monthEntries = current.diaryEntries
      .filter((entry) => entry.date.startsWith(month))
      .sort((a, b) => (a.date < b.date ? 1 : -1));
    if (monthEntries.length === 0) return null;
    const cover = monthEntries.find((entry) => entry.mediaIds.length > 0) ?? monthEntries[0];
    const label = new Date(`${month}-01T12:00:00`).toLocaleDateString("en-IN", {
      month: "long",
      year: "numeric",
    });
    const edition: Edition = {
      id: newId("ed_"),
      profileId: current.profile.id,
      month,
      title: `The ${label} edition`,
      theme: "ivory",
      coverEntryId: cover.id,
      published: true,
      createdAt: new Date().toISOString(),
    };
    return persist({ ...current, editions: [edition, ...current.editions] }) ? edition : null;
  }, [persist]);

  const updateEdition = useCallback<AppContextValue["updateEdition"]>((id, patch) => {
    const current = stateRef.current;
    if (!current || !current.editions.some((edition) => edition.id === id)) return;
    persist({
      ...current,
      editions: current.editions.map((edition) =>
        edition.id === id ? { ...edition, ...patch } : edition
      ),
    });
  }, [persist]);

  const deleteEdition = useCallback((id: string) => {
    const current = stateRef.current;
    if (!current) return;
    persist({
      ...current,
      editions: current.editions.filter((edition) => edition.id !== id),
    });
  }, [persist]);

  const resetAll = useCallback(async () => {
    clearStore(scopeRef.current);
    const fresh = emptyStore();
    stateRef.current = fresh;
    setState(fresh);
    setStorageError(null);
    const accountId = scopeRef.current;
    void pushRemote(fresh).then((ok) => {
      if (ok) clearPending(accountId);
    });
    router.replace("/");
  }, [router]);

  const signOut = useCallback(async () => {
    if (pushTimer.current) {
      clearTimeout(pushTimer.current);
      pushTimer.current = null;
      const current = stateRef.current;
      if (current) await pushRemote(current);
    }
    await signOutRemote();
    // An account keeps its own store, so the shared guest copy can go.
    if (getSessionId()) clearStore(null);
    signOutLocal();
    stateRef.current = null;
    setState(null);
    // A full navigation wins the race with the layout's no-profile redirect.
    go("/login/");
  }, []);

  const value = useMemo<AppContextValue>(
    () => ({
      ready,
      profile: state?.profile ?? null,
      decisions: state?.decisions ?? [],
      paths: state?.paths ?? [],
      savedFutures: state?.savedFutures ?? [],
      diaryEntries: state?.diaryEntries ?? [],
      media: state?.media ?? [],
      editions: state?.editions ?? [],
      treeNodes: state?.treeNodes ?? [],
      storageError,
      completeOnboarding,
      updateProfile,
      createDecision,
      updateDecision,
      deleteDecision,
      updatePath,
      pinFuture,
      unpinFuture,
      addTreeNode,
      removeTreeNode,
      createDiaryEntry,
      updateDiaryEntry,
      deleteDiaryEntry,
      addDiaryPhotos,
      removeDiaryMedia,
      createEdition,
      updateEdition,
      deleteEdition,
      resetAll,
      signOut,
    }),
    [
      ready,
      state,
      storageError,
      completeOnboarding,
      updateProfile,
      createDecision,
      updateDecision,
      deleteDecision,
      updatePath,
      pinFuture,
      unpinFuture,
      addTreeNode,
      removeTreeNode,
      createDiaryEntry,
      updateDiaryEntry,
      deleteDiaryEntry,
      addDiaryPhotos,
      removeDiaryMedia,
      createEdition,
      updateEdition,
      deleteEdition,
      resetAll,
      signOut,
    ]
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp(): AppContextValue {
  const context = useContext(AppContext);
  if (!context) throw new Error("useApp must be used inside <AppProvider>");
  return context;
}
