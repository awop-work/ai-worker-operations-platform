# AWOP-04-04-D1 Explore受理条件と旧CIの照合

- Task: AWOP-04-04-D1
- Worker: Coordinator
- Attempt: PR #182配布版を基準とする差分の再現と修正
- Outcome: partial
- Execution Repository: control-plane、spec
- Updated At: 2026-12-08T08:12:18Z

## 実行結果

配布版 `4bf524c` で、事実が空のExplore結果をSupervisorが受理する差を認証付きHTTPと専用PostgreSQLで再現した。旧TypeScript版は事実・仮説が空の場合と、停止提案で未確認事項が空の場合に受理を拒否する。`AWOP-04-04-D1` が定める調査不足時のDONE拒否に従い、保存済みExplore結果を照合した直後に同じ3条件を検査するよう修正した。

追加ExploreとHuman Gateの分岐では、親ExploreのDONE、次のTaskまたはGateの1件保存、同じ結果の再送、別の結果IDと変更した内容の拒否、検証Snapshotの不増を確認した。統合確認の実DB試験では、対象TaskのOPEN Gateが完了を止め、対象Gateが承認済みなら別Taskと別ProjectのOPEN Gateを保持したまま完了できた。既存の必須CIが選ぶ同じRust試験を拡張した。

## 変更Path

- control-plane: `crates/awop-control-plane/src/runner_workflow_explore_done.rs`、`crates/awop-control-plane/src/runner_task_receipt.rs`、`crates/awop-control-plane/tests/browser_auth_http.rs`
- spec: `docs/migrations/rust/feature-inventory.md`

## 検証

- 修正前の実DB試験で事実が空でも受理されることを再現した。修正後は調査不足3条件の拒否とDB状態不変を確認した。
- 同じ専用PostgreSQLで、`session_http_matches_cookie_csrf_and_persisted_transition` と `cli_receipt_delivers_explore_and_preserves_result_provenance` が各1件成功した。変更に直接対応する境界をまとめて実行した。
- `cargo +stable fmt --all -- --check`、`cargo +stable clippy --workspace --tests --locked --offline -- -D warnings`、対象差分の空白検査が成功した。対象3ファイルを登録作業ツリーに適用し、適用済みの同一差分を照合した。差分SHA-256は `095116f241cafaf3d92193cb1beebc5cacabe91552da6301316be45109015741`。

## Findings

- 専門調査は、旧11ケースのうち10ケースで対応するRust必須DB試験を特定した。残るExploreの分岐と別ProjectのGateの不足を報告した。報告自体はpartialとして受け取り、修正と実行結果はCoordinatorが確認した。[固定版の照合](../../../2026-12/08/20261208T075802Z-review-g2-after-182-legacy-workflow-ci-retirement-slot-1-attempt-02.md)
- Jevの再評価では両指摘とも `UNRESOLVED` で、次確認の助言も閾値未満だった。Coordinatorは旧通常入口の受理条件と専用DBの修正前・修正後の結果から、受理条件の修正と回帰検証が必要と判断した。

## Follow-up

- この差分のPR、必須CIでの実行と配布版への反映が残る。旧結果継続ステップと旧Human Gate専用CIの撤去は、新しい試験が必須CIで通りG1を受け入れた後に判断する。他の旧実DBゲートは個別の照合が必要。
