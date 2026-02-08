import { manipulateAsync, SaveFormat, FlipType } from 'expo-image-manipulator';

export const manipulateImage = async (uri, actions = [], format = SaveFormat.JPEG) => {
    try {
        const manipResult = await manipulateAsync(
            uri,
            actions,
            { compress: 0.8, format }
        );
        return manipResult;
    } catch (error) {
        console.error("Image Manipulation Error:", error);
        return null;
    }
};

export const rotateLeft = async (uri) => manipulateImage(uri, [{ rotate: -90 }]);
export const rotateRight = async (uri) => manipulateImage(uri, [{ rotate: 90 }]);
export const flipHorizontal = async (uri) => manipulateImage(uri, [{ flip: FlipType.Horizontal }]);
export const resize = async (uri, width) => manipulateImage(uri, [{ resize: { width } }]);
