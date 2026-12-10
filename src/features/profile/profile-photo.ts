import { ImageManipulator, SaveFormat, type ImageRef } from 'expo-image-manipulator';
import type { ImagePickerAsset } from 'expo-image-picker';
import { Platform } from 'react-native';

const photoSize = 320;

export async function makeProfilePhoto({ uri, width, height }: ImagePickerAsset): Promise<string> {
  const side = Math.min(width, height);
  const context = ImageManipulator.manipulate(uri);
  let photo: ImageRef | undefined;

  try {
    if (side > 0) {
      if (width !== height) {
        context.crop({
          originX: Math.floor((width - side) / 2),
          originY: Math.floor((height - side) / 2),
          width: side,
          height: side,
        });
      }
      if (side > photoSize) context.resize({ width: photoSize, height: photoSize });
    } else {
      context.resize({ width: photoSize, height: photoSize });
    }

    photo = await context.renderAsync();
    const saved = await photo.saveAsync({ format: SaveFormat.JPEG, compress: 0.8, base64: true });
    if (Platform.OS === 'web') URL.revokeObjectURL(saved.uri);
    if (!saved.base64) throw new Error('Empty profile photo.');
    return 'data:image/jpeg;base64,' + saved.base64;
  } finally {
    photo?.release();
    context.release();
    if (Platform.OS === 'web' && uri.startsWith('blob:')) URL.revokeObjectURL(uri);
  }
}
