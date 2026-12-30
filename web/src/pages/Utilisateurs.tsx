import { useEffect, useState } from "react";
import { useNavigate } from "react-router";

type Utilisateur = {
  id: number;
  firstName: string;
  lastName: string;
  email: string;
  role: string;
  zoneId?: number | null;
};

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
  const [panneauOuvert, setPanneauOuvert] = useState(false);
  const [rechargement, setRechargement] = useState(0);

  const [role, setRole] = useState("cityhall_user");
  const [zoneId, setZoneId] = useState("");
  const [editUser, setEditUser] = useState<number | null>(null);

  const navigate = useNavigate();

  useEffect(() => {
    const token = localStorage.getItem("token");
    if (!token) {
      navigate("/login");
      return;
    }

    async function charger() {
      try {
        const res = await fetch("http://localhost:3000/api/users", {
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

    const token = localStorage.getItem("token");

    const donnees: {
      email: string;
      firstName: string;
      lastName: string;
      role: string;
      password?: string;
      zoneId?: number;
    } = {
      email,
      firstName: name,
      lastName: prenom,
      role,
    };

    if (zoneId.trim() !== "") {
      donnees.zoneId = Number(zoneId);
    }
    if (!editUser) {
      donnees.password = password;
    }

    try {
      const url = editUser
        ? `http://localhost:3000/api/users/${editUser}`
        : "http://localhost:3000/api/users";

      const res = await fetch(url, {
        method: editUser ? "PATCH" : "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(donnees),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(
          data.message || "Impossible d'enregistrer l'utilisateur",
        );
      }

      annuler();
      setRechargement((n) => n + 1);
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
    setRole("cityhall_user");
    setZoneId("");
    setEditUser(null);
    setError("");
    setPanneauOuvert(false);
  };

  const ouvrirCreation = () => {
    annuler();
    setPanneauOuvert(true);
  };

  const ouvrirModification = (u: Utilisateur) => {
    setName(u.firstName);
    setPrenom(u.lastName);
    setEmail(u.email);
    setRole(u.role);
    setZoneId(u.zoneId ? String(u.zoneId) : "");
    setPassword("");
    setEditUser(u.id);
    setError("");
    setPanneauOuvert(true);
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
            onClick={ouvrirCreation}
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

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-menu text-xs font-bold text-gray-500">
              <tr>
                <th className="px-3 py-2">Nom</th>
                <th className="px-3 py-2">Email</th>
                <th className="px-3 py-2">Rôle</th>
                <th className="px-3 py-2">Action</th>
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
                      {u.role === "admin" ? "Administrateur" : "Agent"}
                    </span>
                  </td>
                  <td className="px-3 py-3">
                    <button
                      type="button"
                      onClick={() => ouvrirModification(u)}
                      className="text-blue-600"
                    >
                      Modifier
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <p className="mt-3 text-sm text-gray-500">
          {visibles.length} utilisateur{visibles.length > 1 ? "s" : ""}
        </p>
      </section>

      {panneauOuvert && (
        <aside className="w-full border-t border-gray-200 p-5 lg:w-80 lg:border-l lg:border-t-0">
          <h2 className="mb-4 text-lg font-bold">
            {editUser ? "Modifier l'utilisateur" : "Nouvel utilisateur"}
          </h2>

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

            {!editUser && (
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
            )}

            <div className="flex flex-col gap-1">
              <label
                htmlFor="role"
                className="text-sm font-semibold text-gray-700"
              >
                Rôle
              </label>
              <select
                id="role"
                value={role}
                onChange={(e) => setRole(e.target.value)}
                className="rounded-lg border border-gray-300 px-3 py-2 text-sm"
              >
                <option value="cityhall_user">Agent</option>
                <option value="admin">Administrateur</option>
              </select>
            </div>

            <div className="flex flex-col gap-1">
              <label
                htmlFor="zoneId"
                className="text-sm font-semibold text-gray-700"
              >
                Identifiant de la zone
              </label>
              <input
                type="number"
                id="zoneId"
                value={zoneId}
                onChange={(e) => setZoneId(e.target.value)}
                className="rounded-lg border border-gray-300 px-3 py-2 text-sm"
              />
            </div>

            <div className="flex gap-2">
              <button
                type="submit"
                disabled={loading}
                className="rounded-lg bg-brand px-4 py-2.5 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-60"
              >
                {loading
                  ? "Enregistrement..."
                  : editUser
                    ? "Enregistrer"
                    : "Créer"}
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
