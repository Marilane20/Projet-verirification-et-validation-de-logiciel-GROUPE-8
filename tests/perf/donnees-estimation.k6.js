const GRAINE = 20261209;

function aleatoireDeterministe(iteration, canal) {
  let etat = (GRAINE + iteration * 4 + canal) >>> 0;
  etat = (Math.imul(etat, 1664525) + 1013904223) >>> 0;
  return etat / 0x100000000;
}

export function creerCorpsEstimation(iteration) {
  return {
    depart: {
      lat: 4.05 + aleatoireDeterministe(iteration, 0) * 0.02,
      lon: 9.76 + aleatoireDeterministe(iteration, 1) * 0.02,
    },
    arrivee: {
      lat: 4.06 + aleatoireDeterministe(iteration, 2) * 0.02,
      lon: 9.78 + aleatoireDeterministe(iteration, 3) * 0.02,
    },
  };
}
