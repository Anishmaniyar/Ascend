"use client";

import { useEffect, useState, useCallback } from "react";
import GoBack from "@/components/ui/GoBack";
import Button from "@/components/ui/Button";
import {
  getTopics,
  getSubtopics,
} from "@/lib/api/topics";
import {
  createTopic,
  updateTopic,
  deleteTopic,
  createSubtopic,
  updateSubtopic,
  deleteSubtopic,
  createQuestion,
  updateQuestion,
  deleteQuestion,
} from "@/lib/api/admin";

const TABS = ["Topics", "Subtopics", "Questions"];

export default function AdminPage() {
  const [tab, setTab] = useState("Topics");
  const [topics, setTopics] = useState([]);
  const [subtopics, setSubtopics] = useState([]);
  const [selectedTopic, setSelectedTopic] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  // Topic form
  const [topicTitle, setTopicTitle] = useState("");
  const [topicDesc, setTopicDesc] = useState("");

  // Subtopic form
  const [subTitle, setSubTitle] = useState("");
  const [subDesc, setSubDesc] = useState("");
  const [subTopicId, setSubTopicId] = useState("");

  // Question form
  const [qTitle, setQTitle] = useState("");
  const [qDifficulty, setQDifficulty] = useState("EASY");
  const [qType, setQType] = useState("MCQ");
  const [qSolution, setQSolution] = useState("");
  const [qSubtopicId, setQSubtopicId] = useState("");
  const [qOptions, setQOptions] = useState([
    { text: "", isCorrect: true },
    { text: "", isCorrect: false },
  ]);

  const loadTopics = useCallback(async () => {
    try {
      const list = await getTopics();
      setTopics(list || []);
      if (!selectedTopic && list?.length) setSelectedTopic(list[0].id);
    } catch (e) {
      setError(e.message);
    }
  }, [selectedTopic]);

  const loadSubtopics = useCallback(async (topicId) => {
    if (!topicId) return;
    try {
      const list = await getSubtopics(topicId);
      setSubtopics(list?.subtopics || list || []);
    } catch (e) {
      setError(e.message);
    }
  }, []);

  useEffect(() => {
    loadTopics();
  }, [loadTopics]);

  useEffect(() => {
    if (selectedTopic) loadSubtopics(selectedTopic);
  }, [selectedTopic, loadSubtopics]);

  const run = async (fn) => {
    setBusy(true);
    setError("");
    try {
      await fn();
      await loadTopics();
      if (selectedTopic) await loadSubtopics(selectedTopic);
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  };

  const handleCreateTopic = (e) => {
    e.preventDefault();
    run(() =>
      createTopic({ title: topicTitle, description: topicDesc }),
    ).then(() => {
      setTopicTitle("");
      setTopicDesc("");
    });
  };

  const handleDeleteTopic = (id) => {
    if (!confirm("Delete this topic and all its content?")) return;
    run(() => deleteTopic(id));
  };

  const handleCreateSubtopic = (e) => {
    e.preventDefault();
    run(() =>
      createSubtopic({
        title: subTitle,
        description: subDesc,
        topicId: subTopicId || selectedTopic,
      }),
    ).then(() => {
      setSubTitle("");
      setSubDesc("");
    });
  };

  const handleDeleteSubtopic = (id) => {
    if (!confirm("Delete this subtopic?")) return;
    run(() => deleteSubtopic(id));
  };

  const handleCreateQuestion = (e) => {
    e.preventDefault();
    run(() =>
      createQuestion({
        title: qTitle,
        difficulty: qDifficulty,
        type: qType,
        solution: qSolution,
        subtopicId: qSubtopicId,
        options: qOptions,
      }),
    ).then(() => {
      setQTitle("");
      setQSolution("");
    });
  };

  const handleDeleteQuestion = (id) => {
    if (!confirm("Delete this question?")) return;
    run(() => deleteQuestion(id));
  };

  const allSubtopics = topics.flatMap((t) =>
    (t.subtopics || []).map((s) => ({ ...s, topicTitle: t.title })),
  );

  return (
    <div className="view page-enter">
      <GoBack className="mb-6" />
      <div className="view-header">
        <div>
          <p className="eyebrow">Administration</p>
          <h1 className="view-title">Admin Console</h1>
          <p className="view-sub">
            Manage topics, subtopics, and questions. Requires admin role.
          </p>
        </div>
      </div>

      {error && (
        <div className="mt-4 rounded-2xl bg-ash p-4 text-13 text-red-600">
          {error}
        </div>
      )}

      <div className="mt-6 flex gap-2">
        {TABS.map((t) => (
          <button
            key={t}
            type="button"
            onClick={() => setTab(t)}
            className={`rounded-lg px-4 py-2 text-13 font-polysans ${
              tab === t
                ? "bg-graphite text-inverse"
                : "bg-fog text-graphite hover:bg-ash"
            }`}
          >
            {t}
          </button>
        ))}
      </div>

      {tab === "Topics" && (
        <div className="mt-6 space-y-6">
          <form
            onSubmit={handleCreateTopic}
            className="rounded-2xl border border-mist bg-canvas p-6"
          >
            <h2 className="font-polysans text-subheading text-graphite">
              Create Topic
            </h2>
            <input
              className="mt-3 h-10 w-full rounded-lg border border-mist bg-fog px-3 text-15 text-graphite"
              placeholder="Title (min 10 chars)"
              value={topicTitle}
              onChange={(e) => setTopicTitle(e.target.value)}
              required
            />
            <textarea
              className="mt-3 w-full rounded-lg border border-mist bg-fog px-3 py-2 text-15 text-graphite"
              placeholder="Description (min 10 chars)"
              rows={3}
              value={topicDesc}
              onChange={(e) => setTopicDesc(e.target.value)}
              required
            />
            <Button type="submit" variant="primary" size="sm" className="mt-3" disabled={busy}>
              Create
            </Button>
          </form>

          <div className="overflow-hidden rounded-2xl border border-mist bg-canvas">
            {topics.length === 0 && (
              <p className="px-5 py-6 text-13 text-slate">No topics yet.</p>
            )}
            {topics.map((t) => (
              <div
                key={t.id}
                className="flex items-center justify-between border-b border-mist px-5 py-3 last:border-b-0"
              >
                <div>
                  <p className="font-polysans text-15 text-graphite">{t.title}</p>
                  <p className="text-13 text-steel">{t.description}</p>
                </div>
                <button
                  type="button"
                  onClick={() => handleDeleteTopic(t.id)}
                  className="text-13 text-red-600 hover:underline"
                  disabled={busy}
                >
                  Delete
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === "Subtopics" && (
        <div className="mt-6 space-y-6">
          <form
            onSubmit={handleCreateSubtopic}
            className="rounded-2xl border border-mist bg-canvas p-6"
          >
            <h2 className="font-polysans text-subheading text-graphite">
              Create Subtopic
            </h2>
            <select
              className="mt-3 h-10 w-full rounded-lg border border-mist bg-fog px-3 text-15 text-graphite"
              value={subTopicId || selectedTopic}
              onChange={(e) => setSubTopicId(e.target.value)}
            >
              {topics.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.title}
                </option>
              ))}
            </select>
            <input
              className="mt-3 h-10 w-full rounded-lg border border-mist bg-fog px-3 text-15 text-graphite"
              placeholder="Title (min 10 chars)"
              value={subTitle}
              onChange={(e) => setSubTitle(e.target.value)}
              required
            />
            <textarea
              className="mt-3 w-full rounded-lg border border-mist bg-fog px-3 py-2 text-15 text-graphite"
              placeholder="Description (min 10 chars)"
              rows={3}
              value={subDesc}
              onChange={(e) => setSubDesc(e.target.value)}
              required
            />
            <Button type="submit" variant="primary" size="sm" className="mt-3" disabled={busy}>
              Create
            </Button>
          </form>

          <div>
            <label className="text-13 text-slate">Filter by topic</label>
            <select
              className="ml-2 h-8 rounded-lg border border-mist bg-canvas px-3 text-13 text-graphite"
              value={selectedTopic}
              onChange={(e) => setSelectedTopic(e.target.value)}
            >
              {topics.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.title}
                </option>
              ))}
            </select>
          </div>

          <div className="overflow-hidden rounded-2xl border border-mist bg-canvas">
            {subtopics.length === 0 && (
              <p className="px-5 py-6 text-13 text-slate">No subtopics for this topic yet.</p>
            )}
            {subtopics.map((s) => (
              <div
                key={s.id}
                className="flex items-center justify-between border-b border-mist px-5 py-3 last:border-b-0"
              >
                <div>
                  <p className="font-polysans text-15 text-graphite">{s.title}</p>
                  <p className="text-13 text-steel">{s.description}</p>
                </div>
                <button
                  type="button"
                  onClick={() => handleDeleteSubtopic(s.id)}
                  className="text-13 text-red-600 hover:underline"
                  disabled={busy}
                >
                  Delete
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === "Questions" && (
        <div className="mt-6 space-y-6">
          <form
            onSubmit={handleCreateQuestion}
            className="rounded-2xl border border-mist bg-canvas p-6"
          >
            <h2 className="font-polysans text-subheading text-graphite">
              Create Question
            </h2>
            <select
              className="mt-3 h-10 w-full rounded-lg border border-mist bg-fog px-3 text-15 text-graphite"
              value={qSubtopicId}
              onChange={(e) => setQSubtopicId(e.target.value)}
              required
            >
              <option value="">Select subtopic</option>
              {allSubtopics.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.topicTitle} / {s.title}
                </option>
              ))}
            </select>
            <input
              className="mt-3 h-10 w-full rounded-lg border border-mist bg-fog px-3 text-15 text-graphite"
              placeholder="Question title"
              value={qTitle}
              onChange={(e) => setQTitle(e.target.value)}
              required
            />
            <div className="mt-3 flex gap-3">
              <select
                className="h-10 rounded-lg border border-mist bg-fog px-3 text-15 text-graphite"
                value={qDifficulty}
                onChange={(e) => setQDifficulty(e.target.value)}
              >
                <option value="EASY">EASY</option>
                <option value="MEDIUM">MEDIUM</option>
                <option value="HARD">HARD</option>
              </select>
              <select
                className="h-10 rounded-lg border border-mist bg-fog px-3 text-15 text-graphite"
                value={qType}
                onChange={(e) => setQType(e.target.value)}
              >
                <option value="MCQ">MCQ</option>
                <option value="NUMERIC">NUMERIC</option>
              </select>
            </div>
            <textarea
              className="mt-3 w-full rounded-lg border border-mist bg-fog px-3 py-2 text-15 text-graphite"
              placeholder="Solution"
              rows={3}
              value={qSolution}
              onChange={(e) => setQSolution(e.target.value)}
              required
            />
            <div className="mt-3 space-y-2">
              {qOptions.map((opt, idx) => (
                <div key={idx} className="flex gap-2">
                  <input
                    className="h-10 flex-1 rounded-lg border border-mist bg-fog px-3 text-15 text-graphite"
                    placeholder={`Option ${idx + 1}`}
                    value={opt.text}
                    onChange={(e) => {
                      const next = [...qOptions];
                      next[idx] = { ...next[idx], text: e.target.value };
                      setQOptions(next);
                    }}
                    required
                  />
                  <label className="flex items-center gap-1 text-13 text-graphite">
                    <input
                      type="checkbox"
                      checked={opt.isCorrect}
                      onChange={(e) => {
                        const next = [...qOptions];
                        next[idx] = { ...next[idx], isCorrect: e.target.checked };
                        setQOptions(next);
                      }}
                    />
                    Correct
                  </label>
                </div>
              ))}
              <button
                type="button"
                onClick={() =>
                  setQOptions([...qOptions, { text: "", isCorrect: false }])
                }
                className="text-13 text-ember hover:underline"
              >
                + Add option
              </button>
            </div>
            <Button type="submit" variant="primary" size="sm" className="mt-3" disabled={busy}>
              Create Question
            </Button>
          </form>

          <p className="text-13 text-slate">
            Questions are managed per subtopic. Delete by ID:
          </p>
          <div className="flex gap-2">
            <input
              id="del-q"
              className="h-10 flex-1 rounded-lg border border-mist bg-fog px-3 text-15 text-graphite"
              placeholder="Question UUID"
            />
            <Button
              variant="secondary"
              size="sm"
              disabled={busy}
              onClick={() => {
                const id = document.getElementById("del-q").value.trim();
                if (!id) return;
                if (!window.confirm("Delete this question and its options?")) return;
                run(() => deleteQuestion(id));
              }}
            >
              Delete
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}