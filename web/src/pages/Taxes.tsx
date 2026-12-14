import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router";
import type { Activite, Periodicity, Taxe } from "../interface/Taxe";

const PERIODICITIES = [
  { value: "mensuelle", label: "Mensuelle" },
  { value: "trimestrielle", label: "Trimestrielle" },
  { value: "annuelle", label: "Annuelle" },
];

const inputClass =
  "h-12 w-full rounded-lg border border-border bg-surface px-4 text-base text-ink focus:outline-2 focus:outline-offset-0 focus:outline-brand";

const labelClass = "mb-2 block text-sm font-semibold text-secondary";

const focusRing =
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand";

const formatAmount = (amount: number) =>
  new Intl.NumberFormat("fr-FR").format(amount).replace(/\u202f/g, "\u00a0");

function getToken() {
  return localStorage.getItem("token");
}

async function apiRequest(url: string, options: RequestInit = {}) {
  const token = getToken();

  const response = await fetch(url, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...options.headers,
    },
  });

  if (!response.ok) {
    const error = await response.json().catch(() => null);
    throw new Error(error?.message || `Erreur du serveur (${response.status})`);
  }

  if (response.status === 204) {
    return null;
  }

  return response.json();
}

function getCurrentRate(taxe: Taxe) {
  if (!taxe.versions || taxe.versions.length === 0) {
    return undefined;
  }

  const sortedVersions = [...taxe.versions].sort(
    (a, b) => new Date(b.dateEffet).getTime() - new Date(a.dateEffet).getTime(),
  );

  return sortedVersions[0];
}

function formatDate(date: string) {
  return new Date(date).toLocaleDateString("fr-FR");
}

export default function Taxes() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [taxes, setTaxes] = useState<Taxe[]>([]);
  const [activites, setActivites] = useState<Activite[]>([]);
  const [taxeSelectionnee, setTaxeSelectionnee] = useState<Taxe | null>(null);

  const [chargement, setChargement] = useState(true);
  const [erreur, setErreur] = useState("");
  const [message, setMessage] = useState("");
  const [enregistrement, setEnregistrement] = useState(false);

  const [creationOuverte, setCreationOuverte] = useState(false);
  const [tarifOuvert, setTarifOuvert] = useState(false);
  const [activitesOuvertes, setActivitesOuvertes] = useState(false);

  const [nouvelleTaxe, setNouvelleTaxe] = useState({
    code: "",
    libelle: "",
    baseLegale: "",
    periodicite: "mensuelle" as Periodicity,
    jourEcheance: "10",
  });

  const [nouveauTarif, setNouveauTarif] = useState({
    montant: "",
    dateEffet: "",
  });

  const [activitesSelectionnees, setActivitesSelectionnees] = useState<
    string[]
  >([]);

  const [modifications, setModifications] = useState({
    periodicite: "mensuelle" as Periodicity,
    jourEcheance: "",
    baseLegale: "",
  });

  // Utiliser la fiche correspondant à l'identifiant de l'URL.
  // Sinon, utiliser la taxe déjà présente dans la liste.
  const selected =
    (taxeSelectionnee?.id === id ? taxeSelectionnee : null) ||
    taxes.find((taxe) => taxe.id === id);

  async function chargerTaxes() {
    try {
      setErreur("");

      const resultat = await apiRequest("http://localhost:3000/api/taxes");

      const liste = Array.isArray(resultat)
        ? resultat
        : resultat.items || resultat.data || [];

      setTaxes(liste);
    } catch (error) {
      setErreur(
        error instanceof Error
          ? error.message
          : "Impossible de charger les taxes.",
      );
    } finally {
      setChargement(false);
    }
  }

  async function chargerActivites() {
    try {
      const resultat = await apiRequest("http://localhost:3000/api/activites");

      const liste = Array.isArray(resultat)
        ? resultat
        : resultat.items || resultat.data || [];

      setActivites(liste);
    } catch (error) {
      console.error("Erreur lors du chargement des activités :", error);
    }
  }

  // Charger la liste des taxes et les activités.
  useEffect(() => {
    chargerTaxes();
    chargerActivites();
  }, []);

  // Charger les informations détaillées de la taxe sélectionnée.
  useEffect(() => {
    if (!id) {
      setTaxeSelectionnee(null);
      return;
    }

    async function chargerDetail() {
      try {
        setErreur("");

        const resultat = await apiRequest(
          `http://localhost:3000/api/taxes/${id}`,
        );

        // Les tarifs possèdent leur propre route dans le contrôleur.
        const resultatTarifs = await apiRequest(
          `http://localhost:3000/api/taxes/${id}/tarifs`,
        );

        const tarifs = Array.isArray(resultatTarifs)
          ? resultatTarifs
          : resultatTarifs?.items || resultatTarifs?.data || [];

        const taxeComplete = {
          ...resultat,
          versions: tarifs,
        };

        setTaxeSelectionnee(taxeComplete);

        setModifications({
          periodicite: taxeComplete.periodicite,
          jourEcheance: String(taxeComplete.jourEcheance),
          baseLegale: taxeComplete.baseLegale || "",
        });

        setActivitesSelectionnees(
          taxeComplete.activites?.map((activite: Activite) => activite.id) ||
            [],
        );
      } catch (error) {
        setTaxeSelectionnee(null);
        setErreur(
          error instanceof Error
            ? error.message
            : "Impossible de récupérer cette taxe.",
        );
      }
    }

    chargerDetail();
  }, [id]);

  async function creerTaxe() {
    if (
      !nouvelleTaxe.code.trim() ||
      !nouvelleTaxe.libelle.trim() ||
      !nouvelleTaxe.baseLegale.trim()
    ) {
      setErreur("Veuillez remplir tous les champs.");
      return;
    }

    if (
      Number(nouvelleTaxe.jourEcheance) < 1 ||
      Number(nouvelleTaxe.jourEcheance) > 28
    ) {
      setErreur("Le jour d'échéance doit être compris entre 1 et 28.");
      return;
    }

    try {
      setEnregistrement(true);
      setErreur("");

      const resultat = await apiRequest("http://localhost:3000/api/taxes", {
        method: "POST",
        body: JSON.stringify({
          code: nouvelleTaxe.code,
          libelle: nouvelleTaxe.libelle,
          baseLegale: nouvelleTaxe.baseLegale,
          periodicite: nouvelleTaxe.periodicite,
          jourEcheance: Number(nouvelleTaxe.jourEcheance),
        }),
      });

      await chargerTaxes();

      setCreationOuverte(false);
      setNouvelleTaxe({
        code: "",
        libelle: "",
        baseLegale: "",
        periodicite: "mensuelle",
        jourEcheance: "10",
      });

      if (resultat?.id) {
        navigate(`/taxes/${resultat.id}`);
      }

      setMessage("La taxe a été créée.");
    } catch (error) {
      setErreur(
        error instanceof Error ? error.message : "La création a échoué.",
      );
    } finally {
      setEnregistrement(false);
    }
  }

  async function modifierTaxe() {
    if (!selected) return;

    if (
      !modifications.jourEcheance ||
      Number(modifications.jourEcheance) < 1 ||
      Number(modifications.jourEcheance) > 28
    ) {
      setErreur("Le jour d'échéance doit être compris entre 1 et 28.");
      return;
    }

    try {
      setEnregistrement(true);
      setErreur("");

      await apiRequest(`http://localhost:3000/api/taxes/${selected.id}`, {
        method: "PATCH",
        body: JSON.stringify({
          periodicite: modifications.periodicite,
          jourEcheance: Number(modifications.jourEcheance),
          baseLegale: modifications.baseLegale,
        }),
      });

      await chargerTaxes();

      // Recharger la fiche pour afficher les valeurs enregistrées.
      const resultat = await apiRequest(
        `http://localhost:3000/api/taxes/${selected.id}`,
      );

      const resultatTarifs = await apiRequest(
        `http://localhost:3000/api/taxes/${selected.id}/tarifs`,
      );

      const tarifs = Array.isArray(resultatTarifs)
        ? resultatTarifs
        : resultatTarifs?.items || resultatTarifs?.data || [];

      setTaxeSelectionnee({
        ...resultat,
        versions: tarifs,
      });

      setMessage("Les modifications ont été enregistrées.");
    } catch (error) {
      setErreur(
        error instanceof Error ? error.message : "La modification a échoué.",
      );
    } finally {
      setEnregistrement(false);
    }
  }

  async function ajouterTarif() {
    if (!selected) return;

    if (
      !nouveauTarif.montant ||
      Number(nouveauTarif.montant) <= 0 ||
      !nouveauTarif.dateEffet
    ) {
      setErreur("Indiquez un montant valide et une date d'effet.");
      return;
    }

    try {
      setEnregistrement(true);
      setErreur("");

      await apiRequest(
        `http://localhost:3000/api/taxes/${selected.id}/tarifs`,
        {
          method: "POST",
          body: JSON.stringify({
            montant: Number(nouveauTarif.montant),
            dateEffet: nouveauTarif.dateEffet,
          }),
        },
      );

      const resultatTarifs = await apiRequest(
        `http://localhost:3000/api/taxes/${selected.id}/tarifs`,
      );

      const tarifs = Array.isArray(resultatTarifs)
        ? resultatTarifs
        : resultatTarifs?.items || resultatTarifs?.data || [];

      setTaxeSelectionnee({
        ...selected,
        versions: tarifs,
      });

      await chargerTaxes();

      setTarifOuvert(false);
      setNouveauTarif({ montant: "", dateEffet: "" });
      setMessage("Le nouveau tarif a été enregistré.");
    } catch (error) {
      setErreur(
        error instanceof Error ? error.message : "L'ajout du tarif a échoué.",
      );
    } finally {
      setEnregistrement(false);
    }
  }

  async function enregistrerActivites() {
    if (!selected) return;

    try {
      setEnregistrement(true);
      setErreur("");

      const anciennesActivites =
        selected.activites?.map((activite) => activite.id) || [];

      // Ajouter les activités nouvellement sélectionnées.
      for (const activiteId of activitesSelectionnees) {
        if (!anciennesActivites.includes(activiteId)) {
          await apiRequest(
            `http://localhost:3000/api/taxes/${selected.id}/activites/${activiteId}`,
            {
              method: "POST",
            },
          );
        }
      }

      // Retirer les activités qui ne sont plus sélectionnées.
      for (const activiteId of anciennesActivites) {
        if (!activitesSelectionnees.includes(activiteId)) {
          await apiRequest(
            `http://localhost:3000/api/taxes/${selected.id}/activites/${activiteId}`,
            {
              method: "DELETE",
            },
          );
        }
      }

      const resultat = await apiRequest(
        `http://localhost:3000/api/taxes/${selected.id}`,
      );

      const resultatTarifs = await apiRequest(
        `http://localhost:3000/api/taxes/${selected.id}/tarifs`,
      );

      const tarifs = Array.isArray(resultatTarifs)
        ? resultatTarifs
        : resultatTarifs?.items || resultatTarifs?.data || [];

      setTaxeSelectionnee({
        ...resultat,
        versions: tarifs,
      });

      await chargerTaxes();

      setActivitesOuvertes(false);
      setMessage("Les activités concernées ont été mises à jour.");
    } catch (error) {
      setErreur(
        error instanceof Error
          ? error.message
          : "La mise à jour des activités a échoué.",
      );
    } finally {
      setEnregistrement(false);
    }
  }

  function changerActivite(activiteId: string) {
    if (activitesSelectionnees.includes(activiteId)) {
      setActivitesSelectionnees(
        activitesSelectionnees.filter((id) => id !== activiteId),
      );
    } else {
      setActivitesSelectionnees([...activitesSelectionnees, activiteId]);
    }
  }

  if (chargement) {
    return <div className="p-6 text-secondary">Chargement des taxes...</div>;
  }

  return (
    <div className="flex min-h-full flex-col bg-page text-ink lg:flex-row">
      {/* Liste des taxes */}
      <section
        className={`w-full px-4 py-5 sm:px-7 lg:block lg:w-[340px] lg:shrink-0 lg:border-r lg:border-border lg:py-8 xl:w-[360px] ${
          id ? "hidden" : "block"
        }`}
      >
        <div className="mb-4 flex items-center justify-between gap-3 lg:mb-5">
          <h2 className="text-xl font-bold sm:text-2xl lg:text-lg">
            Taxes ({taxes.length})
          </h2>

          <button
            type="button"
            onClick={() => {
              setErreur("");
              setCreationOuverte(true);
            }}
            aria-label="Ajouter une taxe"
            className={`flex size-11 shrink-0 items-center justify-center rounded-lg border border-border text-xl font-semibold hover:bg-card ${focusRing}`}
          >
            +
          </button>
        </div>

        {erreur && (
          <p className="mb-4 rounded-lg bg-red-50 p-3 text-sm text-rejected">
            {erreur}
          </p>
        )}

        {message && (
          <p className="mb-4 rounded-lg bg-card p-3 text-sm text-brand">
            {message}
          </p>
        )}

        {taxes.length === 0 ? (
          <p className="text-sm text-secondary">Aucune taxe enregistrée.</p>
        ) : (
          <ul className="flex flex-col gap-3">
            {taxes.map((tax) => {
              const active = selected?.id === tax.id;
              const rate = getCurrentRate(tax);

              return (
                <li key={tax.id}>
                  <Link
                    to={`/taxes/${tax.id}`}
                    aria-current={active ? "page" : undefined}
                    className={`block min-h-14 rounded-xl border px-4 py-3.5 transition-colors ${focusRing} ${
                      active
                        ? "border-brand bg-card"
                        : "border-border bg-surface hover:border-brand"
                    }`}
                  >
                    <span className="block text-[17px] font-bold">
                      {tax.libelle}
                    </span>

                    <span className="mt-1 block text-sm text-secondary">
                      {tax.periodicite}
                      {rate ? ` · ${formatAmount(rate.montant)}` : ""}
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      {/* Détail de la taxe */}
      <section
        className={`min-w-0 flex-1 px-4 py-5 sm:px-7 lg:block lg:py-8 ${
          id ? "block" : "hidden"
        }`}
      >
        {selected ? (
          <>
            <Link
              to="/taxes"
              className={`-ml-2 mb-3 flex min-h-11 w-fit items-center gap-1 rounded-lg px-2 font-semibold text-brand hover:bg-card lg:hidden ${focusRing}`}
            >
              <span aria-hidden="true">‹</span>
              Retour aux taxes
            </Link>

            <header className="mb-5 flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
              <div>
                <p className="mb-1 text-sm text-secondary">{selected.code}</p>
                <h2 className="text-2xl font-bold leading-tight sm:text-[28px]">
                  {selected.libelle}
                </h2>
              </div>

              <span
                className={`shrink-0 rounded-full px-3 py-1 text-sm font-bold ${
                  selected.active
                    ? "bg-card text-brand"
                    : "bg-menu text-secondary"
                }`}
              >
                {selected.active ? "Active" : "Inactive"}
              </span>
            </header>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="periodicity" className={labelClass}>
                  Périodicité
                </label>

                <select
                  id="periodicity"
                  value={modifications.periodicite}
                  onChange={(event) =>
                    setModifications({
                      ...modifications,
                      periodicite: event.target.value as Periodicity,
                    })
                  }
                  onBlur={modifierTaxe}
                  className={inputClass}
                >
                  {PERIODICITIES.map((periodicity) => (
                    <option key={periodicity.value} value={periodicity.value}>
                      {periodicity.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="due-date" className={labelClass}>
                  Jour d'échéance
                </label>

                <input
                  id="due-date"
                  type="number"
                  min="1"
                  max="28"
                  value={modifications.jourEcheance}
                  onChange={(event) =>
                    setModifications({
                      ...modifications,
                      jourEcheance: event.target.value,
                    })
                  }
                  onBlur={modifierTaxe}
                  className={inputClass}
                />
              </div>
            </div>

            <div className="mt-4">
              <label htmlFor="legal-basis" className={labelClass}>
                Base légale
              </label>

              <input
                id="legal-basis"
                type="text"
                value={modifications.baseLegale}
                onChange={(event) =>
                  setModifications({
                    ...modifications,
                    baseLegale: event.target.value,
                  })
                }
                onBlur={modifierTaxe}
                className={inputClass}
              />
            </div>

            {/* Activités concernées */}
            <div className="mt-5">
              <p className="mb-2 text-sm text-secondary">
                Activités concernées
              </p>

              <ul className="flex flex-wrap items-center gap-2">
                {(selected.activites || []).map((activite) => (
                  <li
                    key={activite.id}
                    className="rounded-full bg-card px-3.5 py-1.5 text-sm font-bold text-brand"
                  >
                    {activite.libelle}
                  </li>
                ))}

                <li>
                  <button
                    type="button"
                    onClick={() => {
                      setActivitesSelectionnees(
                        selected.activites?.map((activite) => activite.id) ||
                          [],
                      );
                      setActivitesOuvertes(true);
                    }}
                    className={`min-h-11 rounded-full bg-menu px-3.5 py-1.5 text-sm font-semibold hover:bg-border sm:min-h-9 ${focusRing}`}
                  >
                    + ajouter
                  </button>
                </li>
              </ul>
            </div>

            {/* Historique des tarifs */}
            <div className="mb-3 mt-7 flex items-center justify-between gap-3">
              <h3 className="text-lg font-bold">Historique des tarifs</h3>

              <button
                type="button"
                onClick={() => {
                  setErreur("");
                  setTarifOuvert(true);
                }}
                className={`min-h-12 rounded-lg bg-brand px-5 py-2.5 text-base font-bold text-white transition-colors hover:opacity-90 ${focusRing}`}
              >
                Nouveau tarif
              </button>
            </div>

            <div
              role="table"
              aria-label="Historique des tarifs"
              className="text-base"
            >
              <div
                role="row"
                className="hidden grid-cols-[1.1fr_1fr_1fr] gap-x-4 rounded-t-lg bg-menu px-3 py-3 text-sm font-semibold text-secondary sm:grid"
              >
                <span role="columnheader">Date d'effet</span>
                <span role="columnheader" className="text-right">
                  Montant
                </span>
                <span role="columnheader">Créé par</span>
              </div>

              {(selected.versions || [])
                .slice()
                .sort(
                  (a, b) =>
                    new Date(b.dateEffet).getTime() -
                    new Date(a.dateEffet).getTime(),
                )
                .map((rate, index) => {
                  const current = index === 0;

                  return (
                    <div
                      key={rate.id}
                      role="row"
                      className="grid grid-cols-[1fr_auto] items-center gap-x-4 gap-y-1.5 border-b border-border px-3 py-3.5 sm:grid-cols-[1.1fr_1fr_1fr]"
                    >
                      <span
                        role="cell"
                        className="font-semibold sm:font-normal"
                      >
                        {formatDate(rate.dateEffet)}
                      </span>

                      <span
                        role="cell"
                        className="text-right font-semibold sm:font-normal"
                      >
                        {formatAmount(rate.montant)} FCFA
                      </span>

                      <span
                        role="cell"
                        className="text-sm text-secondary sm:text-base"
                      >
                        {rate.creePar || "Non renseigné"}
                      </span>

                      <span className="col-span-2 sm:hidden">
                        <span
                          className={`inline-block rounded-full px-3 py-1 text-xs font-bold ${
                            current
                              ? "bg-card text-brand"
                              : "bg-menu text-secondary"
                          }`}
                        >
                          {current ? "En vigueur" : "Ancien"}
                        </span>
                      </span>
                    </div>
                  );
                })}
            </div>

            <p className="mt-5 text-sm leading-relaxed text-secondary">
              Un tarif déjà utilisé ne peut plus être modifié. Pour changer un
              montant, créez un nouveau tarif avec sa date d'effet.
            </p>
          </>
        ) : (
          <div>
            <Link
              to="/taxes"
              className={`-ml-2 mb-3 flex min-h-11 w-fit items-center rounded-lg px-2 font-semibold text-brand hover:bg-card lg:hidden ${focusRing}`}
            >
              Retour aux taxes
            </Link>

            <p className="text-secondary">
              {id
                ? "Chargement des informations de la taxe..."
                : "Sélectionnez une taxe dans la liste."}
            </p>
          </div>
        )}
      </section>

      {/* Fenêtre de création d'une taxe */}
      {creationOuverte && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-lg rounded-2xl bg-surface p-6 shadow-xl">
            <div className="mb-5 flex items-center justify-between">
              <h3 className="text-xl font-bold">Nouvelle taxe</h3>

              <button
                type="button"
                onClick={() => setCreationOuverte(false)}
                className="text-2xl text-secondary"
                aria-label="Fermer"
              >
                ×
              </button>
            </div>

            <div className="space-y-4">
              <div>
                <label className={labelClass} htmlFor="tax-code">
                  Code
                </label>
                <input
                  id="tax-code"
                  value={nouvelleTaxe.code}
                  onChange={(event) =>
                    setNouvelleTaxe({
                      ...nouvelleTaxe,
                      code: event.target.value,
                    })
                  }
                  className={inputClass}
                />
              </div>

              <div>
                <label className={labelClass} htmlFor="tax-name">
                  Libellé
                </label>
                <input
                  id="tax-name"
                  value={nouvelleTaxe.libelle}
                  onChange={(event) =>
                    setNouvelleTaxe({
                      ...nouvelleTaxe,
                      libelle: event.target.value,
                    })
                  }
                  className={inputClass}
                />
              </div>

              <div>
                <label className={labelClass} htmlFor="tax-legal">
                  Base légale
                </label>
                <input
                  id="tax-legal"
                  value={nouvelleTaxe.baseLegale}
                  onChange={(event) =>
                    setNouvelleTaxe({
                      ...nouvelleTaxe,
                      baseLegale: event.target.value,
                    })
                  }
                  className={inputClass}
                />
              </div>

              <div>
                <label className={labelClass} htmlFor="tax-periodicity">
                  Périodicité
                </label>
                <select
                  id="tax-periodicity"
                  value={nouvelleTaxe.periodicite}
                  onChange={(event) =>
                    setNouvelleTaxe({
                      ...nouvelleTaxe,
                      periodicite: event.target.value as Periodicity,
                    })
                  }
                  className={inputClass}
                >
                  {PERIODICITIES.map((periodicity) => (
                    <option key={periodicity.value} value={periodicity.value}>
                      {periodicity.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className={labelClass} htmlFor="tax-due-date">
                  Jour d'échéance (1 à 28)
                </label>
                <input
                  id="tax-due-date"
                  type="number"
                  min="1"
                  max="28"
                  value={nouvelleTaxe.jourEcheance}
                  onChange={(event) =>
                    setNouvelleTaxe({
                      ...nouvelleTaxe,
                      jourEcheance: event.target.value,
                    })
                  }
                  className={inputClass}
                />
              </div>
            </div>

            {erreur && <p className="mt-4 text-sm text-rejected">{erreur}</p>}

            <div className="mt-6 flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setCreationOuverte(false)}
                className="min-h-11 rounded-lg border border-border px-4 font-semibold"
              >
                Annuler
              </button>

              <button
                type="button"
                disabled={enregistrement}
                onClick={creerTaxe}
                className="min-h-11 rounded-lg bg-brand px-5 font-bold text-white disabled:opacity-50"
              >
                {enregistrement ? "Enregistrement..." : "Créer la taxe"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Fenêtre de création d'un tarif */}
      {tarifOuvert && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-md rounded-2xl bg-surface p-6 shadow-xl">
            <div className="mb-5 flex items-center justify-between">
              <h3 className="text-xl font-bold">Nouveau tarif</h3>

              <button
                type="button"
                onClick={() => setTarifOuvert(false)}
                className="text-2xl text-secondary"
                aria-label="Fermer"
              >
                ×
              </button>
            </div>

            <div className="space-y-4">
              <div>
                <label className={labelClass} htmlFor="rate-amount">
                  Montant (FCFA)
                </label>
                <input
                  id="rate-amount"
                  type="number"
                  min="1"
                  value={nouveauTarif.montant}
                  onChange={(event) =>
                    setNouveauTarif({
                      ...nouveauTarif,
                      montant: event.target.value,
                    })
                  }
                  className={inputClass}
                />
              </div>

              <div>
                <label className={labelClass} htmlFor="rate-date">
                  Date d'effet
                </label>
                <input
                  id="rate-date"
                  type="date"
                  value={nouveauTarif.dateEffet}
                  onChange={(event) =>
                    setNouveauTarif({
                      ...nouveauTarif,
                      dateEffet: event.target.value,
                    })
                  }
                  className={inputClass}
                />
              </div>
            </div>

            {erreur && <p className="mt-4 text-sm text-rejected">{erreur}</p>}

            <div className="mt-6 flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setTarifOuvert(false)}
                className="min-h-11 rounded-lg border border-border px-4 font-semibold"
              >
                Annuler
              </button>

              <button
                type="button"
                disabled={enregistrement}
                onClick={ajouterTarif}
                className="min-h-11 rounded-lg bg-brand px-5 font-bold text-white disabled:opacity-50"
              >
                {enregistrement ? "Enregistrement..." : "Enregistrer"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Fenêtre de sélection des activités */}
      {activitesOuvertes && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-lg rounded-2xl bg-surface p-6 shadow-xl">
            <div className="mb-5 flex items-center justify-between">
              <h3 className="text-xl font-bold">Activités concernées</h3>

              <button
                type="button"
                onClick={() => setActivitesOuvertes(false)}
                className="text-2xl text-secondary"
                aria-label="Fermer"
              >
                ×
              </button>
            </div>

            {activites.length === 0 ? (
              <p className="text-sm text-secondary">
                Aucune activité disponible.
              </p>
            ) : (
              <div className="max-h-72 space-y-3 overflow-y-auto">
                {activites
                  .filter((activite) => activite.active)
                  .map((activite) => (
                    <label
                      key={activite.id}
                      className="flex cursor-pointer items-center gap-3 rounded-lg border border-border p-3"
                    >
                      <input
                        type="checkbox"
                        checked={activitesSelectionnees.includes(activite.id)}
                        onChange={() => changerActivite(activite.id)}
                        className="size-4 accent-brand"
                      />

                      <span className="font-medium">{activite.libelle}</span>
                    </label>
                  ))}
              </div>
            )}

            {erreur && <p className="mt-4 text-sm text-rejected">{erreur}</p>}

            <div className="mt-6 flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setActivitesOuvertes(false)}
                className="min-h-11 rounded-lg border border-border px-4 font-semibold"
              >
                Annuler
              </button>

              <button
                type="button"
                disabled={enregistrement}
                onClick={enregistrerActivites}
                className="min-h-11 rounded-lg bg-brand px-5 font-bold text-white disabled:opacity-50"
              >
                {enregistrement ? "Enregistrement..." : "Enregistrer"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
