import { useEffect, useState } from "react";
import { Link, useParams } from "react-router";

const API_URL = import.meta.env.VITE_API_URL ?? "http://localhost:3000/api";
const LIST_PATH = "/contribuables";

type Statut = "a_valider" | "valide" | "rejete";

// Pas encore fournis par le backend : les sections s'affichent vides
type TaxLine = {
  name: string;
  rate: number; // en FCFA
  unit: "mois" | "an";
  origin: "auto" | "manuelle";
  since: string;
};

type ReceivableStatus = "retard" | "soldee" | "partielle";

type Receivable = {
  period: string;
  tax: string;
  due: number;
  paid: number;
  status: ReceivableStatus;
};

type Details = {
  id: string;
  code: string;
  type: "personne_physique" | "entreprise";
  nom: string;
  responsableNom: string;
  telephone: string;
  pieceIdentite?: string | null;
  adresse?: string | null;
  statut: Statut;
  motifRejet: string | null;
  zone: { id: string; nom: string };
  activite: { id: string; nom: string };
  taxes?: TaxLine[];
  receivables?: Receivable[];
};

const CONTRIBUABLE_STATUS: Record<Statut, { label: string; className: string }> = {
  a_valider: { label: "À valider", className: "bg-[#fdf1d6] text-[#8a5a00]" },
  valide: { label: "Validé", className: "bg-[#e3f3e8] text-[#0f6b52]" },
  rejete: { label: "Rejeté", className: "bg-[#fbe4e2] text-[#a12d24]" },
};

const STATUS_STYLES: Record<ReceivableStatus, { label: string; className: string }> = {
  retard: { label: "En retard", className: "bg-[#4a1f1c] text-[#f07a6e]" },
  soldee: { label: "Soldée", className: "bg-[#e3f3e8] text-[#0f6b52]" },
  partielle: { label: "Partielle", className: "bg-[#fbf3e2] text-[#8a5a16]" },
};

const focusRing =
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0f6b52]";

const outlineButton = `min-h-12 rounded-lg border border-[#b9c2bd] px-5 text-base font-bold transition-colors hover:bg-[#f1f3f2] ${focusRing}`;

const formatNumber = (n: number) =>
  new Intl.NumberFormat("fr-FR").format(n).replace(/\u202f/g, "\u00a0");

function BackLink() {
  return (
    <Link
      to={LIST_PATH}
      className={`-ml-2 mb-3 flex min-h-11 w-fit items-center gap-1 rounded-lg px-2 font-semibold text-[#0f6b52] hover:bg-[#f1f3f2] lg:hidden ${focusRing}`}
    >
      <svg
        viewBox="0 0 24 24"
        className="size-5"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <path d="M15 6l-6 6 6 6" />
      </svg>
      Contribuables
    </Link>
  );
}

export default function ContribuableFiches() {
  const { id } = useParams();

  const [taxpayer, setTaxpayer] = useState<Details | null>(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    if (!id) return;
    const controller = new AbortController();

    setLoading(true);
    setError(null);
    setNotFound(false);

    fetch(`${API_URL}/contribuables/${id}`, { signal: controller.signal })
      .then((res) => {
        if (res.status === 404 || res.status === 400) {
          setNotFound(true);
          return null;
        }
        if (!res.ok) throw new Error();
        return res.json() as Promise<Details>;
      })
      .then((data) => {
        if (data) setTaxpayer(data);
      })
      .catch((err) => {
        if (err.name !== "AbortError") {
          setError("Impossible de charger la fiche du contribuable.");
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });

    return () => controller.abort();
  }, [id, reloadKey]);

  const handleEdit = () => {
    // TODO : ouvrir le formulaire de modification (PATCH /contribuables/:id)
  };

  const handleManualTax = () => {
    // TODO : ouvrir le formulaire d'ajout d'une taxe manuelle
  };

  const handlePayments = () => {
    // TODO : naviguer vers l'historique des paiements
  };

  if (loading) {
    return (
      <section className="min-w-0 flex-1 px-4 py-5 sm:px-7 lg:py-8">
        <BackLink />
        <p className="text-[#5a675f]" aria-live="polite">
          Chargement…
        </p>
      </section>
    );
  }

  if (error) {
    return (
      <section className="min-w-0 flex-1 px-4 py-5 sm:px-7 lg:py-8">
        <BackLink />
        <p className="text-[#a12d24]">{error}</p>
        <button
          type="button"
          onClick={() => setReloadKey((k) => k + 1)}
          className={`${outlineButton} mt-4`}
        >
          Réessayer
        </button>
      </section>
    );
  }

  if (notFound || !taxpayer) {
    return (
      <section className="min-w-0 flex-1 px-4 py-5 sm:px-7 lg:py-8">
        <BackLink />
        <h2 className="text-2xl font-bold">Contribuable introuvable</h2>
        <p className="mt-2 text-[#5a675f]">
          Aucune fiche ne correspond à cet identifiant.
        </p>
        <Link
          to={LIST_PATH}
          className={`mt-5 hidden min-h-12 w-fit items-center rounded-lg border border-[#b9c2bd] px-5 font-bold hover:bg-[#f1f3f2] lg:inline-flex ${focusRing}`}
        >
          Retour à la liste
        </Link>
      </section>
    );
  }

  const taxes = taxpayer.taxes ?? [];
  const receivables = taxpayer.receivables ?? [];
  const statut = CONTRIBUABLE_STATUS[taxpayer.statut];
  const totalRemaining = receivables.reduce((sum, r) => sum + (r.due - r.paid), 0);

  return (
    <section className="min-w-0 flex-1 px-4 py-5 sm:px-7 lg:py-8">
      <BackLink />

      {/* En-tête */}
      <header className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          <p className="font-mono text-sm tracking-widest text-[#5a675f] sm:text-base">
            {taxpayer.code}
          </p>
          <h2 className="mt-1 text-2xl font-bold leading-tight break-words sm:text-[28px]">
            {taxpayer.nom}
          </h2>
        </div>
        <div className="flex items-center gap-3">
          <span
            className={`shrink-0 rounded-full px-3 py-1 text-sm font-bold ${statut.className}`}
          >
            {statut.label}
          </span>
          <button
            type="button"
            onClick={handleEdit}
            className={`${outlineButton} flex-1 sm:flex-none`}
          >
            Modifier
          </button>
        </div>
      </header>

      {taxpayer.statut === "rejete" && taxpayer.motifRejet && (
        <p className="mt-4 rounded-lg bg-[#fbe4e2] px-4 py-3 text-[#a12d24]">
          <span className="font-bold">Motif du rejet : </span>
          {taxpayer.motifRejet}
        </p>
      )}

      <dl className="mt-4 flex flex-col gap-1.5 text-base sm:flex-row sm:flex-wrap sm:gap-x-8 sm:text-[17px]">
        <div className="flex flex-wrap gap-x-2">
          <dt className="text-[#5a675f]">Type</dt>
          <dd>
            {taxpayer.type === "entreprise" ? "Entreprise" : "Personne physique"}
          </dd>
        </div>
        {taxpayer.type === "entreprise" && (
          <div className="flex flex-wrap gap-x-2">
            <dt className="text-[#5a675f]">Responsable</dt>
            <dd>{taxpayer.responsableNom}</dd>
          </div>
        )}
        <div className="flex flex-wrap gap-x-2">
          <dt className="text-[#5a675f]">Activité</dt>
          <dd>{taxpayer.activite?.nom}</dd>
        </div>
        <div className="flex flex-wrap gap-x-2">
          <dt className="text-[#5a675f]">Zone</dt>
          <dd>
            {taxpayer.zone?.nom}
            {taxpayer.adresse ? ` · ${taxpayer.adresse}` : ""}
          </dd>
        </div>
        <div className="flex flex-wrap gap-x-2">
          <dt className="text-[#5a675f]">Tél.</dt>
          <dd>
            <a href={`tel:${taxpayer.telephone}`} className="hover:underline">
              {taxpayer.telephone}
            </a>
          </dd>
        </div>
        {taxpayer.pieceIdentite && (
          <div className="flex flex-wrap gap-x-2">
            <dt className="text-[#5a675f]">Pièce d'identité</dt>
            <dd>{taxpayer.pieceIdentite}</dd>
          </div>
        )}
      </dl>

      {/* Taxes applicables */}
      <div className="mt-7 mb-3 flex items-center justify-between gap-3">
        <h3 className="text-lg font-bold">Taxes applicables</h3>
        <button type="button" onClick={handleManualTax} className={outlineButton}>
          + Taxe manuelle
        </button>
      </div>

      {taxes.length === 0 ? (
        <p className="py-4 text-[#5a675f]">Aucune taxe applicable pour le moment.</p>
      ) : (
        <div role="table" aria-label="Taxes applicables">
          <div
            role="row"
            className="hidden grid-cols-[2fr_1.2fr_1fr_1.2fr] gap-x-4 rounded-t-lg bg-[#ffffff] px-3 py-3 text-[15px] font-semibold text-[#5a675f] md:grid"
          >
            <span role="columnheader">Taxe</span>
            <span role="columnheader">Tarif actuel</span>
            <span role="columnheader">Origine</span>
            <span role="columnheader">Depuis</span>
          </div>

          {taxes.map((tax) => (
            <div
              key={tax.name}
              role="row"
              className="grid grid-cols-[1fr_auto] items-center gap-x-3 gap-y-1 border-b border-[#e4e7e5] px-3 py-3.5 md:grid-cols-[2fr_1.2fr_1fr_1.2fr] md:gap-x-4 md:py-3"
            >
              <span
                role="cell"
                className="col-start-1 row-start-1 min-w-0 text-[17px] font-bold md:col-auto md:row-auto md:text-base md:font-normal"
              >
                {tax.name}
              </span>
              <span
                role="cell"
                className="col-start-2 row-start-1 text-right font-semibold whitespace-nowrap md:col-auto md:row-auto md:text-left md:font-normal"
              >
                {formatNumber(tax.rate)} / {tax.unit}
              </span>
              <span
                role="cell"
                className="col-start-2 row-start-2 justify-self-end md:col-auto md:row-auto md:justify-self-start"
              >
                <span className="inline-block rounded-full bg-[#eef0ef] px-3 py-0.5 text-sm font-bold text-[#5a675f]">
                  {tax.origin}
                </span>
              </span>
              <span
                role="cell"
                className="col-start-1 row-start-2 text-[15px] text-[#5a675f] md:col-auto md:row-auto md:text-base md:text-[#17231f]"
              >
                <span className="md:hidden">Depuis </span>
                {tax.since}
              </span>
            </div>
          ))}
        </div>
      )}

      {/* Créances */}
      <h3 className="mt-8 mb-3 text-lg font-bold">Créances</h3>

      {receivables.length === 0 ? (
        <p className="py-4 text-[#5a675f]">Aucune créance enregistrée.</p>
      ) : (
        <div role="table" aria-label="Créances">
          <div
            role="row"
            className="hidden grid-cols-[1.4fr_1.4fr_1fr_1fr_1fr_1.1fr] gap-x-4 rounded-t-lg bg-[#ffffff] px-3 py-3 text-[15px] font-semibold text-[#5a675f] md:grid"
          >
            <span role="columnheader">Période</span>
            <span role="columnheader">Taxe</span>
            <span role="columnheader" className="text-right">Dû</span>
            <span role="columnheader" className="text-right">Payé</span>
            <span role="columnheader" className="text-right">Reste</span>
            <span role="columnheader">Statut</span>
          </div>

          {receivables.map((r) => {
            const status = STATUS_STYLES[r.status];
            return (
              <div
                key={`${r.period}-${r.tax}`}
                role="row"
                className="grid grid-cols-3 items-center gap-x-3 gap-y-1 border-b border-[#e4e7e5] px-3 py-3.5 md:grid-cols-[1.4fr_1.4fr_1fr_1fr_1fr_1.1fr] md:gap-x-4 md:py-3"
              >
                <span
                  role="cell"
                  className="col-span-2 col-start-1 row-start-1 text-[17px] font-bold md:col-span-1 md:col-start-auto md:row-start-auto md:text-base md:font-normal"
                >
                  {r.period}
                </span>
                <span
                  role="cell"
                  className="col-span-3 col-start-1 row-start-2 text-[15px] text-[#5a675f] md:col-span-1 md:col-start-auto md:row-start-auto md:text-base md:text-[#17231f]"
                >
                  {r.tax}
                </span>
                <span
                  role="cell"
                  className="col-start-1 row-start-3 mt-1 md:col-start-auto md:row-start-auto md:mt-0 md:text-right"
                >
                  <span className="block text-xs text-[#5a675f] md:hidden">Dû</span>
                  {formatNumber(r.due)}
                </span>
                <span
                  role="cell"
                  className="col-start-2 row-start-3 mt-1 text-center md:col-start-auto md:row-start-auto md:mt-0 md:text-right"
                >
                  <span className="block text-xs text-[#5a675f] md:hidden">Payé</span>
                  {formatNumber(r.paid)}
                </span>
                <span
                  role="cell"
                  className="col-start-3 row-start-3 mt-1 text-right font-semibold md:col-start-auto md:row-start-auto md:mt-0 md:font-normal"
                >
                  <span className="block text-xs font-normal text-[#5a675f] md:hidden">
                    Reste
                  </span>
                  {formatNumber(r.due - r.paid)}
                </span>
                <span
                  role="cell"
                  className="col-start-3 row-start-1 justify-self-end md:col-start-auto md:row-start-auto md:justify-self-start"
                >
                  <span
                    className={`inline-block rounded-full px-3 py-0.5 text-sm font-bold ${status.className}`}
                  >
                    {status.label}
                  </span>
                </span>
              </div>
            );
          })}
        </div>
      )}

      <div className="mt-5 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-base font-bold sm:text-[17px]">
          Total restant : {formatNumber(totalRemaining)} FCFA
        </p>
        <button
          type="button"
          onClick={handlePayments}
          className={`-ml-2 flex min-h-11 w-fit items-center gap-1.5 rounded-lg px-2 text-[#5a675f] hover:bg-[#f1f3f2] hover:text-[#17231f] sm:ml-0 ${focusRing}`}
        >
          Historique des paiements
          <svg
            viewBox="0 0 24 24"
            className="size-4"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="M5 12h14M13 6l6 6-6 6" />
          </svg>
        </button>
      </div>
    </section>
  );
}