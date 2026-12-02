import { useEffect, useState } from "react";
import { useNavigate } from "react-router";
import type { Utilisateur } from "../interface/Utilisateur";

export default function Utilisateurs() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [prenom, setPrenom] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const [utilisateurs, setUtilisateurs] = useState<Utilisateur[]>([]);
  const [recherche, setRecherche] = useState("");
  const [erreurListe, setErreurListe] = useState("");
  const [panneauOuvert, setPanneauOuvert] = useState(true);
  const [rechargement, setRechargement] = useState(0);

  const navigate = useNavigate();

  useEffect(() => {
    const token = localStorage.getItem("token");
    if (!token) {
      navigate("/login");
      return;
    }

    async function charger() {
      try {
        const res = await fetch("http://localhost:3000/users", {
          headers: { Authorization: `Bearer ${token}` },
        });

        if (res.status === 401) {
          navigate("/login");
          return;
        }

        const data = await res.json();
        if (!res.ok) {
          throw new Error(
            data.message || "Impossible de charger les utilisateurs",
          );
        }
        setUtilisateurs(data);
      } catch (err: unknown) {
        setErreurListe(
          err instanceof Error ? err.message : "Une erreur est survenue",
        );
      }
    }

    charger();
  }, [navigate, rechargement]);

  const handleSignup = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const res = await fetch("http://localhost:3000/auth/register", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          email,
          password,
          firstName: name,
          lastName: prenom,
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.message || "Erreur lors de l'inscription");
      }

      localStorage.setItem("token", data.access_token || data.token);
      localStorage.setItem("user", JSON.stringify(data.user));

      navigate("/tableau-de-bord");
    } catch (err: unknown) {
      if (err instanceof Error) {
        setError(err.message);
      } else {
        setError("Une erreur est survenue");
      }
    } finally {
      setLoading(false);
    }
  };

  const annuler = () => {
    setName("");
    setPrenom("");
    setEmail("");
    setPassword("");
    setError("");
    setPanneauOuvert(false);
  };

  const visibles = utilisateurs.filter((u) =>
    `${u.firstName} ${u.lastName} ${u.email}`
      .toLowerCase()
      .includes(recherche.toLowerCase()),
  );

  return (
    <div className="flex min-h-screen flex-col bg-white lg:flex-row">
      <section className="flex-1 p-6">
        <div className="mb-5 flex items-center justify-between gap-3">
          <h1 className="text-2xl font-bold">Utilisateurs</h1>
          <button
            type="button"
            onClick={() => setPanneauOuvert(true)}
            className="rounded-lg bg-brand px-4 py-2.5 text-sm font-semibold text-white"
          >
            + Nouvel utilisateur
          </button>
        </div>

        <input
          type="text"
          placeholder="Rechercher un nom, un email…"
          value={recherche}
          onChange={(e) => setRecherche(e.target.value)}
          className="mb-4 w-72 rounded-lg border border-gray-300 px-3 py-2 text-sm"
        />

        {erreurListe && (
          <p className="mb-4 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-600">
            {erreurListe}
          </p>
        )}

        <table className="w-full text-left text-sm">
          <thead className="bg-menu text-xs font-bold text-gray-500">
            <tr>
              <th className="px-3 py-2">Nom</th>
              <th className="px-3 py-2">Email</th>
              <th className="px-3 py-2">Statut</th>
            </tr>
          </thead>
          <tbody>
            {visibles.map((u) => (
              <tr key={u.id} className="border-b border-gray-200">
                <td className="px-3 py-3 font-semibold">
                  {u.firstName} {u.lastName}
                </td>
                <td className="px-3 py-3">{u.email}</td>
                <td className="px-3 py-3">
                  <span className="rounded-full bg-card px-2.5 py-1 text-xs font-bold text-brand">
                    Actif
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        <p className="mt-3 text-sm text-gray-500">
          {visibles.length} utilisateur{visibles.length > 1 ? "s" : ""}
        </p>
      </section>

      {panneauOuvert && (
        <aside className="w-full border-t border-gray-200 p-5 lg:w-80 lg:border-l lg:border-t-0">
          <h2 className="mb-4 text-lg font-bold">Nouvel utilisateur</h2>

          {error && (
            <p className="mb-4 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-600">
              {error}
            </p>
          )}

          <form onSubmit={handleSignup} className="flex flex-col gap-4">
            <div className="flex flex-col gap-1">
              <label
                htmlFor="name"
                className="text-sm font-semibold text-gray-700"
              >
                Nom *
              </label>
              <input
                type="text"
                id="name"
                placeholder="Votre nom"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
                className="rounded-lg border border-gray-300 px-3 py-2 text-sm"
              />
            </div>

            <div className="flex flex-col gap-1">
              <label
                htmlFor="prenom"
                className="text-sm font-semibold text-gray-700"
              >
                Prénom *
              </label>
              <input
                type="text"
                id="prenom"
                placeholder="Votre prénom"
                value={prenom}
                onChange={(e) => setPrenom(e.target.value)}
                required
                className="rounded-lg border border-gray-300 px-3 py-2 text-sm"
              />
            </div>

            <div className="flex flex-col gap-1">
              <label
                htmlFor="email"
                className="text-sm font-semibold text-gray-700"
              >
                Email *
              </label>
              <input
                type="email"
                id="email"
                placeholder="votre@email.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                className="rounded-lg border border-gray-300 px-3 py-2 text-sm"
              />
            </div>

            <div className="flex flex-col gap-1">
              <label
                htmlFor="password"
                className="text-sm font-semibold text-gray-700"
              >
                Mot de passe *
              </label>
              <input
                type="password"
                id="password"
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                className="rounded-lg border border-gray-300 px-3 py-2 text-sm"
              />
            </div>

            <div className="flex gap-2">
              <button
                type="submit"
                disabled={loading}
                className="rounded-lg bg-brand px-4 py-2.5 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-60"
              >
                {loading ? "Création..." : "Créer"}
              </button>
              <button
                type="button"
                onClick={annuler}
                className="rounded-lg border border-gray-300 px-4 py-2.5 text-sm font-semibold"
              >
                Annuler
              </button>
            </div>
          </form>
        </aside>
      )}
    </div>
  );
}
