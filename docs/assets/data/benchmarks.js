// Preserved v4.7.5 AArch64 benchmark datasets (exact measured values).
export const BENCHMARK_ENV = {
  platform: "Linux 6.17.0-PRoot-Distro · AArch64 · 8 cores",
  compilers: "Zoren 4.7.5 (--fast) · rustc 1.100.0 (-C opt-level=3) · clang++ 21.1.8 (-O3) · Node.js v22.22.1 · Python 3.14.4",
  suite: "benchmarks/speed_showdown",
  note: "Linear horizontal scale anchored at 0 ms / 0 KB. On complex vector math, Zoren lowers the integer Newton-isqrt loop to guarded AArch64 hardware scvtf; fsqrt; fcvtzs (exact checksum 815953000). Rust -O3 leads recursive fib(38) at 266.21 ms vs Zoren 300 ms. Full-program LLVM auto-vectorization and large heap workloads still favor rustc/clang++.",
};

export const BENCHMARKS = {
  fib: {
    label: "fib(38)",
    title: "Recursive Fibonacci fib(38)",
    checksum: "39088169",
    runtime: [
      { name: "Rust (-O3)", val: 266.21, zoren: false, note: "fastest on this test" },
      { name: "Zoren 4.7.5", val: 300.00, zoren: true, note: "41.9x faster than Python" },
      { name: "C++ Clang (-O3)", val: 338.20, zoren: false, note: "1.13x vs Zoren" },
      { name: "Node.js (V8)", val: 1263.69, zoren: false, note: "4.2x vs Zoren" },
      { name: "Python 3.14", val: 12569.06, zoren: false, note: "baseline" },
    ],
    compile: [
      { name: "Zoren 4.7.5 (cold)", val: 457.5, zoren: true, note: "22.9 ms warm cache" },
      { name: "Rust (-O3)", val: 2126.8, zoren: false, note: "4.6x slower cold" },
      { name: "C++ Clang (-O3)", val: 9416.0, zoren: false, note: "20.6x slower cold" },
    ],
    size: [
      { name: "C++ Clang (-O3)", val: 47.0, zoren: false, note: "smallest binary" },
      { name: "Zoren 4.7.5", val: 60.8, zoren: true, note: "includes hardened stdlib" },
      { name: "Rust (-O3)", val: 558.4, zoren: false, note: "9.2x larger than Zoren" },
    ],
  },
  collatz: {
    label: "collatz 1M",
    title: "Collatz Conjecture (1,000,000)",
    checksum: "Max 524 · Total 131434424",
    runtime: [
      { name: "Zoren 4.7.5", val: 219.00, zoren: true, note: "104x faster than Python" },
      { name: "Rust (-O3)", val: 282.17, zoren: false, note: "1.29x vs Zoren" },
      { name: "C++ Clang (-O3)", val: 286.67, zoren: false, note: "1.31x vs Zoren" },
      { name: "Node.js (V8)", val: 2435.66, zoren: false, note: "11.1x vs Zoren" },
      { name: "Python 3.14", val: 22838.57, zoren: false, note: "baseline" },
    ],
    compile: [
      { name: "Zoren 4.7.5 (cold)", val: 342.1, zoren: true, note: "23.0 ms warm cache" },
      { name: "Rust (-O3)", val: 658.8, zoren: false, note: "1.9x slower cold" },
      { name: "C++ Clang (-O3)", val: 5027.0, zoren: false, note: "14.7x slower cold" },
    ],
    size: [
      { name: "C++ Clang (-O3)", val: 47.0, zoren: false, note: "smallest binary" },
      { name: "Zoren 4.7.5", val: 60.9, zoren: true, note: "includes hardened stdlib" },
      { name: "Rust (-O3)", val: 558.4, zoren: false, note: "9.2x larger than Zoren" },
    ],
  },
  mc: {
    label: "monte carlo 10M",
    title: "Monte Carlo Pi (10,000,000)",
    checksum: "Inside 7854953",
    runtime: [
      { name: "Zoren 4.7.5", val: 174.00, zoren: true, note: "66.9x faster than Python" },
      { name: "Rust (-O3)", val: 220.00, zoren: false, note: "1.26x vs Zoren" },
      { name: "C++ Clang (-O3)", val: 220.00, zoren: false, note: "1.26x vs Zoren" },
      { name: "Node.js (V8)", val: 801.73, zoren: false, note: "4.6x vs Zoren" },
      { name: "Python 3.14", val: 11632.34, zoren: false, note: "baseline" },
    ],
    compile: [
      { name: "Zoren 4.7.5 (cold)", val: 293.5, zoren: true, note: "24.3 ms warm cache" },
      { name: "Rust (-O3)", val: 654.0, zoren: false, note: "2.2x slower cold" },
      { name: "C++ Clang (-O3)", val: 4169.9, zoren: false, note: "14.2x slower cold" },
    ],
    size: [
      { name: "C++ Clang (-O3)", val: 47.2, zoren: false, note: "smallest binary" },
      { name: "Zoren 4.7.5", val: 60.9, zoren: true, note: "includes hardened stdlib" },
      { name: "Rust (-O3)", val: 532.5, zoren: false, note: "8.7x larger than Zoren" },
    ],
  },
  vec: {
    label: "vector math",
    title: "Complex Vector Math (1,000,000)",
    checksum: "815953000 (Zoren/C++/Rust)",
    runtime: [
      { name: "Zoren 4.7.5", val: 47.00, zoren: true, note: "105x vs Python · hw fsqrt" },
      { name: "Rust (-O3)", val: 73.72, zoren: false, note: "1.57x vs Zoren" },
      { name: "C++ Clang (-O3)", val: 76.87, zoren: false, note: "1.64x vs Zoren" },
      { name: "Node.js (V8)", val: 333.14, zoren: false, note: "7.1x vs Zoren" },
      { name: "Python 3.14", val: 4960.89, zoren: false, note: "baseline" },
    ],
    compile: [
      { name: "Zoren 4.7.5 (cold)", val: 1361.1, zoren: true, note: "30.8 ms warm cache" },
      { name: "Rust (-O3)", val: 1576.4, zoren: false, note: "1.2x slower cold" },
      { name: "C++ Clang (-O3)", val: 6530.3, zoren: false, note: "4.8x slower cold" },
    ],
    size: [
      { name: "C++ Clang (-O3)", val: 47.9, zoren: false, note: "smallest binary" },
      { name: "Zoren 4.7.5", val: 61.8, zoren: true, note: "includes hardened stdlib" },
      { name: "Rust (-O3)", val: 559.0, zoren: false, note: "9.0x larger than Zoren" },
    ],
  },
  prime: {
    label: "prime 250K",
    title: "Prime Count up to 250,000",
    checksum: "22044 primes",
    runtime: [
      { name: "Zoren 4.7.5", val: 19.00, zoren: true, note: "tied #1 (36.3x vs Python)" },
      { name: "Rust (-O3)", val: 19.00, zoren: false, note: "tied #1" },
      { name: "C++ Clang (-O3)", val: 19.00, zoren: false, note: "tied #1" },
      { name: "Node.js (V8)", val: 116.22, zoren: false, note: "6.1x vs Zoren" },
      { name: "Python 3.14", val: 690.34, zoren: false, note: "baseline" },
    ],
    compile: [
      { name: "Zoren 4.7.5 (cold)", val: 374.8, zoren: true, note: "23.0 ms warm cache" },
      { name: "Rust (-O3)", val: 1326.3, zoren: false, note: "3.5x slower cold" },
      { name: "C++ Clang (-O3)", val: 5834.5, zoren: false, note: "15.6x slower cold" },
    ],
    size: [
      { name: "C++ Clang (-O3)", val: 47.1, zoren: false, note: "smallest binary" },
      { name: "Zoren 4.7.5", val: 60.8, zoren: true, note: "includes hardened stdlib" },
      { name: "Rust (-O3)", val: 532.6, zoren: false, note: "8.8x larger than Zoren" },
    ],
  },
};
