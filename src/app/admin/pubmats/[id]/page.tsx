"use client";

import { useEffect, useState } from "react";
import { useRouter, useParams } from "next/navigation";
import { ArrowLeft, Check, Spinner, FileImage } from "@phosphor-icons/react";
import Link from "next/link";
import FileUpload from "@/components/ui/FileUpload";
import ConfirmModal from "@/components/ui/ConfirmModal";

export default function PubmatEditPage() {
  const router = useRouter();
  const params = useParams();
  const id = params.id as string;
  const isNew = id === "new";

  const [loading, setLoading] = useState(!isNew);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [showSaveConfirm, setShowSaveConfirm] = useState(false);
  const [form, setForm] = useState({
    title: "",
    titleFil: "",
    description: "",
    descriptionFil: "",
    category: "Event Poster",
    eventId: "",
    imageUrl: "",
  });

  useEffect(() => {
    if (isNew) return;
    fetch(`/api/pubmats/${id}`)
      .then((r) => r.json())
      .then((res) => {
        if (res.success && res.data) {
          const d = res.data;
          setForm({
            title: d.title || "",
            titleFil: d.titleFil || "",
            description: d.description || "",
            descriptionFil: d.descriptionFil || "",
            category: d.category || "Event Poster",
            eventId: d.eventId || "",
            imageUrl: d.imageUrl || "",
          });
        } else {
          setError("Pubmat not found");
        }
      })
      .catch(() => setError("Failed to load pubmat"))
      .finally(() => setLoading(false));
  }, [id, isNew]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setShowSaveConfirm(true);
  };

  const doSubmit = async () => {
    setShowSaveConfirm(false);
    setSaving(true);
    setError("");

    const body = {
      title: form.title,
      titleFil: form.titleFil || undefined,
      description: form.description || undefined,
      descriptionFil: form.descriptionFil || undefined,
      category: form.category || undefined,
      eventId: form.eventId || undefined,
      imageUrl: form.imageUrl || undefined,
    };

    try {
      const url = isNew ? "/api/pubmats" : `/api/pubmats/${id}`;
      const method = isNew ? "POST" : "PUT";
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const data = await res.json();
      if (!data.success) throw new Error(data.error || "Failed to save");
      router.push("/admin/pubmats");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save");
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="animate-pulse space-y-4">
          <div className="h-8 w-48 rounded bg-slu-gray-100" />
          <div className="grid gap-6 lg:grid-cols-2">
            <div className="rounded-2xl border border-slu-gray-200 bg-white p-6 space-y-4">
              <div className="h-10 rounded-xl bg-slu-gray-100" />
              <div className="h-20 rounded-xl bg-slu-gray-100" />
            </div>
            <div className="h-[500px] rounded-2xl border border-slu-gray-200 bg-slu-gray-100" />
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center gap-3">
        <Link
          href="/admin/pubmats"
          className="rounded-lg p-2 text-slu-gray-500 transition-colors hover:bg-slu-gray-100 hover:text-slu-black"
        >
          <ArrowLeft size={20} />
        </Link>
        <h1 className="text-2xl font-bold text-slu-black">
          {isNew ? "New Pubmat" : "Edit Pubmat"}
        </h1>
      </div>

      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          {error}
        </div>
      )}

      {/* Landscape two-column layout */}
      <form onSubmit={handleSubmit} className="grid gap-6 lg:grid-cols-[1fr_1.5fr]">
        {/* Left: Metadata */}
        <div className="space-y-5 rounded-2xl border border-slu-gray-200 bg-white p-6 shadow-sm">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-slu-gray-500">Details</h2>

          <div>
            <label className="mb-1 block text-sm font-medium text-slu-gray-700">Title <span className="font-normal text-slu-gray-400">(English)</span></label>
            <input
              type="text"
              required
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              className="w-full rounded-xl border border-slu-gray-200 px-4 py-2.5 text-sm text-slu-black outline-none transition-colors focus:border-slu-blue focus:ring-2 focus:ring-slu-blue/20"
            />
          </div>

          <div>
            <label className="mb-1 block text-sm font-medium text-slu-gray-700">Title <span className="font-normal text-slu-gray-400">(Filipino — falls back to English if empty)</span></label>
            <input
              type="text"
              value={form.titleFil}
              onChange={(e) => setForm({ ...form, titleFil: e.target.value })}
              className="w-full rounded-xl border border-slu-gray-200 px-4 py-2.5 text-sm text-slu-black outline-none transition-colors focus:border-slu-blue focus:ring-2 focus:ring-slu-blue/20"
            />
          </div>

          <div>
            <label className="mb-1 block text-sm font-medium text-slu-gray-700">Description <span className="font-normal text-slu-gray-400">(English)</span></label>
            <textarea
              rows={2}
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              className="w-full resize-none rounded-xl border border-slu-gray-200 px-4 py-2.5 text-sm text-slu-black outline-none transition-colors focus:border-slu-blue focus:ring-2 focus:ring-slu-blue/20"
            />
          </div>

          <div>
            <label className="mb-1 block text-sm font-medium text-slu-gray-700">Description <span className="font-normal text-slu-gray-400">(Filipino — falls back to English if empty)</span></label>
            <textarea
              rows={2}
              value={form.descriptionFil}
              onChange={(e) => setForm({ ...form, descriptionFil: e.target.value })}
              className="w-full resize-none rounded-xl border border-slu-gray-200 px-4 py-2.5 text-sm text-slu-black outline-none transition-colors focus:border-slu-blue focus:ring-2 focus:ring-slu-blue/20"
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-sm font-medium text-slu-gray-700">Category</label>
              <select
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value })}
                className="w-full rounded-xl border border-slu-gray-200 px-4 py-2.5 text-sm text-slu-black outline-none transition-colors focus:border-slu-blue focus:ring-2 focus:ring-slu-blue/20"
              >
                <option value="Event Poster">Event Poster</option>
                <option value="Social Media">Social Media</option>
                <option value="Scripture Card">Scripture Card</option>
                <option value="Banner">Banner</option>
                <option value="Flyer">Flyer</option>
                <option value="Other">Other</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium text-slu-gray-700">Linked Event ID</label>
              <input
                type="text"
                value={form.eventId}
                onChange={(e) => setForm({ ...form, eventId: e.target.value })}
                placeholder="Optional"
                className="w-full rounded-xl border border-slu-gray-200 px-4 py-2.5 text-sm text-slu-black outline-none transition-colors focus:border-slu-blue focus:ring-2 focus:ring-slu-blue/20"
              />
            </div>
          </div>

          <FileUpload
            value={form.imageUrl}
            onChange={(url) => setForm({ ...form, imageUrl: url })}
            folder="pubmats"
            label="Image"
          />

          {/* Actions pinned to bottom */}
          <div className="flex items-center gap-3 border-t border-slu-gray-100 pt-4">
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 rounded-xl bg-slu-blue px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-slu-blue-dark disabled:opacity-50"
            >
              {saving ? <Spinner size={18} className="animate-spin" /> : <Check size={18} />}
              {saving ? "Saving..." : "Save"}
            </button>
            <Link
              href="/admin/pubmats"
              className="rounded-xl border border-slu-gray-200 px-5 py-2.5 text-sm font-medium text-slu-gray-600 transition-colors hover:bg-slu-gray-100"
            >
              Cancel
            </Link>
          </div>
        </div>

        {/* Right: Image Preview */}
        <div className="rounded-2xl border border-slu-gray-200 bg-white p-6 shadow-sm">
          <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-slu-gray-500">Image Preview</h2>
          {form.imageUrl ? (
            <div className="overflow-hidden rounded-xl border border-slu-gray-200" style={{ minHeight: "500px" }}>
              <img
                src={form.imageUrl}
                alt="Pubmat preview"
                className="h-auto w-full object-contain"
              />
            </div>
          ) : (
            <div className="flex h-[500px] flex-col items-center justify-center rounded-xl border-2 border-dashed border-slu-gray-200 bg-slu-gray-50 text-slu-gray-400">
              <FileImage size={48} className="mb-3 opacity-40" />
              <p className="text-sm">Upload an image to preview it here</p>
            </div>
          )}
        </div>
      </form>

      <ConfirmModal
        open={showSaveConfirm}
        title="Save Pubmat"
        message="Save this pubmat? It will be visible in the resources section."
        variant="info"
        confirmLabel="Save"
        onConfirm={doSubmit}
        onCancel={() => setShowSaveConfirm(false)}
      />
    </div>
  );
}
