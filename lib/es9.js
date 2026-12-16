async function* asyncPool(concurrency, iterable, iteratorFn) {
  const executing = new Set();
  async function consume() {
    const [promise, value] = await Promise.race(executing);
    executing.delete(promise);
    return value;
  }
  try {
    for (const item of iterable) {
      // Wrap iteratorFn() in an async fn to ensure we get a promise.
      // Then expose such promise, so it's possible to later reference and
      // remove it from the executing pool.
      const promise = (async () =>
        await iteratorFn(item, iterable))().then(value => [promise, value]);
      executing.add(promise);
      if (executing.size >= concurrency) {
        yield await consume();
      }
    }
    while (executing.size) {
      yield await consume();
    }
  } finally {
    for (const promise of executing) {
      promise.catch(() => {});
    }
  }
}

module.exports = asyncPool;
