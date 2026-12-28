/**
 * BOFF-36554 — the peer ranges decide what Bun installs next to this plugin.
 * An exact pin on the tunnel meta (2026.509.1) made `bun add -g` hoist that
 * unsigned release into the agent's global node_modules, so the agent
 * refused the tunnel meta with SIGNATURE_MISSING on every install.
 */
import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { join } from "node:path";

interface PackageJson {
  peerDependencies?: Record<string, string>;
  peerDependenciesMeta?: Record<string, { optional?: boolean }>;
}

const pkg = JSON.parse(
  readFileSync(join(import.meta.dir, "..", "package.json"), "utf-8"),
) as PackageJson;

describe("peer dependencies", () => {
  test("first-party peers are ranges, never an exact release", () => {
    const peers = pkg.peerDependencies ?? {};
    for (const [name, range] of Object.entries(peers)) {
      if (!name.startsWith("@vibecontrols/")) continue;
      expect({ name, exact: /^\d+\.\d+\.\d+$/.test(range) }).toEqual({
        name,
        exact: false,
      });
    }
  });

  test("the tunnel meta range starts at the agent's oldest installable release", () => {
    // vibecontrols-agent plugins.config.ts: oldestInstallableVersion of the
    // tunnel meta. Older releases are unsigned or withdrawn.
    expect(pkg.peerDependencies?.["@vibecontrols/vibe-plugin-tunnel"]).toBe(
      ">=2026.1219.1",
    );
  });

  test("the agent stays an optional peer", () => {
    expect(pkg.peerDependencies?.["@vibecontrols/agent"]).toBe(">=2.0.0");
    expect(pkg.peerDependenciesMeta?.["@vibecontrols/agent"]?.optional).toBe(
      true,
    );
  });
});
