import React, { useEffect, useState } from 'react';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';

import { AppTheme } from '@/constants/Theme';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

const DISMISS_KEY = 'may_cafe_pwa_banner_dismissed';

export function PwaInstallBanner() {
  const [visible, setVisible] = useState(false);
  const [isIos, setIsIos] = useState(false);
  const [showGuide, setShowGuide] = useState(false);
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);

  useEffect(() => {
    if (Platform.OS !== 'web' || typeof window === 'undefined') return;

    const nav = window.navigator as Navigator & { standalone?: boolean };
    const isStandalone =
      window.matchMedia?.('(display-mode: standalone)')?.matches === true ||
      nav.standalone === true;

    if (isStandalone) return;

    try {
      if (window.localStorage.getItem(DISMISS_KEY) === '1') return;
    } catch {
      // Ignore storage access errors
    }

    const ua = nav.userAgent || '';
    const iosDevice = /iphone|ipad|ipod/i.test(ua);
    const mobileDevice = iosDevice || /android|mobile/i.test(ua);

    setIsIos(iosDevice);
    if (mobileDevice) {
      setVisible(true);
    }

    const handleBeforeInstallPrompt = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
      setVisible(true);
    };

    const handleAppInstalled = () => {
      setVisible(false);
      setDeferredPrompt(null);
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    window.addEventListener('appinstalled', handleAppInstalled);

    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
      window.removeEventListener('appinstalled', handleAppInstalled);
    };
  }, []);

  if (Platform.OS !== 'web' || !visible) {
    return null;
  }

  const handleInstallPress = async () => {
    if (deferredPrompt) {
      await deferredPrompt.prompt();
      const choice = await deferredPrompt.userChoice;
      if (choice.outcome === 'accepted') {
        setVisible(false);
      }
      setDeferredPrompt(null);
      return;
    }
    setShowGuide((prev) => !prev);
  };

  const handleDismiss = () => {
    setVisible(false);
    try {
      window.localStorage.setItem(DISMISS_KEY, '1');
    } catch {
      // Ignore storage errors
    }
  };

  return (
    <View style={styles.card}>
      <View style={styles.row}>
        <View style={styles.textCol}>
          <Text style={styles.title}>📲 Mở như app trên điện thoại</Text>
          <Text style={styles.subtitle}>
            Thêm Mây Cafe vào Màn hình chính để dùng nhanh toàn màn hình
          </Text>
        </View>
        <View style={styles.actions}>
          <Pressable style={styles.installBtn} onPress={handleInstallPress}>
            <Text style={styles.installBtnText}>
              {deferredPrompt ? 'Cài app' : showGuide ? 'Ẩn' : 'Hướng dẫn'}
            </Text>
          </Pressable>
          <Pressable style={styles.closeBtn} onPress={handleDismiss} hitSlop={8}>
            <Text style={styles.closeText}>✕</Text>
          </Pressable>
        </View>
      </View>

      {showGuide && !deferredPrompt && (
        <View style={styles.guideBox}>
          {isIos ? (
            <>
              <Text style={styles.guideText}>
                1. Mở bằng <Text style={styles.bold}>Safari</Text>, nhấn nút{' '}
                <Text style={styles.bold}>Chia sẻ (⎙)</Text> ở thanh dưới.
              </Text>
              <Text style={styles.guideText}>
                2. Cuộn xuống chọn <Text style={styles.bold}>Thêm vào MH chính</Text> →{' '}
                <Text style={styles.bold}>Thêm</Text>.
              </Text>
            </>
          ) : (
            <>
              <Text style={styles.guideText}>
                1. Nhấn biểu tượng <Text style={styles.bold}>⋮</Text> ở góc trên trình duyệt Chrome.
              </Text>
              <Text style={styles.guideText}>
                2. Chọn <Text style={styles.bold}>Thêm vào màn hình chính</Text> (hoặc{' '}
                <Text style={styles.bold}>Cài đặt ứng dụng</Text>).
              </Text>
            </>
          )}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    marginHorizontal: 16,
    marginBottom: 4,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 14,
    backgroundColor: AppTheme.surface,
    borderWidth: 1.5,
    borderColor: AppTheme.pinkBorder,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  textCol: {
    flex: 1,
    gap: 2,
  },
  title: {
    fontSize: 13,
    fontWeight: '700',
    color: AppTheme.text,
  },
  subtitle: {
    fontSize: 11.5,
    color: AppTheme.textSecondary,
  },
  actions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  installBtn: {
    backgroundColor: AppTheme.pink,
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: 999,
  },
  installBtnText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '700',
  },
  closeBtn: {
    paddingHorizontal: 4,
    paddingVertical: 4,
  },
  closeText: {
    color: AppTheme.textMuted,
    fontSize: 14,
    fontWeight: '700',
  },
  guideBox: {
    marginTop: 8,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: AppTheme.pinkLight,
    gap: 4,
  },
  guideText: {
    fontSize: 12,
    color: AppTheme.textSecondary,
    lineHeight: 17,
  },
  bold: {
    fontWeight: '700',
    color: AppTheme.text,
  },
});
