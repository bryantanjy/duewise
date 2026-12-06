import { createContext, useCallback, useContext, useState, type ReactNode } from 'react';
import { Modal, Pressable, ScrollView, Text, View } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { useReducedMotion } from '@/hooks/use-reduced-motion';
import { useTheme } from '@/hooks/use-theme';

type DialogAction = {
  text: string;
  style?: 'cancel' | 'destructive';
  onPress?: () => void;
};

type DialogContent = { title: string; message: string; actions: DialogAction[] };
type ShowDialog = (title: string, message: string, actions?: DialogAction[]) => void;
const DialogContext = createContext<ShowDialog | undefined>(undefined);
const defaultActions = [{ text: 'OK' }];

export function useDialog() {
  const showDialog = useContext(DialogContext);
  if (!showDialog) throw new Error('useDialog requires a DialogProvider.');
  return showDialog;
}

export function DialogProvider({ children }: { children: ReactNode }) {
  const [dialog, setDialog] = useState<DialogContent>();
  const showDialog = useCallback<ShowDialog>((title, message, actions = defaultActions) => {
    setDialog(current => current ?? { title, message, actions });
  }, []);

  return (
    <DialogContext.Provider value={showDialog}>
      {children}
      {dialog && <Dialog content={dialog} onClose={() => setDialog(undefined)} />}
    </DialogContext.Provider>
  );
}

function Dialog({ content, onClose }: { content: DialogContent; onClose: () => void }) {
  const colors = useTheme();
  const reducedMotion = useReducedMotion();
  const { bottom } = useSafeAreaInsets();

  return (
    <Modal visible transparent statusBarTranslucent navigationBarTranslucent animationType={reducedMotion ? 'none' : 'fade'} onRequestClose={onClose}>
      <SafeAreaView style={{ flex: 1, backgroundColor: 'rgba(11,16,24,0.70)' }}>
        <View pointerEvents="none" style={{ position: 'absolute', bottom: 0, left: 0, right: 0, height: bottom, backgroundColor: colors.background }} />
        <ScrollView keyboardShouldPersistTaps="handled"
          contentContainerStyle={{ flexGrow: 1, justifyContent: 'center', alignItems: 'center', padding: 24 }}>
          <View accessibilityViewIsModal onAccessibilityEscape={onClose} style={{
            width: '100%', maxWidth: 420, padding: 24, borderRadius: 24,
            borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surfaceRaised,
          }}>
            <Text accessibilityRole="header" style={{ color: colors.text, fontSize: 23, fontWeight: '700', letterSpacing: -0.4 }}>
              {content.title}
            </Text>
            <Text style={{ color: colors.textSecondary, fontSize: 15, marginTop: 8 }}>{content.message}</Text>
            <View style={{ gap: 8, marginTop: 24 }}>
              {[...content.actions].reverse().map(action => {
                const cancel = action.style === 'cancel';
                const destructive = action.style === 'destructive';
                const fill = cancel ? colors.surfaceInset : destructive ? colors.danger : colors.primaryFill;
                const foreground = cancel ? colors.text : destructive ? colors.onDanger : colors.onPrimary;
                return (
                  <Pressable key={action.text} accessibilityRole="button" onPress={() => {
                    onClose();
                    action.onPress?.();
                  }} style={({ pressed }) => ({
                    minHeight: 48, paddingVertical: 12, paddingHorizontal: 16, alignItems: 'center',
                    justifyContent: 'center', borderRadius: 16, backgroundColor: fill, opacity: pressed ? 0.8 : 1,
                  })}>
                    <Text style={{ color: foreground, fontSize: 15, fontWeight: '700', textAlign: 'center' }}>{action.text}</Text>
                  </Pressable>
                );
              })}
            </View>
          </View>
        </ScrollView>
      </SafeAreaView>
    </Modal>
  );
}
