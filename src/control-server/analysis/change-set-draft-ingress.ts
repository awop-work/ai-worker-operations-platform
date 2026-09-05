import {
  CHANGE_SET_DRAFT_INGRESS_AUTHORIZATION_DENIED_CODE,
  CHANGE_SET_DRAFT_INGRESS_INPUT_INVALID_CODE,
  CHANGE_SET_DRAFT_INGRESS_MAP_VERSION_CONFLICT_CODE,
  CHANGE_SET_DRAFT_INGRESS_MAP_VERSION_INVALID_CODE,
  CHANGE_SET_DRAFT_INGRESS_OPERATION_KEY,
  ChangeSetDraftIngressError,
  type ChangeSetDraftIngressDependencies,
} from "./change-set-draft-ingress-contract.js";
import {
  normalizeChangeSetDraftIngressInput,
} from "./change-set-draft-ingress-input.js";
import {
  assertDependencies,
  assertMessageDigest,
  buildMapChangeSet,
  isAllowedAuthorization,
  mapDraftPersistenceError,
  validateCurrentMapVersion,
} from "./change-set-draft-ingress-policy.js";
import { projectScopeWhere } from "@/src/control-server/persistence/project-context.js";
import type { MapChangeSetDraftRecord } from "@/src/control-server/persistence/map-change-set-draft.js";

export * from "./change-set-draft-ingress-contract.js";
export {
  normalizeChangeSetDraftIngressInput,
  parseChangeSetDraftIngressInput,
  parseMapChangeSetDraftPayload,
  validateChangeSetDraftIngressInput,
  validateMapChangeSetDraftPayload,
  normalizeMapChangeSetDraftPayload,
} from "./change-set-draft-ingress-input.js";

/** Server-side Project/Repository/MapVersion validation and Draft save boundary. */
export class ChangeSetDraftIngress {
  private readonly dependencies: ChangeSetDraftIngressDependencies;

  constructor(dependencies: ChangeSetDraftIngressDependencies) {
    this.dependencies = assertDependencies(dependencies);
  }

  async ingest(value: unknown): Promise<MapChangeSetDraftRecord> {
    const normalized = normalizeChangeSetDraftIngressInput(value);
    if (normalized.message !== undefined) {
      await assertMessageDigest(normalized.message);
    }
    const projectId = projectScopeWhere(normalized.projectContext).projectId;
    if (
      normalized.draft.taskId === undefined ||
      normalized.draft.baseMapVersionId === undefined
    ) {
      throw new ChangeSetDraftIngressError(
        CHANGE_SET_DRAFT_INGRESS_INPUT_INVALID_CODE,
        "draft",
      );
    }

    let authorization: unknown;
    try {
      authorization = await this.dependencies.projectScopeAuthorization.authorize({
        principal: normalized.principal,
        projectId,
        repositoryId: normalized.draft.repositoryId,
        operationKey: CHANGE_SET_DRAFT_INGRESS_OPERATION_KEY,
        record: {
          projectId,
          repositoryId: normalized.draft.repositoryId,
          taskId: normalized.draft.taskId,
          baseMapVersionId: normalized.draft.baseMapVersionId,
        },
      });
    } catch {
      throw new ChangeSetDraftIngressError(
        CHANGE_SET_DRAFT_INGRESS_AUTHORIZATION_DENIED_CODE,
        "authorization",
      );
    }
    if (!isAllowedAuthorization(authorization, projectId)) {
      throw new ChangeSetDraftIngressError(
        CHANGE_SET_DRAFT_INGRESS_AUTHORIZATION_DENIED_CODE,
        "authorization",
      );
    }

    let currentValue: unknown;
    try {
      currentValue = await this.dependencies.currentMapVersion.readCurrent({
        projectContext: normalized.projectContext,
        repositoryId: normalized.draft.repositoryId,
        mapKind: normalized.draft.mapKind,
      });
    } catch {
      throw new ChangeSetDraftIngressError(
        CHANGE_SET_DRAFT_INGRESS_MAP_VERSION_INVALID_CODE,
        "mapVersion",
      );
    }
    if (currentValue === null || currentValue === undefined) {
      throw new ChangeSetDraftIngressError(
        CHANGE_SET_DRAFT_INGRESS_MAP_VERSION_CONFLICT_CODE,
        "mapVersion",
      );
    }
    const currentMapVersion = validateCurrentMapVersion(
      normalized.projectContext,
      normalized.draft,
      currentValue,
    );
    const mapChangeSet = buildMapChangeSet(
      normalized.projectContext,
      normalized.draft,
      normalized.mapChangeSetId,
      currentMapVersion,
    );
    try {
      return await this.dependencies.draftRepository.create({
        projectContext: normalized.projectContext,
        mapChangeSet,
      });
    } catch (error: unknown) {
      return mapDraftPersistenceError(error);
    }
  }

  async receive(value: unknown): Promise<MapChangeSetDraftRecord> {
    return this.ingest(value);
  }

  async submit(value: unknown): Promise<MapChangeSetDraftRecord> {
    return this.ingest(value);
  }

  async save(value: unknown): Promise<MapChangeSetDraftRecord> {
    return this.ingest(value);
  }
}

export function createChangeSetDraftIngress(
  dependencies: ChangeSetDraftIngressDependencies,
): ChangeSetDraftIngress {
  return new ChangeSetDraftIngress(dependencies);
}

export { ChangeSetDraftIngress as ChangeSetDraftIngestor };
export const createChangeSetDraftIngestor = createChangeSetDraftIngress;
