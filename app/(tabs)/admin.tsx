import React, { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { MenuManager } from '@/components/admin/MenuManager';
import { RevenueAnalytics } from '@/components/admin/RevenueAnalytics';
import { AppTheme } from '@/constants/Theme';
import { useOrder } from '@/context/OrderContext';

type AdminTab = 'menu' | 'analytics';

export default function AdminDashboardScreen() {
  const { width } = useWindowDimensions();
  const { products } = useOrder();
  const [activeTab, setActiveTab] = useState<AdminTab>('menu');

  const isDesktop = width >= 900;

  const navItems: { id: AdminTab; icon: string; label: string; badge?: number }[] = [
    { id: 'menu', icon: '📋', label: 'Quản lý thực đơn', badge: products.length },
    { id: 'analytics', icon: '📊', label: 'Thống kê doanh thu' },
  ];

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <View style={styles.page}>
        {/* Header */}
        <View style={styles.header}>
          <View>
            <Text style={styles.headerSub}>Merchant & Admin Portal</Text>
            <Text style={styles.headerTitle}>
              Quản lý quán <Text style={styles.headerBrand}>Mây Cafe and tea</Text>
            </Text>
          </View>
          <View style={styles.statusChip}>
            <View style={styles.statusDot} />
            <Text style={styles.statusChipText}>Đang mở cửa • Realtime</Text>
          </View>
        </View>

        <View style={[styles.body, isDesktop && styles.bodyDesktop]}>
          {/* Navigation: Sidebar on Desktop Web, Top Tabs on Mobile */}
          {isDesktop ? (
            <View style={styles.sidebar}>
              {navItems.map((item) => {
                const active = activeTab === item.id;
                return (
                  <Pressable
                    key={item.id}
                    onPress={() => setActiveTab(item.id)}
                    style={[styles.sideItem, active && styles.sideItemActive]}>
                    <View style={styles.sideLeft}>
                      <Text style={styles.sideIcon}>{item.icon}</Text>
                      <Text style={[styles.sideLabel, active && styles.sideLabelActive]}>
                        {item.label}
                      </Text>
                    </View>
                    {item.badge !== undefined && item.badge > 0 && (
                      <View style={[styles.sideBadge, active && styles.sideBadgeActive]}>
                        <Text style={[styles.sideBadgeText, active && styles.sideBadgeTextActive]}>
                          {item.badge}
                        </Text>
                      </View>
                    )}
                  </Pressable>
                );
              })}
            </View>
          ) : (
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.mobileTabs}>
              {navItems.map((item) => {
                const active = activeTab === item.id;
                return (
                  <Pressable
                    key={item.id}
                    onPress={() => setActiveTab(item.id)}
                    style={[styles.mobileTab, active && styles.mobileTabActive]}>
                    <Text style={[styles.mobileTabText, active && styles.mobileTabTextActive]}>
                      {item.icon} {item.label}
                      {item.badge !== undefined && item.badge > 0 ? ` (${item.badge})` : ''}
                    </Text>
                  </Pressable>
                );
              })}
            </ScrollView>
          )}

          {/* Main Content */}
          <ScrollView
            style={styles.contentScroll}
            contentContainerStyle={styles.contentContainer}
            showsVerticalScrollIndicator={false}>
            {activeTab === 'menu' && <MenuManager />}
            {activeTab === 'analytics' && <RevenueAnalytics />}
          </ScrollView>
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: AppTheme.background,
  },
  page: {
    flex: 1,
    width: '100%',
    maxWidth: 1240,
    alignSelf: 'center',
  },
  header: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: AppTheme.surface,
    borderBottomWidth: 1,
    borderBottomColor: AppTheme.border,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  headerSub: {
    fontSize: 12,
    fontWeight: '600',
    color: AppTheme.textSecondary,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: AppTheme.text,
  },
  headerBrand: {
    fontFamily: 'PlayfairDisplay_700Bold_Italic',
    color: AppTheme.primaryDark,
  },
  statusChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: AppTheme.successLight,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 20,
  },
  statusDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: AppTheme.success,
  },
  statusChipText: {
    fontSize: 12,
    fontWeight: '700',
    color: AppTheme.success,
  },
  body: {
    flex: 1,
  },
  bodyDesktop: {
    flexDirection: 'row',
  },
  sidebar: {
    width: 260,
    backgroundColor: AppTheme.surface,
    borderRightWidth: 1,
    borderRightColor: AppTheme.border,
    padding: 14,
    gap: 8,
  },
  sideItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 12,
    paddingVertical: 12,
    borderRadius: 12,
  },
  sideItemActive: {
    backgroundColor: AppTheme.primaryLight,
  },
  sideLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
  },
  sideIcon: {
    fontSize: 16,
  },
  sideLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: AppTheme.text,
  },
  sideLabelActive: {
    color: AppTheme.primaryDark,
    fontWeight: '800',
  },
  sideBadge: {
    backgroundColor: AppTheme.surfaceMuted,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 10,
  },
  sideBadgeActive: {
    backgroundColor: AppTheme.primary,
  },
  sideBadgeText: {
    fontSize: 11,
    fontWeight: '800',
    color: AppTheme.textSecondary,
  },
  sideBadgeTextActive: {
    color: '#FFFFFF',
  },
  mobileTabs: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    gap: 8,
    backgroundColor: AppTheme.surface,
    borderBottomWidth: 1,
    borderBottomColor: AppTheme.border,
  },
  mobileTab: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: AppTheme.background,
    borderWidth: 1,
    borderColor: AppTheme.border,
  },
  mobileTabActive: {
    backgroundColor: AppTheme.primary,
    borderColor: AppTheme.primary,
  },
  mobileTabText: {
    fontSize: 13,
    fontWeight: '700',
    color: AppTheme.text,
  },
  mobileTabTextActive: {
    color: '#FFFFFF',
  },
  contentScroll: {
    flex: 1,
  },
  contentContainer: {
    padding: 16,
    paddingBottom: 32,
  },
});
