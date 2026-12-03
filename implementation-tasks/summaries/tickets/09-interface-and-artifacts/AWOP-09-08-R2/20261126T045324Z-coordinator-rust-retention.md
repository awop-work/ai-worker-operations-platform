# AWOP-09-08-R2 Rust 移植の実行Summary

- Worker: coordinator
- Attempt: ローカルの保持処理移植
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-11-26T04:53:24Z

## 実行結果

参照状態を確認した呼び出し側が使う Artifact 保持処理を Rust に移した。保持起点と60日目の予定、参照復活時の解除、90日以降の削除試行、失敗から翌日の再試行を既存 Metadata に記録する。削除後も Metadata と監査を保存する。

## 変更Path

- `crates/awop-control-plane/src/artifact_retention.rs`
- `crates/awop-control-plane/src/{artifacts,artifact_recovery,lib}.rs`
- `README.md`

## 検証

- 隔離 PostgreSQL と専用 Volume で保持・解除、復元世代の照合、古い試行と参照復活時の削除拒否、異なる本体の保持、再試行、削除後の監査を確認した。
- 初回試験で旧 DB の監査制約を検出した。作成者の情報がなければ監査の項目を省く修正後、合成 DB の対象テスト2件が成功した。
- Rust の整形、全 Target の Clippy、差分検査が成功した。

## Findings

- `requirements/09-interface-and-artifacts.md` §16.3 と `requirements/13-decisions.md` B-04 は、Task 終端と全参照消失の時刻を要求する。旧 TypeScript の Repository には参照確認結果を引数として渡す。
- `HumanGate` と `HumanGateDecision` は、Artifact 外部キーと解除時刻を持たない。調査した実行経路からは全参照元の状態と最後の解除時刻を特定できなかった。
- レビュー報告は partial として修正要求を記録した。Jev の指摘6・7・9の再評価は UNRESOLVED だった。Repository 移植の検証結果は上記の隔離試験で確認した。

## Follow-up

- Task、Human Gate、Decision、Release Evidence 等の有効参照を照合できるデータと更新境界を確定し、既存の保持処理を定期実行へ接続する。
