import 'dart:math';

/// Embaralha uma lista sem mutar a coleção original (Fisher-Yates).
/// Aceita [Random] injetável para testes unitários determinísticos.
List<T> shuffleList<T>(List<T> items, {Random? random}) {
  final copy = List<T>.of(items);
  final rng = random ?? Random();
  for (var i = copy.length - 1; i > 0; i--) {
    final j = rng.nextInt(i + 1);
    final temp = copy[i];
    copy[i] = copy[j];
    copy[j] = temp;
  }
  return copy;
}
