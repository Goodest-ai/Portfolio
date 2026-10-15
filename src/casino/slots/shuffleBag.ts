/** Draw every item once before refilling, including across the cycle boundary. */
export function createShuffleBag<T>(items: readonly T[], initial?: T) {
  if (items.length === 0) throw new Error('A shuffle bag needs at least one item.');
  let previous = initial;
  let bag = items.filter((item) => item !== initial);

  const shuffle = (values: T[]) => {
    for (let i = values.length - 1; i > 0; i -= 1) {
      const j = Math.floor(Math.random() * (i + 1));
      [values[i], values[j]] = [values[j], values[i]];
    }
    return values;
  };
  bag = shuffle(bag);

  return () => {
    if (bag.length === 0) {
      bag = shuffle([...items]);
      if (bag.length > 1 && bag[bag.length - 1] === previous) {
        [bag[0], bag[bag.length - 1]] = [bag[bag.length - 1], bag[0]];
      }
    }
    previous = bag.pop()!;
    return previous;
  };
}
