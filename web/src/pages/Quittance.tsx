import { useLocation, useNavigate } from "react-router";
import { QRCodeSVG } from "qrcode.react";

type DonneesQuittance = {
  encaissement: {
    id: string;
    montant: number;
  };
  quittance: {
    id: string;
    numero: string;
    jetonVerification?: string;
  };
  contribuable: {
    nom: string;
    code: string;
    adresse?: string;
  };
  taxe: {
    libelle: string;
  };
  periode: string;
};

export default function Quittance() {
  const navigate = useNavigate();
  const location = useLocation();

  const donnees = location.state as DonneesQuittance | null;

  async function telechargerPDF() {
    if (!donnees?.quittance?.numero) return;

    try {
      const token = localStorage.getItem("token");

      const reponse = await fetch(
        `http://localhost:3000/api/quittances/${encodeURIComponent(
          donnees.quittance.numero,
        )}/pdf`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        },
      );

      if (!reponse.ok) {
        throw new Error("Impossible de télécharger la quittance.");
      }

      const fichier = await reponse.blob();
      const url = window.URL.createObjectURL(fichier);

      const lien = document.createElement("a");
      lien.href = url;
      lien.download = `${donnees.quittance.numero}.pdf`;
      lien.click();

      window.URL.revokeObjectURL(url);
    } catch (error) {
      alert(
        error instanceof Error ? error.message : "Une erreur est survenue.",
      );
    }
  }

  if (!donnees) {
    return (
      <div className="mx-auto max-w-xl p-5">
        <div className="rounded-xl border border-border bg-surface p-5">
          <h1 className="text-xl font-bold text-ink">Quittance indisponible</h1>
          <p className="mt-2 text-sm text-secondary">
            Aucune information de paiement n'a été transmise.
          </p>
          <button
            onClick={() => navigate("/encaisser")}
            className="mt-4 h-12 w-full rounded-lg bg-brand font-semibold text-white"
          >
            Retour aux encaissements
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto w-full max-w-xl space-y-5 p-3 sm:p-5">
      <header className="rounded-xl bg-brand p-5 text-center text-white shadow-sm">
        <h1 className="text-2xl font-bold">Quittance émise</h1>
        <p className="mt-1 text-sm text-white/80">
          Paiement enregistré avec succès
        </p>
      </header>

      <div className="rounded-xl border border-border bg-surface p-4 shadow-sm sm:p-6">
        <div className="border-b border-dashed border-border pb-4 text-center">
          <h2 className="text-xl font-bold text-ink">MAIRIE DE [COMMUNE]</h2>
          <p className="mt-1 text-sm text-secondary">Recette municipale</p>
        </div>

        <div className="space-y-2 border-b border-dashed border-border py-4 text-center">
          <p className="text-sm text-secondary">Numéro de quittance</p>
          <h3 className="text-xl font-bold text-brand">
            {donnees.quittance.numero}
          </h3>
          <p className="text-sm text-secondary">
            {new Date().toLocaleString("fr-FR")}
          </p>
        </div>

        <div className="space-y-3 border-b border-dashed border-border py-4 text-sm">
          <div className="flex justify-between gap-3">
            <span className="text-secondary">Contribuable</span>
            <span className="text-right font-medium text-ink">
              {donnees.contribuable.nom}
            </span>
          </div>

          <div className="flex justify-between gap-3">
            <span className="text-secondary">Adresse</span>
            <span className="text-right font-medium text-ink">
              {donnees.contribuable.adresse || "Non renseignée"}
            </span>
          </div>

          <div className="flex justify-between gap-3">
            <span className="text-secondary">Code</span>
            <span className="text-right font-medium text-ink">
              {donnees.contribuable.code}
            </span>
          </div>

          <div className="flex justify-between gap-3">
            <span className="text-secondary">Taxe</span>
            <span className="text-right font-medium text-ink">
              {donnees.taxe.libelle}
            </span>
          </div>

          <div className="flex justify-between gap-3">
            <span className="text-secondary">Période</span>
            <span className="text-right font-medium text-ink">
              {donnees.periode}
            </span>
          </div>
        </div>

        <div className="space-y-2 border-b border-dashed border-border py-4">
          <p className="text-sm text-secondary">Montant payé</p>
          <p className="text-3xl font-bold text-brand">
            {donnees.encaissement.montant.toLocaleString("fr-FR")} FCFA
          </p>
        </div>

        <div className="flex flex-col items-center gap-3 py-5">
          {donnees.quittance.jetonVerification ? (
            <QRCodeSVG
              value={donnees.quittance.jetonVerification}
              size={150}
              level="M"
            />
          ) : (
            <p className="text-center text-xs text-secondary">
              Le jeton de vérification n'est pas disponible dans la réponse.
            </p>
          )}

          <p className="text-center text-xs text-secondary">
            Code de vérification de la quittance.
          </p>
        </div>

        <p className="border-t border-dashed border-border pt-4 text-center text-xs text-secondary">
          Merci pour votre paiement.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <button
          type="button"
          onClick={telechargerPDF}
          className="h-12 rounded-lg border border-border bg-surface px-4 font-semibold text-ink shadow-sm hover:bg-page"
        >
          Télécharger le PDF
        </button>

        <button
          type="button"
          onClick={() => navigate("/encaisser")}
          className="h-12 rounded-lg bg-brand px-4 font-semibold text-white shadow-sm hover:opacity-90"
        >
          Nouvel encaissement
        </button>
      </div>
    </div>
  );
}
