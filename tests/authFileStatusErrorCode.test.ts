import { describe, expect, test } from 'bun:test';
import {
  getAuthFileStatusErrorCode,
  isZeroSuccessMultipleFailures,
  parseAuthFileStatusErrorCode,
} from '@/features/authFiles/constants';
import type { AuthFileItem } from '@/types';

describe('parseAuthFileStatusErrorCode', () => {
  test('extracts code from xAI-style JSON status messages', () => {
    const message =
      '{"code":"permission-denied","error":"Access to the chat endpoint is denied. Please ensure you\'re using the correct credentials."}';
    expect(parseAuthFileStatusErrorCode(message)).toBe('permission-denied');
  });

  test('supports alternate code field names', () => {
    expect(parseAuthFileStatusErrorCode('{"error_code":"quota_exhausted","message":"no quota"}')).toBe(
      'quota_exhausted'
    );
    expect(parseAuthFileStatusErrorCode('{"errorCode":"rate_limited"}')).toBe('rate_limited');
  });

  test('falls back to regex when JSON is slightly malformed', () => {
    expect(parseAuthFileStatusErrorCode('{code:"permission-denied", error: "x"}')).toBe(
      'permission-denied'
    );
  });

  test('returns null for healthy / plain messages without codes', () => {
    expect(parseAuthFileStatusErrorCode('ok')).toBeNull();
    expect(parseAuthFileStatusErrorCode('healthy')).toBeNull();
    expect(parseAuthFileStatusErrorCode('token expired')).toBeNull();
    expect(parseAuthFileStatusErrorCode('')).toBeNull();
  });
});

describe('getAuthFileStatusErrorCode', () => {
  test('prefers explicit error_code fields over message parsing', () => {
    const file = {
      name: 'xai.json',
      error_code: 'explicit-code',
      status_message: '{"code":"permission-denied"}',
    } as AuthFileItem;
    expect(getAuthFileStatusErrorCode(file)).toBe('explicit-code');
  });

  test('parses status_message when no explicit field exists', () => {
    const file = {
      name: 'xai.json',
      status_message: '{"code":"permission-denied","error":"denied"}',
    } as AuthFileItem;
    expect(getAuthFileStatusErrorCode(file)).toBe('permission-denied');
  });
});

describe('isZeroSuccessMultipleFailures', () => {
  test('matches 0 success and >= 2 failures', () => {
    expect(isZeroSuccessMultipleFailures({ name: 'a', success: 0, failed: 2 } as AuthFileItem)).toBe(
      true
    );
    expect(isZeroSuccessMultipleFailures({ name: 'b', success: 0, failed: 3 } as AuthFileItem)).toBe(
      true
    );
  });

  test('rejects single failure or any success', () => {
    expect(isZeroSuccessMultipleFailures({ name: 'a', success: 0, failed: 1 } as AuthFileItem)).toBe(
      false
    );
    expect(isZeroSuccessMultipleFailures({ name: 'b', success: 1, failed: 5 } as AuthFileItem)).toBe(
      false
    );
    expect(isZeroSuccessMultipleFailures({ name: 'c', success: 0, failed: 0 } as AuthFileItem)).toBe(
      false
    );
  });

  test('handles string counters', () => {
    expect(
      isZeroSuccessMultipleFailures({ name: 'a', success: '0', failed: '4' } as AuthFileItem)
    ).toBe(true);
  });
});
