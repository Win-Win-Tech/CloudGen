"use client";

import { useState } from "react";
import {
  QR_PATROL_WORKFLOWS,
  type FlowNode,
  type FlowWorkflow,
} from "@/lib/qrPatrolFlow";

function nodeClass(node: FlowNode) {
  if (node.kind === "decision") {
    return "border-[var(--orange)] bg-[#fff7f0] text-[var(--ink)]";
  }
  if (node.kind === "yes") {
    return "border-[var(--teal)] bg-[#eef8f8] text-[var(--teal-deep)]";
  }
  if (node.kind === "no") {
    return "border-[var(--orange)] bg-[#fff4ec] text-[var(--orange-deep)]";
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

function WorkflowBoard({ workflow }: { workflow: FlowWorkflow }) {
  return (
    <div>
      <p className="text-xs font-bold uppercase tracking-[0.14em] text-[var(--teal-deep)]">
        {workflow.kicker}
      </p>
      <h3 className="display mt-1 text-2xl font-extrabold text-[var(--ink)]">
        {workflow.title}
      </h3>
      <p className="mt-2 max-w-3xl text-sm leading-relaxed text-[var(--steel)]">
        {workflow.subtitle}
      </p>

      <div className="mt-6 grid gap-4 lg:grid-cols-4">
        {workflow.lanes.map((lane, laneIndex) => (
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
                    {node.text}
                  </div>
                </li>
              ))}
            </ol>
          </section>
        ))}
      </div>

      <p className="mt-5 rounded-lg border border-[var(--line)] bg-white px-4 py-3 text-sm leading-relaxed text-[var(--steel)]">
        {workflow.note}
      </p>
    </div>
  );
}

export function QrPatrolFlowchart({
  heading = "QR checkpoint scan patrolling flow",
}: {
  heading?: string;
}) {
  const [activeId, setActiveId] =
    useState<FlowWorkflow["id"]>("scheduled");
  const active =
    QR_PATROL_WORKFLOWS.find((item) => item.id === activeId) ??
    QR_PATROL_WORKFLOWS[0]!;

  return (
    <section
      id="qr-patrol-flow"
      className="border-y border-[var(--line)] bg-white py-10 sm:py-12"
      aria-labelledby="qr-patrol-flow-heading"
    >
      <div className="shell">
        <p className="eyebrow">How the system works</p>
        <h2
          id="qr-patrol-flow-heading"
          className="display mt-2 text-3xl font-extrabold sm:text-4xl"
        >
          {heading}
        </h2>
        <p className="mt-3 max-w-3xl text-[var(--steel)] leading-relaxed">
          SmartPatrol QR Code Checkpoint Scan Patrolling runs in three connected
          workflows: scheduled scans with missed-window alerts, incident tickets
          with SLA clocks, and unscheduled / ad-hoc rounds.
        </p>

        <div
          className="mt-6 flex flex-wrap gap-2"
          role="tablist"
          aria-label="QR checkpoint patrol workflows"
        >
          {QR_PATROL_WORKFLOWS.map((workflow) => {
            const selected = workflow.id === active.id;
            return (
              <button
                key={workflow.id}
                type="button"
                role="tab"
                aria-selected={selected}
                id={`qr-flow-tab-${workflow.id}`}
                aria-controls={`qr-flow-panel-${workflow.id}`}
                className={`rounded-md px-4 py-2 text-sm font-bold transition ${
                  selected
                    ? "bg-[var(--ink)] text-white"
                    : "border border-[var(--line)] bg-white text-[var(--navy)] hover:border-[var(--teal)]"
                }`}
                onClick={() => setActiveId(workflow.id)}
              >
                {workflow.label}
              </button>
            );
          })}
        </div>

        <div
          className="mt-6"
          role="tabpanel"
          id={`qr-flow-panel-${active.id}`}
          aria-labelledby={`qr-flow-tab-${active.id}`}
        >
          <WorkflowBoard workflow={active} />
        </div>
      </div>
    </section>
  );
}
