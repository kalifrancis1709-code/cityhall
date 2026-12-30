import { useLocation, useNavigate } from "react-router";
import { QRCodeSVG } from "qrcode.react";
import { useState } from "react";

type DonneesQuittance = {
  encaissement: {
    id: string;
    montant: number;
  };
  quittance: {
    numero: string;
    jetonVerification: string;
  };
  contribuable: {
    nom: string;
    code: string;
  };
  creance: {
    periode: string;
    taxe: {
      libelle: string;
    };
  };
};

export default function Quittance() {
  const location = useLocation();
  const navigate = useNavigate();

  const [chargement, setChargement] = useState(false);
  const [erreur, setErreur] = useState("");

  const donnees = location.state as DonneesQuittance | null;

  if (!donnees?.quittance || !donnees?.encaissement) {
    return (
      <div className="min-h-screen bg-page p-5">
        <p className="text-ink">Aucune quittance à afficher.</p>
        <button
          onClick={() => navigate("/contribuables")}
          className="mt-4 rounded-lg bg-brand px-4 py-3 text-white"
        >
          Retour aux contribuables
        </button>
      </div>
    );
  }

  const montant = donnees.encaissement.montant;

  const adresseVerification = `${window.location.origin}/verifier/${donnees.quittance.jetonVerification}`;

  async function telechargerPDF() {
    setErreur("");
    setChargement(true);

    try {
      const token = localStorage.getItem("token");

      const reponse = await fetch(
        `http://localhost:3000/api/quittances/${donnees.quittance.numero}/pdf`,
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
      setErreur(
        error instanceof Error ? error.message : "Une erreur est survenue.",
      );
    } finally {
      setChargement(false);
    }
  }

  return (
    <div className="min-h-screen bg-page px-3 py-5 sm:px-6">
      <div className="mx-auto max-w-lg overflow-hidden rounded-2xl bg-surface shadow-sm">
        <header className="bg-brand px-5 py-4 text-white">
          <h1 className="text-xl font-bold">Quittance émise</h1>
          <p className="mt-1 text-sm">Remettez-la au contribuable</p>
        </header>

        <div className="p-4 sm:p-5">
          <div className="border border-dashed border-border p-4 text-center">
            <p className="font-semibold text-ink">MAIRIE DE [COMMUNE]</p>
            <p className="text-sm text-secondary">Recette municipale</p>

            <div className="my-4 border-y border-dashed border-border py-3">
              <h2 className="text-xl font-bold text-ink">
                N° {donnees.quittance.numero}
              </h2>
              <p className="mt-1 text-sm text-secondary">
                {new Date().toLocaleString("fr-FR")}
              </p>
            </div>

            <div className="space-y-2 text-left text-sm text-ink">
              <p>
                <strong>Contribuable :</strong> {donnees.contribuable.nom}
              </p>
              <p>
                <strong>Code :</strong> {donnees.contribuable.code}
              </p>
              <p>
                <strong>Taxe :</strong> {donnees.creance.taxe.libelle}
              </p>
              <p>
                <strong>Période :</strong> {donnees.creance.periode}
              </p>
            </div>

            <div className="my-5 border-y border-dashed border-border py-4">
              <p className="text-2xl font-bold text-ink">
                {montant.toLocaleString("fr-FR")} FCFA
              </p>
            </div>

            <div className="flex flex-col items-center gap-3">
              <QRCodeSVG value={adresseVerification} size={150} />
              <p className="max-w-xs text-sm text-secondary">
                Vérifiez cette quittance en scannant le code.
              </p>
            </div>
          </div>

          {erreur && (
            <p className="mt-3 rounded-lg bg-red-50 p-3 text-sm text-red-700">
              {erreur}
            </p>
          )}

          <div className="mt-4 flex flex-col gap-3 sm:flex-row">
            <button
              type="button"
              onClick={telechargerPDF}
              disabled={chargement}
              className="min-h-12 flex-1 rounded-lg border border-border px-4 py-3 font-semibold text-ink disabled:opacity-50"
            >
              {chargement ? "Téléchargement..." : "Partager (PDF)"}
            </button>

            <button
              type="button"
              onClick={() => navigate("/contribuables")}
              className="min-h-12 flex-1 rounded-lg bg-brand px-4 py-3 font-semibold text-white"
            >
              Nouvel encaissement
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
