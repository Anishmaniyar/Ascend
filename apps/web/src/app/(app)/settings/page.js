"use client";

import { useState, useCallback, useEffect, useMemo } from "react";
import SettingsRow from "@/components/settings/SettingsRow";
import EditModal from "@/components/settings/EditModal";
import { getProfile, updateProfile, getProfileStats } from "@/lib/api/profile";
import { Settings } from "lucide-react";

// Row definitions: UI key → API field. Static (never from the API).
// `api` is the Profile DTO key; `readOnly` rows never send a PATCH.
const FIELD_DEFS = [
  { key: "displayName", api: "displayName", label: "Display Name", icon: "user", inputType: "text", description: "Change your display name." },
  { key: "handle", api: "handle", label: "User ID", icon: "fingerprint", inputType: "text", description: "Your unique handle (letters, numbers, _)." },
  { key: "gender", api: "gender", label: "Gender", icon: "users", inputType: "select", options: ["Male", "Female", "Non-binary", "Prefer not to say"], description: "Select your gender." },
  { key: "dateOfBirth", api: "dateOfBirth", label: "Date of Birth", icon: "calendar", inputType: "date", description: "Your date of birth." },
  { key: "location", api: "location", label: "Location", icon: "mapPin", inputType: "text", description: "Where you're based." },
  { key: "dailyGoal", api: "dailyQuestionGoal", label: "Daily Goal", icon: "code", inputType: "text", description: "Questions per day you aim to solve." },
  { key: "website", api: "websiteUrl", label: "Website", icon: "globe", inputType: "url", description: "Your personal website or portfolio." },
  { key: "github", api: "githubUrl", label: "GitHub URL", icon: "github", inputType: "url", description: "Link your GitHub profile." },
  { key: "linkedin", api: "linkedinUrl", label: "LinkedIn URL", icon: "linkedin", inputType: "url", description: "Link your LinkedIn profile." },
  { key: "leetcode", api: "leetcodeUrl", label: "LeetCode URL", icon: "code", inputType: "url", description: "Link your LeetCode profile." },
  { key: "xId", api: "xUrl", label: "X @ID", icon: "atSign", inputType: "text", description: "Your X (Twitter) handle or URL." },
  { key: "bio", api: "bio", label: "Bio", icon: "fileText", inputType: "textarea", description: "Write a short bio about yourself." },
];

const toDateInput = (iso) => {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return d.toISOString().split("T")[0];
};

const formatMemberSince = (iso) => {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleString("en-US", { month: "short", year: "numeric" });
};

// API DTO → form values keyed by FIELD_DEFS key.
function dtoToValues(dto) {
  return {
    displayName: dto.displayName || "",
    handle: dto.handle ? `@${dto.handle}` : "",
    gender: dto.gender || "",
    dateOfBirth: toDateInput(dto.dateOfBirth),
    location: dto.location || "",
    dailyGoal: dto.dailyQuestionGoal != null ? String(dto.dailyQuestionGoal) : "",
    website: dto.websiteUrl || "",
    github: dto.githubUrl || "",
    linkedin: dto.linkedinUrl || "",
    leetcode: dto.leetcodeUrl || "",
    xId: dto.xUrl || "",
    bio: dto.bio || "",
  };
}

// Form value → API payload for one field ("" clears nullable columns).
function toPayload(def, value) {
  const v = (value || "").trim();
  if (def.api === "dailyQuestionGoal") {
    if (!v) return { [def.api]: null };
    const n = Number(v);
    return { [def.api]: Number.isFinite(n) ? Math.round(n) : v };
  }
  if (def.api === "handle") {
    const h = v.replace(/^@/, "");
    return { [def.api]: h || null };
  }
  if (def.api === "displayName") return { [def.api]: v };
  return { [def.api]: v || null };
}

export default function SettingsPage() {
  // ── Remote state (last saved on server) ───────────────────────────
  const [profile, setProfile] = useState(null);
  const [streak, setStreak] = useState(0);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [saveError, setSaveError] = useState("");
  const [saveSuccess, setSaveSuccess] = useState("");
  const [saving, setSaving] = useState(false);

  // ── Draft state (local only — nothing is permanent until Save) ────
  const [values, setValues] = useState(() =>
    Object.fromEntries(FIELD_DEFS.map((f) => [f.key, ""])),
  );
  // Last-saved snapshot to diff against for dirty tracking.
  const [savedValues, setSavedValues] = useState(() =>
    Object.fromEntries(FIELD_DEFS.map((f) => [f.key, ""])),
  );
  const [activeField, setActiveField] = useState(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const [dto, stats] = await Promise.all([
          getProfile(),
          getProfileStats().catch(() => null),
        ]);
        if (cancelled) return;
        setProfile(dto);
        setStreak(stats?.currentStreak ?? 0);
        const initial = dtoToValues(dto);
        setValues(initial);
        setSavedValues(initial);
      } catch (err) {
        if (!cancelled) setLoadError(err.message);
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  // ── Handlers ──────────────────────────────────────────────────────
  const handleOpen = useCallback((field) => {
    setSaveError("");
    setSaveSuccess("");
    setActiveField(field);
  }, []);

  const handleClose = useCallback(() => {
    setActiveField(null);
  }, []);

  // Modal Done → update DRAFT only. No API call, nothing permanent yet.
  const handleFieldSave = useCallback(
    (newValue) => {
      if (!activeField) return;
      setValues((prev) => ({ ...prev, [activeField.key]: newValue }));
      setSaveSuccess("");
      setActiveField(null);
    },
    [activeField],
  );

  const defByKey = useMemo(
    () => Object.fromEntries(FIELD_DEFS.map((f) => [f.key, f])),
    [],
  );

  // Which rows differ from the last saved snapshot.
  const dirtyKeys = useMemo(
    () =>
      FIELD_DEFS.filter((f) => values[f.key] !== savedValues[f.key]).map(
        (f) => f.key,
      ),
    [values, savedValues],
  );
  const isDirty = dirtyKeys.length > 0;

  const handleDiscard = useCallback(() => {
    setValues(savedValues);
    setSaveError("");
    setSaveSuccess("");
  }, [savedValues]);

  // Single Save → one batched PATCH. Only dirty fields are sent.
  const handleSaveAll = useCallback(async () => {
    if (!isDirty || saving) return;
    setSaving(true);
    setSaveError("");
    setSaveSuccess("");
    try {
      const payload = {};
      for (const key of dirtyKeys) {
        Object.assign(payload, toPayload(defByKey[key], values[key]));
      }
      const dto = await updateProfile(payload);
      setProfile(dto);
      const next = dtoToValues(dto);
      setValues(next);
      setSavedValues(next);
      setSaveSuccess("All changes saved.");
    } catch (err) {
      setSaveError(err.message);
    } finally {
      setSaving(false);
    }
  }, [isDirty, saving, dirtyKeys, defByKey, values]);

  const defs = useMemo(() => FIELD_DEFS, []);

  // ── Render ────────────────────────────────────────────────────────
  return (
    <div className="app-page ui-enter">
      <header className="app-head">
        <div className="app-head__copy">
          <span className="app-eyebrow">Account</span>
          <h1 className="app-title">
            Settings<span>Keep your profile details current.</span>
          </h1>
          <p className="app-sub">
            Edit your personal details, links and daily goal. Changes stay as
            a draft until you save them.
          </p>
        </div>
        <span className="app-row__icon">
          <Settings className="h-4 w-4" />
        </span>
      </header>

      {loading ? (
        <div className="app-empty">Loading your settings…</div>
      ) : loadError ? (
        <div className="app-empty">
          <strong>Couldn&apos;t load settings</strong>
          <span>{loadError}</span>
        </div>
      ) : (
        <>
          {saveError && (
            <div
              className="rounded-[12px] border px-4 py-3 text-[12px]"
              style={{
                borderColor: "var(--negative)",
                background: "var(--negative-soft)",
                color: "var(--negative)",
              }}
              role="alert"
            >
              {saveError}
            </div>
          )}
          {saveSuccess && (
            <div className="app-tag app-tag--positive w-fit">
              {saveSuccess}
            </div>
          )}
          {isDirty && (
            <div className="app-callout flex-row flex-wrap items-center justify-between">
              <p className="app-quiet">
                You have {dirtyKeys.length} unsaved change
                {dirtyKeys.length > 1 ? "s" : ""}. Nothing is permanent until
                you click Save.
              </p>
              <div className="flex gap-2">
                <button
                  type="button"
                  className="abtn abtn--sm"
                  onClick={handleDiscard}
                  disabled={saving}
                >
                  Discard
                </button>
                <button
                  type="button"
                  className="abtn abtn--primary abtn--sm"
                  onClick={handleSaveAll}
                  disabled={saving}
                >
                  {saving ? "Saving…" : `Save (${dirtyKeys.length})`}
                </button>
              </div>
            </div>
          )}

          <div className="app-grid app-grid--wide">
            <section className="app-panel">
              <div className="app-panel__head">
                <h2 className="app-panel__title">General</h2>
                <span className="app-panel__meta">Profile details</span>
              </div>
              <div className="app-panel__body app-panel__body--flush">
                {defs.map((field) => (
                  <div key={field.key} className="border-b border-line last:border-b-0">
                    <SettingsRow
                      icon={field.icon}
                      label={field.label}
                      value={values[field.key]}
                      onClick={() => handleOpen(field)}
                    />
                  </div>
                ))}
              </div>
            </section>

            <aside className="app-panel">
              <div className="app-panel__head">
                <h2 className="app-panel__title">Account</h2>
                <span className="app-panel__meta">At a glance</span>
              </div>
              <div className="app-panel__body">
                <div className="flex items-center gap-3">
                  <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-accent-soft font-sans text-[16px] font-semibold text-accent-deep">
                    {profile?.initials || "?"}
                  </span>
                  <div className="min-w-0">
                    <p className="truncate font-sans text-[15px] font-medium text-ink">
                      {profile?.displayName}
                    </p>
                    <p className="truncate text-[11px] text-faint">
                      {profile?.email}
                    </p>
                  </div>
                </div>
                {profile?.bio && (
                  <p className="app-quiet">{profile.bio}</p>
                )}
                <div className="border-t border-line pt-3">
                  <div className="flex items-center justify-between py-1.5 text-[12px]">
                    <span className="text-muted">Member since</span>
                    <span className="font-medium text-ink">
                      {formatMemberSince(profile?.memberSince)}
                    </span>
                  </div>
                  <div className="flex items-center justify-between py-1.5 text-[12px]">
                    <span className="text-muted">Streak</span>
                    <span className="font-medium text-ink">
                      {`${streak} days`}
                    </span>
                  </div>
                </div>
              </div>
            </aside>
          </div>
        </>
      )}

      {/* ── Edit Modal (draft only — Save happens via Save bar) ───── */}
      <EditModal
        open={activeField !== null}
        onClose={handleClose}
        onSave={handleFieldSave}
        label={activeField?.label || ""}
        description={activeField?.description || ""}
        value={activeField ? values[activeField.key] || "" : ""}
        inputType={activeField?.inputType || "text"}
        options={activeField?.options || []}
        readOnly={false}
        saveLabel="Done"
      />
    </div>
  );
}
