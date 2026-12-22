import { describe, expect, it } from 'vitest';
import {
  RegisterNotificationDeviceRequestSchema,
  UnregisterNotificationDeviceRequestSchema,
  UpdateNotificationPreferencesRequestSchema,
  WeeklyGoalInputSchema,
} from './notifications.schema';

describe('notifications.schema', () => {
  describe('WeeklyGoalInputSchema', () => {
    it('deduplica e ordena daysOfWeek e aceita reminderTime HH:mm', () => {
      const parsed = WeeklyGoalInputSchema.parse({
        daysOfWeek: [5, 1, 3, 1],
        reminderTime: ' 18:30 ',
      });

      expect(parsed).toEqual({
        daysOfWeek: [1, 3, 5],
        reminderTime: '18:30',
      });
    });

    it('rejeita quando há dias selecionados sem reminderTime', () => {
      const result = WeeklyGoalInputSchema.safeParse({
        daysOfWeek: [1, 3, 5],
        reminderTime: null,
      });

      expect(result.success).toBe(false);
    });

    it('rejeita horário fora do formato HH:mm', () => {
      const result = WeeklyGoalInputSchema.safeParse({
        daysOfWeek: [2],
        reminderTime: '25:00',
      });

      expect(result.success).toBe(false);
    });

    it('normaliza reminderTime para null quando daysOfWeek está vazio', () => {
      const parsed = WeeklyGoalInputSchema.parse({
        daysOfWeek: [],
        reminderTime: '18:00',
      });

      expect(parsed).toEqual({
        daysOfWeek: [],
        reminderTime: null,
      });
    });

    it('rejeita dia fora do intervalo 1..7', () => {
      const result = WeeklyGoalInputSchema.safeParse({
        daysOfWeek: [0, 8],
        reminderTime: '09:00',
      });

      expect(result.success).toBe(false);
    });
  });

  describe('RegisterNotificationDeviceRequestSchema', () => {
    it('valida token e sanitiza deviceLabel removendo tags HTML', () => {
      const parsed = RegisterNotificationDeviceRequestSchema.parse({
        token: 'fcm_token_valid_1234567890_abcdef',
        platform: 'ANDROID',
        deviceLabel: '<b>Pixel 8</b>',
      });

      expect(parsed).toEqual({
        token: 'fcm_token_valid_1234567890_abcdef',
        platform: 'ANDROID',
        deviceLabel: 'Pixel 8',
      });
    });

    it('rejeita token muito curto', () => {
      const result = RegisterNotificationDeviceRequestSchema.safeParse({
        token: 'curto',
        platform: 'ANDROID',
      });

      expect(result.success).toBe(false);
    });
  });

  describe('UnregisterNotificationDeviceRequestSchema', () => {
    it('aceita token válido', () => {
      const parsed = UnregisterNotificationDeviceRequestSchema.parse({
        token: 'fcm_token_valid_1234567890_abcdef',
      });
      expect(parsed.token).toBe('fcm_token_valid_1234567890_abcdef');
    });
  });

  describe('UpdateNotificationPreferencesRequestSchema', () => {
    it('valida boolean patientNotificationsEnabled', () => {
      expect(
        UpdateNotificationPreferencesRequestSchema.parse({
          patientNotificationsEnabled: false,
        }),
      ).toEqual({ patientNotificationsEnabled: false });
    });
  });
});
