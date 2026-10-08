# Task Workflow Phase 1引渡し

既存ローカル差分と今回の接続修正を統合し、各Repository本体の`local/task-workflow-phase1-20261009`へ反映した。PRは`feature/task-workflow-phase1-20261009`から作成する。`.merge-inputs`は競合確認用の退避データで、製品コードやPRへ含めない。

## 正常経路

専用loopback `awop_test`の所有Schemaで、Request作成→Contract承認→Task Plan生成／Admission→本人受領→実childのImplementation・Validation・Evaluation・Supervision→Verifier／Evaluator→真正なlocal Git COMMIT／PUSH→基準Branchへの統合実測→Integration Evidence受理→公開確認API HTTP 200→DONEを確認した。TaskのDONEや工程SUCCEEDEDを直接seedしていない。

統合コードの正常DBは1 pass／0 fail／0 skip／0 cancelled。Migrationと所有Schema cleanupはPASS。初回manifest SHA-256は`95f0d045d06496ac1a8ee4531311083c197de604079ae4b61ec5909fb736be79`。未宣言Taskへの依存を拒否する既存Guardを戻した最終版も、この下へ結果を追記する。

## 検証と依存

- Protocol: 189 pass、型／build成功。
- Runner: 工程・Checkpoint・CLI・パス境界の関連109 pass。承認Plan／Transport／Scopeの98件も成功し、統合時に検出したCLIとパス判定の3失敗は修正後の109件で成功した。Source／Test型成功。
- Control Plane: 工程・Admission・本人受領・JSONB・統合・DONE Gateの関連170 pass、Runtime owner10 pass、Source／Test型成功。
- Web: 103 pass、型／lint成功。既存Project shell・表示／権限差分を保持した。
- Control Plane・Runner・Webは、packageとLockの両方でProtocolの`4d3c33f1676cbf0bb2d41d49f6e22bc3c9585c7f`へ依存を統一した。

## 次フェーズと範囲

利用者の確定指示によりMap同期とFinalizer監査保存の拡充を次フェーズへ送る。今回のImplementation DONEは、Verifier・Evaluator、検証した変更とCommit／Remote変更の一致、必要なFinalizer操作、基準Branchへの統合Evidence、未解決Human Gateなしを必須とする。Map未同期だけではDONEを止めず、`baselineMapUpdated=false`と既存Map Versionを保持する。存在しない監査Event IDを返さない。DB保存エラーを503に変換する分類修正は今回の対象外。

C2復旧ControllerとC5再承認Plan引渡しの未完了Sourceは元のRuntime作業ツリーに保持し、今回のPRへ混入させない。process検証にはsynthetic Node ProviderとTest専用OS／Policy能力を使った。実AI、製品OS隔離、外部GitHubへの製品Finalizer操作の実証とは扱わない。初期Mapは開始前Fixtureであり、通常初期解析で全Mapが生成される証明と区別する。

今回のRelease Scopeの受入と、旧全機能ACを持つ親TicketやActive Worker attemptの状態は区別する。元のReportを成功へ書き換えず、未確認GateをDONEにしない。Main／developへのMergeとDeployは行わない。

## 最終Snapshot

既存Guard保持後も正常DB1 pass／0 fail／0 skip／0 cancelled、公開確認HTTP200／DONE、Migrationと所有schema cleanupはPASS。manifest SHA-256は`234b5a4c50e426fecc0fa1c5eed13f1f6167584c33d8527bf51b322f177c769d`。依存拒否Guardの既存19件とcleanup待機を含むowner10件も成功。Runner実process／再送／Checkpoint／Git結合18件成功。

PR: [Protocol](https://github.com/awop-work/awop-protocol/pull/18)、[Runner](https://github.com/awop-work/awop-runner/pull/54)。

## Stash照合

対象はControl Plane1件（55path）、Web1件（79path）、仕様2件（269path／18path）。ProtocolとRunnerはstashなし。保存内容と現在の実体・現在Branchの履歴を照合した。完全一致、後続Commitでの修正、現在のAPIへ移行済みの変更、古い進捗Snapshotを区別した。旧認可実装や旧手動初期解析へ巻き戻さず、生成next-envは現設定に従う。仕様は現在の正式状態・確定指示を保持する。新しい未反映の実装は確認していない。

CIで実際に検出した不整合も修正する。Control PlaneのRepository Fixtureに新規booleanを保持し、全Repository compile／既存10件成功。Runnerは共有CI負荷でTest外側の期限に達した3件だけ期限を調整し3件成功。製品の実行期限や停止Gateは変更しない。Webは自動初期解析の進捗専用画面と手動再分析の既存Testを整合し、停止済み解析を再pollしない。

取り込みと検証を確認したstashは利用者の指示に従って削除する。削除結果と最終PR／Commitを追記する。

## PR引渡し

[Protocol #18](https://github.com/awop-work/awop-protocol/pull/18)、[Runner #54](https://github.com/awop-work/awop-runner/pull/54)、[Control Plane #146](https://github.com/awop-work/awop-control-plane/pull/146)、[Web #44](https://github.com/awop-work/awop-web/pull/44)。Webの進捗／再分析の既存結合50件はfail／skip 0、型とlint成功。生成物・秘密値・競合確認用データをPRへ含めない。

## ローカル反映とstash削除の確認

5 Repository本体はPRと同じ`feature/task-workflow-phase1-20261009`へ切替済み。各Runtime Repositoryの未Commit差分は0、仕様の未追跡`delivery/`は退避／検証用でPR対象外。元のローカル変更を保存した`local/task-workflow-phase1-20261009`は保持した。生成Protocolの実体とControl PlaneのPrisma Clientも本体へ揃えた。開発サーバーを再起動・停止していない。

取り込み／後続修正を照合したControl Plane1件、Web1件、仕様2件のstashを削除し、5 Repositoryすべてstash 0を確認した。[仕様PR #251](https://github.com/awop-work/ai-worker-operations-platform/pull/251)へ本記録を引き渡す。

## 全体CIで検出した最終整合修正

Control Planeの保存済みメッセージ再送は、停止中RunnerのPAUSED／OFFLINE理由を保持する。既存R55の10件とSchema／Migration整合の2件が成功した。Client生成とDB resetの任意2件はこの非DBCommandではskipし、別の専用所有Schemaで新Migrationの適用、実Index名とPrismaの一致、cleanupを全て確認した。既存Migrationのchecksumを変えず、新規のIndex補正Migrationを追加した。

Runnerの内容照合Testは実Runner Repository全体のcloneをやめ、内容・削除・実行mode・改ざん・変更検知の確認に必要な最小Git Fixtureへ変更した。同じ公開APIと拒否assertionを保持し、型検査と対象1件が成功した。

上記修正は各Repository本体とPRへ反映する。Protocol／WebのCIは成功、Control Plane／Runnerの最新Headは全体CI確認を続ける。

## 最終CIとcleanup

Protocol #18、Web #44のCI成功を確認した。Control Plane #146の最新Head `7da79c9124ad5d5dbd9cb1893a60909acd684fa6`で通常checkとCritical database gatesが成功した。Request intake専用Gateと任意DB matrixのskipは成功に数えない。Runner #54の最新Head `c03d178a7186df0eecfe8876435383337500c532`で型・Unit／Integration・Build・unsigned distribution検証を含むCIが成功した。

利用者の指示に従い、最終確認後に`delivery/task-workflow-phase1/.merge-inputs`を削除し、不在を確認した。各Repository本体・PR・既存差分の保存ブランチ・次フェーズのRuntime原本は保持した。
