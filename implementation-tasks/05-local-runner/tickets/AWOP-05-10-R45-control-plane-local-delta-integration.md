# AWOP-05-10-R45: Control Planeの未反映差分を既存PRへ統合

- 状態：DONE
- 所有Repository：awop-control-plane
- Environment Profile：none
- 優先度：P1
- 見積もり：4人日
- Group Branch：coordination/runner-setup-copy-20261002
- Integration target：develop
- 対応要件：requirements/02-project-access.md、requirements/05-local-runner.md、requirements/09-interface-and-artifacts.md、利用者の「全てPRに反映」依頼
- 依存：AWOP-05-10-R42、R43、R44（DONE）。保存候補のAPI Contractで並行統合可
- 受入Gate：各境界の必要な実DB／結合検証はCoordinatorが最終Snapshotで実施

## 目的

通常Checkoutに残る既存変更を保全して既存Group PRへ統合し、既受入機能の安全条件と必要な検証を維持する。新機能の推測追加や無関係なRefactorを行わない。

Repositoryの基準Branch検証と解除、CLI会話送信・結果取得とProduction配線、Taskコメントの表示名、例示環境設定・文書・CIを統合する。HTTPS、Device認証、Owner／Project／Session／Generation、CSRF、再送の条件とR40のError品質修正・R42自己登録解除を維持する。Branch確認の外部GitHubアクセスはMockで局所検証し、実サービスへ新しい認証や送信を行わない。

## 入力と統合方法

仕様RepositoryのGit対象外 `implementation-tasks/acceptance-artifacts/pr-all-deltas-20261004/control-plane/manifest.tsv` と同じDirectoryの `working/`、`base/`、`source-head.txt` が固定入力。これらは進捗を持たないソース保全Snapshotであり、正式Ticketが正本。全Pathについて、PRへ追加、既存PRと同等、最新PRの修正を優先して統合、生成物として除外、のいずれかをReportで説明する。

Source HEADからの差分とGroup HEADの双方を照合し、全ファイル上書きでPR専用の受入済み修正を失わない。新規扱いのPathもGroup側にある場合は比較する。Scope内の不足Test・型・Production配線は必要最小限に修正する。入力snapshotは読取り専用。通常Checkoutを編集・Stage・Commitせず、Host指定Worktreeだけを変更する。不足PathはCoordinatorへ返す。

## Write Scope

- `.env.example`
- `.github/workflows/ci.yml`
- `README.md`
- `prisma/migrations/00000000000061_awop_05_10_r35_receipt_intent/migration.sql`
- `prisma/models/runner.prisma`
- `src/app/api/auth/me/runners/[runnerId]/availability/route-implementation.ts`
- `src/app/api/auth/me/runners/[runnerId]/availability/route.ts`
- `src/app/api/auth/me/runners/[runnerId]/route-implementation.ts`
- `src/app/api/auth/me/runners/[runnerId]/route.ts`
- `src/app/api/projects/[projectId]/settings/route-implementation.ts`
- `src/app/api/projects/[projectId]/settings/route.ts`
- `src/app/api/projects/[projectId]/tasks/[taskId]/comments/route-serialization.ts`
- `src/app/api/runner/v1/availability/route-implementation.ts`
- `src/app/api/runner/v1/availability/route.ts`
- `src/app/api/runner/v1/conversation/send/route.ts`
- `src/app/api/runner/v1/repository-bindings/route-implementation.ts`
- `src/app/api/runner/v1/repository-bindings/route.ts`
- `src/auth/server-bootstrap.ts`
- `src/auth/server-production-runtime.ts`
- `src/auth/server-runtime-owner.ts`
- `src/control-server/authorization/project-authorization.ts`
- `src/control-server/persistence/project-settings-read-repository.ts`
- `src/control-server/persistence/repository-ownership/github-branch-verification.ts`
- `src/control-server/persistence/repository-ownership/index.ts`
- `src/control-server/persistence/repository-runner-binding.ts`
- `src/control-server/persistence/task-comment-repository.ts`
- `src/control-server/request/request-production-composition.ts`
- `src/control-server/runner-transport/request-cli-conversation.ts`
- `src/control-server/runner-transport/request-conversation-transport.ts`
- `src/control-server/runner-transport/runner-authentication.ts`
- `src/control-server/runner-transport/runner-availability.ts`
- `src/control-server/runner-transport/runner-registration-removal.ts`
- `src/control-server/runner-transport/runner-repository-setup.ts`
- `tests/integration/awop-02-09-repository-ownership/repository-ownership.test.ts`
- `tests/integration/awop-07-12-r6-runner-authentication.test.ts`
- `tests/integration/awop-09-14-C0/task-comment-repository.test.ts`
- `tests/integration/awop-09-14-C1/task-comment-fixture.ts`
- `tests/integration/awop-09-21-c14/conversation-delivery.test.ts`
- `tests/integration/runner-availability.test.ts`
- `tests/integration/runner-registration-removal.test.ts`
- `tests/integration/runner-repository-setup.test.ts`
- `tests/unit/awop-02-01-auth-server-production-runtime.test.ts`
- `tests/unit/awop-05-02-pairing.test.ts`
- `tests/unit/awop-05-02-runner-registration.test.ts`
- `tests/unit/awop-07-12-r6-runner-authentication.test.ts`
- `tests/unit/awop-09-14-C0-task-comment-repository.test.ts`
- `tests/unit/awop-09-14-C1-task-comment-api.test.ts`
- `tests/unit/awop-09-19-c5-automation-settings-api.test.ts`
- `tests/unit/awop-09-19-c8-personal-runner-contract.test.ts`
- `tests/unit/awop-repository-branch-verification.test.ts`
- `tests/unit/awop-runner-cli-chat.test.ts`
- `tests/unit/runner-availability.test.ts`
- `tests/unit/runner-registration-removal.test.ts`
- `tests/unit/runner-repository-setup.test.ts`
- `tsconfig.control-plane-tests.json`

必要なIntegration収集と必須DB TestのCI接続は既存 `.github/workflows/ci.yml` とTest型検査設定の最小変更に限り許可する。

## 対象外

秘密値・環境実値・Raw Log・署名素材・配布Binary・生成物のCommit、Main直接変更、Merge、Force Push、外部公開、実ユーザーRunner／Keychain／Applications／開発DB操作、WorkerによるCommit／Push／PR操作。

## 受け入れ条件

- [x] manifest全Pathを照合し、取り込み／同等／安全な統合／生成除外の根拠を示して取りこぼしをなくす
- [x] 既存機能とR35〜R44の安全条件・認可・復旧を維持し、Runtime間の公開ContractとSource境界を守る
- [x] 対象Test・型検査・LintまたはNative Build・diff check成功。DBや実結合が必要なPathと実行手順を列挙し、skipを成功としない
- [x] 秘密情報・生成物・Conflict marker・ローカル絶対Pathを成果へ含めず、通常Checkoutと入力Snapshotを保全する

## 検証分担

### 統合レビューで確認した接続表示の不整合

利用者の状態表示照合依頼により、PAUSEDかつENABLEDのRunnerでHeartbeatが30秒を超えてもGETがPAUSED／NOT_READYを返すことを確認。readの鮮度確認をAVAILABLEだけに限定せず、PAUSEDの古いSession・Generation不一致・未来HeartbeatもOFFLINEとして返す。手動一時停止のintentと未設定を維持し、DB状態や受領意思を読み取りで変更しない。既存のScope内runner-availability.tsとUnit／実DB Testで新旧境界を検証する。

Workerは変更に対応する局所Testと通常型検査、対象Lint／Native Buildを実行。各Repoの全体回帰は最終統合Snapshot／PR CIへ委譲する。実DBは専用loopback awop_testのみCoordinatorが実行し、開発・本番をResetしない。署名や実AI接続は本統合の完了条件ではない。

## READY判定

利用者が全残差分の既存PRへの反映を明示許可。SourceとGroup Branch／HEAD、保存Snapshot、既存R42〜R44 DONE、3 Worker IDLE、Repository間の非重複Scopeを確認済み。APIは保存入力に存在しMock先行可能、Coordinatorの最終Contract照合とDBGateを受入条件として保持する。

## Coordinator受入

attempt-01と02を確認・回収。55元Pathの取り込み／同等／最新修正優先を実差分と照合。Repository登録・解除、Taskコメント、CLI会話、TASK_READ_CONTEXTのProducer／Consumerが一致。接続鮮度をPAUSEDにも適用し、30秒境界・古いGeneration・未来Heartbeat・手動停止intent保持を確認。局所113件と追加13件、型検査・Lint・差分検査成功。専用実DBの対象42件、会話連携3件がpass／fail0／skip0。Runner実API／DB解除4件も成功。既存Remoteのデモ準備Fixture修正をFast-forwardで保全。再実行時のFixture残存による会話Operation競合は専用Test DBの正規cleanup後に解消し、成功を再確認。全体回帰は最終PR CIへ委譲。
