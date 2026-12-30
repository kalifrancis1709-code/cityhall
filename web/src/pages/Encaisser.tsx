import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router";

type Creance = {
  id: string;
  periode: string;
  montantDu: number;
  montantPaye: number;
  taxe: {
    libelle: string;
  };
};

type Contribuable = {
  id: string;
  code: string;
  nom: string;
  responsableNom?: string;
  creances: Creance[];
};

export default function Encaisser() {
  const { code } = useParams();
  const navigate = useNavigate();

  const [contribuable, setContribuable] = useState<Contribuable | null>(null);
  const [creanceId, setCreanceId] = useState("");
  const [montant, setMontant] = useState("");
  const [chargement, setChargement] = useState(true);
  const [envoi, setEnvoi] = useState(false);
  const [erreur, setErreur] = useState("");

  const token = localStorage.getItem("token");

  useEffect(() => {
    async function chargerContribuable() {
      try {
        const reponse = await fetch(
          `http://localhost:3000/api/contribuables/${code}`,
          {
            headers: {
              Authorization: `Bearer ${token}`,
            },
          },
        );

        if (!reponse.ok) {
          throw new Error("Impossible de charger le contribuable.");
        }

        const donnees = await reponse.json();

        setContribuable(donnees);

        const premiereCreance = donnees.creances?.find(
          (c: Creance) => c.montantDu > c.montantPaye,
        );

        if (premiereCreance) {
          setCreanceId(premiereCreance.id);
          setMontant(
            String(premiereCreance.montantDu - premiereCreance.montantPaye),
          );
        }
      } catch (error) {
        setErreur(
          error instanceof Error ? error.message : "Une erreur est survenue.",
        );
      } finally {
        setChargement(false);
      }
    }

    if (code) {
      chargerContribuable();
    } else {
      setChargement(false);
    }
  }, [code, token]);

  const creanceChoisie = contribuable?.creances.find(
    (creance) => creance.id === creanceId,
  );

  const reste = creanceChoisie
    ? creanceChoisie.montantDu - creanceChoisie.montantPaye
    : 0;

  function choisirCreance(creance: Creance) {
    setCreanceId(creance.id);
    setMontant(String(creance.montantDu - creance.montantPaye));
    setErreur("");
  }

  async function validerEncaissement() {
    setErreur("");

    const montantRecu = Number(montant);

    if (!creanceChoisie) {
      setErreur("Choisissez une créance à régler.");
      return;
    }

    if (!montantRecu || montantRecu <= 0) {
      setErreur("Saisissez un montant valide.");
      return;
    }

    if (montantRecu > reste) {
      setErreur("Le montant dépasse le reste à payer.");
      return;
    }

    if (!window.confirm("Confirmer définitivement cet encaissement ?")) {
      return;
    }

    setEnvoi(true);

    try {
      const reponse = await fetch("http://localhost:3000/api/encaissements", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          creanceId: creanceChoisie.id,
          montant: montantRecu,
        }),
      });

      const donnees = await reponse.json();

      if (!reponse.ok) {
        throw new Error(
          donnees.message || "L'encaissement n'a pas pu être enregistré.",
        );
      }

      navigate("/quittance", {
        state: {
          encaissement: donnees.encaissement,
          quittance: donnees.quittance,
          contribuable,
          creance: creanceChoisie,
        },
      });
    } catch (error) {
      setErreur(
        error instanceof Error ? error.message : "Une erreur est survenue.",
      );
    } finally {
      setEnvoi(false);
    }
  }

  if (chargement) {
    return <p className="p-6 text-secondary">Chargement...</p>;
  }

  if (!contribuable) {
    return (
      <p className="p-6 text-red-700">
        {erreur || "Contribuable introuvable."}
      </p>
    );
  }

  const creancesImpayees = contribuable.creances.filter(
    (creance) => creance.montantDu > creance.montantPaye,
  );

  return (
    <div className="min-h-screen bg-page px-3 py-5 sm:px-6">
      <div className="mx-auto max-w-lg overflow-hidden rounded-2xl bg-surface shadow-sm">
        <header className="bg-brand px-5 py-4 text-white">
          <h1 className="text-xl font-bold">Encaisser</h1>
          <p className="mt-1 text-sm">
            {contribuable.nom || contribuable.responsableNom}
            {" · "}
            {contribuable.code}
          </p>
        </header>

        <div className="space-y-5 p-4 sm:p-5">
          <section>
            <h2 className="mb-3 font-semibold text-ink">Créance à régler</h2>

            {creancesImpayees.length === 0 ? (
              <p className="rounded-lg bg-card p-4 text-sm text-secondary">
                Ce contribuable n'a aucune créance impayée.
              </p>
            ) : (
              <div className="space-y-2">
                {creancesImpayees.map((creance) => {
                  const montantRestant =
                    creance.montantDu - creance.montantPaye;

                  return (
                    <button
                      key={creance.id}
                      type="button"
                      onClick={() => choisirCreance(creance)}
                      className={`flex min-h-16 w-full items-center justify-between rounded-xl border p-3 text-left ${
                        creanceId === creance.id
                          ? "border-brand bg-card"
                          : "border-border bg-surface"
                      }`}
                    >
                      <div>
                        <p className="font-semibold text-ink">
                          {creance.taxe.libelle}
                        </p>
                        <p className="text-sm text-secondary">
                          {creance.periode}
                        </p>
                      </div>

                      <span className="font-bold text-ink">
                        {montantRestant.toLocaleString("fr-FR")} FCFA
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </section>

          {creancesImpayees.length > 0 && (
            <>
              <section>
                <label
                  htmlFor="montant"
                  className="mb-2 block text-sm font-semibold text-ink"
                >
                  Montant reçu (FCFA) *
                </label>

                <input
                  id="montant"
                  type="number"
                  inputMode="numeric"
                  min="1"
                  max={reste}
                  value={montant}
                  onChange={(e) => setMontant(e.target.value)}
                  className="min-h-12 w-full rounded-lg border border-border px-3 text-lg font-semibold text-ink outline-none focus:border-brand"
                />

                <p className="mt-1 text-sm text-secondary">
                  Reste à payer : {reste.toLocaleString("fr-FR")} FCFA
                </p>
              </section>

              <section>
                <label
                  htmlFor="mode"
                  className="mb-2 block text-sm font-semibold text-ink"
                >
                  Mode de paiement
                </label>

                <select
                  id="mode"
                  defaultValue="especes"
                  disabled
                  className="min-h-12 w-full rounded-lg border border-border bg-menu px-3 text-ink"
                >
                  <option value="especes">Espèces</option>
                </select>
                <p className="mt-1 text-xs text-secondary">
                  Le backend actuel enregistre le mode Espèces par défaut.
                </p>
              </section>

              <div className="rounded-lg bg-badge p-3 text-sm text-badge-text">
                Action définitive : un encaissement validé ne peut plus être
                modifié. Seul le receveur peut l'annuler.
              </div>

              {erreur && (
                <p className="rounded-lg bg-red-50 p-3 text-sm text-red-700">
                  {erreur}
                </p>
              )}

              <button
                type="button"
                onClick={validerEncaissement}
                disabled={envoi || !creanceChoisie}
                className="min-h-12 w-full rounded-lg bg-brand px-4 py-3 font-semibold text-white disabled:cursor-not-allowed disabled:opacity-50"
              >
                {envoi
                  ? "Enregistrement..."
                  : `Valider ${Number(montant || 0).toLocaleString("fr-FR")} FCFA`}
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
