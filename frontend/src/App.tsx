import { ChangeEvent, FormEvent, useEffect, useMemo, useState } from 'react';

type User = {
  id: number;
  first_name: string;
  last_name: string;
  email: string;
};

type UserFormState = {
  first_name: string;
  last_name: string;
  email: string;
};

type ApiValidationErrors = Partial<Record<keyof UserFormState, string[]>>;

const EMPTY_FORM: UserFormState = {
  first_name: '',
  last_name: '',
  email: '',
};

const API_BASE = '/staff/api/users/';

function App() {
  const [users, setUsers] = useState<User[]>([]);
  const [formData, setFormData] = useState<UserFormState>(EMPTY_FORM);
  const [editingUserId, setEditingUserId] = useState<number | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [fieldErrors, setFieldErrors] = useState<ApiValidationErrors>({});

  const isEditMode = useMemo(() => editingUserId !== null, [editingUserId]);

  useEffect(() => {
    void fetchUsers();
  }, []);

  async function fetchUsers() {
    setIsLoading(true);
    setErrorMessage('');

    try {
      const response = await fetch(API_BASE);
      if (!response.ok) {
        throw new Error('Failed to load users.');
      }

      const data: { results: User[] } = await response.json();
      setUsers(data.results);
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : 'Unexpected error.');
    } finally {
      setIsLoading(false);
    }
  }

  function handleInputChange(event: ChangeEvent<HTMLInputElement>) {
    const { name, value } = event.target;
    setFormData((current) => ({
      ...current,
      [name]: value,
    }));
  }

  function handleEditClick(user: User) {
    setEditingUserId(user.id);
    setFormData({
      first_name: user.first_name,
      last_name: user.last_name,
      email: user.email,
    });
    setErrorMessage('');
    setFieldErrors({});
  }

  function resetForm() {
    setEditingUserId(null);
    setFormData(EMPTY_FORM);
    setFieldErrors({});
    setErrorMessage('');
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setIsSubmitting(true);
    setErrorMessage('');
    setFieldErrors({});

    const isUpdating = editingUserId !== null;
    const endpoint = isUpdating ? `${API_BASE}${editingUserId}/` : API_BASE;
    const method = isUpdating ? 'PUT' : 'POST';

    try {
      const response = await fetch(endpoint, {
        method,
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(formData),
      });

      if (!response.ok) {
        const errorPayload: { errors?: ApiValidationErrors; detail?: string } = await response.json();
        if (errorPayload.errors) {
          setFieldErrors(errorPayload.errors);
          throw new Error('Please correct the highlighted fields.');
        }
        throw new Error(errorPayload.detail || 'Request failed.');
      }

      await fetchUsers();
      resetForm();
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : 'Unexpected error.');
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleDeleteClick(userId: number) {
    const confirmed = window.confirm('Delete this user?');
    if (!confirmed) {
      return;
    }

    setErrorMessage('');

    try {
      const response = await fetch(`${API_BASE}${userId}/`, { method: 'DELETE' });
      if (!response.ok) {
        throw new Error('Delete failed.');
      }

      if (editingUserId === userId) {
        resetForm();
      }
      await fetchUsers();
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : 'Unexpected error.');
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-gray-200 via-gray-100 to-white px-4 py-12 text-gray-900">
      <div className="mx-auto max-w-5xl space-y-8">
        <section className="mx-auto max-w-2xl rounded-2xl border border-gray-300 bg-white p-8 shadow-sm">
          <h1 className="text-2xl font-semibold tracking-tight text-black">
            {isEditMode ? 'Update User' : 'Create User'}
          </h1>
          <p className="mt-2 text-sm text-gray-600">
            React TSX + Tailwind UI connected to Django API.
          </p>

          <form className="mt-6 space-y-4" onSubmit={handleSubmit}>
            <div className="space-y-1">
              <label htmlFor="first_name" className="block text-sm font-medium text-gray-700">
                First name
              </label>
              <input
                id="first_name"
                name="first_name"
                type="text"
                value={formData.first_name}
                onChange={handleInputChange}
                placeholder="John"
                className="w-full rounded-lg border border-gray-300 bg-white px-4 py-2.5 text-sm text-black outline-none transition hover:border-gray-400 focus:border-black focus:ring-2 focus:ring-gray-300"
              />
              {fieldErrors.first_name && (
                <p className="text-xs text-gray-600">{fieldErrors.first_name[0]}</p>
              )}
            </div>

            <div className="space-y-1">
              <label htmlFor="last_name" className="block text-sm font-medium text-gray-700">
                Last name
              </label>
              <input
                id="last_name"
                name="last_name"
                type="text"
                value={formData.last_name}
                onChange={handleInputChange}
                placeholder="Doe"
                className="w-full rounded-lg border border-gray-300 bg-white px-4 py-2.5 text-sm text-black outline-none transition hover:border-gray-400 focus:border-black focus:ring-2 focus:ring-gray-300"
              />
              {fieldErrors.last_name && (
                <p className="text-xs text-gray-600">{fieldErrors.last_name[0]}</p>
              )}
            </div>

            <div className="space-y-1">
              <label htmlFor="email" className="block text-sm font-medium text-gray-700">
                Email
              </label>
              <input
                id="email"
                name="email"
                type="email"
                value={formData.email}
                onChange={handleInputChange}
                placeholder="john@example.com"
                className="w-full rounded-lg border border-gray-300 bg-white px-4 py-2.5 text-sm text-black outline-none transition hover:border-gray-400 focus:border-black focus:ring-2 focus:ring-gray-300"
              />
              {fieldErrors.email && (
                <p className="text-xs text-gray-600">{fieldErrors.email[0]}</p>
              )}
            </div>

            {errorMessage && (
              <div className="rounded-lg border border-gray-300 bg-gray-50 px-3 py-2 text-sm text-gray-700">
                {errorMessage}
              </div>
            )}

            <div className="flex items-center gap-3 pt-2">
              <button
                type="submit"
                disabled={isSubmitting}
                className="rounded-lg bg-black px-5 py-2.5 text-sm font-medium text-white transition hover:bg-gray-800 disabled:cursor-not-allowed disabled:bg-gray-600"
              >
                {isSubmitting ? 'Saving...' : isEditMode ? 'Update' : 'Create'}
              </button>
              {isEditMode && (
                <button
                  type="button"
                  onClick={resetForm}
                  className="rounded-lg border border-gray-300 px-5 py-2.5 text-sm font-medium text-gray-700 transition hover:bg-gray-100"
                >
                  Cancel
                </button>
              )}
            </div>
          </form>
        </section>

        <section className="overflow-hidden rounded-2xl border border-gray-300 bg-white shadow-sm">
          <div className="border-b border-gray-200 px-6 py-4">
            <h2 className="text-lg font-semibold text-black">Users</h2>
          </div>

          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200 text-sm">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-semibold uppercase tracking-wider text-gray-600">
                    First Name
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-semibold uppercase tracking-wider text-gray-600">
                    Last Name
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-semibold uppercase tracking-wider text-gray-600">
                    Email
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-semibold uppercase tracking-wider text-gray-600">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 bg-white">
                {isLoading ? (
                  <tr>
                    <td colSpan={4} className="px-6 py-10 text-center text-gray-500">
                      Loading users...
                    </td>
                  </tr>
                ) : users.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="px-6 py-10 text-center text-gray-500">
                      No users found.
                    </td>
                  </tr>
                ) : (
                  users.map((user) => (
                    <tr key={user.id} className="transition hover:bg-gray-50">
                      <td className="px-6 py-4 text-gray-800">{user.first_name || '-'}</td>
                      <td className="px-6 py-4 text-gray-800">{user.last_name || '-'}</td>
                      <td className="px-6 py-4 text-gray-700">{user.email || '-'}</td>
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => handleEditClick(user)}
                            className="rounded-md border border-gray-300 px-3 py-1.5 text-xs font-medium text-gray-700 transition hover:bg-gray-100"
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            onClick={() => void handleDeleteClick(user.id)}
                            className="rounded-md bg-gray-900 px-3 py-1.5 text-xs font-medium text-white transition hover:bg-black"
                          >
                            Delete
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </div>
  );
}

export default App;
