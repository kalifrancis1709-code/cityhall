import { useEffect, useState, type FormEvent } from "react";
import { useNavigate } from "react-router";


const API_URL = import.meta.env.VITE_API_URL ?? "http://localhost:3000";

type TypeEntite = "personne_physique" | "entreprise";
type Ref = { id: string; nom: string };

function useRefs(path: string) {
  // {zones.map((z) => (
  //   <option key={z.id} value={z.id}>{z.name}</option>
  // ))}
  const [items, setItems] = useState<Ref[]>([]);
  useEffect(() => {
    fetch(`${API_URL}/${path}`)
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then(setItems)
      .catch(() => setItems([]));
  }, [path]);
  return items;
}

export default function NouveauContribuable() {
  const navigate = useNavigate();
  const [type, setType] = useState<TypeEntite>("personne_physique");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const zones = useRefs("zones");
  const activites = useRefs("activites");

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setLoading(true);

    const data = Object.fromEntries(new FormData(e.currentTarget));

    const payload = {
      type,
      nom: data.nom,
      responsableNom:
        type === "entreprise" ? data.responsableNom || undefined : undefined,
      telephone: data.telephone,
      zoneId: data.zoneId,
      activiteId: data.activiteId,
      adresse: data.adresse || undefined,
      pieceIdentite: data.pieceIdentite || undefined,
    };

    try {
      const res = await fetch(`${API_URL}/contribuables`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      if (!res.ok) {
        const body = await res.json().catch(() => null);
        const msg = Array.isArray(body?.message)
          ? body.message.join(", ")
          : body?.message;
        throw new Error(msg ?? "Erreur lors de l'enregistrement");
      }

      navigate("/contribuables");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erreur réseau");
    } finally {
      setLoading(false);
    }
  }

  const tabClass = (active: boolean) =>
    `p-2 ${active ? "bg-brand text-surface" : ""}`;

  return (
    <div className="flex flex-col bg-surface min-h-screen text-secondary items-center md:bg-page md:justify-center md:py-8">
      <div className="w-full bg-surface md:rounded-lg md:overflow-hidden md:w-[40rem]">
        <header className="py-4 bg-brand">
          <h1 className="mx-6 text-surface font-bold text-[18px]">
            Nouveau contribuable
          </h1>
          <p className="mx-6 text-page text-[14px]">
            Sera validé par votre superviseur
          </p>
        </header>

        <div className="grid grid-cols-2 mx-6 mt-5 rounded-md border border-border overflow-hidden">
          <button
            type="button"
            className={tabClass(type === "personne_physique")}
            onClick={() => setType("personne_physique")}
          >
            Personne physique
          </button>
          <button
            type="button"
            className={tabClass(type === "entreprise")}
            onClick={() => setType("entreprise")}
          >
            Entreprise
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col mx-6">
          <label htmlFor="nom" className="mt-3 mb-1">
            {type === "entreprise" ? "Nom de l'entreprise *" : "Nom et prénoms *"}
          </label>
          <input
            type="text" id="nom" name="nom" required
            placeholder="Mensah Afi"
            className="p-2 rounded-md border border-border placeholder:text-ink"
          />

          {type === "entreprise" && (
            <>
              <label htmlFor="responsableNom" className="mt-3 mb-1">
                Nom du responsable *
              </label>
              <input
                type="text" id="responsableNom" name="responsableNom" required
                className="p-2 rounded-md border border-border"
              />
            </>
          )}

          <label htmlFor="activiteId" className="mt-3 mb-1">Activité *</label>
          <select
            id="activiteId" name="activiteId" required defaultValue=""
            className="p-2 rounded-md border border-border text-ink"
          >
            <option value="" disabled>Choisir une activité</option>
            {activites.map((a) => (
              <option key={a.id} value={a.id}>{a.nom}</option>
            ))}
          </select>

          <label htmlFor="telephone" className="mt-3 mb-1">Téléphone *</label>
          <input
            type="tel" id="telephone" name="telephone" required
            placeholder="+228 90 12 34 21"
            className="p-2 rounded-md border border-border placeholder:text-ink"
          />

          <label htmlFor="zoneId" className="mt-3 mb-1">Zone *</label>
          <select
            id="zoneId" name="zoneId" required defaultValue=""
            className="p-2 rounded-md border border-border text-ink"
          >
            <option value="" disabled>Choisir une zone</option>
            {zones.map((z) => (
              <option key={z.id} value={z.id}>{z.nom}</option>
            ))}
          </select>

          <label htmlFor="adresse" className="mt-3 mb-1">Repère / n° d'étal</label>
          <input
            type="text" id="adresse" name="adresse"
            placeholder="Allée B, étal 112"
            className="p-2 rounded-md border border-border placeholder:text-ink"
          />

          <label htmlFor="pieceIdentite" className="mt-3 mb-1">Pièce d'identité</label>
          <input
            type="text" id="pieceIdentite" name="pieceIdentite"
            placeholder="Facultatif"
            className="p-2 rounded-md border border-border"
          />

          {error && <p className="mt-3 text-rejected text-sm">{error}</p>}

          <button
            type="submit"
            disabled={loading}
            className="text-surface font-bold bg-rejected my-3 p-2 cursor-pointer rounded-md disabled:opacity-60"
          >
            {loading ? "Enregistrement…" : "Enregistrer la fiche"}
          </button>
        </form>
      </div>
    </div>
  );
}