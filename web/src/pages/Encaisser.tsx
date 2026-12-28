import { useState } from "react";
import { useLocation, useNavigate, useParams } from "react-router";

type Creance = {
  id: string;
  periode: string;
  montantDu: number;
  montantPaye: number;
  contribuable: {
    nom: string;
    code: string;
    adresse?: string;
  };
  taxe: {
    libelle: string;
  };
};

export default function Encaisser() {
  const navigate = useNavigate();
  const location = useLocation();
  const { creanceId } = useParams();

  const creance = location.state?.creance as Creance | undefined;

  const [montant, setMontant] = useState("");
  const [chargement, setChargement] = useState(false);
  const [erreur, setErreur] = useState("");

  const resteAPayer = creance ? creance.montantDu - creance.montantPaye : 0;

  async function validerEncaissement() {
    if (!creance || (!creanceId && !creance.id)) {
      setErreur("Aucune créance sélectionnée.");
      return;
    }

    const montantRecu = Number(montant);

    if (!montantRecu || montantRecu <= 0) {
      setErreur("Veuillez saisir un montant valide.");
      return;
    }

    if (montantRecu > resteAPayer) {
      setErreur("Le montant dépasse le reste à payer.");
      return;
    }

    setChargement(true);
    setErreur("");

    try {
      const token = localStorage.getItem("token");

      const reponse = await fetch("http://localhost:3000/api/encaissements", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          creanceId: creanceId || creance.id,
          montant: montantRecu,
        }),
      });

      const donnees = await reponse.json();

      if (!reponse.ok) {
        throw new Error(
          donnees.message || "Impossible d'enregistrer le paiement.",
        );
      }

      navigate("/quittance", {
        state: {
          encaissement: donnees.encaissement,
          quittance: donnees.quittance,
          contribuable: creance.contribuable,
          taxe: creance.taxe,
          periode: creance.periode,
        },
      });
    } catch (error) {
      setErreur(
        error instanceof Error ? error.message : "Une erreur est survenue.",
      );
    } finally {
      setChargement(false);
    }
  }

  if (!creance) {
    return (
      <div className="mx-auto max-w-xl p-5">
        <div className="rounded-xl border border-border bg-surface p-5">
          <h1 className="text-xl font-bold text-ink">
            Aucune créance sélectionnée
          </h1>
          <p className="mt-2 text-sm text-secondary">
            Retournez à la liste des créances pour choisir celle à régler.
          </p>
          <button
            onClick={() => navigate(-1)}
            className="mt-4 h-12 w-full rounded-lg bg-brand font-semibold text-white"
          >
            Retour
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto w-full max-w-xl space-y-5 p-3 sm:p-5">
      <header className="rounded-xl bg-brand p-5 text-white shadow-sm">
        <p className="text-sm text-white/80">Recette municipale</p>
        <h1 className="mt-1 text-2xl font-bold">Encaisser</h1>
        <p className="mt-2 text-sm text-white/90">
          {creance.contribuable.nom} · {creance.contribuable.code}
        </p>
      </header>

      <section className="space-y-3">
        <h2 className="text-lg font-semibold text-ink">Créance à régler</h2>

        <div className="rounded-xl border border-border bg-surface p-4">
          <h3 className="font-semibold text-ink">{creance.taxe.libelle}</h3>
          <p className="mt-1 text-sm text-secondary">
            Période : {creance.periode}
          </p>

          <div className="mt-4 flex justify-between text-sm">
            <span className="text-secondary">Montant dû</span>
            <span className="font-medium text-ink">
              {creance.montantDu.toLocaleString("fr-FR")} FCFA
            </span>
          </div>

          <div className="mt-2 flex justify-between text-sm">
            <span className="text-secondary">Déjà payé</span>
            <span className="font-medium text-ink">
              {creance.montantPaye.toLocaleString("fr-FR")} FCFA
            </span>
          </div>

          <div className="mt-3 border-t border-border pt-3">
            <p className="text-sm text-secondary">Reste à payer</p>
            <p className="text-2xl font-bold text-brand">
              {resteAPayer.toLocaleString("fr-FR")} FCFA
            </p>
          </div>
        </div>
      </section>

      <section className="space-y-3 rounded-xl border border-border bg-surface p-4">
        <h2 className="text-lg font-semibold text-ink">Détails du paiement</h2>

        <label htmlFor="montant" className="block text-sm font-medium text-ink">
          Montant reçu (FCFA)
        </label>

        <input
          id="montant"
          type="number"
          inputMode="numeric"
          min="1"
          max={resteAPayer}
          value={montant}
          onChange={(e) => setMontant(e.target.value)}
          placeholder="Saisissez le montant"
          className="h-12 w-full rounded-lg border border-border bg-surface px-3 text-ink outline-none focus:border-brand focus:ring-2 focus:ring-brand/20"
        />

        <p className="text-xs text-secondary">
          Le montant ne doit pas dépasser le reste à payer.
        </p>
      </section>

      <div className="rounded-xl border border-amber-200 bg-badge p-4 text-sm text-badge-text">
        <p className="font-semibold">Attention : action définitive</p>
        <p className="mt-1">
          Un encaissement validé ne peut plus être modifié. Seul le receveur
          peut procéder à son annulation.
        </p>
      </div>

      {erreur && (
        <p className="rounded-lg bg-red-50 p-3 text-sm text-red-700">
          {erreur}
        </p>
      )}

      <button
        type="button"
        onClick={validerEncaissement}
        disabled={chargement || !montant || Number(montant) <= 0}
        className="h-12 w-full rounded-lg bg-brand px-4 font-semibold text-white shadow-sm hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
      >
        {chargement ? "Enregistrement..." : "Valider l'encaissement"}
      </button>
    </div>
  );
}
