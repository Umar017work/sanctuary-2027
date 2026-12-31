import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { BookOpen, Pencil, Plus, Star, Trash2 } from 'lucide-react';
import { useData } from '../context/DataContext';
import { SpotlightCard } from '../components/ui/SpotlightCard';
import { ProgressRing } from '../components/ui/ProgressRing';
import { Button, inputClass, labelClass } from '../components/ui/Button';
import { Modal } from '../components/ui/Modal';
import { cn, uid } from '../lib/utils';
import type { Book } from '../types/diary';

export const ReadingPage: React.FC = () => {
  const { data, updateData, toast } = useData();
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Book | null>(null);
  const [form, setForm] = useState<Omit<Book, 'id'>>({
    title: '',
    author: '',
    category: 'Trading Psychology',
    status: 'Queued',
    pagesRead: 0,
    totalPages: 250,
    rating: 0,
    takeaways: '',
  });

  if (!data) return null;

  const completed = data.books.filter((b) => b.status === 'Completed').length;
  const target = Math.max(1, data.profile.yearlyBooksTarget);
  const pct = Math.min(100, Math.round((completed / target) * 100));
  const totalPagesRead = data.books.reduce((s, b) => s + b.pagesRead, 0);

  const openAdd = () => {
    setEditing(null);
    setForm({
      title: '',
      author: '',
      category: 'Trading Psychology',
      status: 'Queued',
      pagesRead: 0,
      totalPages: 250,
      rating: 0,
      takeaways: '',
    });
    setModalOpen(true);
  };

  const openEdit = (b: Book) => {
    setEditing(b);
    setForm({
      title: b.title,
      author: b.author,
      category: b.category,
      status: b.status,
      pagesRead: b.pagesRead,
      totalPages: b.totalPages,
      rating: b.rating || 0,
      takeaways: b.takeaways,
    });
    setModalOpen(true);
  };

  const saveBook = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.title.trim()) return;
    updateData((prev) => ({
      ...prev,
      books: editing
        ? prev.books.map((b) => (b.id === editing.id ? { ...b, ...form } : b))
        : [{ id: uid('bk'), ...form }, ...prev.books],
    }));
    setModalOpen(false);
    toast(editing ? 'Book updated' : 'Book added to library');
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35 }}
      className="space-y-6"
    >
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-editorial text-4xl text-primary">Reading & Growth</h1>
          <p className="mt-1 text-sm text-secondary">
            Replace passive scrolling with books that sharpen patience, focus, and discipline.
          </p>
        </div>
        <Button size="sm" onClick={openAdd}>
          <Plus className="h-3.5 w-3.5" /> Add Book
        </Button>
      </div>

      {/* Summary Banner */}
      <SpotlightCard className="p-6" glowColor="rgba(167, 139, 250, 0.14)">
        <div className="flex flex-wrap items-center justify-between gap-6">
          <div className="flex items-center gap-5">
            <ProgressRing
              percent={pct}
              size={88}
              strokeWidth={8}
              color="#A78BFA"
              label={`${completed}/${target}`}
              sublabel="books"
            />
            <div>
              <h2 className="text-lg font-semibold text-primary">2027 Reading Goal</h2>
              <p className="mt-0.5 text-xs text-secondary">
                {totalPagesRead.toLocaleString()} total pages logged across {data.books.length} books.
              </p>
              <div className="mt-3 flex items-center gap-2 text-xs text-muted">
                <span>Yearly target:</span>
                <input
                  type="number"
                  min={1}
                  max={100}
                  value={data.profile.yearlyBooksTarget}
                  onChange={(e) =>
                    updateData((prev) => ({
                      ...prev,
                      profile: {
                        ...prev.profile,
                        yearlyBooksTarget: Number(e.target.value) || 1,
                      },
                    }))
                  }
                  className="w-16 rounded-lg border border-subtle bg-surface-muted px-2 py-1 font-mono text-xs text-primary"
                />
                <span>books</span>
              </div>
            </div>
          </div>

          <div className="rounded-xl border border-subtle bg-surface-muted/40 px-4 py-3 text-xs text-secondary">
            <p className="font-semibold text-primary">Suggested progression</p>
            <p className="mt-1 text-muted">
              Jan: 5 pages/day → Feb–Mar: 10 → Apr–Jun: 15 → Jul–Dec: 20 pages/day
            </p>
          </div>
        </div>
      </SpotlightCard>

      {/* Books Grid */}
      {data.books.length === 0 ? (
        <SpotlightCard className="p-10 text-center">
          <p className="text-sm font-medium text-primary">Your shelf is empty.</p>
          <Button className="mt-4" size="sm" onClick={openAdd}>
            <Plus className="h-3.5 w-3.5" /> Add First Book
          </Button>
        </SpotlightCard>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {data.books.map((b) => {
            const progress =
              b.totalPages > 0 ? Math.min(100, Math.round((b.pagesRead / b.totalPages) * 100)) : 0;
            return (
              <SpotlightCard key={b.id} className="flex flex-col justify-between p-5">
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <span
                      className={cn(
                        'rounded-full px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider',
                        b.status === 'Completed'
                          ? 'bg-emerald-500/15 text-emerald-400'
                          : b.status === 'Reading'
                          ? 'bg-amber-400/15 text-amber-400'
                          : 'bg-surface-muted text-muted'
                      )}
                    >
                      {b.status}
                    </span>
                    <div className="flex gap-1">
                      <button
                        type="button"
                        onClick={() => openEdit(b)}
                        className="rounded-lg p-1 text-secondary hover:text-primary"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          updateData((prev) => ({
                            ...prev,
                            books: prev.books.filter((x) => x.id !== b.id),
                          }))
                        }
                        className="rounded-lg p-1 text-muted hover:text-rose-400"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>

                  <div className="mt-3 flex items-start gap-3">
                    <div className="flex h-10 w-8 shrink-0 items-center justify-center rounded-md bg-purple-500/15 text-purple-400">
                      <BookOpen className="h-4 w-4" />
                    </div>
                    <div className="min-w-0">
                      <h3 className="text-sm font-semibold text-primary">{b.title}</h3>
                      <p className="text-xs text-muted">{b.author}</p>
                      <p className="mt-0.5 text-[10px] text-purple-400">{b.category}</p>
                    </div>
                  </div>
                </div>

                <div className="mt-5 space-y-2">
                  <div className="flex items-center justify-between text-xs font-mono">
                    <span className="text-muted">
                      {b.pagesRead} / {b.totalPages} pages
                    </span>
                    <span className="font-semibold text-purple-400">{progress}%</span>
                  </div>
                  <div className="h-1.5 overflow-hidden rounded-full bg-surface-muted">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-purple-500 to-amber-400 transition-all"
                      style={{ width: `${progress}%` }}
                    />
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={b.totalPages || 100}
                    value={b.pagesRead}
                    onChange={(e) => {
                      const val = Number(e.target.value);
                      updateData((prev) => ({
                        ...prev,
                        books: prev.books.map((x) =>
                          x.id === b.id
                            ? {
                                ...x,
                                pagesRead: val,
                                status:
                                  val >= x.totalPages
                                    ? 'Completed'
                                    : val > 0
                                    ? 'Reading'
                                    : 'Queued',
                              }
                            : x
                        ),
                      }));
                    }}
                    className="w-full accent-purple-400"
                  />

                  {b.rating ? (
                    <div className="flex items-center gap-0.5 pt-1">
                      {[1, 2, 3, 4, 5].map((s) => (
                        <Star
                          key={s}
                          className={cn(
                            'h-3 w-3',
                            s <= (b.rating || 0)
                              ? 'fill-amber-400 text-amber-400'
                              : 'text-muted/40'
                          )}
                        />
                      ))}
                    </div>
                  ) : null}

                  {b.takeaways && (
                    <p className="line-clamp-2 rounded-lg bg-surface-muted/45 p-2 text-[11px] text-secondary">
                      {b.takeaways}
                    </p>
                  )}
                </div>
              </SpotlightCard>
            );
          })}
        </div>
      )}

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Edit Book & Notes' : 'Add Book'}
      >
        <form onSubmit={saveBook} className="space-y-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className={labelClass}>Title</label>
              <input
                type="text"
                required
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                className={inputClass}
              />
            </div>
            <div>
              <label className={labelClass}>Author</label>
              <input
                type="text"
                value={form.author}
                onChange={(e) => setForm({ ...form, author: e.target.value })}
                className={inputClass}
              />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            <div>
              <label className={labelClass}>Category</label>
              <input
                type="text"
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value })}
                className={inputClass}
              />
            </div>
            <div>
              <label className={labelClass}>Status</label>
              <select
                value={form.status}
                onChange={(e) => setForm({ ...form, status: e.target.value as Book['status'] })}
                className={inputClass}
              >
                <option value="Queued">Queued</option>
                <option value="Reading">Reading</option>
                <option value="Completed">Completed</option>
              </select>
            </div>
            <div>
              <label className={labelClass}>Rating (0–5)</label>
              <input
                type="number"
                min={0}
                max={5}
                value={form.rating || 0}
                onChange={(e) => setForm({ ...form, rating: Number(e.target.value) || 0 })}
                className={inputClass + ' font-mono'}
              />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className={labelClass}>Pages read</label>
              <input
                type="number"
                min={0}
                value={form.pagesRead}
                onChange={(e) => setForm({ ...form, pagesRead: Number(e.target.value) || 0 })}
                className={inputClass + ' font-mono'}
              />
            </div>
            <div>
              <label className={labelClass}>Total pages</label>
              <input
                type="number"
                min={1}
                value={form.totalPages}
                onChange={(e) => setForm({ ...form, totalPages: Number(e.target.value) || 1 })}
                className={inputClass + ' font-mono'}
              />
            </div>
          </div>
          <div>
            <label className={labelClass}>Key takeaways & lessons</label>
            <textarea
              rows={4}
              value={form.takeaways}
              onChange={(e) => setForm({ ...form, takeaways: e.target.value })}
              placeholder="Write 3 rules or lessons from this book you will apply..."
              className={inputClass + ' resize-y'}
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="ghost" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit">{editing ? 'Save Book' : 'Add Book'}</Button>
          </div>
        </form>
      </Modal>
    </motion.div>
  );
};
