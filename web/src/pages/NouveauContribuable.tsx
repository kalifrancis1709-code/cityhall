import { useState, type FormEvent } from "react";

const API_URL = import.meta.env.VITE_API_URL ?? "http://localhost:3000";

type TypeEntite = "PERSONNE_PHYSIQUE" | "ENTREPRISE";

export default function NouveauContribuable() {
  const [type, setType] = useState<TypeEntite>("PERSONNE_PHYSIQUE");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);
    setError(null);
    setSuccess(false);

    const form = event.currentTarget;
    const data = Object.fromEntries(new FormData(form));

    const payload = {
      type,
      nom: data.nom,
      activite: data.activite,
      telephone: data.telephone,
      zone: data.zone,
      repere: data.repere || undefined,
      identifiant: data.identifiant || undefined,
    };

    try {
      const response = await fetch(`${API_URL}/contribuables`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      if (!response.ok) {
        const body = await response.json().catch(() => null);
        const message = Array.isArray(body?.message)
          ? body.message.join(", ")
          : body?.message;
        throw new Error(message ?? "Erreur lors de la création du contribuable");
      }

      setSuccess(true);
      form.reset();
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
        {/* En-tête */}
        <header className="py-4 bg-brand">
          <h1 className="mx-6 text-surface font-bold text-[18px]">
            Nouveau contribuable
          </h1>
          <p className="mx-6 text-page text-[14px]">
            Sera validé par votre superviseur
          </p>
        </header>

        {/* Sélection de l'entité */}
        <div className="grid grid-cols-2 mx-6 mt-5 rounded-md border border-border overflow-hidden">
          <button
            type="button"
            className={tabClass(type === "PERSONNE_PHYSIQUE")}
            onClick={() => setType("PERSONNE_PHYSIQUE")}
          >
            Personne physique
          </button>
          <button
            type="button"
            className={tabClass(type === "ENTREPRISE")}
            onClick={() => setType("ENTREPRISE")}
          >
            Entreprise
          </button>
        </div>

        {/* Formulaire */}
        <form onSubmit={handleSubmit} className="flex flex-col mx-6">
          <label htmlFor="nom" className="mt-3 mb-1">
            Nom et prénoms *
          </label>
          <input
            type="text"
            id="nom"
            name="nom"
            required
            placeholder="Mensah Afi"
            className="p-2 rounded-md border border-border placeholder:text-ink"
          />

          <label htmlFor="activite" className="mt-3 mb-1">
            Activité *
          </label>
          <select
            id="activite"
            name="activite"
            required
            defaultValue=""
            className="p-2 rounded-md border border-border text-ink"
          >
            <option value="" disabled>
              Choisir une activité
            </option>
            <option value="commerce_tissus">Commerce de tissus</option>
            <option value="centre_formation">Centre de formation</option>
            <option value="promoteur_immobilier">Promoteur immobilier</option>
          </select>

          <label htmlFor="telephone" className="mt-3 mb-1">
            Téléphone *
          </label>
          <input
            type="tel"
            id="telephone"
            name="telephone"
            required
            placeholder="+228 90 12 34 21"
            className="p-2 rounded-md border border-border placeholder:text-ink"
          />

          <label htmlFor="zone" className="mt-3 mb-1">
            Zone *
          </label>
          <select
            id="zone"
            name="zone"
            required
            defaultValue=""
            className="p-2 rounded-md border border-border text-ink"
          >
            <option value="" disabled>
              Choisir une zone
            </option>
            <option value="grand_marche">Grand marché</option>
            <option value="assiyeye">Assiyéyé</option>
            <option value="kegue">Kégué</option>
          </select>

          <label htmlFor="repere" className="mt-3 mb-1">
            Repère / n° d'étal
          </label>
          <input
            type="text"
            id="repere"
            name="repere"
            placeholder="Allée B, étal 112"
            className="p-2 rounded-md border border-border placeholder:text-ink"
          />

          <label htmlFor="identifiant" className="mt-3 mb-1">
            Pièce d'identité
          </label>
          <input
            type="text"
            id="identifiant"
            name="identifiant"
            placeholder="Facultatif"
            className="p-2 rounded-md border border-border"
          />

          {error && <p className="mt-3 text-rejected text-sm">{error}</p>}
          {success && (
            <p className="mt-3 text-sm">
              Fiche enregistrée, en attente de validation.
            </p>
          )}

          {/* Bouton d'enregistrement */}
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