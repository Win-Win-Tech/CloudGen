"use client";

import { useState } from "react";
import {
  VISITOR_FLOW_VIEWS,
  type VisitorFlowNode,
  type VisitorFlowView,
} from "@/lib/visitorFlow";

function nodeClass(node: VisitorFlowNode) {
  if (node.kind === "decision") {
    return "border-[var(--orange)] bg-[#fff7f0] text-[var(--ink)]";
  }
  if (node.kind === "yes") {
    return "border-[var(--teal)] bg-[#eef8f8] text-[var(--teal-deep)]";
  }
  if (node.kind === "no") {
    return "border-[var(--orange)] bg-[#fff4ec] text-[var(--orange-deep)]";
  }
  if (node.kind === "start" || node.kind === "end") {
    return "border-[var(--navy)] bg-[var(--navy)] text-white";
  }
  return "border-[var(--line)] bg-white text-[var(--navy)]";
}

function FlowArrow() {
  return (
    <div className="flex justify-center py-1" aria-hidden="true">
      <span className="block h-4 w-px bg-[var(--teal)]" />
    </div>
  );
}

function FlowBoard({ view }: { view: VisitorFlowView }) {
  return (
    <div>
      <p className="text-xs font-bold uppercase tracking-[0.14em] text-[var(--teal-deep)]">
        {view.kicker}
      </p>
      <h3 className="display mt-1 text-2xl font-extrabold text-[var(--ink)]">
        {view.title}
      </h3>
      <p className="mt-2 max-w-3xl text-sm leading-relaxed text-[var(--steel)]">
        {view.subtitle}
      </p>

      <div className="mt-6 grid gap-4 lg:grid-cols-4">
        {view.lanes.map((lane, laneIndex) => (
          <section
            key={lane.title}
            className="rounded-xl border border-[var(--line)] bg-[#f7fafc] p-3"
          >
            <header className="rounded-lg bg-[var(--navy)] px-3 py-2">
              <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-white">
                {String(laneIndex + 1).padStart(2, "0")} · {lane.title}
              </p>
            </header>
            <ol className="mt-3">
              {lane.nodes.map((node, index) => (
                <li key={`${lane.title}-${node.text}`}>
                  {index > 0 ? <FlowArrow /> : null}
                  <div
                    className={`rounded-lg border px-3 py-2.5 text-sm font-semibold leading-snug ${nodeClass(node)}`}
                  >
                    {node.kind === "decision" ? (
                      <span className="mb-1 block text-[10px] font-bold uppercase tracking-[0.12em] text-[var(--orange-deep)]">
                        Decision
                      </span>
                    ) : null}
                    {node.kind === "start" || node.kind === "end" ? (
                      <span className="mb-1 block text-[10px] font-bold uppercase tracking-[0.12em] text-white/70">
                        {node.kind === "start" ? "Start" : "End"}
                      </span>
                    ) : null}
                    {node.text}
                  </div>
                </li>
              ))}
            </ol>
          </section>
        ))}
      </div>

      <p className="mt-5 rounded-lg border border-[var(--line)] bg-white px-4 py-3 text-sm leading-relaxed text-[var(--steel)]">
        {view.note}
      </p>
    </div>
  );
}

export function VisitorFlowchart({
  heading = "Visitor management flow chart",
}: {
  heading?: string;
}) {
  const [activeId, setActiveId] = useState<VisitorFlowView["id"]>("visit");
  const active =
    VISITOR_FLOW_VIEWS.find((item) => item.id === activeId) ??
    VISITOR_FLOW_VIEWS[0]!;

  return (
    <section
      id="visitor-flow"
      className="border-y border-[var(--line)] bg-white py-10 sm:py-12"
      aria-labelledby="visitor-flow-heading"
    >
      <div className="shell">
        <p className="eyebrow">How the system works</p>
        <h2
          id="visitor-flow-heading"
          className="display mt-2 text-3xl font-extrabold sm:text-4xl"
        >
          {heading}
        </h2>
        <p className="mt-3 max-w-3xl text-[var(--steel)] leading-relaxed">
          SmartPatrol QR Visitor Pass replaces the paper visitor book: register
          the visit, generate a QR pass, scan it for check-in, and scan the same
          pass again for check-out.
        </p>

        <div
          className="mt-6 flex flex-wrap gap-2"
          role="tablist"
          aria-label="Visitor management workflows"
        >
          {VISITOR_FLOW_VIEWS.map((view) => {
            const selected = view.id === active.id;
            return (
              <button
                key={view.id}
                type="button"
                role="tab"
                aria-selected={selected}
                id={`visitor-flow-tab-${view.id}`}
                aria-controls={`visitor-flow-panel-${view.id}`}
                className={`rounded-md px-4 py-2 text-sm font-bold transition ${
                  selected
                    ? "bg-[var(--ink)] text-white"
                    : "border border-[var(--line)] bg-white text-[var(--navy)] hover:border-[var(--teal)]"
                }`}
                onClick={() => setActiveId(view.id)}
              >
                {view.label}
              </button>
            );
          })}
        </div>

        <div
          className="mt-6"
          role="tabpanel"
          id={`visitor-flow-panel-${active.id}`}
          aria-labelledby={`visitor-flow-tab-${active.id}`}
        >
          <FlowBoard view={active} />
        </div>
      </div>
    </section>
  );
}
