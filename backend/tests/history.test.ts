import { describe, expect, it } from 'vitest';
import { appendStatusHistory } from '../src/utils/history';

describe('Vehicle Lifecycle Status History', () => {
  it('records initial vehicle status and prepends subsequent transitions', () => {
    const initial = appendStatusHistory([], null, 'in_prep', 'inventory@apexmotors.example.com', 'Vehicle created');
    expect(initial).toHaveLength(1);
    expect(initial[0].toStatus).toBe('in_prep');

    const available = appendStatusHistory(initial, 'in_prep', 'available', 'owner@apexmotors.example.com');
    expect(available).toHaveLength(2);
    expect(available[0].fromStatus).toBe('in_prep');
    expect(available[0].toStatus).toBe('available');
  });

  it('does not duplicate identical consecutive status updates', () => {
    const initial = appendStatusHistory([], null, 'available', 'system');
    const unchanged = appendStatusHistory(initial, 'available', 'available', 'system');
    expect(unchanged).toHaveLength(1);
  });
});
