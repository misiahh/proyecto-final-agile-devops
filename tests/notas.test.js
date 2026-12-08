const { media, aprobado, calificacion } = require('../src/notas');

const MENSAJE_NOTA = 'La nota debe ser un número entre 0 y 10';
const VALORES_NO_VALIDOS = [-0.01, 10.01, -5, 11, NaN, '7', null, undefined, {}];

describe('media', () => {
  test('calcula la media de varias notas', () => {
    expect(media([5, 7, 9])).toBe(7);
  });

  test('con una sola nota devuelve esa nota', () => {
    expect(media([6.5])).toBe(6.5);
  });

  test('redondea el resultado a dos decimales', () => {
    expect(media([1, 2, 2])).toBe(1.67);
    expect(media([6.5, 7.25])).toBe(6.88);
  });

  test('acepta los extremos de la escala', () => {
    expect(media([0, 10])).toBe(5);
    expect(media([0, 0, 0])).toBe(0);
    expect(media([10, 10])).toBe(10);
  });

  test('falla si la lista está vacía', () => {
    expect(() => media([])).toThrow('Hace falta al menos una nota');
  });

  test.each([undefined, null, 7, '5,7', {}])('falla si no recibe una lista (%p)', (valor) => {
    expect(() => media(valor)).toThrow('Hace falta al menos una nota');
  });

  test.each(VALORES_NO_VALIDOS)('falla si alguna nota no es válida (%p)', (valor) => {
    expect(() => media([5, valor, 7])).toThrow(MENSAJE_NOTA);
  });
});

describe('aprobado', () => {
  test('un 4,9 no es un aprobado', () => {
    expect(aprobado(4.9)).toBe(false);
  });

  test.each([
    [0, false],
    [4.99, false],
    [5, true],
    [7.5, true],
    [10, true],
  ])('aprobado(%p) devuelve %p', (nota, esperado) => {
    expect(aprobado(nota)).toBe(esperado);
  });

  test.each(VALORES_NO_VALIDOS)('falla con una nota no válida (%p)', (valor) => {
    expect(() => aprobado(valor)).toThrow(MENSAJE_NOTA);
  });
});

describe('calificacion', () => {
  test('un 7,5 es un notable', () => {
    expect(calificacion(7.5)).toBe('Notable');
  });

  // Valores en los límites de cada tramo de la escala
  test.each([
    [0, 'Suspenso'],
    [4.99, 'Suspenso'],
    [5, 'Aprobado'],
    [5.99, 'Aprobado'],
    [6, 'Bien'],
    [6.99, 'Bien'],
    [7, 'Notable'],
    [8.99, 'Notable'],
    [9, 'Sobresaliente'],
    [10, 'Sobresaliente'],
  ])('calificacion(%p) es %p', (nota, esperado) => {
    expect(calificacion(nota)).toBe(esperado);
  });

  test.each(VALORES_NO_VALIDOS)('falla con una nota no válida (%p)', (valor) => {
    expect(() => calificacion(valor)).toThrow(MENSAJE_NOTA);
  });
});
