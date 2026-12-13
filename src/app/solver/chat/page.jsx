"use client";

import { Suspense, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  ArrowLeft,
  Send,
  Paperclip,
  CheckCircle2,
  MessageSquare,
  UserRound,
  ShieldCheck,
} from "lucide-react";

function ChatPageContent() {
  const searchParams = useSearchParams();
  const problemId = searchParams.get("problemId");

  const [messages, setMessages] = useState([]);
  const [message, setMessage] = useState("");
  const [role, setRole] = useState("");
  const [problemInfo, setProblemInfo] = useState(null);
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");

  const [finalSolution, setFinalSolution] = useState("");
  const [submittingSolution, setSubmittingSolution] = useState(false);
  const [confirmingSolution, setConfirmingSolution] = useState(false);
  const [actionMessage, setActionMessage] = useState("");

  const loadMessages = useCallback(
    async (showLoading = false) => {
      if (!problemId) {
        setError("Problem ID is missing.");
        setLoading(false);
        return;
      }

      if (showLoading) setLoading(true);

      try {
        const response = await fetch(
          `/api/chat/${encodeURIComponent(problemId)}/messages`,
          { cache: "no-store" }
        );

        const result = await response.json();

        if (!response.ok || !result.success) {
          throw new Error(result.message || "Could not load messages.");
        }

        setRole(result.role);
        setProblemInfo(result.problem);

        setMessages(
          (result.messages || []).map((item) => ({
            id: item._id,
            sender: item.senderRole,
            senderId: item.senderId,
            name: item.senderName || "User",
            text: item.text,
            time: item.createdAt
              ? new Date(item.createdAt).toLocaleTimeString([], {
                  hour: "2-digit",
                  minute: "2-digit",
                })
              : "",
          }))
        );

        setError("");
      } catch (err) {
        setError(err.message || "Could not connect to chat.");
      } finally {
        if (showLoading) setLoading(false);
      }
    },
    [problemId]
  );

  useEffect(() => {
    loadMessages(true);

    const intervalId = setInterval(() => {
      loadMessages(false);
    }, 2000);

    return () => clearInterval(intervalId);
  }, [loadMessages]);

  async function handleSend(e) {
    e.preventDefault();

    const text = message.trim();

    if (!text || sending || !problemId) return;

    setSending(true);
    setError("");

    try {
      const response = await fetch(
        `/api/chat/${encodeURIComponent(problemId)}/messages`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ text }),
        }
      );

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(result.message || "Message send failed.");
      }

      setMessage("");
      await loadMessages(false);
    } catch (err) {
      setError(err.message || "Message could not be sent.");
    } finally {
      setSending(false);
    }
  }

  async function handleSubmitSolution(e) {
    e.preventDefault();

    const solution = finalSolution.trim();

    if (!solution || submittingSolution || !problemId) return;

    setSubmittingSolution(true);
    setError("");
    setActionMessage("");

    try {
      const response = await fetch(
        `/api/chat/${encodeURIComponent(problemId)}/solution`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ solution }),
        }
      );

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(result.message || "Could not submit solution.");
      }

      setFinalSolution("");
      setActionMessage("Final solution submitted successfully.");
      await loadMessages(false);
    } catch (err) {
      setError(err.message || "Solution submission failed.");
    } finally {
      setSubmittingSolution(false);
    }
  }

  async function handleConfirmSolution() {
    if (!problemId || confirmingSolution) return;

    const confirmed = window.confirm(
      "Are you sure this solution solves your problem?"
    );

    if (!confirmed) return;

    setConfirmingSolution(true);
    setError("");
    setActionMessage("");

    try {
      const response = await fetch(
        `/api/chat/${encodeURIComponent(problemId)}/confirm`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
        }
      );

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(result.message || "Could not confirm solution.");
      }

      setActionMessage("Solution confirmed. Problem completed.");
      await loadMessages(false);
    } catch (err) {
      setError(err.message || "Could not confirm solution.");
    } finally {
      setConfirmingSolution(false);
    }
  }

  const isSolved = problemInfo?.status === "Completed";
  const solutionSubmitted = problemInfo?.status === "Solution Submitted";
  const hasFinalSolution = Boolean(problemInfo?.finalSolution);

  const currentId =
    role === "solver"
      ? problemInfo?.solverId
      : problemInfo?.seekerId;

  const otherPersonName =
    role === "solver"
      ? problemInfo?.seekerName
      : problemInfo?.solverName;

  const dashboardLink =
    role === "solver" ? "/solver/dashboard" : "/seeker/dashboard";

  const problemTitle = problemInfo?.title || "Problem Conversation";
  const problemDescription = problemInfo?.description || "";

  return (
    <div className="min-h-screen bg-slate-50 text-slate-800">
      <header className="sticky top-0 z-20 border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-4 sm:px-6">
          <Link
            href={dashboardLink}
            className="flex items-center gap-2 text-sm font-medium text-slate-600 transition hover:text-blue-600"
          >
            <ArrowLeft size={18} />
            Dashboard
          </Link>

          <span className="rounded-lg bg-blue-50 px-3 py-2 text-sm font-semibold capitalize text-blue-700">
            {role || "Loading..."}
          </span>
        </div>
      </header>

      <main className="mx-auto grid max-w-7xl gap-6 px-4 py-6 sm:px-6 lg:grid-cols-[1fr_300px]">
        <section className="flex min-h-[75vh] flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
            <div className="flex min-w-0 items-center gap-3">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-blue-100 text-blue-700">
                <UserRound size={23} />
              </div>

              <div className="min-w-0">
                <h1 className="truncate font-bold text-slate-900">
                  {otherPersonName || "Loading user..."}
                </h1>
                <p className="text-xs text-slate-500">
                  {role === "solver" ? "Problem Seeker" : "Human Solver"}
                </p>
              </div>
            </div>

            <span
              className={`shrink-0 rounded-full px-3 py-1 text-xs font-semibold ${
                isSolved
                  ? "bg-green-100 text-green-700"
                  : solutionSubmitted
                  ? "bg-blue-100 text-blue-700"
                  : "bg-amber-100 text-amber-700"
              }`}
            >
              {problemInfo?.status || "Loading..."}
            </span>
          </div>

          <div className="border-b border-slate-100 bg-slate-50 px-5 py-4">
            <p className="mb-1 text-xs font-semibold uppercase tracking-wide text-slate-500">
              Problem
            </p>
            <h2 className="font-semibold text-slate-800">{problemTitle}</h2>

            {problemDescription && (
              <p className="mt-2 whitespace-pre-wrap text-sm text-slate-600">
                {problemDescription}
              </p>
            )}
          </div>

          <div className="flex-1 space-y-5 overflow-y-auto p-4 sm:p-6">
            {loading ? (
              <p className="py-10 text-center text-sm text-slate-500">
                Loading messages...
              </p>
            ) : error && messages.length === 0 ? (
              <p className="py-10 text-center text-sm text-red-600">
                {error}
              </p>
            ) : messages.length === 0 ? (
              <div className="py-10 text-center">
                <MessageSquare
                  className="mx-auto mb-3 text-slate-300"
                  size={34}
                />
                <p className="font-medium text-slate-700">
                  No messages yet
                </p>
                <p className="mt-1 text-sm text-slate-500">
                  Send a message to start the conversation.
                </p>
              </div>
            ) : (
              messages.map((item) => {
                const isMine =
                  String(item.senderId) === String(currentId);

                return (
                  <div
                    key={item.id}
                    className={`flex ${
                      isMine ? "justify-end" : "justify-start"
                    }`}
                  >
                    <div className="max-w-[85%] sm:max-w-[75%]">
                      <div
                        className={`mb-1 flex items-center gap-2 text-xs text-slate-500 ${
                          isMine ? "justify-end" : "justify-start"
                        }`}
                      >
                        <span>{isMine ? "You" : item.name}</span>
                        <span>{item.time}</span>
                      </div>

                      <div
                        className={`whitespace-pre-wrap break-words rounded-2xl px-4 py-3 text-sm leading-6 ${
                          isMine
                            ? "rounded-br-md bg-blue-600 text-white"
                            : "rounded-bl-md bg-slate-100 text-slate-800"
                        }`}
                      >
                        {item.text}
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>

          <form
            onSubmit={handleSend}
            className="border-t border-slate-200 bg-white p-4"
          >
            {error && messages.length > 0 && (
              <p className="mb-3 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-600">
                {error}
              </p>
            )}

            {actionMessage && (
              <p className="mb-3 rounded-lg bg-green-50 px-3 py-2 text-sm text-green-700">
                {actionMessage}
              </p>
            )}

            {isSolved && (
              <p className="mb-3 text-center text-sm text-slate-500">
                This problem has been completed.
              </p>
            )}

            <div className="flex items-end gap-2">
              <button
                type="button"
                disabled
                title="File attachment will be available later"
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-slate-200 text-slate-400"
              >
                <Paperclip size={19} />
              </button>

              <textarea
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !e.shiftKey) {
                    e.preventDefault();
                    handleSend(e);
                  }
                }}
                placeholder={
                  isSolved
                    ? "Problem completed."
                    : "Write your message..."
                }
                rows={1}
                disabled={isSolved || sending || loading || !role}
                className="max-h-32 min-h-11 flex-1 resize-y rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none transition focus:border-blue-500 disabled:bg-slate-100"
              />

              <button
                type="submit"
                disabled={
                  !message.trim() ||
                  isSolved ||
                  sending ||
                  loading ||
                  !role
                }
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-blue-600 text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:bg-slate-300"
                aria-label="Send message"
              >
                <Send size={18} />
              </button>
            </div>

            <p className="mt-2 text-xs text-slate-400">
              Press Enter to send. Use Shift + Enter for a new line.
            </p>
          </form>
        </section>

        <aside className="space-y-5">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="mb-4 flex items-center gap-2">
              <MessageSquare size={19} className="text-blue-600" />
              <h2 className="font-bold text-slate-900">
                Conversation Details
              </h2>
            </div>

            <div className="space-y-4">
              <div>
                <p className="text-xs text-slate-500">Problem ID</p>
                <p className="mt-1 break-all text-sm font-medium">
                  {problemId || "Not available"}
                </p>
              </div>

              <div>
                <p className="text-xs text-slate-500">Problem Title</p>
                <p className="mt-1 text-sm font-semibold">{problemTitle}</p>
              </div>

              <div>
                <p className="text-xs text-slate-500">Seeker</p>
                <p className="mt-1 text-sm font-medium">
                  {problemInfo?.seekerName || "Loading..."}
                </p>
              </div>

              <div>
                <p className="text-xs text-slate-500">Human Solver</p>
                <p className="mt-1 text-sm font-medium">
                  {problemInfo?.solverName || "Loading..."}
                </p>
              </div>

              <div>
                <p className="text-xs text-slate-500">Messages</p>
                <p className="mt-1 text-sm font-semibold">
                  {messages.length}
                </p>
              </div>
            </div>
          </div>

          {/* Final Solution */}
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="mb-4 flex items-center gap-2">
              <CheckCircle2 size={19} className="text-blue-600" />
              <h2 className="font-bold text-slate-900">Final Solution</h2>
            </div>

            {hasFinalSolution ? (
              <>
                <div className="rounded-xl bg-slate-50 p-4">
                  <p className="whitespace-pre-wrap text-sm leading-6 text-slate-700">
                    {problemInfo.finalSolution}
                  </p>
                </div>

                <p className="mt-3 text-xs text-slate-500">
                  {isSolved
                    ? "The seeker has confirmed this solution."
                    : "Waiting for the seeker to confirm the solution."}
                </p>

                {role === "seeker" && solutionSubmitted && (
                  <button
                    type="button"
                    onClick={handleConfirmSolution}
                    disabled={confirmingSolution}
                    className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl bg-green-600 px-4 py-3 text-sm font-semibold text-white transition hover:bg-green-700 disabled:cursor-not-allowed disabled:bg-slate-300"
                  >
                    <CheckCircle2 size={17} />
                    {confirmingSolution
                      ? "Confirming..."
                      : "Confirm Solution"}
                  </button>
                )}
              </>
            ) : role === "solver" ? (
              <form onSubmit={handleSubmitSolution}>
                <p className="mb-3 text-sm leading-6 text-slate-500">
                  When you solve the problem, submit your final solution here.
                </p>

                <textarea
                  value={finalSolution}
                  onChange={(e) => setFinalSolution(e.target.value)}
                  rows={5}
                  placeholder="Write the final solution..."
                  disabled={submittingSolution || isSolved}
                  className="w-full resize-y rounded-xl border border-slate-200 px-3 py-3 text-sm outline-none transition focus:border-blue-500 disabled:bg-slate-100"
                />

                <button
                  type="submit"
                  disabled={!finalSolution.trim() || submittingSolution}
                  className="mt-3 flex w-full items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-3 text-sm font-semibold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:bg-slate-300"
                >
                  <CheckCircle2 size={17} />
                  {submittingSolution
                    ? "Submitting..."
                    : "Submit Final Solution"}
                </button>
              </form>
            ) : (
              <p className="text-sm leading-6 text-slate-500">
                The solver has not submitted a final solution yet.
              </p>
            )}
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="mb-3 flex items-center gap-2">
              <ShieldCheck size={19} className="text-blue-600" />
              <h2 className="font-bold text-slate-900">Problem Status</h2>
            </div>

            <p className="mb-4 text-sm leading-6 text-slate-500">
              {isSolved
                ? "This problem has been completed."
                : solutionSubmitted
                ? "The final solution has been submitted. Waiting for seeker confirmation."
                : "The conversation is active. The solver can submit a final solution when the problem is solved."}
            </p>

            <div
              className={`flex w-full items-center justify-center gap-2 rounded-xl px-4 py-3 text-sm font-semibold ${
                isSolved
                  ? "bg-green-100 text-green-700"
                  : solutionSubmitted
                  ? "bg-blue-100 text-blue-700"
                  : "bg-amber-100 text-amber-700"
              }`}
            >
              <CheckCircle2 size={17} />
              {isSolved
                ? "Completed"
                : solutionSubmitted
                ? "Awaiting Confirmation"
                : "In Progress"}
            </div>
          </div>

          <div className="rounded-xl border border-blue-100 bg-blue-50 p-4">
            <p className="text-sm font-semibold text-blue-900">
              MongoDB Connected
            </p>
            <p className="mt-1 text-xs leading-5 text-blue-800">
              Messages and final solutions are saved in MongoDB.
            </p>
          </div>
        </aside>
      </main>
    </div>
  );
}

export default function ChatPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-slate-50 text-sm text-slate-500">
          Loading chat...
        </div>
      }
    >
      <ChatPageContent />
    </Suspense>
  );
}
