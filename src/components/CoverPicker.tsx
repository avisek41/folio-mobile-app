import { Image } from 'expo-image';
import * as ImagePicker from 'expo-image-picker';
import { StyleSheet, Text, View } from 'react-native';

import type { CoverAsset } from '@/api/types';
import { Button } from '@/components/ui';
import { Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { confirmAction, notify } from '@/utils/confirm';
import { MAX_COVER_BYTES, normalizeMime, validateCoverAsset } from '@/utils/validation';

export function CoverPicker({
  previewUrl,
  pendingAsset,
  onPick,
  onRemove,
  disabled,
}: {
  previewUrl?: string | null;
  pendingAsset?: CoverAsset | null;
  onPick: (asset: CoverAsset) => void;
  onRemove: () => void;
  disabled?: boolean;
}) {
  const theme = useTheme();
  const shownUrl = pendingAsset?.uri ?? previewUrl ?? null;

  const pick = async () => {
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      notify('Permission required', 'Photo library access is needed to choose a cover image.');
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      aspect: [16, 9],
      quality: 0.85,
    });

    if (result.canceled || !result.assets[0]) return;
    const asset = result.assets[0];
    let fileSize = asset.fileSize ?? null;
    if (fileSize == null) {
      try {
        const response = await fetch(asset.uri);
        const blob = await response.blob();
        fileSize = blob.size;
      } catch {
        fileSize = null;
      }
    }

    const mimeType = normalizeMime(asset.mimeType, asset.fileName);
    const error = validateCoverAsset({
      mimeType,
      fileSize,
      fileName: asset.fileName,
    });
    if (error) {
      notify('Invalid cover image', error);
      return;
    }
    if (fileSize != null && fileSize > MAX_COVER_BYTES) {
      notify('Invalid cover image', 'Cover image must be 3MB or smaller');
      return;
    }

    onPick({
      uri: asset.uri,
      fileName: asset.fileName,
      mimeType,
      fileSize,
    });
  };

  const remove = async () => {
    const confirmed = await confirmAction(
      'Remove cover image?',
      'The current cover will be cleared from this post.',
      'Remove',
    );
    if (confirmed) onRemove();
  };

  return (
    <View style={styles.wrap}>
      <Text style={{ color: theme.textSecondary, fontWeight: '600' }}>Cover image</Text>
      {shownUrl ? (
        <Image source={{ uri: shownUrl }} style={styles.preview} contentFit="cover" />
      ) : (
        <View style={[styles.preview, styles.placeholder, { backgroundColor: theme.backgroundElement }]}>
          <Text style={{ color: theme.textSecondary }}>JPEG, PNG, or WebP · max 3MB</Text>
        </View>
      )}
      <View style={styles.actions}>
        <Button
          label={shownUrl ? 'Replace cover' : 'Choose cover'}
          variant="secondary"
          onPress={() => void pick()}
          disabled={disabled}
          testID="pick-cover"
        />
        {shownUrl ? (
          <Button
            label="Remove cover"
            variant="danger"
            onPress={() => void remove()}
            disabled={disabled}
            testID="remove-cover"
          />
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: Spacing.two },
  preview: {
    width: '100%',
    height: 180,
    borderRadius: Radius.md,
  },
  placeholder: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  actions: {
    gap: Spacing.two,
  },
});
