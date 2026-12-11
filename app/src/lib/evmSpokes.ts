/**
 * Buying a note from another EVM chain (docs/HUB-AND-SPOKES.md): the hubs, desks and floats, from the deployment
 * records (deployments/spokes/<home>.json), built into the page. A home chain with no record has no desks.
 */
type SpokeRecord = {
  home: { chain: string; chainId: number; selector: string; gateway: string; hub: string; cash: string };
  spokes: Record<
    string,
    {
      chainId: number;
      selector: string;
      cash: string;
      cashDecimals: number;
      desk: string;
      route: string;
      feeFlat: string;
    }
  >;
};
const records = import.meta.glob<SpokeRecord>('../../../deployments/spokes/*.json', { eager: true, import: 'default' });

export type EvmSpoke = {
  /** The chain the investor is on. */
  chain: string;
  selector: bigint;
  desk: `0x${string}`;
  cash: `0x${string}`;
  cashDecimals: number;
  /** The fee of a claim paid on the spoke, in the home cash's base units. */
  feeFlat: bigint;
};
export type EvmHome = { chain: string; hub: `0x${string}`; gateway: `0x${string}`; spokes: EvmSpoke[] };

const HOMES: Record<string, EvmHome> = {};
for (const r of Object.values(records))
  HOMES[r.home.chain] = {
    chain: r.home.chain,
    hub: r.home.hub as `0x${string}`,
    gateway: r.home.gateway as `0x${string}`,
    spokes: Object.entries(r.spokes).map(([chain, s]) => ({
      chain,
      selector: BigInt(s.selector),
      desk: s.desk as `0x${string}`,
      cash: s.cash as `0x${string}`,
      cashDecimals: s.cashDecimals,
      feeFlat: BigInt(s.feeFlat),
    })),
  };

/** The hub of a note chain and the chains its notes can be bought from (undefined: none). */
export const evmHome = (homeKey: string): EvmHome | undefined => HOMES[homeKey];
