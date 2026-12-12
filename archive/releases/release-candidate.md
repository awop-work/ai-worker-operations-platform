# Release Candidate固定記録

2026-10-03時点の候補選定記録です。Rust移行時の検証は[互換性検証記録](../../research/migrations/rust/compatibility-matrix.md)、現行の配布方法は[Release Operations Runbook](../../operations/deployment/release-operations.md)を参照してください。

## 状態

根拠要件は[公開ベータ計画 19.1／19.5](../../requirements/11-release-plan.md)。

この記録は `RC-2026-10-03-A` の**ローカル候補選定**であり、Release Readinessの合格、本番公開承認、稼働環境の状態を示さない。Source Commitを指定し、ProtocolとRunnerの局所Build出力は各2回の一致を確認した。Webも2回Build成功したが、Next生成物のFile集合・bytesには差がある。Control Planeのcompiled入口も各2回成功し、隔離Prisma Clientを使った標準wrapperも1回成功した。正式配布物と実環境の照合は未完了。以下の未解決差異を閉じるまでCandidateは確定扱いにしない。

Control Plane標準wrapperの[attempt 14](../../implementation-tasks/summaries/tickets/11-release-plan/AWOP-11-01/20261003T055711Z-worker-1-attempt-14.md)と文書限定訂正の[attempt 15](../../implementation-tasks/summaries/tickets/11-release-plan/AWOP-11-01/20261003T060741Z-worker-1-attempt-15.md)を回収済み。生成Clientは局所overlayへ解決し、共有依存内容の保持と旧出力1,797件の復元を確認した。新出力Next 450件／dist 1,340件は局所検証用に保持し、正式配布物へ転記しない。CLI Manifestのmetadata形式差とnext-env.d.tsのPath正規化を区別して記録した。標準wrapperの1回成功は再現比較を示さず、実環境設定・追加機能の実除外・横断受入・配布由来等の全体Gateは未確認のまま。

| 項目 | 記録 |
| --- | --- |
| Candidate ID | `RC-2026-10-03-A`（暫定） |
| 選定日 | 2026-10-03 |
| Feature Freeze | 要件上の日付は2026-09-24。今回の記録は遡及的なSource固定で、当日のFreeze実施証明ではない |
| 対象 | Control Plane、Web、Runner、ProtocolとControl Plane Migration |
| 公開判定 | 未実施。Candidate選定と公開許可を分離する |
| 変更承認記録 | 現時点で本記録に紐づくScope変更なし。将来の変更は「Freeze後の変更条件」に記録する |

## SourceとBuild入力

| Component | Source Commit | Package Version | Build Command | Node / npm | lockfile SHA-256 |
| --- | --- | --- | --- | --- | --- |
| Control Plane | `a3de1ca8d973bf37ca54a3c6a5c32651644e0b9d` | `@awop/control-plane@0.1.0` | `npm run build`（web build + repository build） | Node `>=24.14.0 <25`; npm `>=11.9.0 <12`; packageManager `npm@11.9.0` | `7b983faa6978672d0d7ab35ca87042609933cb28fff0380ecf5abebd61cdbb1c` |
| Web | `ba687ac34183f3ae50e49812d87b310f250660bc` | `@awop/web@0.1.0` | `npm run build` (`next build --webpack`) | Node `>=24.14.0 <25`; npm `>=11.9.0 <12`; packageManager `npm@11.9.0` | `b281192859de227054218e47a6708b490f4443444356afd8572a6111ffe155d8` |
| Runner | `76a2b60a1378b9c225dc18ad8c7cf145401ac126` | `@awop/runner@0.1.7` | `npm run build` (TypeScript + macOS native components when on macOS) | Node `>=24.14.0 <25`; npm `>=11.9.0 <12`; packageManager `npm@11.9.0` | `5e6e9622fa44a671838cdd19a9fe11fb17afd04e64c2720eeb18ad62b844a36b` |
| Protocol | `8b77771b9c94705b1474b14031d312f0714b24e6` | `@awop/protocol@0.1.0` | `npm run build` (`tsc -p tsconfig.json`) | Node `>=24.14.0 <25`; npm `>=11.9.0 <12`; packageManager `npm@11.9.0` | lockfile not present at this Source Commit |

Lockfile hashes identify Build inputs, not successful or reproducible Build outputs. The initial Source inventory attempts performed no dependency installation, Build, Test, or Artifact generation. The subsequent local Build results for all four components are recorded below; the Control Plane used its compiled entrypoints and did not run the standard wrapper. Application lockfiles for Control Plane, Web, and Runner resolve `@awop/protocol` to `862ba4e43fc13982b5973ab59c9d8d52c88f25bf`, while the selected Protocol Source Commit above is `8b77771b9c94705b1474b14031d312f0714b24e6`. These are distinct commits with different histories; their Git trees were independently confirmed to be identical (`76d8189bcecb5552134613bb868efa641339a4fd`). The differing commit IDs alone do not indicate a Source/Dependency mismatch, and changing the pin is not required. Current Consumer Protocol outputs were subsequently confirmed byte-identical to the fresh Build; their historical generation time and environment remain unverified.

The Web checkout has a pre-existing modified `next-env.d.ts`. The selected Web Source Commit does not include that worktree-only change. It is excluded from this Source pin; do not silently include it in a candidate build.

## Protocol局所Build再現確認（2026-10-03）

AWOP-11-01 attempt 4で、上記Protocol Sourceを既存依存で2回Compileした。Node 24.18.0、npm 11.16.0、TypeScript 6.0.3、Commandは`npm run build`。44 FileのPath集合とbytesが一致し、Coordinatorは最終生成実体44件をReportのManifestと照合した。

| 項目 | 結果 |
| --- | --- |
| 出力Manifest SHA-256 | `4426a36efc071e5b130d521aec44a147a9c9467320751150ed8a7b900a55e4d5` |
| Path集合SHA-256 | `00f0ecd99d7f80ed76111c049a94cf4f74980edffe1162fc4f924c0e5e05eeac` |
| Evidence | [永続Summary](../../implementation-tasks/summaries/tickets/11-release-plan/AWOP-11-01/20261002T222003Z-worker-1-attempt-04.md) |

実使用Node／npmはengines範囲内だが、`.nvmrc`のNode 24.14.0とpackageManagerのnpm 11.9.0とは異なる。このToolchainを記録した局所結果であり、固定Toolchainでの全4 Runtime Build、別環境再現、Application依存内生成物の由来、配布Artifactの受入を代替しない。局所`dist`は下流へ配布Artifactとして引き渡していない。Source・共有依存・lockfileの変更や依存取得は行っていない。

Coordinatorは、Control Plane／Web／Runnerで読み取り再利用する既存Protocol生成物も照合した。3 Consumerすべて44 File、欠落0・追加0・差異0で、今回のProtocol局所Build出力とbytesが完全一致した。これは現在の内容の同一性を確認した結果であり、過去の生成日時・環境を証明するものではない。依存生成物は変更・再生成していない。

## Runner局所Build再現確認（2026-10-03）

AWOP-11-01 attempt 5で、上記Runner SourceをNode 24.18.0／npm 11.16.0／TypeScript 6.0.3／Swift 6.3.3で標準`npm run build`により2回Buildした。TypeScriptとmacOS Native 3本を含む135 FileのPathとbytesが一致し、Coordinatorは生成実体135件をManifestと照合した。

| 項目 | 結果 |
| --- | --- |
| TSV Manifest SHA-256 | `011713a9aa2932ff497e9ba8dbba9ddc617e1c78e1e21e33f35186325257599f` |
| 改行区切りPath集合SHA-256 | `78af6e4bfeab3c4a366a656030199dce9e564cc94d69bc72b5194acabf4690f4` |
| Evidence | [永続Summary](../../implementation-tasks/summaries/tickets/11-release-plan/AWOP-11-01/20261002T224640Z-worker-2-attempt-05.md) |

Manifestの形式はPath・tab・SHA-256・改行であり、ProtocolのJSON Manifest形式とは異なる。Native Binaryは実行せず、署名・公証済み配布Artifactとして受け入れていない。通常Checkout、Source、依存、lockfileを変更していない。配布物・実環境Gateは未確認。

## Web局所Build確認（2026-10-03）

AWOP-11-01 attempt 6で、上記Web SourceをNode 24.18.0／npm 11.16.0／TypeScript 6.0.3／Next 16.3.4で標準`npm run build`により2回Buildした。Compile、型検査、静的生成、trace収集は成功した。出力は193 Fileと196 Fileで、共通34 Fileのbytes差、追加5 File・削除2 Fileがある。Build IDを含むPath、manifest、trace、cache等の変動を確認した。Build成功と全出力の完全一致を区別し、差を消すためのSource／設定変更は行っていない。

| 項目 | 結果 |
| --- | --- |
| 2回目のTSV Manifest SHA-256 | `20e9743c793d125eb9c0bf95aa42f9a20827dbb4864dc5340758361f5261669b` |
| 2回目の改行区切りPath集合SHA-256 | `525b88b4ea58e1af456c2d892825e02be97c41bcbef1b0804ef2b741ff9e9b73` |
| Evidence | [永続Summary](../../implementation-tasks/summaries/tickets/11-release-plan/AWOP-11-01/20261002T230214Z-worker-1-attempt-06.md) |

Manifestは`.next/`を含むRepository相対Pathで集計し、Coordinatorは最終生成196 Fileと両hashを照合した。Build環境は非秘密の局所入力だけで、通常Checkoutの`.env`やSecret、DBを使っていない。Worktree内の`next-env.d.ts`生成差分は上記Source pin外の通常Webの既存差分とは別であり、通常Checkoutを変更していない。出力は局所検証用で、配布Artifactとして受け入れていない。

## Control Plane局所Build確認（2026-10-03）

AWOP-11-01 attempt 8で、上記Control Plane SourceをNode 24.18.0／npm 11.16.0／TypeScript 6.0.3／Next 16.3.4と既存Prisma Client 6.17.1でBuildした。共有生成Clientを変更しないため、標準`npm run build` wrapperは実行せず、既存`npm run build:web:compiled`と`npm run build:repository:compiled`を各2回実行して成功した。Clientの83 modelは採用Sourceと照合済みで、Prisma生成・依存取得・Test・DB操作は行っていない。Build入力は`APP_BASE_URL`の非秘密loopback Fixtureとtelemetry停止などの局所項目だけで、Production設定を示さない。

WorkerはRepository出力1,340 Fileの2回一致と、Next出力451→457 File（追加8・削除2・共通23 Fileのbytes差）を報告した。NextにはBuild ID／manifest／route出力／cache等の変動があり、完全一致は確認していない。Coordinatorの終了後実体はNext 456 File、Repository 1,340 File。attempt 9の文書確認では過去Manifestの形式・各回inventoryを復元できなかった。下表は終了後実体をCoordinatorが定義した形式で集計した値である。過去のhashや2回のbytes一致をCoordinatorが独立確認したとは扱わない。

| 最終局所出力 | File数 | TSV Manifest SHA-256 | Path集合SHA-256 |
| --- | ---: | --- | --- |
| `.next` | 456 | `21844c36b54f8c170f3d171b4cef6356a414c2048ea17f0f8f7e804e66469901` | `28e0549e6fe59aa67b735008b6e78de30333fa149dd0a684d8d12bd1435c5089` |
| `dist` | 1,340 | `a08560a64306a71f433f2187ca17d5f7f7dab85b559eeeeb7a7ae2f0b3ab8a48` | `ef20f1669ee03261e0a9e3cee8deccbba0e429863213c324975d1577abac5f3b` |

形式は`.next/`または`dist/`を含むRepository相対Pathをコードポイント順で並べた`Path + tab + SHA-256 + LF`。Path集合は同じ順の`Path + LF`である。[attempt 8 Summary](../../implementation-tasks/summaries/tickets/11-release-plan/AWOP-11-01/20261002T231720Z-worker-1-attempt-08.md)はBuild時のWorker報告を保持する。[attempt 9 Summary](../../implementation-tasks/summaries/tickets/11-release-plan/AWOP-11-01/20261002T232008Z-worker-1-attempt-09.md)で同じ最終実体・形式・hashを確認した。終了後のFile数差の原因は根拠なしに断定しない。C0の既存Test差分は同一SHAで保存し、一時依存symlinkの削除を確認した。生成物は局所検証用で、署名済み配布Artifactや下流入力として受け入れていない。

## Migration inventory

The table lists all 69 `migration.sql` files at the selected Control Plane commit with each file's SHA-256. The initial Source inventory did not inspect target database migration status, applied history, Fresh Migration replay, or rollback rehearsal. The later local Fresh replay is recorded below. Several timestamp prefixes occur more than once; preserve their exact directory names and verify the migration order/compatibility against the target database before release.

2026-10-03のCoordinator局所検証では、専用`awop_test`の固有Schemaへ全69件を既存Prisma 6.17.1 CLIでFresh適用し、完了69件・失敗0件、各SQL checksum一致、初期current世代0を確認した。Schemaは検証後に削除済み。これは選定Sourceの局所Migration確認であり、Target Staging／Productionの適用履歴・互換性・Rollback／実復旧の確認ではない。Security IntegrationのFixture Cleanup失敗は[10-09-C0正式記録](../../implementation-tasks/10-deployment-and-quality/tickets/AWOP-10-09-C0-security-recovery-regression.md#coordinator局所db検証2026-10-03)に記録した。

| Migration SQL path | SHA-256 |
| --- | --- |
| `prisma/migrations/00000000000000_baseline/migration.sql` | `848deff3d343d2122a822d73c548a997d3cfc1c68bfd4e8132197ca5dce74e48` |
| `prisma/migrations/00000000000001_awop_table_definitions/migration.sql` | `8156882d6cb1407aff245652a73483f086b817eef9866067361a62adae325d00` |
| `prisma/migrations/00000000000002_auth_session_boundaries/migration.sql` | `08b7d3be1a5137a3350c4b9cead426b35586de3f593dcbce029aae3dbcc414ed` |
| `prisma/migrations/00000000000003_awop_08_01_map_schema/migration.sql` | `b63301e5a6d23c303d8d65b1dd6e884bf0a5b5692d89804afe252abfc08b3f6d` |
| `prisma/migrations/00000000000004_awop_02_03_role_permissions/migration.sql` | `0856c30cb45d3af413347b57cad16d29053a13c1e42ca55e7de1f2d34ef728fb` |
| `prisma/migrations/00000000000005_awop_05_02_pairing/migration.sql` | `0dd062dc68c2d0aa8e86f47a245d29e26febcf058bcd0b1caf3f89d34729be07` |
| `prisma/migrations/00000000000006_awop_05_02_atomic_registration/migration.sql` | `797d646f64d408ba0f2ce7ec8dcced46757c3862a7dfc924a4918f27b1631638` |
| `prisma/migrations/00000000000007_awop_02_05_invite_persistence/migration.sql` | `152f9fd603975e4a1fce456f07fbd9b5cd0d67bc3d50e2e621887bb0260ef77d` |
| `prisma/migrations/00000000000008_awop_02_04_work_area_capability_contract/migration.sql` | `be783caa3bf26dd7d972680b3bafb9c9e9bcd558ab8daf61785d69a399afb04d` |
| `prisma/migrations/00000000000009_remove_work_area_capability/migration.sql` | `6c92aa1221c224d621d52f6dca8b69e8f1478d7cbfa380953492159dd76408da` |
| `prisma/migrations/00000000000010_awop_09_10_audit_append_only/migration.sql` | `bb7d0f360721984640c9e60e5b3d98f6df0f300be92f23c6c75607664355578b` |
| `prisma/migrations/00000000000011_awop_02_06_confirmation_code/migration.sql` | `65a5429da5b4271d1e0c08d36ae46d367895d53584372131cc381c8238bda854` |
| `prisma/migrations/00000000000012_awop_08_04_baseline_draft/migration.sql` | `d5cf8e1cbd470625c5233a5866fae263b279701423d15d17220f613f6d5d0f36` |
| `prisma/migrations/00000000000013_awop_07_03_conflict_decision/migration.sql` | `e852c7e6d0ecbb0acd9a5f2cd5bea4b2af603bdb4aff57b45710e039ba56a90e` |
| `prisma/migrations/00000000000013_awop_08_04_review_corrections/migration.sql` | `389a199e4cf5b3e5ddf4d2a460aa952363a4ff49eb955da3434a7f61ab083d6f` |
| `prisma/migrations/00000000000014_awop_08_04_analysis_binding/migration.sql` | `39d9fcfeffddae91939cde390200186c1051a816a7f5c1bb2ea95c89d10cd452` |
| `prisma/migrations/00000000000016_awop_08_04_multi_repository_version/migration.sql` | `82475eb1caa08120fea71b973545a4cfd7de7b19d8133afcf80b76841772f7e9` |
| `prisma/migrations/00000000000017_awop_08_04_analysis_task_evidence/migration.sql` | `f7cbe56013f880cda587b84c24343167e8d01ffad3751d9426b13d3dabfe2746` |
| `prisma/migrations/00000000000018_awop_08_04_repository_scoped_map_nodes/migration.sql` | `b716bfa02b5e45ceb2b38607ffc0718346fc9744128ee4c3939226b14b2a1594` |
| `prisma/migrations/00000000000019_awop_08_04_map_node_identity_integrity/migration.sql` | `d62cf9b51466731ef4c3cfaa2c619470a9c3c406c7708137c5d1bcaf750de0e6` |
| `prisma/migrations/00000000000020_awop_06_02_claim_reservation_transaction/migration.sql` | `2bcf761277b28ee3b85f2d928caea6ce7063b062730d87374cf6fa68549f6b91` |
| `prisma/migrations/00000000000020_awop_09_08_artifact_lifecycle/migration.sql` | `3117e2e9b667f68ab28076400b7d19fe629d5d19d123d0342e3788ac4b56ba15` |
| `prisma/migrations/00000000000021_awop_09_08_artifact_cleanup_recovery/migration.sql` | `9185908b5873ae3f99e7f243a016e94add794b600ff33932773cac497a2d3a9a` |
| `prisma/migrations/00000000000022_awop_09_08_artifact_staging_ownership/migration.sql` | `cdd4eb39f6f4c546377a790f5ecc3c3bbc56a67e0eec24ce21de82b723a9aecb` |
| `prisma/migrations/00000000000023_awop_06_04_task_assignee/migration.sql` | `a4c4961d4f0632f3c1dfe245c8a94a9a3384b53e9c08d5517075cbf169f686ec` |
| `prisma/migrations/00000000000023_awop_09_06_provider_permissions/migration.sql` | `37baad90c52382905fa96f4daf67a71ff072bd388d94eb7d0a26ef495656318b` |
| `prisma/migrations/00000000000024_awop_06_03_operation_replay_snapshot/migration.sql` | `37bb961d22811e7202f4fd84135bd8e268aa3c30a8d61b21a72042ce6a20a235` |
| `prisma/migrations/00000000000024_awop_09_06_policy_version_revocation_audit/migration.sql` | `67451bbb3d5e3f56a0a9a27e3ef6bbe07575cb8e85b7b65dfe977b860b413f79` |
| `prisma/migrations/00000000000025_awop_09_06_project_scoped_owner_permission_audit/migration.sql` | `295a82eb8f2b19d05dc9fa4a52c68140b95dea40a4cbc4929cdb3979d6cf796e` |
| `prisma/migrations/00000000000025_awop_10_03_backup_generation/migration.sql` | `5a2fdd6ca00b111ee5b38b0488e6f98c2baba3beffb13151662445c24cd99fba` |
| `prisma/migrations/00000000000026_awop_10_03_backup_payloads/migration.sql` | `7fa722d2f24d35eed866e13a27c8959950f03d185294ead0def4b8a754585290` |
| `prisma/migrations/00000000000027_awop_03_03_clarifying_state_guard/migration.sql` | `cd71ca8f9879ecc46c1c3130a0a49433b9d99d3e6fddbc94a3798184bb1d9f8b` |
| `prisma/migrations/00000000000028_awop_04_01_task_state_process_contract/migration.sql` | `42cd9d6326e8f7fd4c6b4f4bab98df62c446c1919662a442e58b2c5809db098e` |
| `prisma/migrations/00000000000029_awop_09_02_durable_command_outbox/migration.sql` | `ad06a89e4f1996819aaad65a6f603a78405fcfb2555b05ec9d6ae3c00446be4a` |
| `prisma/migrations/00000000000030_awop_03_03_contract_draft_lifecycle/migration.sql` | `7b0a53a7cf22547c0a30b5ec65307d6b6d596d5f4857e50f98b314e6cf16f874` |
| `prisma/migrations/00000000000031_awop_04_01_task_lifecycle_mutation/migration.sql` | `ee76c897f22508a30a19caf8e8c050af87d3d9932426d3c45911d9fd00680f5c` |
| `prisma/migrations/00000000000032_awop_02_09_repository_ownership/migration.sql` | `2778cc5695e95780a928215eeefd56d39676efd568134da74c0db63f7ab0514e` |
| `prisma/migrations/00000000000033_awop_02_09_canonical_identity_backfill/migration.sql` | `6f8e3ca7eb3171e8fe572a4804ac1a29c0b679448d9003e9068feaab07d6d1b9` |
| `prisma/migrations/00000000000034_awop_04_03_durable_proposal_reservation/migration.sql` | `8e7e32ffb240d0fa94a1721810c76c785e19cd8167d2d79f364c1f2b0d954499` |
| `prisma/migrations/00000000000035_awop_04_03_task_handoff_integrity/migration.sql` | `a265c6c78c78d97c4a5c95526d5f605e4815433a6414deb07e5d99bbbb5a4666` |
| `prisma/migrations/00000000000036_awop_08_06_task_impact_validation_evidence/migration.sql` | `4d0e0a3fe16dbb7710c734a06ec670ded586b19bfd872b712eb171378926bdcf` |
| `prisma/migrations/00000000000037_awop_04_08_d1_verification_snapshot/migration.sql` | `d8fb8bb44a38fbc6b615915cce70f07ecbd4a93d94f41c2187d002a9855793d9` |
| `prisma/migrations/00000000000037_awop_07_10_child_replan_reapproval/migration.sql` | `a7b55efebefe5ee51c9085e57f79f85533b8f89c6eb6d02f5601cfb0be6491a6` |
| `prisma/migrations/00000000000038_awop_07_12_r2_remote_target_binding/migration.sql` | `83527e6ebe8d7417c57411d38b3ddff784a38fdcebeb1718603039cc573b92b9` |
| `prisma/migrations/00000000000039_awop_07_12_r1_remote_cancel_handoff/migration.sql` | `9f4cfe9ed036ebbe5c23550271a50ac34a43957d0a49dddb794a35dd4917473d` |
| `prisma/migrations/00000000000039_awop_09_03_c0_i2_task_group_display_binding/migration.sql` | `55d4a7711bb2935c39e81ddf26fa867ca0a06a887f02aa14a6443ba133d39a91` |
| `prisma/migrations/00000000000040_awop_07_12_r5_cancel_revert_binding/migration.sql` | `b7b827645497f12bf9ce2d2db2ecf2048b20de6728de5769449638e6aac7142f` |
| `prisma/migrations/00000000000041_awop_07_12_r4_atomic_cancel_terminal/migration.sql` | `2abc58d92b09d3b2dabcb4bf16b642fb4c77b07672568f1afa9e9da9e252af2d` |
| `prisma/migrations/00000000000042_awop_07_12_r6_runner_transport/migration.sql` | `4d27531ab57b617f8a5939fa021fe8f8eddeae011de1a69e006435eda50aa0b6` |
| `prisma/migrations/00000000000043_awop_07_12_r6_runner_reauthentication/migration.sql` | `06fc349e075e1e013194f788d0cad180193b14b5ebe4f6cd617cec6b77905c29` |
| `prisma/migrations/00000000000044_awop_07_12_revert_result_terminal/migration.sql` | `37922809d52cfcb1a7f1963d078e025809894d7b87afbc7a908690779698494d` |
| `prisma/migrations/00000000000045_awop_09_14_task_comment_store/migration.sql` | `8915addcf9d49cd14e3daa2da73540fff4c08c2563602f16ba17f088b5ddcfc4` |
| `prisma/migrations/00000000000045_awop_10_08_c0_required_artifacts/migration.sql` | `aef743649e8a230a2ecfa21d7e01617f01003df1dad96f3ed51c9094522be937` |
| `prisma/migrations/00000000000046_awop_09_19_c5_automation_settings/migration.sql` | `43dc69f6f18d8304f493772870c3463c61b428a5fdce4810e65ff1d11fd0236f` |
| `prisma/migrations/00000000000047_awop_09_19_c4_human_gate_reassignment/migration.sql` | `8210b52e9c35f892ea392bb51e05482706ae2df216d849826aa0ba9ba52976e2` |
| `prisma/migrations/00000000000048_awop_09_19_c10_task_overview/migration.sql` | `5ea6dee4e164bbf9528ef54836e70115ab72615f4269c73ef2dbd5cbddf112a2` |
| `prisma/migrations/00000000000049_awop_09_19_c11_finalizer_command_queue/migration.sql` | `a638b2c0bc7087265e182b8a99f473be3855a330bc19f29d82ad6aa96856e021` |
| `prisma/migrations/00000000000050_awop_09_19_c23_project_initial_analysis_correlation/migration.sql` | `b717823bd618c822deb0cb513e899056d48daf1d616e8ddbe810fb5aa9c50cc1` |
| `prisma/migrations/00000000000051_awop_09_19_c23_runner_dispatch_fence/migration.sql` | `380327cb332c05ca3d9464f52bb109b14602013bd9a3191b5f0462969eea3f59` |
| `prisma/migrations/00000000000052_awop_09_19_c24_taskless_baseline_evidence/migration.sql` | `4a2c9ba7e4f43b0a8dbcba158121c910290f8961ca511e2a5502419452780697` |
| `prisma/migrations/00000000000053_awop_09_19_c33_d3_initial_analysis_repository_binding/migration.sql` | `e401591e17b385618e717f8acb8067bca0af6ef4789be58b77b5b04019a5a13f` |
| `prisma/migrations/00000000000054_awop_09_21_c1_fixed_roles/migration.sql` | `ea49967ff712687d759263f11293e622f07a8513f041b758e174a28fd36ce759` |
| `prisma/migrations/00000000000055_awop_09_21_c10_provider_execution_audit/migration.sql` | `ecf5e659ea8eccc4f29d9d154723cde0c25661e23fc4987f78c03903da9494d6` |
| `prisma/migrations/00000000000056_awop_09_21_c14_request_conversation_store/migration.sql` | `248015848dede846f42af25fd7e04a87201dc047733da270b0ef429bdaa718e1` |
| `prisma/migrations/00000000000057_awop_09_21_c13_d1_specification_intent_review/migration.sql` | `ec5017bc7c97c61f535bf2b595c226fde484872f86a2c4e1ca428f2d3682bc9b` |
| `prisma/migrations/00000000000058_awop_09_21_c12_d2_cli_availability/migration.sql` | `a40694d92d83def8970f75ae03efd6a00e84f2cd84e24f8f34d2984e667a826d` |
| `prisma/migrations/00000000000059_awop_02_10_c1_remove_task_planner/migration.sql` | `000db883ede26af3b35712fd110b95dae8878eaa3f42599ed5042b81ecb8597c` |
| `prisma/migrations/00000000000059_awop_09_24_c2_project_deletion/migration.sql` | `954d446aea68eae1ae942b8cdea8e713f9f34c722b2b673052303477159b928e` |
| `prisma/migrations/00000000000060_awop_09_22_c5_d1_task_decision_answer/migration.sql` | `60be1f0451d1525339776e92a708a61bdb7db8ab88eb352c56934070a129380a` |

## Deployment設定

| 設定 | 選定時に読めた値 | 判定 |
| --- | --- | --- |
| `deployment/staging/release.json` schemaVersion | `2` | Staging設定 |
| `environment` | `staging` | Production設定ではない |
| `publicBaseUrl` | Staging Origin（具体値は記録しない） | CandidateのProduction Originとして使わない |
| Web branch | `develop` | 可変Branch参照のため、Release pinではない |
| Control Plane branch | `develop` | 可変Branch参照のため、Release pinではない |
| `migrationCompatibility` | `expand-compatible` | 現行Staging設定。対象DBがこのCandidateまで適用済みかは未確認 |
| 実際の環境設定 | 値は記録しない | Productionの設定Version／Secret参照名／反映済みCommitは未採取。承認済み環境で非秘密の設定項目名・VersionとSource Commitを記録する必要がある |

Staging設定の存在だけでは、Production設定が確定したことやDBがMigration適用済みであることを証明しない。秘密値、Credential、接続値はこの記録へ保存しない。

## Runner配布Artifactとの照合

| 項目 | Source / 記録値 | Artifact照合 |
| --- | --- | --- |
| Runner Source package | `@awop/runner@0.1.7` at `76a2b60a1378b9c225dc18ad8c7cf145401ac126` | Source Commitの値 |
| 最新の配布受入記録 | `0.1.7` DMG（[AWOP-05-10-R7親受入記録](../../implementation-tasks/05-local-runner/tickets/AWOP-05-10-R7-app-first-launch-onboarding.md)） | 記録上のSHA-256: `75eb452a683a7c9be5dc7ca71e19cba7d4cac17e9cb3ab71ebbe26c5bcf7c0b6` |
| 配布Artifact実体 | 正式引渡し先は受入記録に記載されているが、今回の読取範囲に実体なし | 本体checksum・署名・notarizationを今回再照合していない |
| 配布Metadata | Control PlaneはVersion／checksum／OS／architecture／runtime／署名／notarizationのMetadataを読む | 実環境へ反映されたMetadataの値とArtifact由来は未確認 |

R7の受入記録は、0.1.7 DMGが署名・公証されたこととそのSHA-256を記録している。ただし同記録は、後から統合したmainのCLI変更を含むDMGの再生成をEvidenceに含めていない。このため現在のCandidate SourceとのArtifact由来は別途未確認であり、今回Artifact実体のchecksumを確認したとは扱わない。既存の署名済み配布物は削除・再署名・再公証・再送信しない。

## 正式受入記録の扱い

Coordinatorから今回の入力として示されたAWOP-09-21／09-22とその受入追補、AWOP-05-10-R6、AWOP-10-33の完了記録は既存の受入記録として扱い、再調査・再Dispatchしていない。これらの記録は現在のCandidate上で再実行したTest結果ではない。

AWOP-10-09の実Backup取得・復元演習は未完了として残る。AWOP-10-09の技術Runbookと局所検証を、実環境の復元成功やReadiness Gate通過へ読み替えない。受入シナリオ、同一環境でのDemo三回連続成功、Production設定とRunner配布入口、Backup復元／Rollback、Security／RecoveryのEvidenceはこのattemptでは実施していない。

## Freeze後の変更条件

Feature Freeze後に許可する作業は、不具合修正、Security確認、復旧・Rollback試験、Demo確認と展示準備に限る。Data Model変更、新しい外部連携、追加Adapterは停止する。重大障害の修正に不可欠な場合でも、例外を自動承認せず、承認者・理由・影響する受入条件／Data／Migration／外部連携、検証・Rollback計画を記録し、明示判断を受ける。Scope変更を黙って反映したり、Security条件を緩めたりしない。修正後は関連回帰TestとEnd-to-End Demoを再実行し、Rollback可能性を確認する。

## 未完了追加機能のCandidate除外

19.3の未完了・未受入機能を公開Scopeから外す。判定対象は、指定された4つのSource Commit（Control Plane `a3de1ca8d973bf37ca54a3c6a5c32651644e0b9d`、Web `ba687ac34183f3ae50e49812d87b310f250660bc`、Runner `76a2b60a1378b9c225dc18ad8c7cf145401ac126`、Protocol `8b77771b9c94705b1474b14031d312f0714b24e6`）の読み取りである。現行checkoutのHEADは各指定Commitと一致した。コード上に内部関数・契約があるだけでは、公開経路があることや実環境で有効なことの証明としない。逆に、文字列検索で見つからないことだけから未実装とも断定しない。

| 19.3の追加機能 | 固定Sourceの読み取り根拠と境界 | Candidateから外す条件／受入済み機能の維持 |
| --- | --- | --- |
| 自動割り当て | 4 Source内で自動割り当て用の公開入口・Runtime選択・設定を今回特定していない。 | 承認済み環境でQueue／Task作成からAssignee決定までを追い、自動選択経路がないか、存在する場合は実際にOFFであることを確認する。Task Assigneeの手動指定と通常Queue／Claimは維持する。 |
| 複数Implementation Worker | Control PlaneにはImplementation WorkerのTask契約と処理がある。これは基準機能のWorker実行を示すが、複数Workerの並列割当・実行が公開されている根拠ではない。 | Task設定・APIから同じTaskに複数Implementation Workerを割り当てられないこと、または追加の並列実行設定がOFFであることを確認する。単一Implementation Workerの通常実行は維持する。 |
| GitHub CI結果の取得とDashboard表示 | GitHub連携／Repository操作の存在だけではCI結果取込を意味しない。4 Sourceの公開経路・Project設定にCI結果取込を今回特定していない。 | GitHub App権限・Webhook／Polling設定・Dashboard表示経路を承認済み環境で確認する。CI結果連携が未実装ならその経路がないこと、実装済みなら取得と表示が無効であることを確認する。通常のGitHub Repository連携は維持する。 |
| Artifactの高度な保持設定 | Control Planeの`ArtifactVolume`契約は単一Volume境界で、複数Provider用APIではない。Artifactの保持処理自体は基準機能に含まれる。 | Project別・Artifact種別ごとの追加保持設定とその管理経路を確認し、未受入の追加設定は利用不能またはOFFとする。[AWOP-09-08](../../implementation-tasks/09-interface-and-artifacts/tickets/AWOP-09-08-artifact-storage.md)とB-04で受入済みの固定保持、削除猶予、予定解除、失敗再試行、Metadata／Audit保持は維持する。 |
| macOS Installerと自動Update | Runner Sourceにはinstall／updateの明示的な呼出境界がある。これは手動配布・手動更新と整合し、自動更新の起動経路があることを示さない。 | 配布ページ・起動時処理・設定からの自動取得／自動適用を確認し、未受入Installer追加分と自動Updateを無効にする。受入済みApp導入／DMG配布、手動更新・uninstall手順は維持する。 |
| Windows／Linux Runner | 固定Runner Source内の配布手順は対応環境をApple Silicon／macOS 26.xとし、Windows／Linuxを対応環境として案内しない。OS名の内部参照は対応Platformの証明にしない。 | 公開手順・Download Metadata・Runtime選択がWindows／Linux対応を示さないことを確認する。macOS基準Runnerと受入済みApp導入／DMG配布は維持する。 |
| 初期Backup先以外のObject Storage | Control PlaneのBackup destination定義は承認済み初期先`AMAZON_S3`。Artifact Volume契約は単一Volumeであり、一般のmulti-provider APIではない。 | 設定・Environment・配布物から追加Providerを選べないこと、または追加先設定が未登録／無効であることを確認する。承認済み初期Backup先とArtifact Volumeの基準機能は維持する。 |
| Project Adminによる割当済みHuman Gateの強制担当者変更 | 固定仕様は、Project Adminによる割当済みGateの強制変更を初期Releaseに含めない。DONEの[AWOP-09-19-C4](../../implementation-tasks/09-interface-and-artifacts/tickets/AWOP-09-19-C4-gate-decision-contract.md)は現承認者による変更・未割当化と、Adminによる未割当Gate再割当を受入済み。 | API／UIでAdminが割当済みGateの担当者を直接変更できないことを確認する。現承認者の担当変更・未割当化とAdminによる未割当Gate再割当は維持する。 |

この表はSource読取からの除外条件であり、追加機能が実際に無効であることのEvidenceではない。Sourceのdefault、未検出の検索語、既存のBuild／Test結果を実環境のOFF確認へ読み替えない。各行の確認に必要なProduction／承認済み環境の設定名と非秘密Version、公開API／UI、配布MetadataをCandidateへ関連付け、値または経路が確認できない機能は「無効化確認済み」とせず残Gateにする。基準機能を壊さず追加分だけを切り離せることも確認する。今回のattemptでは実環境・設定・機能操作の確認は行っていない。

## 次に必要な確認

1. 全4 RepositoryのCommitとBuild入力の記録を維持する。Protocol両Commitのtreeと3 Consumerの現在の生成物内容は同一と確認済みであり、pin変更は前提にしない。過去の生成日時・環境は別の未確認として扱う。既存のWeb `next-env.d.ts`差分は所有者がCandidateへ含めると明示しない限り除外する。
2. 4 Runtimeの局所Build結果を保持し、Control Planeの既存compiled入口と未実行の標準wrapperを区別する。Manifestの形式と終了後実体の記録は局所確認済み。成功済みBuildは再実行しない。Nextの変動出力について根拠のある差異を記録し、完全一致とBuild成功を区別する。正式配布Artifactと実環境の照合は別途必要である。
3. 69 Migrationの局所Fresh適用・checksum一致は確認済み。対象環境のMigration履歴／checksum／Pending・Failed有無と運用互換性を承認された運用確認で記録し、Rollback／Recovery判断手順を固定する。実環境DataのResetは行わない。
4. Productionの非秘密設定Version、反映対象Commit、承認済み設定項目名と値のVersionを取得し、Staging設定と混同せずCandidateへ関連付ける。
5. 永続Runner配布Artifactの実体が利用可能な引渡し場所で見つかったら、R7の`0.1.7` DMGについてSHA-256、Version、Source由来、Developer ID署名、notarization、対象OS／CPUを本体と受入記録で照合する。受入記録上はSHA-256が記載済みだが、実体と現在のCandidate Sourceとの由来は未確認である。
6. 表の各機能について、Production／承認済み環境の設定Version、利用可能な公開API／UI、配布Metadataを同じCandidateに紐づけ、追加経路がなければその確認範囲を、経路があればOFFの実測値をEvidenceに残す。手動Assignee／single Worker、Repository連携、受入済みArtifact lifecycle、macOS App／DMGと手動更新、基準Backup先、現承認者変更・未割当Gate再割当が使えることを保ちつつ、並列複数Worker、CI結果表示、高度な追加保持設定、自動Update／未受入Installer、Windows／Linux、追加Storage Provider、割当済みGateのAdmin強制変更を公開経路から外す。加えて要求12章の受入シナリオ、同一環境でのDemo三回連続、Security／復元／Rollback、Runner初回登録、公開設定と運用手順の残GateをEvidence付きで確認する。AWOP-10-09実復元演習の延期判断は別途維持・判定する。
7. Scope変更が必要になった場合だけ、承認者・理由・影響・判断日・検証結果を本記録へ追記する。固定後のSource／Build変更はAWOP-11-06に従って新しいCandidate IDを割り当て、変更後のBuild／Regression／Demo／Rollback Evidenceを新Candidateへ紐づける。変更前のCandidateとEvidenceは履歴として関連付け、過去の成功を新Candidateの結果へ転記しない。
