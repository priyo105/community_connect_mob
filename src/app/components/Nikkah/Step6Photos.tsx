import { Alert, Image, Pressable, Switch, Text, View } from 'react-native';
import { MAX_PHOTOS } from '../../../constants/nikahOnboardingData';
import { onboardingStyles as s } from './onboardingStyles';

export type LocalPhoto = { localUri: string; mimeType: string; isPrimary: boolean; isBlurred: boolean };

interface Props {
  photos: LocalPhoto[];
  onChange: (next: LocalPhoto[]) => void;
}

async function pickPhoto(): Promise<{ uri: string; type: string } | null> {
  try {
    // eslint-disable-next-line @typescript-eslint/no-var-requires
    const ExpoPicker = require('expo-image-picker');
    if (ExpoPicker?.launchImageLibraryAsync) {
      const perm = await ExpoPicker.requestMediaLibraryPermissionsAsync();
      if (!perm?.granted) {
        Alert.alert('Permission required', 'Please allow photo library access.');
        return null;
      }
      const res = await ExpoPicker.launchImageLibraryAsync({
        mediaTypes: ExpoPicker.MediaTypeOptions?.Images ?? ['images'],
        quality: 0.85,
      });
      const asset = res?.assets?.[0];
      return res?.canceled || !asset?.uri ? null : { uri: asset.uri, type: asset.mimeType || 'image/jpeg' };
    }
  } catch { /* fallback */ }

  Alert.alert('Picker unavailable', 'Install expo-image-picker or rebuild your dev client.');
  return null;
}

export function Step6Photos({ photos, onChange }: Props) {
  async function addPhoto() {
    if (photos.length >= MAX_PHOTOS) return Alert.alert('Limit reached', 'Max 6 photos.');
    const asset = await pickPhoto();
    if (!asset) return;
    onChange([...photos, { localUri: asset.uri, mimeType: asset.type, isPrimary: photos.length === 0, isBlurred: true }]);
  }

  const setCover = (idx: number) => onChange(photos.map((p, i) => ({ ...p, isPrimary: i === idx })));
  const toggleBlur = (idx: number) => onChange(photos.map((p, i) => (i === idx ? { ...p, isBlurred: !p.isBlurred } : p)));
  const remove = (idx: number) => {
    const next = photos.filter((_, i) => i !== idx);
    if (next.length && !next.some((p) => p.isPrimary)) next[0].isPrimary = true;
    onChange(next);
  };

  return (
    <>
      <Text style={s.h1}>Photos &amp; Modesty Blur *</Text>
      <Text style={s.sub}>At least 1 photo is required (up to 6). Uploaded on completion.</Text>
      <View style={s.photoGrid}>
        {photos.map((photo, idx) => (
          <View key={`${photo.localUri}-${idx}`} style={s.photoCard}>
            <View style={s.photoWrap}>
              <Image source={{ uri: photo.localUri }} style={s.photoImg} blurRadius={photo.isBlurred ? 18 : 0} />
              {photo.isPrimary && <View style={s.primaryTag}><Text style={s.primaryTagText}>Cover</Text></View>}
            </View>
            <View style={s.photoControls}>
              <View style={s.blurRow}>
                <Text style={s.blurLabel}>Blur</Text>
                <Switch value={photo.isBlurred} onValueChange={() => toggleBlur(idx)} />
              </View>
              <View style={s.photoBtnRow}>
                <Pressable onPress={() => setCover(idx)} style={s.smallBtn}>
                  <Text style={s.smallBtnText}>{photo.isPrimary ? 'Primary ✓' : 'Set cover'}</Text>
                </Pressable>
                <Pressable onPress={() => remove(idx)}><Text style={s.removeText}>Remove</Text></Pressable>
              </View>
            </View>
          </View>
        ))}
        {photos.length < MAX_PHOTOS && (
          <Pressable onPress={addPhoto} style={s.uploadTile}>
            <Text style={s.uploadPlus}>+</Text>
            <Text style={s.uploadText}>Add Photo</Text>
            <Text style={s.uploadSub}>{photos.length}/{MAX_PHOTOS}</Text>
          </Pressable>
        )}
      </View>
    </>
  );
}