import { Tabs } from 'expo-router';
import { SymbolView } from 'expo-symbols';
import React from 'react';
import { Platform, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppTheme } from '@/constants/Theme';
import { useOrder } from '@/context/OrderContext';

export default function TabLayout() {
  const { width } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const { cartCount, orders, occupiedSeatsCount } = useOrder();
  const isWebWide = Platform.OS === 'web' && width >= 768;
  const totalHistoryCount = orders.length;
  const topPad = Math.max(Platform.OS === 'ios' ? 44 : 10, insets.top + 6);

  return (
    <Tabs
      screenOptions={{
        tabBarActiveTintColor: AppTheme.primaryDark,
        tabBarInactiveTintColor: '#5B6E4E',
        tabBarActiveBackgroundColor: '#FFFFFF',
        headerShown: false,
        tabBarPosition: 'top',
        tabBarLabelPosition: isWebWide ? 'beside-icon' : 'below-icon',
        tabBarStyle: isWebWide
          ? {
              backgroundColor: '#FDE8F0',
              borderBottomColor: AppTheme.pinkBorder,
              borderBottomWidth: 1.5,
              height: 60,
              paddingHorizontal: 24,
              paddingVertical: 6,
            }
          : {
              backgroundColor: '#FDE8F0',
              borderBottomColor: AppTheme.pinkBorder,
              borderBottomWidth: 1.5,
              height: Platform.OS === 'web' ? undefined : 62 + topPad,
              minHeight: 62,
              paddingTop: Platform.OS === 'web' ? 8 : topPad,
              paddingBottom: 8,
              paddingHorizontal: 6,
            },
        tabBarItemStyle: isWebWide
          ? {
              borderRadius: 14,
              marginHorizontal: 4,
            }
          : {
              borderRadius: 12,
              marginHorizontal: 2,
              paddingVertical: 4,
              paddingHorizontal: 2,
              justifyContent: 'center',
              alignItems: 'center',
            },
        tabBarLabelStyle: {
          fontSize: isWebWide ? 13 : 10,
          lineHeight: isWebWide ? 16 : 13,
          fontWeight: '700',
          marginTop: isWebWide ? 0 : 2,
        },
      }}>
      <Tabs.Screen
        name="index"
        options={{
          title: 'Thực đơn',
          tabBarIcon: ({ color }) => (
            <SymbolView
              name={{ ios: 'cup.and.saucer.fill', android: 'local_cafe', web: 'local_cafe' }}
              tintColor={color}
              size={22}
            />
          ),
        }}
      />
      <Tabs.Screen
        name="seats"
        options={{
          title: 'Chỗ ngồi',
          tabBarIcon: ({ color }) => (
            <View>
              <SymbolView
                name={{ ios: 'table.furniture.fill', android: 'table_restaurant', web: 'table_restaurant' }}
                tintColor={color}
                size={22}
              />
              {occupiedSeatsCount > 0 && (
                <View style={[styles.badge, { backgroundColor: AppTheme.primary }]}>
                  <Text style={styles.badgeText}>{occupiedSeatsCount}</Text>
                </View>
              )}
            </View>
          ),
        }}
      />
      <Tabs.Screen
        name="cart"
        options={{
          title: 'Giỏ hàng',
          tabBarIcon: ({ color }) => (
            <View>
              <SymbolView
                name={{ ios: 'bag.fill', android: 'shopping_bag', web: 'shopping_bag' }}
                tintColor={color}
                size={22}
              />
              {cartCount > 0 && (
                <View style={styles.badge}>
                  <Text style={styles.badgeText}>{cartCount > 99 ? '99+' : cartCount}</Text>
                </View>
              )}
            </View>
          ),
        }}
      />
      <Tabs.Screen
        name="orders"
        options={{
          title: 'Lịch sử ngày',
          tabBarIcon: ({ color }) => (
            <View>
              <SymbolView
                name={{ ios: 'clock.arrow.circlepath', android: 'receipt_long', web: 'receipt_long' }}
                tintColor={color}
                size={22}
              />
              {totalHistoryCount > 0 && (
                <View style={[styles.badge, { backgroundColor: AppTheme.pink }]}>
                  <Text style={styles.badgeText}>{totalHistoryCount}</Text>
                </View>
              )}
            </View>
          ),
        }}
      />
      <Tabs.Screen
        name="admin"
        options={{
          title: 'Quản lý quán',
          tabBarIcon: ({ color }) => (
            <SymbolView
              name={{ ios: 'chart.bar.fill', android: 'storefront', web: 'storefront' }}
              tintColor={color}
              size={22}
            />
          ),
        }}
      />
    </Tabs>
  );
}

const styles = StyleSheet.create({
  badge: {
    position: 'absolute',
    top: -4,
    right: -10,
    minWidth: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: AppTheme.pink,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 4,
  },
  badgeText: {
    color: '#FFFFFF',
    fontSize: 10,
    fontWeight: '700',
  },
  activeDot: {
    position: 'absolute',
    top: -2,
    right: -4,
    width: 9,
    height: 9,
    borderRadius: 5,
    backgroundColor: AppTheme.success,
    borderWidth: 1.5,
    borderColor: AppTheme.surface,
  },
});
