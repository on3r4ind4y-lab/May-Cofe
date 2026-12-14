import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { AppTheme } from '@/constants/Theme';
import { formatVND } from '@/data/mockMenu';

interface VietQRCardProps {
  amount: number;
  transferNote: string;
}

// Deterministic decorative QR matrix for instant offline/sandbox rendering
const QR_PATTERN = [
  '111111101010101111111',
  '100000101100101000001',
  '101110100110101011101',
  '101110101011001011101',
  '101110101101101011101',
  '100000100010001000001',
  '111111101010101111111',
  '000000001101000000000',
  '101101110110110110101',
  '010010001001001001010',
  '110110101110101101110',
  '001001010001010010001',
  '101110110110110110101',
  '000000001010100000000',
  '111111101101011011010',
  '100000100110101000101',
  '101110101011011101011',
  '101110100100100010100',
  '101110101110101101110',
  '100000101001010010001',
  '111111100110101101011',
];

export function VietQRCard({ amount, transferNote }: VietQRCardProps) {
  return (
    <View style={styles.container}>
      <Text style={styles.title}>Quét mã QR để thanh toán</Text>
      <Text style={styles.subtitle}>Hỗ trợ mọi ứng dụng Ngân hàng & Ví điện tử (VietQR)</Text>

      <View style={styles.qrFrame}>
        <View style={styles.qrGrid}>
          {QR_PATTERN.map((row, rIdx) => (
            <View key={rIdx} style={styles.qrRow}>
              {row.split('').map((cell, cIdx) => (
                <View
                  key={cIdx}
                  style={[
                    styles.qrCell,
                    { backgroundColor: cell === '1' ? '#1E1B18' : '#FFFFFF' },
                  ]}
                />
              ))}
            </View>
          ))}
        </View>
      </View>

      <View style={styles.infoBox}>
        <View style={styles.infoRow}>
          <Text style={styles.infoLabel}>Ngân hàng</Text>
          <Text style={styles.infoValue}>MB Bank • 0901 234 567</Text>
        </View>
        <View style={styles.infoRow}>
          <Text style={styles.infoLabel}>Chủ tài khoản</Text>
          <Text style={styles.infoValue}>MAY CAFE AND TEA</Text>
        </View>
        <View style={styles.infoRow}>
          <Text style={styles.infoLabel}>Số tiền</Text>
          <Text style={[styles.infoValue, styles.amount]}>{formatVND(amount)}</Text>
        </View>
        <View style={styles.infoRow}>
          <Text style={styles.infoLabel}>Nội dung CK</Text>
          <Text style={styles.infoValue}>{transferNote}</Text>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: AppTheme.surface,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: AppTheme.border,
    padding: 16,
    alignItems: 'center',
    gap: 10,
  },
  title: {
    fontSize: 16,
    fontWeight: '700',
    color: AppTheme.text,
  },
  subtitle: {
    fontSize: 12,
    color: AppTheme.textSecondary,
    textAlign: 'center',
  },
  qrFrame: {
    padding: 14,
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: AppTheme.border,
    marginVertical: 4,
  },
  qrGrid: {
    gap: 0,
  },
  qrRow: {
    flexDirection: 'row',
  },
  qrCell: {
    width: 7,
    height: 7,
  },
  infoBox: {
    width: '100%',
    backgroundColor: AppTheme.surfaceMuted,
    borderRadius: 12,
    padding: 12,
    gap: 6,
  },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  infoLabel: {
    fontSize: 12,
    color: AppTheme.textSecondary,
  },
  infoValue: {
    fontSize: 13,
    fontWeight: '700',
    color: AppTheme.text,
  },
  amount: {
    color: AppTheme.primaryDark,
    fontSize: 15,
  },
});
