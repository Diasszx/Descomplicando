import 'dart:math';

import 'package:flutter_test/flutter_test.dart';
import 'package:fono_mobile/features/games/engines/sound_image/sound_image_shuffle.dart';

void main() {
  group('shuffleList', () {
    test('mantém todos os elementos sem mutar a lista original', () {
      final original = <String>['a', 'b', 'c', 'd'];
      final shuffled = shuffleList(original, random: Random(42));

      expect(original, <String>['a', 'b', 'c', 'd']);
      expect(shuffled.length, original.length);
      expect(shuffled.toSet(), original.toSet());
    });

    test('é determinístico quando recebe Random com mesma seed', () {
      final items = <int>[1, 2, 3, 4, 5, 6];
      final run1 = shuffleList(items, random: Random(123));
      final run2 = shuffleList(items, random: Random(123));

      expect(run1, run2);
    });
  });
}
