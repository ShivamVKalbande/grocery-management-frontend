import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { Button } from '../../components/ui/Button';
import { FormField } from '../../components/ui/FormField';
import { categoriesApi } from '../../features/categories/categoriesApi';
import { apiErrorMessage } from '../../services/apiClient';

export default function CategoriesPage() {
  const queryClient = useQueryClient();
  const { data: categories, isLoading } = useQuery({ queryKey: ['categories'], queryFn: categoriesApi.list });

  const [newName, setNewName] = useState('');
  const [editingId, setEditingId] = useState<number | null>(null);
  const [editingName, setEditingName] = useState('');

  const invalidate = () => queryClient.invalidateQueries({ queryKey: ['categories'] });

  const createMutation = useMutation({
    mutationFn: categoriesApi.create,
    onSuccess: () => {
      setNewName('');
      invalidate();
      toast.success('Category added');
    },
    onError: (err) => toast.error(apiErrorMessage(err)),
  });

  const renameMutation = useMutation({
    mutationFn: ({ id, name }: { id: number; name: string }) => categoriesApi.rename(id, name),
    onSuccess: () => {
      setEditingId(null);
      invalidate();
      toast.success('Category renamed');
    },
    onError: (err) => toast.error(apiErrorMessage(err)),
  });

  const removeMutation = useMutation({
    mutationFn: categoriesApi.remove,
    onSuccess: () => {
      invalidate();
      toast.success('Category deleted');
    },
    onError: (err) => toast.error(apiErrorMessage(err)),
  });

  return (
    <div className="max-w-xl">
      <h1 className="font-display text-4xl font-bold">Categories</h1>
      <p className="mt-2 text-ink-soft">Group products so customers can browse by section.</p>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (newName.trim()) createMutation.mutate(newName.trim());
        }}
        className="mt-6 flex items-end gap-3"
      >
        <div className="flex-1">
          <FormField label="New category" placeholder="e.g. Dairy" value={newName} onChange={(e) => setNewName(e.target.value)} />
        </div>
        <Button type="submit" loading={createMutation.isPending}>
          Add
        </Button>
      </form>

      <div className="mt-8 divide-y divide-ink/10 border border-ink/15 rounded-panel overflow-hidden">
        {isLoading && <p className="px-4 py-3 text-sm text-ink-soft">Loading…</p>}
        {!isLoading && categories?.length === 0 && <p className="px-4 py-3 text-sm text-ink-soft">No categories yet.</p>}
        {categories?.map((cat) => (
          <div key={cat.id} className="flex items-center justify-between gap-3 px-4 py-3">
            {editingId === cat.id ? (
              <form
                className="flex flex-1 items-center gap-2"
                onSubmit={(e) => {
                  e.preventDefault();
                  if (editingName.trim()) renameMutation.mutate({ id: cat.id, name: editingName.trim() });
                }}
              >
                <input
                  autoFocus
                  value={editingName}
                  onChange={(e) => setEditingName(e.target.value)}
                  className="field field-sm flex-1"
                />
                <Button type="submit" variant="pen" className="px-3 py-1 text-sm" loading={renameMutation.isPending}>
                  Save
                </Button>
                <Button type="button" variant="outline" className="px-3 py-1 text-sm" onClick={() => setEditingId(null)}>
                  Cancel
                </Button>
              </form>
            ) : (
              <>
                <div>
                  <span className="font-medium">{cat.name}</span>
                  <span className="ml-2 text-sm text-ink-soft">
                    {cat.productCount} product{cat.productCount === 1 ? '' : 's'}
                  </span>
                </div>
                <div className="flex gap-4 text-sm">
                  <button
                    className="link"
                    onClick={() => {
                      setEditingId(cat.id);
                      setEditingName(cat.name);
                    }}
                  >
                    Rename
                  </button>
                  <button
                    className="font-medium text-brick underline underline-offset-2 disabled:opacity-50"
                    disabled={cat.productCount > 0}
                    title={cat.productCount > 0 ? 'Move or remove its products first' : undefined}
                    onClick={() => {
                      if (confirm(`Delete category "${cat.name}"?`)) removeMutation.mutate(cat.id);
                    }}
                  >
                    Delete
                  </button>
                </div>
              </>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
