export type Periodicity = "mensuelle" | "trimestrielle" | "annuelle";

export type Activite = {
  id: string;
  code: string;
  libelle: string;
  active: boolean;
};

export type Rate = {
  id: string;
  montant: number;
  dateEffet: string;
  creePar?: string;
};

export interface Taxe {
  id: string;
  code: string;
  libelle: string;
  baseLegale: string;
  periodicite: Periodicity;
  jourEcheance: number;
  active: boolean;
  versions: Rate[];
  activites: Activite[];
}
