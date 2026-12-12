// Configuración de Jest
// - Cobertura en lcov (SonarQube), cobertura (Jenkins), json-summary (GitHub Actions) y texto (consola).
// - Resultados en formato JUnit (Jenkins y GitHub Actions) en reports/junit.xml.
module.exports = {
  testEnvironment: 'node',
  // src debe estar en roots para que los ficheros sin tests también cuenten en la cobertura
  roots: ['<rootDir>/src', '<rootDir>/tests'],
  testMatch: ['<rootDir>/tests/**/*.test.js'],
  collectCoverageFrom: ['src/**/*.js'],
  coverageDirectory: 'coverage',
  coverageReporters: ['text', 'text-summary', 'lcov', 'cobertura', 'json-summary'],
  coverageThreshold: {
    global: { branches: 80, functions: 80, lines: 80, statements: 80 },
  },
  reporters: [
    'default',
    ['jest-junit', {
      outputDirectory: 'reports',
      outputName: 'junit.xml',
      suiteNameTemplate: '{filepath}',
      classNameTemplate: '{classname}',
      titleTemplate: '{title}',
    }],
  ],
};
