# AWOP-08-07-C1 実行Summary

- Worker: `coordinator`
- Attempt: 手動記録
- Outcome: `partial`
- Execution Repository: `control-plane`
- Updated At: 2026-11-26T08:48:21Z

## 実行結果

旧形式の変更案、現行 Map、対象 Task の Verified Impact、統合証跡、Gate を Project のロック下で照合する。適用できる場合は同じ取引で Map 版を進め、変更された Node・Edge と証跡、対象 Impact の状態、監査を保存する。既存の `baselineMapUpdated` 条件を更新する処理を含む。

## 変更Path

- `crates/awop-control-plane/src/map_incremental_application.rs`
- `crates/awop-control-plane/src/map_incremental_application_proof.rs`
- `crates/awop-control-plane/src/map_incremental_application_write.rs`
- `crates/awop-control-plane/src/map_incremental_graph.rs`
- `crates/awop-control-plane/src/{map_incremental_consistency,baseline_map_publish,lib}.rs`

## 検証

- 旧 TypeScript の Map 変更承認から作った隔離 PostgreSQL で、未承認と解析内容の不一致を拒否した。
- 監査の書き込みを故意に失敗させると、Root 版、旧 Map、変更案、Impact が元の状態に戻った。
- 同じ変更の同時適用2件のうち1件だけが成功。旧版の失効、現行版、適用済み状態、証跡の継承、監査各1件を確認した。再送は版競合。
- Rust の書式、workspace Clippy、対象の隔離 DB 試験が成功。

## Findings

- 旧 `src/control-server/persistence/map-change-set-apply-repository.ts` と `src/control-server/persistence/map-snapshot-confirmed-evidence.ts` の証跡系譜と適用順を照合した。
- 複数リポジトリの引き継ぎと既存 Workflow への接続は、個別に確認が残る。

## Follow-up

- 実行入口と DONE 側の連携を旧運用と照合し、複数リポジトリの適用を検証する。
