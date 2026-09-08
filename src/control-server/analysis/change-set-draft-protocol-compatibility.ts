import type { MapChangeSetDraft as ProtocolMapChangeSetDraft } from "@/src/awop-protocol/map-change-set-draft-contract.js";
import type { MapChangeSetDraft as ControlPlaneMapChangeSetDraft } from "./change-set-draft.js";

type Assert<T extends true> = T;

/**
 * Keep the Control Plane builder/parser structurally identical to the wire
 * contract until its exported type aliases are fully migrated to Protocol.
 */
export type MapChangeSetDraftProtocolCompatibility = Assert<
  ControlPlaneMapChangeSetDraft extends ProtocolMapChangeSetDraft
    ? ProtocolMapChangeSetDraft extends ControlPlaneMapChangeSetDraft
      ? true
      : false
    : false
>;
