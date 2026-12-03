
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import {
  ArrowLeft,
  CircleHelp,
  Clock3,
  CheckCircle2,
  Sparkles,
  MessageCircle,
  CalendarDays,
  Tag,
  AlertCircle,
} from "lucide-react";

export default function ProblemDetailsPage() {
  const params = useParams();
  const router = useRouter();

  const [problem, setProblem] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    async function fetchProblem() {
      try {
        setLoading(true);
        setError("");

        const response = await fetch(
          `/api/seeker/problems/${params.id}`,
          {
            method: "GET",
            cache: "no-store",
          }
        );

        const data = await response.json();

        if (!response.ok) {
          throw new Error(
            data.message || "Failed to load problem."
          );
        }

        setProblem(data.problem);
      } catch (error) {
        console.error("Problem details error:", error);
        setError(error.message || "Something went wrong.");
      } finally {
        setLoading(false);
      }
    }

    if (params.id) {
      fetchProblem();
    }
  }, [params.id]);

  const getSolutionPath = (path) => {
    if (path === "human") return "Human Solver";
    if (path === "ai") return "AI Assistant";
    if (path === "database") return "Solution Database";

    return "Not selected";
  };

  const getStatusStyle = (status) => {
    if (["Solved", "Completed"].includes(status)) {
      return "bg-emerald-50 text-emerald-600";
    }

    if (status === "Cancelled") {
      return "bg-red-50 text-red-600";
    }

    return "bg-amber-50 text-amber-600";
  };

  const getStatusIcon = (status) => {
    if (["Solved", "Completed"].includes(status)) {
      return <CheckCircle2 size={16} />;
    }

    return <Clock3 size={16} />;
  };

  const formatDate = (date) => {
    if (!date) return "Not available";

    return new Date(date).toLocaleString("en-GB", {
      day: "2-digit",
      month: "long",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  if (loading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#f5f7fb]">
        <div className="text-center">
          <div className="mx-auto h-9 w-9 animate-spin rounded-full border-4 border-indigo-100 border-t-indigo-600" />
          <p className="mt-4 text-sm text-slate-500">
            Loading problem details...
          </p>
        </div>
      </main>
    );
  }

  if (error || !problem) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#f5f7fb] px-5">
        <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm">
          <AlertCircle
            size={36}
            className="mx-auto text-red-500"
          />

          <h1 className="mt-4 text-xl font-bold text-slate-800">
            Problem Not Found
          </h1>

          <p className="mt-2 text-sm text-slate-500">
            {error || "This problem could not be found."}
          </p>

          <Link
            href="/seeker/dashboard"
            className="mt-6 inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-3 text-sm font-bold text-white transition hover:bg-indigo-700"
          >
            <ArrowLeft size={16} />
            Back to Dashboard
          </Link>
        </div>
      </main>
    );
  }

  const isSolved = ["Solved", "Completed"].includes(problem.status);

  return (
    <main className="min-h-screen bg-[#f5f7fb] px-5 py-8 md:px-8">
      <div className="mx-auto max-w-5xl">

        {/* Back Button */}
        <Link
          href="/seeker/dashboard"
          className="inline-flex items-center gap-2 text-sm font-semibold text-slate-500 transition hover:text-indigo-600"
        >
          <ArrowLeft size={17} />
          Back to Dashboard
        </Link>

        {/* Page Heading */}
        <div className="mt-7">
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-indigo-500">
            Seeker Workspace
          </p>

          <h1 className="mt-2 text-3xl font-bold tracking-tight text-slate-900">
            Problem Details
          </h1>

          <p className="mt-2 text-sm text-slate-500">
            View your submitted problem and track its progress.
          </p>
        </div>

        {/* Main Details Card */}
        <section className="mt-7 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">

          {/* Card Header */}
          <div className="border-b border-slate-100 p-6 md:p-8">
            <div className="flex flex-col gap-5 sm:flex-row sm:items-start sm:justify-between">
              <div className="flex items-start gap-4">
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
                  <CircleHelp size={23} />
                </div>

                <div>
                  <h2 className="text-xl font-bold text-slate-800 md:text-2xl">
                    {problem.title}
                  </h2>

                  <div className="mt-3 flex flex-wrap items-center gap-2">
                    <span className="rounded-md bg-indigo-50 px-3 py-1.5 text-xs font-bold text-indigo-600">
                      {problem.category}
                    </span>

                    <span className="rounded-md bg-slate-100 px-3 py-1.5 text-xs font-semibold text-slate-500">
                      {getSolutionPath(problem.solutionPath)}
                    </span>
                  </div>
                </div>
              </div>

              <span
                className={`inline-flex w-fit items-center gap-2 rounded-full px-3 py-2 text-xs font-bold ${getStatusStyle(
                  problem.status
                )}`}
              >
                {getStatusIcon(problem.status)}
                {problem.status}
              </span>
            </div>
          </div>

          {/* Description */}
          <div className="p-6 md:p-8">
            <div className="flex items-center gap-2">
              <CircleHelp size={18} className="text-indigo-600" />

              <h3 className="text-base font-bold text-slate-800">
                Problem Description
              </h3>
            </div>

            <div className="mt-4 rounded-xl bg-slate-50 p-5">
              <p className="whitespace-pre-wrap text-sm leading-7 text-slate-600">
                {problem.description}
              </p>
            </div>

            {/* Information */}
            <div className="mt-8">
              <h3 className="text-base font-bold text-slate-800">
                Problem Information
              </h3>

              <div className="mt-4 grid gap-4 sm:grid-cols-2">

                <div className="rounded-xl border border-slate-100 p-4">
                  <div className="flex items-center gap-2 text-slate-400">
                    <Tag size={16} />
                    <span className="text-xs font-semibold">
                      Category
                    </span>
                  </div>

                  <p className="mt-2 text-sm font-bold text-slate-700">
                    {problem.category}
                  </p>
                </div>

                <div className="rounded-xl border border-slate-100 p-4">
                  <div className="flex items-center gap-2 text-slate-400">
                    <Sparkles size={16} />
                    <span className="text-xs font-semibold">
                      Solution Path
                    </span>
                  </div>

                  <p className="mt-2 text-sm font-bold text-slate-700">
                    {getSolutionPath(problem.solutionPath)}
                  </p>
                </div>

                <div className="rounded-xl border border-slate-100 p-4">
                  <div className="flex items-center gap-2 text-slate-400">
                    <CalendarDays size={16} />
                    <span className="text-xs font-semibold">
                      Submitted At
                    </span>
                  </div>

                  <p className="mt-2 text-sm font-bold text-slate-700">
                    {formatDate(problem.createdAt)}
                  </p>
                </div>

                <div className="rounded-xl border border-slate-100 p-4">
                  <div className="flex items-center gap-2 text-slate-400">
                    <Clock3 size={16} />
                    <span className="text-xs font-semibold">
                      Last Updated
                    </span>
                  </div>

                  <p className="mt-2 text-sm font-bold text-slate-700">
                    {formatDate(problem.updatedAt)}
                  </p>
                </div>

              </div>
            </div>

            {/* Solution Progress */}
            <div className="mt-8">
              <h3 className="text-base font-bold text-slate-800">
                Solution Progress
              </h3>

              <div className="mt-4 rounded-xl border border-slate-100 p-5">
                <div className="flex items-start gap-3">
                  <div
                    className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
                      isSolved
                        ? "bg-emerald-50 text-emerald-600"
                        : "bg-amber-50 text-amber-600"
                    }`}
                  >
                    {isSolved ? (
                      <CheckCircle2 size={20} />
                    ) : (
                      <Clock3 size={20} />
                    )}
                  </div>

                  <div>
                    <p className="text-sm font-bold text-slate-800">
                      {isSolved
                        ? "Problem Completed"
                        : "Waiting for Solution"}
                    </p>

                    <p className="mt-1 text-xs leading-6 text-slate-500">
                      {isSolved
                        ? "Your problem has been marked as completed."
                        : "Your problem has been submitted successfully. The solution process is not completed yet."}
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* Chat Action */}
            {!isSolved && problem.solutionPath === "human" && (
              <div className="mt-7 flex flex-col gap-4 rounded-xl bg-indigo-50 p-5 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <h3 className="text-sm font-bold text-indigo-900">
                    Need to discuss your problem?
                  </h3>

                  <p className="mt-1 text-xs text-indigo-700">
                    Continue your conversation with the solver.
                  </p>
                </div>

                <Link
                  href={`/seeker/chat?problemId=${problem._id}`}
                  className="inline-flex w-fit items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2.5 text-xs font-bold text-white transition hover:bg-indigo-700"
                >
                  <MessageCircle size={15} />
                  Open Chat
                </Link>
              </div>
            )}

          </div>
        </section>

        {/* Bottom Action */}
        <div className="mt-6 flex justify-end">
          <button
            onClick={() => router.push("/seeker/dashboard")}
            className="rounded-xl border border-slate-200 bg-white px-5 py-3 text-sm font-bold text-slate-600 transition hover:bg-slate-50"
          >
            Back to Dashboard
          </button>
        </div>

      </div>
    </main>
  );
}
