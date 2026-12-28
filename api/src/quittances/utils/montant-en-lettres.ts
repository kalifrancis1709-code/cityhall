const unites = [
  'zéro',
  'un',
  'deux',
  'trois',
  'quatre',
  'cinq',
  'six',
  'sept',
  'huit',
  'neuf',
  'dix',
  'onze',
  'douze',
  'treize',
  'quatorze',
  'quinze',
  'seize',
  'dix-sept',
  'dix-huit',
  'dix-neuf',
];

function moinsDeCent(nombre: number): string {
  if (nombre < 20) {
    return unites[nombre];
  }

  const dizaines = [
    '',
    '',
    'vingt',
    'trente',
    'quarante',
    'cinquante',
    'soixante',
    'soixante',
    'quatre-vingts',
    'quatre-vingt',
  ];

  const dizaine = Math.floor(nombre / 10);
  const unite = nombre % 10;

  if (dizaine === 7 || dizaine === 9) {
    const reste = nombre - (dizaine - 1) * 10;

    if (reste === 11 && dizaine === 7) {
      return 'soixante et onze';
    }

    return dizaines[dizaine] + '-' + moinsDeCent(reste);
  }

  if (dizaine === 8 && unite === 0) {
    return 'quatre-vingts';
  }

  if (unite === 0) {
    return dizaines[dizaine];
  }

  if (unite === 1 && dizaine !== 8) {
    return dizaines[dizaine] + ' et un';
  }

  return dizaines[dizaine] + '-' + unites[unite];
}

function moinsDeMille(nombre: number): string {
  if (nombre < 100) {
    return moinsDeCent(nombre);
  }

  const centaines = Math.floor(nombre / 100);
  const reste = nombre % 100;

  let resultat = centaines === 1 ? 'cent' : unites[centaines] + ' cent';

  if (centaines > 1 && reste === 0) {
    resultat += 's';
  }

  if (reste > 0) {
    resultat += ' ' + moinsDeCent(reste);
  }

  return resultat;
}

export function montantEnLettres(nombre: number): string {
  if (!Number.isSafeInteger(nombre) || nombre < 0 || nombre > 999999999) {
    throw new Error('Montant invalide');
  }

  if (nombre < 1000) {
    return moinsDeMille(nombre) + ' francs CFA';
  }

  const millions = Math.floor(nombre / 1000000);
  const milliers = Math.floor((nombre % 1000000) / 1000);
  const reste = nombre % 1000;

  const parties: string[] = [];

  if (millions > 0) {
    parties.push(
      millions === 1 ? 'un million' : moinsDeMille(millions) + ' millions',
    );
  }

  if (milliers > 0) {
    parties.push(milliers === 1 ? 'mille' : moinsDeMille(milliers) + ' mille');
  }

  if (reste > 0) {
    parties.push(moinsDeMille(reste));
  }

  return parties.join(' ') + ' francs CFA';
}
