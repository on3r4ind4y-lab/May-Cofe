import React, { useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';

import { AppTheme } from '@/constants/Theme';
import { useOrder } from '@/context/OrderContext';
import { formatVND } from '@/data/mockMenu';

const BASELINE_DAILY = [
  { label: 'T2', value: 1850000 },
  { label: 'T3', value: 2120000 },
  { label: 'T4', value: 1940000 },
  { label: 'T5', value: 2480000 },
  { label: 'T6', value: 3150000 },
  { label: 'T7', value: 3890000 },
];

const BASELINE_WEEKLY = [
  { label: 'Tuần 1', value: 12400000 },
  { label: 'Tuần 2', value: 14800000 },
  { label: 'Tuần 3', value: 13950000 },
];

export function RevenueAnalytics() {
  const { width } = useWindowDimensions();
  const { orders, products } = useOrder();
  const [period, setPeriod] = useState<'daily' | 'weekly'>('daily');

  const todayRevenue = useMemo(
    () => orders.reduce((sum, o) => sum + o.total_amount, 0),
    [orders]
  );

  const avgOrderValue = orders.length > 0 ? Math.round(todayRevenue / orders.length) : 0;
  const availableCount = products.filter((p) => p.is_available).length;

  const chartData = useMemo(() => {
    if (period === 'daily') {
      return [...BASELINE_DAILY, { label: 'Hôm nay', value: 2450000 + todayRevenue }];
    }
    return [...BASELINE_WEEKLY, { label: 'Tuần này', value: 15200000 + todayRevenue }];
  }, [period, todayRevenue]);

  const maxChartValue = Math.max(...chartData.map((d) => d.value), 1);

  const topProducts = useMemo(() => {
    const counts = new Map<string, { name: string; qty: number; revenue: number }>();

    // Baseline historical volume so chart looks realistic immediately
    const baseline: Record<string, number> = {
      'tea-nhan-dac': 48,
      'mi-cay-bo': 42,
      'tea-mang-cau-dac': 34,
      'mi-cay-thap-cam': 29,
      'yaourt-hat-dac': 24,
    };

    products.forEach((p) => {
      const baseQty = baseline[p.id] ?? 0;
      if (baseQty > 0) {
        counts.set(p.id, {
          name: p.name,
          qty: baseQty,
          revenue: baseQty * p.base_price,
        });
      }
    });

    orders.forEach((order) => {
      order.items.forEach((item) => {
        const current = counts.get(item.product_id) ?? {
          name: item.product_name,
          qty: 0,
          revenue: 0,
        };
        current.qty += item.quantity;
        current.revenue += item.unit_price * item.quantity;
        counts.set(item.product_id, current);
      });
    });

    return Array.from(counts.values())
      .sort((a, b) => b.qty - a.qty)
      .slice(0, 5);
  }, [orders, products]);

  const maxTopQty = Math.max(...topProducts.map((t) => t.qty), 1);
  const isWide = width >= 820;

  return (
    <View style={styles.container}>
      {/* KPI Cards */}
      <View style={[styles.kpiGrid, isWide && styles.kpiGridWide]}>
        <View style={[styles.kpiCard, isWide && styles.kpiCardWide]}>
          <Text style={styles.kpiLabel}>Doanh thu đơn hiện tại</Text>
          <Text style={styles.kpiValue}>{formatVND(todayRevenue)}</Text>
          <Text style={styles.kpiSub}>Tính trên {orders.length} đơn đang ghi nhận</Text>
        </View>
        <View style={[styles.kpiCard, isWide && styles.kpiCardWide]}>
          <Text style={styles.kpiLabel}>Giá trị trung bình / đơn</Text>
          <Text style={styles.kpiValue}>{formatVND(avgOrderValue)}</Text>
          <Text style={styles.kpiSub}>Mục tiêu ngày: 85.000đ</Text>
        </View>
        <View style={[styles.kpiCard, isWide && styles.kpiCardWide]}>
          <Text style={styles.kpiLabel}>Món đang mở bán</Text>
          <Text style={styles.kpiValue}>
            {availableCount}/{products.length}
          </Text>
          <Text style={styles.kpiSub}>{products.length - availableCount} món đang tạm hết</Text>
        </View>
      </View>

      {/* Revenue Chart */}
      <View style={styles.card}>
        <View style={styles.cardHeader}>
          <View>
            <Text style={styles.cardTitle}>Biểu đồ doanh thu</Text>
            <Text style={styles.cardSub}>Tổng hợp doanh thu bán hàng tại quán & online</Text>
          </View>
          <View style={styles.toggleRow}>
            <Pressable
              onPress={() => setPeriod('daily')}
              style={[styles.toggleBtn, period === 'daily' && styles.toggleBtnActive]}>
              <Text style={[styles.toggleText, period === 'daily' && styles.toggleTextActive]}>
                Theo ngày
              </Text>
            </Pressable>
            <Pressable
              onPress={() => setPeriod('weekly')}
              style={[styles.toggleBtn, period === 'weekly' && styles.toggleBtnActive]}>
              <Text style={[styles.toggleText, period === 'weekly' && styles.toggleTextActive]}>
                Theo tuần
              </Text>
            </Pressable>
          </View>
        </View>

        <View style={styles.chartArea}>
          {chartData.map((bar, idx) => {
            const heightPct = Math.max(10, Math.round((bar.value / maxChartValue) * 100));
            const isLatest = idx === chartData.length - 1;
            return (
              <View key={bar.label} style={styles.barCol}>
                <Text style={styles.barValue}>{(bar.value / 1000000).toFixed(1)}tr</Text>
                <View style={styles.barTrack}>
                  <View
                    style={[
                      styles.barFill,
                      {
                        height: `${heightPct}%`,
                        backgroundColor: isLatest ? AppTheme.primary : '#F0B8CA',
                      },
                    ]}
                  />
                </View>
                <Text style={[styles.barLabel, isLatest && styles.barLabelLatest]}>
                  {bar.label}
                </Text>
              </View>
            );
          })}
        </View>
      </View>

      {/* Top Selling Products */}
      <View style={styles.card}>
        <Text style={styles.cardTitle}>Top 5 món bán chạy nhất</Text>
        <View style={styles.topList}>
          {topProducts.map((item, idx) => {
            const pct = Math.round((item.qty / maxTopQty) * 100);
            return (
              <View key={item.name} style={styles.topRow}>
                <View style={styles.topHeader}>
                  <Text style={styles.topName}>
                    #{idx + 1} {item.name}
                  </Text>
                  <Text style={styles.topStats}>
                    {item.qty} ly/phần • {formatVND(item.revenue)}
                  </Text>
                </View>
                <View style={styles.progressTrack}>
                  <View style={[styles.progressFill, { width: `${pct}%` }]} />
                </View>
              </View>
            );
          })}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: 14,
  },
  kpiGrid: {
    gap: 10,
  },
  kpiGridWide: {
    flexDirection: 'row',
  },
  kpiCard: {
    backgroundColor: AppTheme.surface,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: AppTheme.border,
    padding: 16,
    gap: 4,
  },
  kpiCardWide: {
    flex: 1,
  },
  kpiLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: AppTheme.textSecondary,
  },
  kpiValue: {
    fontSize: 22,
    fontWeight: '800',
    color: AppTheme.primaryDark,
  },
  kpiSub: {
    fontSize: 12,
    color: AppTheme.textMuted,
  },
  card: {
    backgroundColor: AppTheme.surface,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: AppTheme.border,
    padding: 16,
    gap: 16,
  },
  cardHeader: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 10,
  },
  cardTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: AppTheme.text,
  },
  cardSub: {
    fontSize: 12,
    color: AppTheme.textSecondary,
    marginTop: 2,
  },
  toggleRow: {
    flexDirection: 'row',
    backgroundColor: AppTheme.surfaceMuted,
    borderRadius: 10,
    padding: 3,
  },
  toggleBtn: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
  },
  toggleBtnActive: {
    backgroundColor: AppTheme.surface,
  },
  toggleText: {
    fontSize: 12,
    fontWeight: '600',
    color: AppTheme.textSecondary,
  },
  toggleTextActive: {
    color: AppTheme.text,
    fontWeight: '700',
  },
  chartArea: {
    height: 190,
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    gap: 8,
    paddingTop: 12,
  },
  barCol: {
    flex: 1,
    height: '100%',
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: 6,
  },
  barValue: {
    fontSize: 11,
    fontWeight: '700',
    color: AppTheme.textSecondary,
  },
  barTrack: {
    flex: 1,
    width: '100%',
    maxWidth: 44,
    backgroundColor: AppTheme.surfaceMuted,
    borderRadius: 10,
    justifyContent: 'flex-end',
    overflow: 'hidden',
  },
  barFill: {
    width: '100%',
    borderRadius: 10,
  },
  barLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: AppTheme.textSecondary,
  },
  barLabelLatest: {
    color: AppTheme.primaryDark,
    fontWeight: '800',
  },
  topList: {
    gap: 12,
  },
  topRow: {
    gap: 6,
  },
  topHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 8,
  },
  topName: {
    flex: 1,
    fontSize: 13,
    fontWeight: '700',
    color: AppTheme.text,
  },
  topStats: {
    fontSize: 12,
    fontWeight: '600',
    color: AppTheme.textSecondary,
  },
  progressTrack: {
    height: 8,
    borderRadius: 4,
    backgroundColor: AppTheme.surfaceMuted,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: 4,
    backgroundColor: AppTheme.primary,
  },
});
