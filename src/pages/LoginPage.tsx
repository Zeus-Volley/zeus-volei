import { LogIn } from "lucide-react";
import { FormEvent, useState } from "react";
import { Navigate, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../auth/useAuth";
import { signInAdmin } from "../services/authService";

type LocationState = {
  from?: {
    pathname?: string;
  };
};

export default function LoginPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const { loading, session } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const state = location.state as LocationState | null;
  const redirectTo = state?.from?.pathname ?? "/admin";

  if (!loading && session) {
    return <Navigate replace to={redirectTo} />;
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    try {
      setSubmitting(true);
      await signInAdmin({ email, password });
      navigate(redirectTo, { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erro ao entrar.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section className="mx-auto max-w-md space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">Login administrativo</h1>
        <p className="text-sm text-slate-600">
          Entre com um usuario autorizado.
        </p>
      </div>

      {error && (
        <p className="rounded border border-red-200 bg-red-50 p-3 text-red-700">
          {error}
        </p>
      )}

      <form onSubmit={handleSubmit} className="grid gap-3 rounded border bg-white p-4">
        <label className="grid gap-1">
          <span className="text-sm">Email</span>
          <input
            autoComplete="email"
            className="rounded border px-3 py-2"
            onChange={(event) => setEmail(event.target.value)}
            required
            type="email"
            value={email}
          />
        </label>
        <label className="grid gap-1">
          <span className="text-sm">Senha</span>
          <input
            autoComplete="current-password"
            className="rounded border px-3 py-2"
            onChange={(event) => setPassword(event.target.value)}
            required
            type="password"
            value={password}
          />
        </label>
        <button
          className="inline-flex w-fit items-center gap-2 rounded bg-slate-900 px-4 py-2 text-white disabled:bg-slate-400"
          disabled={submitting}
          type="submit"
        >
          <LogIn size={16} />
          Entrar
        </button>
      </form>
    </section>
  );
}
