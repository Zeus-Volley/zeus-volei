import { LogIn } from "lucide-react";
import { FormEvent, useState } from "react";
import { Navigate, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../auth/useAuth";
import logoZeus from "../public/logo-zeus.png";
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
    <section className="mx-auto grid w-full max-w-6xl items-center gap-8 lg:grid-cols-[1fr_420px]">
      <div className="hidden lg:block">
        <h1 className="zeus-heading text-5xl font-black">ZEUS VÔLEI</h1>
        <p className="zeus-muted mt-4 max-w-2xl text-xl">
          Área administrativa para organização de eventos, participantes e
          registros institucionais.
        </p>
      </div>
      <div className="zeus-card rounded-lg p-6 text-center sm:p-8">
        <img
          alt="ZEUS"
          className="mx-auto h-24 w-24 rounded-full border border-yellow-300/30 object-cover shadow-xl shadow-yellow-500/10"
          src={logoZeus}
        />
        <h1 className="zeus-heading mt-5 text-2xl font-black">
          Painel administrativo
        </h1>
        <p className="zeus-muted mt-1 text-sm uppercase">
          Acesso restrito
        </p>

        {error && (
          <p className="mt-5 rounded border border-red-400/40 bg-red-950/40 p-3 text-left text-red-100">
            {error}
          </p>
        )}

        <form onSubmit={handleSubmit} className="mt-6 grid gap-4 text-left">
          <label className="grid gap-1">
            <span className="text-sm font-medium text-[#CBD5E1]">Email</span>
            <input
              autoComplete="email"
              className="zeus-input rounded px-3 py-2"
              onChange={(event) => setEmail(event.target.value)}
              required
              type="email"
              value={email}
            />
          </label>
          <label className="grid gap-1">
            <span className="text-sm font-medium text-[#CBD5E1]">Senha</span>
            <input
              autoComplete="current-password"
              className="zeus-input rounded px-3 py-2"
              onChange={(event) => setPassword(event.target.value)}
              required
              type="password"
              value={password}
            />
          </label>
          <button
            className="zeus-btn-primary inline-flex w-full items-center justify-center gap-2 rounded px-4 py-3 disabled:opacity-60"
            disabled={submitting}
            type="submit"
          >
            <LogIn size={16} />
            Entrar
          </button>
        </form>
      </div>
    </section>
  );
}
