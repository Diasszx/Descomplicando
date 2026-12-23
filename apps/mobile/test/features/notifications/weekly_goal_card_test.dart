import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:fono_mobile/core/api/generated/api.dart';
import 'package:fono_mobile/core/theme/app_theme.dart';
import 'package:fono_mobile/features/notifications/presentation/widgets/notification_opt_in_tile.dart';
import 'package:fono_mobile/features/notifications/presentation/widgets/weekly_goal_card.dart';

Widget _wrapWithTheme(Widget child) {
  return MaterialApp(
    theme: FonoTheme.light(),
    home: Scaffold(body: child),
  );
}

WeeklyGoalProgressDto _makeProgress({
  bool isEnabled = true,
  List<int> daysOfWeek = const [1, 3, 5],
  String? reminderTime = '18:00',
  int targetDaysPerWeek = 3,
  int completedDaysThisWeek = 1,
  int remainingDaysThisWeek = 2,
  bool isGoalMetThisWeek = false,
  bool completedToday = false,
}) {
  return WeeklyGoalProgressDto(
    isEnabled: isEnabled,
    daysOfWeek: daysOfWeek,
    reminderTime: reminderTime,
    timezone: 'America/Sao_Paulo',
    targetDaysPerWeek: targetDaysPerWeek,
    completedDaysThisWeek: completedDaysThisWeek,
    remainingDaysThisWeek: remainingDaysThisWeek,
    isGoalMetThisWeek: isGoalMetThisWeek,
    completedToday: completedToday,
    completedDatesThisWeek: const ['2026-12-21'],
    weekStartDate: '2026-12-21',
    weekEndDate: '2026-12-27',
    patientNotificationsEnabled: true,
  );
}

void main() {
  testWidgets('WeeklyGoalCard exibe progresso 1/3 e dias agendados', (
    tester,
  ) async {
    await tester.pumpWidget(
      _wrapWithTheme(WeeklyGoalCard(progress: _makeProgress())),
    );

    expect(find.text('Meta da Semana'), findsOneWidget);
    expect(find.text('1/3'), findsOneWidget);
    expect(find.text('Faltam 2 dias na semana'), findsOneWidget);
    expect(find.textContaining('Seg, Qua, Sex às 18:00'), findsOneWidget);
  });

  testWidgets('WeeklyGoalCard exibe estado concluído quando 3/3', (
    tester,
  ) async {
    await tester.pumpWidget(
      _wrapWithTheme(
        WeeklyGoalCard(
          progress: _makeProgress(
            completedDaysThisWeek: 3,
            remainingDaysThisWeek: 0,
            isGoalMetThisWeek: true,
            completedToday: true,
          ),
        ),
      ),
    );

    expect(find.text('Meta da semana concluída!'), findsOneWidget);
    expect(find.text('3/3'), findsOneWidget);
    expect(find.text('Hoje feito'), findsOneWidget);
  });

  testWidgets('WeeklyGoalCard não renderiza nada quando desativada', (
    tester,
  ) async {
    await tester.pumpWidget(
      _wrapWithTheme(
        WeeklyGoalCard(
          progress: _makeProgress(
            isEnabled: false,
            daysOfWeek: const [],
            targetDaysPerWeek: 0,
          ),
        ),
      ),
    );

    expect(find.text('Meta da Semana'), findsNothing);
  });

  testWidgets('NotificationOptInTile dispara callback ao alternar switch', (
    tester,
  ) async {
    bool? capturedValue;
    await tester.pumpWidget(
      _wrapWithTheme(
        NotificationOptInTile(
          enabled: true,
          isBusy: false,
          onChanged: (value) => capturedValue = value,
        ),
      ),
    );

    expect(find.text('Lembretes da meta semanal'), findsOneWidget);
    await tester.tap(find.byType(Switch));
    await tester.pump();
    expect(capturedValue, isFalse);
  });
}
