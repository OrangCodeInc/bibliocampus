// Exécuté par Jest AVANT chaque fichier de test : configuration de test (valeurs factices).
// On utilise une base DÉDIÉE aux tests, vidée et remplie à chaque fichier.
process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = process.env.JWT_SECRET_TEST || 'secret-de-test-uniquement-pour-jest';
process.env.MONGODB_URI = process.env.MONGODB_URI_TEST || 'mongodb://127.0.0.1:27017/biblio_campus_test';
