export function shuffleArray<T>(items: readonly T[], rng: () => number = Math.random): T[] {
  const result = [...items];
  for (let index = result.length - 1; index > 0; index -= 1) {
    const swapIndex = Math.floor(rng() * (index + 1));
    const current = result[index];
    const target = result[swapIndex];
    if (current !== undefined && target !== undefined) {
      result[index] = target;
      result[swapIndex] = current;
    }
  }
  return result;
}
