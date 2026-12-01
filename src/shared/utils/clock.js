// Horloge de l'application. Toujours appeler clock.now() (et non new Date()) dans les services :
// les tests peuvent ainsi « voyager dans le temps » avec jest.spyOn(clock, 'now').
module.exports = {
  now: () => new Date(),
};
