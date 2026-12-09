"use client";

import React, { useState } from "react";
import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from "recharts";
import {
  AlertTriangle,
  CheckCircle2,
  Loader2,
  Lock,
  Plus,
  Sparkles,
  Trash2,
  Unlock,
  Wand2,
} from "lucide-react";
import { BudgetCategory, EventPlan } from "@/types/event";
import {
  formatCurrencyMinor,
  fromMinorUnits,
  toMinorUnits,
} from "@/lib/currency";
import {
  rebalanceBudgetCategories,
  recalculateBudgetPercentages,
} from "@/lib/validation";
import { Badge, Button, Card } from "@/components/ui/Primitives";

const COLORS = [
  "#8B5CF6",
  "#06B6D4",
  "#22C55E",
  "#F59E0B",
  "#EC4899",
  "#3B82F6",
  "#14B8A6",
  "#A855F7",
];

export function BudgetPanel({
  eventPlan,
  onUpdateBudget,
}: {
  eventPlan: EventPlan;
  onUpdateBudget: (nextCategories: BudgetCategory[]) => void;
}) {
  const { input, currentPlan } = eventPlan;
  const categories = currentPlan.budgetBreakdown;
  const allocatedMinor = categories.reduce((s, c) => s + c.allocatedMinor, 0);
  const remainingMinor = input.totalBudgetMinor - allocatedMinor;
  const overBudget = allocatedMinor > input.totalBudgetMinor;

  const [preserveReserve, setPreserveReserve] = useState(true);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);
  const [aiProposal, setAiProposal] = useState<{
    rationale: string;
    adjustments: Array<{
      categoryId: string;
      categoryName: string;
      suggestedAllocatedMinor: number;
      reason: string;
    }>;
  } | null>(null);

  const [newCategoryName, setNewCategoryName] = useState("");
  const [newCategoryAmount, setNewCategoryAmount] = useState("");

  const handleAmountChange = (id: string, majorVal: string) => {
    const num = Math.max(0, Number(majorVal) || 0);
    const updated = recalculateBudgetPercentages(
      categories.map((c) =>
        c.id === id ? { ...c, allocatedMinor: toMinorUnits(num) } : c
      ),
      input.totalBudgetMinor
    );
    onUpdateBudget(updated);
    setStatusMessage(null);
  };

  const handleToggleLock = (id: string) => {
    const updated = categories.map((c) =>
      c.id === id ? { ...c, locked: !c.locked } : c
    );
    onUpdateBudget(updated);
  };

  const handleSmartRebalance = () => {
    const res = rebalanceBudgetCategories(categories, input.totalBudgetMinor, {
      preserveEmergencyReserve: preserveReserve,
    });
    setStatusMessage(res.message);
    if (res.feasible) {
      onUpdateBudget(res.updated);
    }
  };

  const handleAddCategory = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCategoryName.trim()) return;
    const amt = Math.max(0, Number(newCategoryAmount) || 0);
    const next = recalculateBudgetPercentages(
      [
        ...categories,
        {
          id: `bud-${Date.now()}`,
          name: newCategoryName.trim(),
          allocatedMinor: toMinorUnits(amt),
          percentage: 0,
          estimatedActualMinor: toMinorUnits(amt),
          priority: "medium",
          explanation: "Organizer-added budget line item.",
          locked: false,
        },
      ],
      input.totalBudgetMinor
    );
    onUpdateBudget(next);
    setNewCategoryName("");
    setNewCategoryAmount("");
  };

  const handleDeleteCategory = (id: string) => {
    if (categories.length <= 1) return;
    const next = recalculateBudgetPercentages(
      categories.filter((c) => c.id !== id),
      input.totalBudgetMinor
    );
    onUpdateBudget(next);
  };

  const handleRequestAISuggestion = async () => {
    setAiLoading(true);
    setAiError(null);
    setAiProposal(null);
    try {
      const res = await fetch("/api/events/budget-suggest", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          eventPlan,
          goal: overBudget
            ? "Eliminate overrun while preserving essential expenses and Emergency Reserve"
            : "Optimize category weights for best attendee impact",
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setAiError(data.error || "Could not get AI budget suggestion.");
      } else {
        setAiProposal(data);
      }
    } catch {
      setAiError("Network error requesting AI budget suggestion.");
    } finally {
      setAiLoading(false);
    }
  };

  const handleApplyAIProposal = () => {
    if (!aiProposal) return;
    const map = new Map(
      aiProposal.adjustments.map((a) => [
        a.categoryName.toLowerCase(),
        a.suggestedAllocatedMinor,
      ])
    );
    const updated = recalculateBudgetPercentages(
      categories.map((c) => {
        if (c.locked) return c;
        const nextAmt = map.get(c.name.toLowerCase());
        return typeof nextAmt === "number"
          ? { ...c, allocatedMinor: nextAmt }
          : c;
      }),
      input.totalBudgetMinor
    );
    onUpdateBudget(updated);
    setAiProposal(null);
    setStatusMessage("Applied confirmed AI budget rebalancing.");
  };

  const chartData = categories.map((c) => ({
    name: c.name,
    value: fromMinorUnits(c.allocatedMinor),
  }));

  return (
    <div className="space-y-6">
      {/* Top summary bar */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card>
          <div className="text-xs text-slate-400">Total Event Budget</div>
          <div className="text-2xl font-bold text-white mt-1">
            {formatCurrencyMinor(input.totalBudgetMinor, input.currency)}
          </div>
          <div className="text-xs text-slate-400 mt-1">
            {formatCurrencyMinor(
              Math.round(input.totalBudgetMinor / Math.max(1, input.guestCount)),
              input.currency
            )}{" "}
            per guest
          </div>
        </Card>
        <Card>
          <div className="text-xs text-slate-400">Total Allocated</div>
          <div
            className={`text-2xl font-bold mt-1 ${
              overBudget ? "text-red-400" : "text-cyan-300"
            }`}
          >
            {formatCurrencyMinor(allocatedMinor, input.currency)}
          </div>
          <div className="text-xs text-slate-400 mt-1">
            Integer minor-unit accounting
          </div>
        </Card>
        <Card>
          <div className="text-xs text-slate-400">Remaining Funds</div>
          <div
            className={`text-2xl font-bold mt-1 ${
              remainingMinor < 0 ? "text-red-400" : "text-emerald-300"
            }`}
          >
            {formatCurrencyMinor(remainingMinor, input.currency)}
          </div>
          <div className="text-xs text-slate-400 mt-1">
            {overBudget
              ? "Exceeds total budget — rebalance recommended"
              : "Within budget ceiling"}
          </div>
        </Card>
      </div>

      {overBudget && (
        <Card className="border-red-500/40 bg-red-500/10 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 text-sm text-red-200">
            <AlertTriangle className="h-5 w-5 text-red-400 shrink-0" />
            <span>
              Budget overrun of{" "}
              <strong>
                {formatCurrencyMinor(Math.abs(remainingMinor), input.currency)}
              </strong>{" "}
              detected. Lock essential categories and click Smart Rebalance.
            </span>
          </div>
          <Button size="sm" variant="danger" onClick={handleSmartRebalance}>
            <Wand2 className="h-3.5 w-3.5" />
            Auto-Rebalance Unlocked
          </Button>
        </Card>
      )}

      {/* Rebalance Controls & Chart */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card className="lg:col-span-1 flex flex-col justify-between space-y-4">
          <div>
            <h3 className="text-sm font-semibold text-white">
              Smart Budget Rebalancer
            </h3>
            <p className="text-xs text-slate-400 mt-1">
              Estimates are AI planning benchmarks, not verified vendor quotes.
            </p>
          </div>

          <div className="h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={chartData}
                  dataKey="value"
                  nameKey="name"
                  innerRadius={50}
                  outerRadius={80}
                  paddingAngle={2}
                >
                  {chartData.map((_, idx) => (
                    <Cell key={idx} fill={COLORS[idx % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={{
                    backgroundColor: "#0F172A",
                    borderColor: "rgba(255,255,255,0.12)",
                    borderRadius: "12px",
                    fontSize: "12px",
                    color: "#F8FAFC",
                  }}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>

          <div className="space-y-3 pt-2 border-t border-white/[0.07]">
            <label className="flex items-center gap-2 text-xs text-slate-300 cursor-pointer">
              <input
                type="checkbox"
                checked={preserveReserve}
                onChange={(e) => setPreserveReserve(e.target.checked)}
                className="rounded border-slate-600 accent-purple-500"
              />
              Preserve Emergency Reserve during rebalance
            </label>

            <div className="flex flex-col gap-2">
              <Button
                size="sm"
                variant="cyan"
                onClick={handleSmartRebalance}
                className="w-full"
              >
                <Wand2 className="h-3.5 w-3.5" />
                Smart Rebalance Unlocked Categories
              </Button>
              <Button
                size="sm"
                variant="secondary"
                onClick={handleRequestAISuggestion}
                disabled={aiLoading}
                className="w-full"
              >
                {aiLoading ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Sparkles className="h-3.5 w-3.5 text-purple-400" />
                )}
                Suggest AI Optimization (Confirm First)
              </Button>
            </div>

            {statusMessage && (
              <p className="text-xs text-emerald-300 bg-emerald-500/10 border border-emerald-500/25 rounded-lg p-2.5">
                {statusMessage}
              </p>
            )}
            {aiError && (
              <p className="text-xs text-amber-300 bg-amber-500/10 border border-amber-500/25 rounded-lg p-2.5">
                {aiError}
              </p>
            )}
          </div>
        </Card>

        {/* Editable Budget Table */}
        <Card className="lg:col-span-2 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-sm font-semibold text-white">
              Editable Category Breakdown
            </h3>
            <span className="text-xs text-slate-400">
              Lock categories to protect them from automatic adjustments
            </span>
          </div>

          {aiProposal && (
            <div className="rounded-xl border border-purple-500/35 bg-purple-500/10 p-4 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-purple-200">
                  AI Budget Proposal (Awaiting Your Confirmation)
                </span>
                <div className="flex gap-2">
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={() => setAiProposal(null)}
                  >
                    Dismiss
                  </Button>
                  <Button size="sm" onClick={handleApplyAIProposal}>
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    Confirm &amp; Apply
                  </Button>
                </div>
              </div>
              <p className="text-xs text-slate-300">{aiProposal.rationale}</p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {aiProposal.adjustments.map((adj) => (
                  <div
                    key={adj.categoryId}
                    className="rounded-lg bg-[#080B14] border border-white/10 p-2.5 text-xs"
                  >
                    <div className="flex justify-between font-medium text-white">
                      <span>{adj.categoryName}</span>
                      <span className="font-mono text-cyan-300">
                        {formatCurrencyMinor(
                          adj.suggestedAllocatedMinor,
                          input.currency
                        )}
                      </span>
                    </div>
                    <p className="text-slate-400 mt-1">{adj.reason}</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-white/10 text-slate-400">
                  <th className="py-2.5 pr-3">Lock</th>
                  <th className="py-2.5 pr-3">Category</th>
                  <th className="py-2.5 pr-3">Priority</th>
                  <th className="py-2.5 pr-3">Allocated ({input.currency})</th>
                  <th className="py-2.5 pr-3">Share</th>
                  <th className="py-2.5">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.06]">
                {categories.map((cat) => (
                  <tr key={cat.id} className="align-top">
                    <td className="py-3 pr-3">
                      <button
                        type="button"
                        onClick={() => handleToggleLock(cat.id)}
                        title={cat.locked ? "Unlock category" : "Lock category"}
                        className={`p-1.5 rounded-lg border cursor-pointer transition-colors ${
                          cat.locked
                            ? "border-amber-500/40 bg-amber-500/15 text-amber-300"
                            : "border-white/10 bg-[#080B14] text-slate-400 hover:text-white"
                        }`}
                      >
                        {cat.locked ? (
                          <Lock className="h-3.5 w-3.5" />
                        ) : (
                          <Unlock className="h-3.5 w-3.5" />
                        )}
                      </button>
                    </td>
                    <td className="py-3 pr-3 max-w-[240px]">
                      <div className="font-medium text-slate-100">
                        {cat.name}
                      </div>
                      <div className="text-slate-400 mt-0.5 leading-snug">
                        {cat.explanation}
                      </div>
                    </td>
                    <td className="py-3 pr-3">
                      <Badge
                        variant={
                          cat.priority === "essential"
                            ? "purple"
                            : cat.priority === "high"
                              ? "cyan"
                              : "slate"
                        }
                      >
                        {cat.priority}
                      </Badge>
                    </td>
                    <td className="py-3 pr-3">
                      <input
                        type="number"
                        min={0}
                        step={100}
                        aria-label={`Allocated amount for ${cat.name}`}
                        value={fromMinorUnits(cat.allocatedMinor)}
                        onChange={(e) =>
                          handleAmountChange(cat.id, e.target.value)
                        }
                        className="w-32 h-8 rounded-lg bg-[#080B14] border border-white/15 px-2.5 font-mono text-slate-100 focus:outline-none focus:border-cyan-500"
                      />
                    </td>
                    <td className="py-3 pr-3 font-mono text-slate-300">
                      {cat.percentage.toFixed(1)}%
                    </td>
                    <td className="py-3">
                      <button
                        type="button"
                        onClick={() => handleDeleteCategory(cat.id)}
                        aria-label={`Delete ${cat.name}`}
                        className="p-1.5 rounded-lg text-slate-500 hover:text-red-400 hover:bg-red-500/10 cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Add new category */}
          <form
            onSubmit={handleAddCategory}
            className="flex flex-wrap items-center gap-2 pt-3 border-t border-white/[0.07]"
          >
            <input
              type="text"
              placeholder="New category name..."
              value={newCategoryName}
              onChange={(e) => setNewCategoryName(e.target.value)}
              className="flex-1 min-w-[160px] h-9 rounded-xl bg-[#080B14] border border-white/15 px-3 text-xs text-slate-100 focus:outline-none focus:border-purple-500"
            />
            <input
              type="number"
              min={0}
              placeholder={`Amount (${input.currency})`}
              value={newCategoryAmount}
              onChange={(e) => setNewCategoryAmount(e.target.value)}
              className="w-36 h-9 rounded-xl bg-[#080B14] border border-white/15 px-3 text-xs text-slate-100 focus:outline-none focus:border-purple-500"
            />
            <Button type="submit" size="sm" variant="secondary">
              <Plus className="h-3.5 w-3.5" />
              Add Category
            </Button>
          </form>
        </Card>
      </div>
    </div>
  );
}
