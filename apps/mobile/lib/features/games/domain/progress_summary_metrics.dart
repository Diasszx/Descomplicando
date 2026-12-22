import 'package:flutter/foundation.dart';
import '../../../core/api/generated/api.dart';

@immutable
class ProgressSummaryMetrics {
  const ProgressSummaryMetrics({
    required this.totalSessions,
    required this.completedSessions,
    required this.averageAccuracyPercent,
    required this.totalPracticeSeconds,
  });

  factory ProgressSummaryMetrics.fromItems(
    List<GameSessionHistoryResponseDtoItemsItem> items,
  ) {
    if (items.isEmpty) {
      return const ProgressSummaryMetrics(
        totalSessions: 0,
        completedSessions: 0,
        averageAccuracyPercent: 0,
        totalPracticeSeconds: 0,
      );
    }

    var completedCount = 0;
    var accuracySum = 0.0;
    var totalSeconds = 0;

    for (final item in items) {
      totalSeconds += item.durationSeconds < 0 ? 0 : item.durationSeconds;
      if (item.status == GameSessionHistoryResponseDtoItemsItemStatus.completed) {
        completedCount += 1;
        accuracySum += item.accuracyPercentage.toDouble();
      }
    }

    final avgAccuracy =
        completedCount > 0 ? accuracySum / completedCount : 0.0;

    return ProgressSummaryMetrics(
      totalSessions: items.length,
      completedSessions: completedCount,
      averageAccuracyPercent: avgAccuracy,
      totalPracticeSeconds: totalSeconds,
    );
  }

  final int totalSessions;
  final int completedSessions;
  final double averageAccuracyPercent;
  final int totalPracticeSeconds;
}
