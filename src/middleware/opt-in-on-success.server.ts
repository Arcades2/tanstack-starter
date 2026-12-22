export async function optInOnSuccess<T>(
  read: () => Promise<T>,
  optIn: () => void,
): Promise<T> {
  const result = await read();
  optIn();
  return result;
}
