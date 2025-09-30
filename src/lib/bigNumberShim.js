// BigNumber shim for ethers v6 compatibility
const BigNumber = {
  from: (value) => {
    if (typeof value === "bigint") return value;
    if (typeof value === "number") return BigInt(value);
    if (typeof value === "string") return BigInt(value);
    if (value && typeof value.toHexString === "function") {
      return BigInt(value.toHexString()); // ethers v5 BN compatibility
    }
    throw new Error("Unsupported type for BigNumber.from: " + value);
  },

  isBigNumber: (value) => typeof value === "bigint",

  // Static comparison/helpers
  eq: (a, b) => BigNumber.from(a) === BigNumber.from(b),
  gt: (a, b) => BigNumber.from(a) > BigNumber.from(b),
  lt: (a, b) => BigNumber.from(a) < BigNumber.from(b),

  add: (a, b) => BigNumber.from(a) + BigNumber.from(b),
  sub: (a, b) => BigNumber.from(a) - BigNumber.from(b),
  mul: (a, b) => BigNumber.from(a) * BigNumber.from(b),
  div: (a, b) => BigNumber.from(a) / BigNumber.from(b),

  toString: (value) => BigNumber.from(value).toString()
};

function commify(value) {
  return value.toLocaleString();
}

export {BigNumber, commify};
