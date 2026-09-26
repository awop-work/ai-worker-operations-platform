# AWOP-05-11-C3: Control Plane Artifact本番起動配線

- 状態：DONE
- 優先度：P0
- 見積もり：3人日
- 親チケット：AWOP-05-11
- Execution Repository：`awop-control-plane`
- 対応要件：[05 Local Runner](../../../requirements/05-local-runner.md) 節8.3、8.4、[09 Interface and Artifacts](../../../requirements/09-interface-and-artifacts.md) 節15.1、16.3
- 対応AC：AC-07、AC-08、AC-10
- 依存：AWOP-05-11-C1、AWOP-09-08-C0
- Environment Profile：`none`。専用`awop_test`検証はCoordinatorの安全なローカルDBで補完する

## 目的

一般TaskのArtifact messageを、専用Testでの注入だけでなく、通常のControl Plane起動経路から既存の暗号化Artifact ingressへ保存できるようにする。

## Write Scope

- `src/auth/server-production-runtime.ts`（Artifact保存先と鍵の設定読込だけ）
- `src/auth/server-runtime-owner.ts`（起動構成への引渡しだけ）
- `src/control-server/persistence/artifact-production-volume.ts`（必要な場合の単一永続Volume実装、新規）
- `tests/unit/awop-05-11-c3-artifact-production-wiring.test.ts`（新規）
- `tests/integration/awop-05-11-c3-artifact-production-wiring.test.ts`（必要な実DB／Route検証、新規）
- `tsconfig.control-plane-tests.json`（専用Integrationを追加する場合の登録だけ）
- `.github/actions/run-product-database-gates/action.yml`（同上）

C1のRunner message ingress、既存Artifact Domain／Schema／Migration、暗号化方式、Retention規則、Runner／Protocolの公開契約は変更しない。追加Pathが必要なら実装を広げず、必要最小Pathと理由をReportする。

## 対象

- [x] 通常のProduction runtime ownerから、C1の`artifactStorage`境界へ単一Artifact Volumeと別々のVersion付き暗号鍵を渡す
- [x] 保存先と鍵はRepository、DB、Artifact、Backupへ秘密値を置かない既存の運用境界から取得し、未構成・不正設定ではArtifact受入れをfail closedにする
- [x] 同一Task／Operation／payloadの再送が既存Ingressの冪等性を保ち、再起動後も保存本体へ到達できるようにする

## 対象外

- 新しいStorage Provider抽象化、外部Object Storage／Backup接続、鍵生成・配布・Upload
- ArtifactのDomain／Quota／Retention／暗号化契約変更、手動共有UI
- 本番Credentialの作成、本番環境への適用

## 受け入れ条件

- [x] 通常起動したControl Planeの認証済みRunner RouteでArtifact messageを受け、既存Metadataと暗号化本体を保存できる
- [x] Process再起動後も同じVolumeで読み出せ、同じOperation／payloadの再送が副作用を増やさない
- [x] 保存先または鍵の欠落・不正・分離違反を安全に拒否し、鍵・本体・Local absolute PathをError、Log、DB、Evidenceへ漏らさない
- [x] C1のResult／Event／HeartbeatとRemote Cancelの既存動作を維持する

## 検証

- [x] Production起動構成のUnit／否定系Test
- [x] 専用`awop_test`とProduction Route Handlerを使うArtifact保存・再起動・再送Integration。実ネットワークのloopback HTTPSは親AWOP-05-11の3 Repository統合Gateで確認する
- [x] 対象Typecheck／Lint／Build、`git diff --check`

## 起票根拠（2026-09-23）

C1の専用IntegrationはTest Volumeと鍵を直接注入している。一方、通常起動の`server-runtime-owner.ts`は`createRemoteCancelProductionComposition`へ`artifactStorage`を渡さず、C1の`createEncryptedArtifactIngress`は未構成となりArtifact messageを拒否する。既存AWOP-09-08-C0はProduction Composition Rootを対象外としている。親AWOP-05-11のArtifact受入条件を満たすため、この未分割範囲をC1と非重複の後続Ticketへ分離する。

## Coordinator READY Gate（2026-09-23）

依存AWOP-05-11-C1とAWOP-09-08-C0はDONE。C1受入後に同一Control Plane Worktreeで順次実装する。Production SourceのWrite Scopeは非重複だが、専用Integrationを登録する場合の`tsconfig.control-plane-tests.json`とDatabase Gate actionはC1変更済みなので、その登録を保持してC3分だけ追加する。既存Artifact ingressへの通常起動配線だけを変更し、専用`awop_test`の必須GateはCoordinatorが安全なローカルDBで実行する。

## Coordinator Review（2026-09-23）

- attempt-01の`completed` Reportと実差分を確認して`_collect`した。Ticket Write Scopeで設定ファイル2件を一行に併記したため初回回収が形式検査で停止し、パスごとに分離して回収した。製品差分は変更していない。
- Coordinatorが専用Docker `awop_test`のみをリセットして、登録済みC3 compiled Integrationを実行した。通常Production owner→認証済みArtifact Route→暗号化Volume→Process再起動→再送とMetadata／Auditの一意性は1/1成功、失敗0、skip0。Worker報告のUnit 3/3、通常回帰1197成功・0失敗・96 skip、対象Typecheck／Build／Lint／Architecture／差分検査も確認した。
- 分離違反ACは未達。`server-production-runtime.ts`のCredential directoryとArtifact Volumeの比較は`resolve()`した字面だけで、既存のシンボリックリンクが同じ実ディレクトリまたは親子を指す場合を検出しない。`artifact-production-volume.ts`の`mkdir`／`writeFile`はリンク先へ進む。実在の秘密値を使わず、このaliasを拒否する否定Testと最小修正を同じC3へ返す。実DB Gateの成功だけで受け入れない。
- attempt-02の`completed` Reportと実差分を確認して`_collect`した。`realPathWithMissingTail`で既存祖先の実体と未作成末尾を解決し、Credential directoryとの同一・親子関係を判定する。Volumeへは解決済みの保存先を渡す。Unitの合成symlink否定Testは同一・子・親aliasを拒否し、4/4成功した。
- CoordinatorがProduction設定変更後の専用`awop_test`をリセットしてC3 compiled Integrationを再実行し、1/1成功・失敗0・skip0を確認した。実ネットワークのHTTPS経路は本子Ticketの直接Route Handler検証とは分け、親の3 Repository統合Gateで保留する。
