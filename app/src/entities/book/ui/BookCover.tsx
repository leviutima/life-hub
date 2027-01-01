import { Image, StyleSheet, View } from 'react-native';
import { BookIcon, radius, Text, useTheme } from '@/shared/ui';
import { useBookCover } from '../api/book-files';
import type { Book } from '../model/book';

const RATIO = 1.5;
const SMALLEST_WITH_TITLE = 72;

interface Props {
  book: Book;
  width: number;
}

export function BookCover({ book, width }: Props) {
  const theme = useTheme();
  const cover = useBookCover(book);
  const { strong, soft } = theme.accents.book;
  const size = { width, height: width * RATIO };
  return (
    <View
      accessible={false}
      importantForAccessibility="no-hide-descendants"
      style={[
        styles.cover,
        size,
        { backgroundColor: soft, borderColor: theme.border },
      ]}
    >
      {cover ? (
        <Image source={{ uri: cover }} resizeMode="cover" style={size} />
      ) : (
        <View style={[styles.spine, { borderLeftColor: strong }]}>
          {width < SMALLEST_WITH_TITLE ? (
            <BookIcon color={strong} />
          ) : (
            <Text
              variant="small"
              medium
              numberOfLines={4}
              style={{ color: strong }}
            >
              {book.title}
            </Text>
          )}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  cover: {
    overflow: 'hidden',
    borderRadius: radius.sm,
    borderWidth: StyleSheet.hairlineWidth,
  },
  spine: { flex: 1, borderLeftWidth: 5, padding: 8 },
});
