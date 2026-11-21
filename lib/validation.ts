const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** フォームから届いた id が uuid の形か（形が違う値を DB に渡してエラーにしないため） */
export function isUuid(value: string): boolean {
  return UUID_PATTERN.test(value);
}
