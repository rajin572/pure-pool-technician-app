/**
 * Flutter (useMaterial3) TextField text and hint inherit textTheme.bodyLarge, whose letterSpacing is 0.5.
 * Spread first in a TextInput style so an explicit Flutter value set by the screen still wins.
 */
export const FLUTTER_INPUT = { letterSpacing: 0.5 } as const;

/**
 * Multiline TextField: same letter spacing. Text and hint also inherit bodyLarge's height 1.5, so each multiline
 * input sets lineHeight = round(fontSize x 1.5) itself (13px -> 20, 14px -> 21) unless Flutter gives a height.
 */
export const FLUTTER_INPUT_ML = FLUTTER_INPUT;
