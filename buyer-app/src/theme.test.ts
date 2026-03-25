import { describe, expect, it } from 'vitest';
import { colors, commonStyles, statusColor } from './theme';

describe('theme', () => {
  it('exports color palette and base styles', () => {
    expect(colors.bgPrimary).toBe('#0a0a0f');
    expect(commonStyles.container).toBeDefined();
    expect(commonStyles.card).toBeDefined();
    expect(commonStyles.btnPrimary).toBeDefined();
  });

  it('maps all order status values', () => {
    expect(statusColor('PENDING').text).toBe(colors.warning);
    expect(statusColor('CONFIRMED').text).toBe(colors.info);
    expect(statusColor('SHIPPED').text).toBe(colors.accentSecondary);
    expect(statusColor('DELIVERED').text).toBe(colors.success);
    expect(statusColor('CANCELLED').text).toBe(colors.danger);
    expect(statusColor('UNKNOWN').text).toBe(colors.textSecondary);
  });
});
