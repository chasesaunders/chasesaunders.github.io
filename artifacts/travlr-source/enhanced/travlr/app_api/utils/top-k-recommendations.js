const compareBestFirst = (left, right) => {
  if (left.score !== right.score) return right.score - left.score;
  if (left.code < right.code) return -1;
  if (left.code > right.code) return 1;
  return 0;
};

const isWorse = (left, right) => compareBestFirst(left, right) > 0;

const siftUp = (heap, index) => {
  while (index > 0) {
    const parentIndex = Math.floor((index - 1) / 2);
    if (!isWorse(heap[index], heap[parentIndex])) break;
    [heap[index], heap[parentIndex]] = [heap[parentIndex], heap[index]];
    index = parentIndex;
  }
};

const siftDown = (heap, index) => {
  while (true) {
    const leftIndex = index * 2 + 1;
    const rightIndex = leftIndex + 1;
    let worstIndex = index;

    if (leftIndex < heap.length && isWorse(heap[leftIndex], heap[worstIndex])) {
      worstIndex = leftIndex;
    }
    if (rightIndex < heap.length && isWorse(heap[rightIndex], heap[worstIndex])) {
      worstIndex = rightIndex;
    }
    if (worstIndex === index) return;

    [heap[index], heap[worstIndex]] = [heap[worstIndex], heap[index]];
    index = worstIndex;
  }
};

const selectTopK = async (trips, k, scoreTrip) => {
  const heap = [];

  for await (const trip of trips) {
    const candidate = { trip, code: trip.code, score: scoreTrip(trip) };
    if (heap.length < k) {
      heap.push(candidate);
      siftUp(heap, heap.length - 1);
    } else if (compareBestFirst(candidate, heap[0]) < 0) {
      heap[0] = candidate;
      siftDown(heap, 0);
    }
  }

  return heap.sort(compareBestFirst).map(({ trip, score }) => ({ trip, score }));
};

module.exports = selectTopK;
