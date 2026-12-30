import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router";
import type { Activite, Periodicity, Rate, Taxe } from "../interface/Taxe";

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

  if (response.status === 204) return null;

  return response.json();
}

function getList<T>(result: any): T[] {
  if (Array.isArray(result)) return result;
  if (Array.isArray(result?.items)) return result.items;
  if (Array.isArray(result?.data)) return result.data;
  return [];
}

function getCurrentRate(tax: Taxe) {
  if (!tax.versions?.length) return undefined;

  return [...tax.versions].sort(
    (a, b) => new Date(b.dateEffet).getTime() - new Date(a.dateEffet).getTime(),
  )[0];
}

function formatDate(date: string) {
  return new Date(date).toLocaleDateString("fr-FR");
}

type ViewMode =
  | "details"
  | "creation"
  | "modification"
  | "nouveauTarif"
  | "modifierTarif"
  | "activites";

export default function Taxes() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [taxes, setTaxes] = useState<Taxe[]>([]);
  const [activites, setActivites] = useState<Activite[]>([]);

  const [chargement, setChargement] = useState(true);
  const [enregistrement, setEnregistrement] = useState(false);
  const [erreur, setErreur] = useState("");
  const [message, setMessage] = useState("");

  const [mode, setMode] = useState<ViewMode>("details");
  const [taxeSelectionnee, setTaxeSelectionnee] = useState<Taxe | null>(null);

  const [nouvelleTaxe, setNouvelleTaxe] = useState({
    code: "",
    libelle: "",
    baseLegale: "",
    periodicite: "mensuelle" as Periodicity,
    jourEcheance: "10",
  });

  const [modifications, setModifications] = useState({
    code: "",
    libelle: "",
    baseLegale: "",
    periodicite: "mensuelle" as Periodicity,
    jourEcheance: "",
  });

  const [nouveauTarif, setNouveauTarif] = useState({
    montant: "",
    dateEffet: "",
  });

  const [tarifSelectionne, setTarifSelectionne] = useState<Rate | null>(null);

  const [activitesSelectionnees, setActivitesSelectionnees] = useState<
    string[]
  >([]);

  const panneauOuvert = Boolean(id) || mode !== "details";

  async function chargerTaxes() {
    const resultat = await apiRequest("http://localhost:3000/api/taxes");

    const liste = getList<Taxe>(resultat);
    setTaxes(liste);

    return liste;
  }

  async function chargerActivites() {
    const resultat = await apiRequest(
      "http://localhost:3000/api/taxes/activites",
    );

    setActivites(getList<Activite>(resultat));
  }

  async function chargerDetailTaxe(taxeId: string) {
    const resultat = await apiRequest(
      `http://localhost:3000/api/taxes/${taxeId}`,
    );

    const tarifsResultat = await apiRequest(
      `http://localhost:3000/api/taxes/${taxeId}/tarifs`,
    );

    const taxe = {
      ...resultat,
      versions: getList<Rate>(tarifsResultat),
      activites: resultat.activites || [],
    } as Taxe;

    setTaxeSelectionnee(taxe);

    setTaxes((anciennesTaxes) =>
      anciennesTaxes.map((ancienneTaxe) =>
        ancienneTaxe.id === taxe.id ? taxe : ancienneTaxe,
      ),
    );

    setModifications({
      code: taxe.code || "",
      libelle: taxe.libelle || "",
      baseLegale: taxe.baseLegale || "",
      periodicite: taxe.periodicite,
      jourEcheance: String(taxe.jourEcheance),
    });

    setActivitesSelectionnees(taxe.activites.map((activite) => activite.id));

    return taxe;
  }

  useEffect(() => {
    async function initialiser() {
      try {
        setChargement(true);
        setErreur("");

        await Promise.all([chargerTaxes(), chargerActivites()]);
      } catch (error) {
        setErreur(
          error instanceof Error
            ? error.message
            : "Impossible de charger les données.",
        );
      } finally {
        setChargement(false);
      }
    }

    initialiser();
  }, []);

  useEffect(() => {
    if (!id) {
      setTaxeSelectionnee(null);
      return;
    }

    async function chargerSelection() {
      try {
        setErreur("");
        await chargerDetailTaxe(id);
        setMode("details");
      } catch (error) {
        setErreur(
          error instanceof Error
            ? error.message
            : "Impossible de charger cette taxe.",
        );
      }
    }

    chargerSelection();
  }, [id]);

  function ouvrirCreation() {
    setErreur("");
    setMessage("");
    setNouvelleTaxe({
      code: "",
      libelle: "",
      baseLegale: "",
      periodicite: "mensuelle",
      jourEcheance: "10",
    });
    setMode("creation");
    navigate("/taxes");
  }

  function ouvrirModification() {
    if (!taxeSelectionnee) return;

    setModifications({
      code: taxeSelectionnee.code,
      libelle: taxeSelectionnee.libelle,
      baseLegale: taxeSelectionnee.baseLegale,
      periodicite: taxeSelectionnee.periodicite,
      jourEcheance: String(taxeSelectionnee.jourEcheance),
    });

    setErreur("");
    setMessage("");
    setMode("modification");
  }

  function retourDetails() {
    setErreur("");
    setMessage("");

    if (id) {
      setMode("details");
    } else {
      setMode("details");
      setTaxeSelectionnee(null);
    }
  }

  function retourListe() {
    setMode("details");
    setTaxeSelectionnee(null);
    navigate("/taxes");
  }

  async function creerTaxe() {
    if (
      !nouvelleTaxe.code.trim() ||
      !nouvelleTaxe.libelle.trim() ||
      !nouvelleTaxe.baseLegale.trim() ||
      !nouvelleTaxe.jourEcheance
    ) {
      setErreur("Veuillez remplir tous les champs.");
      return;
    }

    const jour = Number(nouvelleTaxe.jourEcheance);

    if (jour < 1 || jour > 28) {
      setErreur("Le jour d'échéance doit être compris entre 1 et 28.");
      return;
    }

    try {
      setEnregistrement(true);
      setErreur("");

      const resultat = await apiRequest("http://localhost:3000/api/taxes", {
        method: "POST",
        body: JSON.stringify({
          code: nouvelleTaxe.code.trim(),
          libelle: nouvelleTaxe.libelle.trim(),
          baseLegale: nouvelleTaxe.baseLegale.trim(),
          periodicite: nouvelleTaxe.periodicite,
          jourEcheance: jour,
        }),
      });

      await chargerTaxes();

      setMessage("La taxe a été créée.");

      if (resultat?.id) {
        await chargerDetailTaxe(String(resultat.id));
        navigate(`/taxes/${resultat.id}`);
        setMode("details");
      } else {
        setMode("details");
        navigate("/taxes");
      }
    } catch (error) {
      setErreur(
        error instanceof Error
          ? error.message
          : "La création de la taxe a échoué.",
      );
    } finally {
      setEnregistrement(false);
    }
  }

  async function modifierTaxe() {
    if (!taxeSelectionnee) return;

    const jour = Number(modifications.jourEcheance);

    if (
      !modifications.code.trim() ||
      !modifications.libelle.trim() ||
      !modifications.baseLegale.trim() ||
      !modifications.jourEcheance ||
      jour < 1 ||
      jour > 28
    ) {
      setErreur("Vérifiez les informations saisies.");
      return;
    }

    try {
      setEnregistrement(true);
      setErreur("");

      await apiRequest(
        `http://localhost:3000/api/taxes/${taxeSelectionnee.id}`,
        {
          method: "PATCH",
          body: JSON.stringify({
            code: modifications.code.trim(),
            libelle: modifications.libelle.trim(),
            baseLegale: modifications.baseLegale.trim(),
            periodicite: modifications.periodicite,
            jourEcheance: jour,
          }),
        },
      );

      await chargerTaxes();
      await chargerDetailTaxe(taxeSelectionnee.id);

      setMode("details");
      setMessage("Les modifications ont été enregistrées.");
    } catch (error) {
      setErreur(
        error instanceof Error ? error.message : "La modification a échoué.",
      );
    } finally {
      setEnregistrement(false);
    }
  }

  function ouvrirNouveauTarif() {
    setNouveauTarif({ montant: "", dateEffet: "" });
    setErreur("");
    setMode("nouveauTarif");
  }

  async function ajouterTarif() {
    if (!taxeSelectionnee) return;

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
        `http://localhost:3000/api/taxes/${taxeSelectionnee.id}/tarifs`,
        {
          method: "POST",
          body: JSON.stringify({
            montant: Number(nouveauTarif.montant),
            dateEffet: nouveauTarif.dateEffet,
          }),
        },
      );

      await chargerDetailTaxe(taxeSelectionnee.id);

      setMode("details");
      setMessage("Le nouveau tarif a été ajouté.");
    } catch (error) {
      setErreur(
        error instanceof Error ? error.message : "L'ajout du tarif a échoué.",
      );
    } finally {
      setEnregistrement(false);
    }
  }

  function ouvrirModificationTarif(tarif: Rate) {
    setTarifSelectionne(tarif);
    setNouveauTarif({
      montant: String(tarif.montant),
      dateEffet: tarif.dateEffet.slice(0, 10),
    });
    setErreur("");
    setMode("modifierTarif");
  }

  async function modifierTarif() {
    if (!taxeSelectionnee || !tarifSelectionne) return;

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
        `http://localhost:3000/api/taxes/${taxeSelectionnee.id}/tarifs/${tarifSelectionne.id}`,
        {
          method: "PATCH",
          body: JSON.stringify({
            montant: Number(nouveauTarif.montant),
            dateEffet: nouveauTarif.dateEffet,
          }),
        },
      );

      await chargerDetailTaxe(taxeSelectionnee.id);

      setMode("details");
      setMessage("Le tarif a été modifié.");
    } catch (error) {
      setErreur(
        error instanceof Error
          ? error.message
          : "La modification du tarif a échoué.",
      );
    } finally {
      setEnregistrement(false);
    }
  }

  async function supprimerTarif(tarif: Rate) {
    if (!taxeSelectionnee) return;

    const confirmation = window.confirm(
      "Voulez-vous vraiment supprimer ce tarif ?",
    );

    if (!confirmation) return;

    try {
      setEnregistrement(true);
      setErreur("");

      await apiRequest(
        `http://localhost:3000/api/taxes/${taxeSelectionnee.id}/tarifs/${tarif.id}`,
        { method: "DELETE" },
      );

      await chargerDetailTaxe(taxeSelectionnee.id);
      setMessage("Le tarif a été supprimé.");
    } catch (error) {
      setErreur(
        error instanceof Error
          ? error.message
          : "La suppression du tarif a échoué.",
      );
    } finally {
      setEnregistrement(false);
    }
  }

  function ouvrirActivites() {
    if (!taxeSelectionnee) return;

    setActivitesSelectionnees(
      taxeSelectionnee.activites.map((activite) => activite.id),
    );

    setErreur("");
    setMode("activites");
  }

  function changerActivite(activiteId: string) {
    setActivitesSelectionnees((anciennes) =>
      anciennes.includes(activiteId)
        ? anciennes.filter((id) => id !== activiteId)
        : [...anciennes, activiteId],
    );
  }

  async function enregistrerActivites() {
    if (!taxeSelectionnee) return;

    const anciennesActivites = taxeSelectionnee.activites.map(
      (activite) => activite.id,
    );

    const aAjouter = activitesSelectionnees.filter(
      (activiteId) => !anciennesActivites.includes(activiteId),
    );

    const aRetirer = anciennesActivites.filter(
      (activiteId) => !activitesSelectionnees.includes(activiteId),
    );

    try {
      setEnregistrement(true);
      setErreur("");

      for (const activiteId of aAjouter) {
        await apiRequest(
          `http://localhost:3000/api/taxes/${taxeSelectionnee.id}/activites/${activiteId}`,
          { method: "POST" },
        );
      }

      for (const activiteId of aRetirer) {
        await apiRequest(
          `http://localhost:3000/api/taxes/${taxeSelectionnee.id}/activites/${activiteId}`,
          { method: "DELETE" },
        );
      }

      await chargerDetailTaxe(taxeSelectionnee.id);

      setMode("details");
      setMessage("Les activités ont été mises à jour.");
    } catch (error) {
      setErreur(
        error instanceof Error
          ? error.message
          : "La mise à jour des activités a échoué.",
      );

      await chargerDetailTaxe(taxeSelectionnee.id);
    } finally {
      setEnregistrement(false);
    }
  }

  if (chargement) {
    return <div className="p-6 text-secondary">Chargement des taxes...</div>;
  }

  const selected = taxeSelectionnee;
  const afficherListe = !panneauOuvert;

  return (
    <div className="min-h-full bg-page text-ink">
      <div className="flex min-h-full flex-col lg:flex-row">
        {/* LISTE DES TAXES */}
        <section
          className={`min-w-0 px-4 py-5 sm:px-7 lg:py-8 ${
            afficherListe
              ? "w-full"
              : "w-full lg:w-[340px] lg:shrink-0 lg:border-r lg:border-border xl:w-[380px]"
          }`}
        >
          <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-2xl font-bold">Gestion des taxes</h2>
              <p className="mt-1 text-sm text-secondary">
                {taxes.length} taxe(s) enregistrée(s)
              </p>
            </div>

            <button
              type="button"
              onClick={ouvrirCreation}
              className={`min-h-11 rounded-lg bg-brand px-5 py-2.5 font-bold text-white hover:opacity-90 ${focusRing}`}
            >
              + Nouvelle taxe
            </button>
          </div>

          {erreur && afficherListe && (
            <p className="mb-4 rounded-lg bg-red-50 p-3 text-sm text-rejected">
              {erreur}
            </p>
          )}

          {taxes.length === 0 ? (
            <div className="rounded-xl border border-border bg-surface p-8 text-center">
              <p className="font-semibold">Aucune taxe enregistrée.</p>
              <p className="mt-2 text-sm text-secondary">
                Commencez par créer une nouvelle taxe.
              </p>
            </div>
          ) : (
            <div
              className={
                afficherListe
                  ? "grid gap-4 sm:grid-cols-2 xl:grid-cols-3"
                  : "flex flex-col gap-3"
              }
            >
              {taxes.map((taxe) => {
                const active = selected?.id === taxe.id;
                const tarif = getCurrentRate(taxe);

                return (
                  <button
                    type="button"
                    key={taxe.id}
                    onClick={async () => {
                      setErreur("");
                      setMessage("");
                      navigate(`/taxes/${taxe.id}`);
                      setMode("details");

                      try {
                        await chargerDetailTaxe(taxe.id);
                      } catch (error) {
                        setErreur(
                          error instanceof Error
                            ? error.message
                            : "Impossible de charger cette taxe.",
                        );
                      }
                    }}
                    className={`w-full rounded-xl border p-4 text-left transition-colors ${focusRing} ${
                      active
                        ? "border-brand bg-card"
                        : "border-border bg-surface hover:border-brand"
                    }`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="text-xs font-semibold uppercase tracking-wide text-secondary">
                          {taxe.code}
                        </p>
                        <h3 className="mt-1 text-lg font-bold">
                          {taxe.libelle}
                        </h3>
                      </div>

                      <span
                        className={`rounded-full px-3 py-1 text-xs font-bold ${
                          taxe.active
                            ? "bg-card text-brand"
                            : "bg-menu text-secondary"
                        }`}
                      >
                        {taxe.active ? "Active" : "Inactive"}
                      </span>
                    </div>

                    <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-sm text-secondary">
                      <span>{taxe.periodicite}</span>
                      <span>
                        {tarif
                          ? `${formatAmount(tarif.montant)} FCFA`
                          : "Aucun tarif"}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </section>

        {/* PANNEAU DE DROITE */}
        {panneauOuvert && (
          <section className="min-w-0 flex-1 px-4 py-5 sm:px-7 lg:py-8">
            <button
              type="button"
              onClick={retourListe}
              className={`mb-5 min-h-10 rounded-lg px-3 font-semibold text-brand hover:bg-card ${focusRing}`}
            >
              ← Retour à la liste
            </button>

            {erreur && (
              <p className="mb-4 rounded-lg bg-red-50 p-3 text-sm text-rejected">
                {erreur}
              </p>
            )}

            {message && (
              <p className="mb-4 rounded-lg bg-card p-3 text-sm font-medium text-brand">
                {message}
              </p>
            )}

            {/* CRÉATION D'UNE TAXE */}
            {mode === "creation" && (
              <div>
                <h2 className="mb-2 text-2xl font-bold">Nouvelle taxe</h2>
                <p className="mb-6 text-sm text-secondary">
                  Renseignez les informations de la nouvelle taxe.
                </p>

                <div className="grid gap-5 sm:grid-cols-2">
                  <div>
                    <label className={labelClass} htmlFor="new-code">
                      Code
                    </label>
                    <input
                      id="new-code"
                      className={inputClass}
                      value={nouvelleTaxe.code}
                      onChange={(e) =>
                        setNouvelleTaxe({
                          ...nouvelleTaxe,
                          code: e.target.value,
                        })
                      }
                    />
                  </div>

                  <div>
                    <label className={labelClass} htmlFor="new-name">
                      Libellé
                    </label>
                    <input
                      id="new-name"
                      className={inputClass}
                      value={nouvelleTaxe.libelle}
                      onChange={(e) =>
                        setNouvelleTaxe({
                          ...nouvelleTaxe,
                          libelle: e.target.value,
                        })
                      }
                    />
                  </div>

                  <div>
                    <label className={labelClass} htmlFor="new-periodicity">
                      Périodicité
                    </label>
                    <select
                      id="new-periodicity"
                      className={inputClass}
                      value={nouvelleTaxe.periodicite}
                      onChange={(e) =>
                        setNouvelleTaxe({
                          ...nouvelleTaxe,
                          periodicite: e.target.value as Periodicity,
                        })
                      }
                    >
                      {PERIODICITIES.map((periodicity) => (
                        <option
                          key={periodicity.value}
                          value={periodicity.value}
                        >
                          {periodicity.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className={labelClass} htmlFor="new-due-date">
                      Jour d'échéance (1 à 28)
                    </label>
                    <input
                      id="new-due-date"
                      type="number"
                      min="1"
                      max="28"
                      className={inputClass}
                      value={nouvelleTaxe.jourEcheance}
                      onChange={(e) =>
                        setNouvelleTaxe({
                          ...nouvelleTaxe,
                          jourEcheance: e.target.value,
                        })
                      }
                    />
                  </div>

                  <div className="sm:col-span-2">
                    <label className={labelClass} htmlFor="new-legal">
                      Base légale
                    </label>
                    <textarea
                      id="new-legal"
                      rows={4}
                      className="w-full rounded-lg border border-border bg-surface p-4 text-base text-ink focus:outline-2 focus:outline-brand"
                      value={nouvelleTaxe.baseLegale}
                      onChange={(e) =>
                        setNouvelleTaxe({
                          ...nouvelleTaxe,
                          baseLegale: e.target.value,
                        })
                      }
                    />
                  </div>
                </div>

                <div className="mt-7 flex flex-wrap justify-end gap-3">
                  <button
                    type="button"
                    onClick={retourListe}
                    className="min-h-11 rounded-lg border border-border px-5 font-semibold"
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
            )}

            {/* MODIFICATION D'UNE TAXE */}
            {mode === "modification" && selected && (
              <div>
                <h2 className="mb-2 text-2xl font-bold">Modifier la taxe</h2>
                <p className="mb-6 text-sm text-secondary">
                  Modifiez les informations de {selected.libelle}.
                </p>

                <div className="grid gap-5 sm:grid-cols-2">
                  <div>
                    <label className={labelClass} htmlFor="edit-code">
                      Code
                    </label>
                    <input
                      id="edit-code"
                      className={inputClass}
                      value={modifications.code}
                      onChange={(e) =>
                        setModifications({
                          ...modifications,
                          code: e.target.value,
                        })
                      }
                    />
                  </div>

                  <div>
                    <label className={labelClass} htmlFor="edit-name">
                      Libellé
                    </label>
                    <input
                      id="edit-name"
                      className={inputClass}
                      value={modifications.libelle}
                      onChange={(e) =>
                        setModifications({
                          ...modifications,
                          libelle: e.target.value,
                        })
                      }
                    />
                  </div>

                  <div>
                    <label className={labelClass} htmlFor="edit-periodicity">
                      Périodicité
                    </label>
                    <select
                      id="edit-periodicity"
                      className={inputClass}
                      value={modifications.periodicite}
                      onChange={(e) =>
                        setModifications({
                          ...modifications,
                          periodicite: e.target.value as Periodicity,
                        })
                      }
                    >
                      {PERIODICITIES.map((periodicity) => (
                        <option
                          key={periodicity.value}
                          value={periodicity.value}
                        >
                          {periodicity.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className={labelClass} htmlFor="edit-due-date">
                      Jour d'échéance
                    </label>
                    <input
                      id="edit-due-date"
                      type="number"
                      min="1"
                      max="28"
                      className={inputClass}
                      value={modifications.jourEcheance}
                      onChange={(e) =>
                        setModifications({
                          ...modifications,
                          jourEcheance: e.target.value,
                        })
                      }
                    />
                  </div>

                  <div className="sm:col-span-2">
                    <label className={labelClass} htmlFor="edit-legal">
                      Base légale
                    </label>
                    <textarea
                      id="edit-legal"
                      rows={4}
                      className="w-full rounded-lg border border-border bg-surface p-4 text-base text-ink focus:outline-2 focus:outline-brand"
                      value={modifications.baseLegale}
                      onChange={(e) =>
                        setModifications({
                          ...modifications,
                          baseLegale: e.target.value,
                        })
                      }
                    />
                  </div>
                </div>

                <div className="mt-7 flex flex-wrap justify-end gap-3">
                  <button
                    type="button"
                    onClick={retourDetails}
                    className="min-h-11 rounded-lg border border-border px-5 font-semibold"
                  >
                    Annuler
                  </button>

                  <button
                    type="button"
                    disabled={enregistrement}
                    onClick={modifierTaxe}
                    className="min-h-11 rounded-lg bg-brand px-5 font-bold text-white disabled:opacity-50"
                  >
                    {enregistrement ? "Enregistrement..." : "Enregistrer"}
                  </button>
                </div>
              </div>
            )}

            {/* AJOUT D'UN TARIF */}
            {mode === "nouveauTarif" && selected && (
              <div>
                <h2 className="mb-2 text-2xl font-bold">Nouveau tarif</h2>
                <p className="mb-6 text-sm text-secondary">
                  Taxe : {selected.libelle}
                </p>

                <div className="grid gap-5 sm:grid-cols-2">
                  <div>
                    <label className={labelClass} htmlFor="rate-amount">
                      Montant (FCFA)
                    </label>
                    <input
                      id="rate-amount"
                      type="number"
                      min="1"
                      className={inputClass}
                      value={nouveauTarif.montant}
                      onChange={(e) =>
                        setNouveauTarif({
                          ...nouveauTarif,
                          montant: e.target.value,
                        })
                      }
                    />
                  </div>

                  <div>
                    <label className={labelClass} htmlFor="rate-date">
                      Date d'effet
                    </label>
                    <input
                      id="rate-date"
                      type="date"
                      className={inputClass}
                      value={nouveauTarif.dateEffet}
                      onChange={(e) =>
                        setNouveauTarif({
                          ...nouveauTarif,
                          dateEffet: e.target.value,
                        })
                      }
                    />
                  </div>
                </div>

                <div className="mt-7 flex justify-end gap-3">
                  <button
                    type="button"
                    onClick={retourDetails}
                    className="min-h-11 rounded-lg border border-border px-5 font-semibold"
                  >
                    Annuler
                  </button>
                  <button
                    type="button"
                    disabled={enregistrement}
                    onClick={ajouterTarif}
                    className="min-h-11 rounded-lg bg-brand px-5 font-bold text-white disabled:opacity-50"
                  >
                    {enregistrement ? "Enregistrement..." : "Ajouter le tarif"}
                  </button>
                </div>
              </div>
            )}

            {/* MODIFICATION D'UN TARIF */}
            {mode === "modifierTarif" && selected && tarifSelectionne && (
              <div>
                <h2 className="mb-2 text-2xl font-bold">Modifier le tarif</h2>
                <p className="mb-6 text-sm text-secondary">
                  Taxe : {selected.libelle}
                </p>

                <div className="grid gap-5 sm:grid-cols-2">
                  <div>
                    <label className={labelClass} htmlFor="edit-rate-amount">
                      Montant (FCFA)
                    </label>
                    <input
                      id="edit-rate-amount"
                      type="number"
                      min="1"
                      className={inputClass}
                      value={nouveauTarif.montant}
                      onChange={(e) =>
                        setNouveauTarif({
                          ...nouveauTarif,
                          montant: e.target.value,
                        })
                      }
                    />
                  </div>

                  <div>
                    <label className={labelClass} htmlFor="edit-rate-date">
                      Date d'effet
                    </label>
                    <input
                      id="edit-rate-date"
                      type="date"
                      className={inputClass}
                      value={nouveauTarif.dateEffet}
                      onChange={(e) =>
                        setNouveauTarif({
                          ...nouveauTarif,
                          dateEffet: e.target.value,
                        })
                      }
                    />
                  </div>
                </div>

                <div className="mt-7 flex justify-end gap-3">
                  <button
                    type="button"
                    onClick={retourDetails}
                    className="min-h-11 rounded-lg border border-border px-5 font-semibold"
                  >
                    Annuler
                  </button>
                  <button
                    type="button"
                    disabled={enregistrement}
                    onClick={modifierTarif}
                    className="min-h-11 rounded-lg bg-brand px-5 font-bold text-white disabled:opacity-50"
                  >
                    {enregistrement ? "Enregistrement..." : "Enregistrer"}
                  </button>
                </div>
              </div>
            )}

            {/* GESTION DES ACTIVITÉS */}
            {mode === "activites" && selected && (
              <div>
                <h2 className="mb-2 text-2xl font-bold">
                  Activités concernées
                </h2>
                <p className="mb-6 text-sm text-secondary">
                  Sélectionnez les activités associées à {selected.libelle}.
                </p>

                {activites.filter((activite) => activite.active).length ===
                0 ? (
                  <p className="text-sm text-secondary">
                    Aucune activité active disponible.
                  </p>
                ) : (
                  <div className="grid gap-3 sm:grid-cols-2">
                    {activites
                      .filter((activite) => activite.active)
                      .map((activite) => (
                        <label
                          key={activite.id}
                          className="flex cursor-pointer items-center gap-3 rounded-lg border border-border bg-surface p-4"
                        >
                          <input
                            type="checkbox"
                            checked={activitesSelectionnees.includes(
                              activite.id,
                            )}
                            onChange={() => changerActivite(activite.id)}
                            className="size-4 accent-brand"
                          />
                          <span>
                            <span className="block font-semibold">
                              {activite.libelle}
                            </span>
                            <span className="text-xs text-secondary">
                              {activite.code}
                            </span>
                          </span>
                        </label>
                      ))}
                  </div>
                )}

                <div className="mt-7 flex justify-end gap-3">
                  <button
                    type="button"
                    onClick={retourDetails}
                    className="min-h-11 rounded-lg border border-border px-5 font-semibold"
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
            )}

            {/* CONSULTATION D'UNE TAXE */}
            {mode === "details" && selected && (
              <div>
                <div className="mb-6 flex flex-wrap items-start justify-between gap-4">
                  <div>
                    <p className="text-sm font-semibold text-secondary">
                      {selected.code}
                    </p>
                    <h2 className="mt-1 text-2xl font-bold sm:text-3xl">
                      {selected.libelle}
                    </h2>
                    <span
                      className={`mt-3 inline-block rounded-full px-3 py-1 text-sm font-bold ${
                        selected.active
                          ? "bg-card text-brand"
                          : "bg-menu text-secondary"
                      }`}
                    >
                      {selected.active ? "Active" : "Inactive"}
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={ouvrirModification}
                    className={`min-h-11 rounded-lg bg-brand px-5 font-bold text-white hover:opacity-90 ${focusRing}`}
                  >
                    Modifier
                  </button>
                </div>

                <div className="rounded-xl border border-border bg-surface p-5">
                  <h3 className="mb-4 text-lg font-bold">
                    Informations générales
                  </h3>

                  <div className="grid gap-5 sm:grid-cols-2">
                    <div>
                      <p className="text-sm text-secondary">Périodicité</p>
                      <p className="mt-1 font-semibold">
                        {selected.periodicite}
                      </p>
                    </div>

                    <div>
                      <p className="text-sm text-secondary">Jour d'échéance</p>
                      <p className="mt-1 font-semibold">
                        {selected.jourEcheance}
                      </p>
                    </div>

                    <div className="sm:col-span-2">
                      <p className="text-sm text-secondary">Base légale</p>
                      <p className="mt-1 whitespace-pre-wrap font-medium">
                        {selected.baseLegale || "Non renseignée"}
                      </p>
                    </div>
                  </div>
                </div>

                {/* ACTIVITÉS */}
                <div className="mt-7">
                  <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
                    <h3 className="text-lg font-bold">Activités concernées</h3>
                    <button
                      type="button"
                      onClick={ouvrirActivites}
                      className={`min-h-10 rounded-lg border border-border px-4 font-semibold hover:bg-card ${focusRing}`}
                    >
                      Gérer les activités
                    </button>
                  </div>

                  {selected.activites.length === 0 ? (
                    <p className="text-sm text-secondary">
                      Aucune activité associée à cette taxe.
                    </p>
                  ) : (
                    <div className="flex flex-wrap gap-2">
                      {selected.activites.map((activite) => (
                        <span
                          key={activite.id}
                          className="rounded-full bg-card px-4 py-2 text-sm font-semibold text-brand"
                        >
                          {activite.libelle}
                        </span>
                      ))}
                    </div>
                  )}
                </div>

                {/* TARIFS */}
                <div className="mt-8">
                  <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                    <h3 className="text-lg font-bold">Historique des tarifs</h3>
                    <button
                      type="button"
                      onClick={ouvrirNouveauTarif}
                      className={`min-h-11 rounded-lg bg-brand px-5 font-bold text-white hover:opacity-90 ${focusRing}`}
                    >
                      + Nouveau tarif
                    </button>
                  </div>

                  {selected.versions.length === 0 ? (
                    <p className="rounded-lg border border-border bg-surface p-4 text-sm text-secondary">
                      Aucun tarif enregistré pour cette taxe.
                    </p>
                  ) : (
                    <div className="overflow-x-auto rounded-xl border border-border bg-surface">
                      <table className="w-full min-w-[620px] text-left text-sm">
                        <thead className="bg-menu text-secondary">
                          <tr>
                            <th className="px-4 py-3 font-semibold">
                              Date d'effet
                            </th>
                            <th className="px-4 py-3 text-right font-semibold">
                              Montant
                            </th>
                            <th className="px-4 py-3 font-semibold">
                              Créé par
                            </th>
                            <th className="px-4 py-3 font-semibold">Actions</th>
                          </tr>
                        </thead>

                        <tbody>
                          {[...selected.versions]
                            .sort(
                              (a, b) =>
                                new Date(b.dateEffet).getTime() -
                                new Date(a.dateEffet).getTime(),
                            )
                            .map((tarif, index) => (
                              <tr
                                key={tarif.id}
                                className="border-t border-border"
                              >
                                <td className="px-4 py-3">
                                  {formatDate(tarif.dateEffet)}
                                  {index === 0 && (
                                    <span className="ml-2 rounded-full bg-card px-2 py-1 text-xs font-bold text-brand">
                                      En vigueur
                                    </span>
                                  )}
                                </td>
                                <td className="px-4 py-3 text-right font-semibold">
                                  {formatAmount(tarif.montant)} FCFA
                                </td>
                                <td className="px-4 py-3 text-secondary">
                                  {tarif.creePar || "Non renseigné"}
                                </td>
                                <td className="px-4 py-3">
                                  <div className="flex gap-3">
                                    <button
                                      type="button"
                                      onClick={() =>
                                        ouvrirModificationTarif(tarif)
                                      }
                                      className="font-semibold text-brand hover:underline"
                                    >
                                      Modifier
                                    </button>
                                    <button
                                      type="button"
                                      disabled={enregistrement}
                                      onClick={() => supprimerTarif(tarif)}
                                      className="font-semibold text-rejected hover:underline"
                                    >
                                      Supprimer
                                    </button>
                                  </div>
                                </td>
                              </tr>
                            ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              </div>
            )}

            {!selected && mode === "details" && (
              <p className="text-secondary">
                Sélectionnez une taxe dans la liste.
              </p>
            )}
          </section>
        )}
      </div>
    </div>
  );
}
