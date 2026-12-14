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
        <View style={[styles.header, !isDesktop && styles.headerMobile]}>
          <View style={styles.headerTitleWrap}>
            <Text style={styles.headerSub}>Merchant & Admin Portal</Text>
            <Text style={[styles.headerTitle, !isDesktop && styles.headerTitleMobile]}>
              Quản lý quán <Text style={styles.headerBrand}>Mây Cafe and tea</Text>
            </Text>
          </View>
          <View style={styles.statusChip}>
            <View style={styles.statusDot} />
            <Text style={styles.statusChipText}>
              {isDesktop ? 'Đang mở cửa • Realtime' : 'Đang mở cửa'}
            </Text>
          </View>
        </View>

        <View style={[styles.body, isDesktop && styles.bodyDesktop]}>
          {/* Navigation: Sidebar on Desktop Web, Segmented Tabs on Mobile */}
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
            <View style={styles.mobileTabs}>
              {navItems.map((item) => {
                const active = activeTab === item.id;
                return (
                  <Pressable
                    key={item.id}
                    onPress={() => setActiveTab(item.id)}
                    style={({ pressed }) => [
                      styles.mobileTab,
                      active && styles.mobileTabActive,
                      pressed && styles.mobileTabPressed,
                    ]}>
                    <Text
                      numberOfLines={1}
                      style={[styles.mobileTabText, active && styles.mobileTabTextActive]}>
                      {item.icon} {item.label}
                      {item.badge !== undefined && item.badge > 0 ? ` (${item.badge})` : ''}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          )}

          {/* Main Content */}
          <ScrollView
            style={styles.contentScroll}
            contentContainerStyle={[
              styles.contentContainer,
              !isDesktop && styles.contentContainerMobile,
            ]}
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
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  headerMobile: {
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  headerTitleWrap: {
    flexShrink: 1,
    minWidth: 180,
  },
  headerSub: {
    fontSize: 11,
    fontWeight: '600',
    color: AppTheme.textSecondary,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: AppTheme.text,
  },
  headerTitleMobile: {
    fontSize: 17,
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
    flexDirection: 'row',
    flexShrink: 0,
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 10,
    gap: 8,
    backgroundColor: AppTheme.surface,
    borderBottomWidth: 1,
    borderBottomColor: AppTheme.border,
  },
  mobileTab: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 10,
    paddingVertical: 11,
    borderRadius: 12,
    backgroundColor: '#FFFFFF',
    borderWidth: 1.5,
    borderColor: AppTheme.primary,
    shadowColor: '#1E3A14',
    shadowOpacity: 0.08,
    shadowOffset: { width: 0, height: 2 },
    shadowRadius: 4,
    elevation: 2,
  },
  mobileTabActive: {
    backgroundColor: AppTheme.primary,
    borderColor: AppTheme.primaryDark,
    shadowOpacity: 0.18,
    shadowRadius: 6,
    elevation: 4,
  },
  mobileTabPressed: {
    opacity: 0.85,
    transform: [{ scale: 0.98 }],
  },
  mobileTabText: {
    fontSize: 12.5,
    fontWeight: '800',
    color: AppTheme.primaryDark,
  },
  mobileTabTextActive: {
    color: '#FFFFFF',
  },
  contentScroll: {
    flex: 1,
  },
  contentContainer: {
    padding: 16,
    paddingBottom: 104,
  },
  contentContainerMobile: {
    padding: 12,
    paddingBottom: 108,
  },
});
