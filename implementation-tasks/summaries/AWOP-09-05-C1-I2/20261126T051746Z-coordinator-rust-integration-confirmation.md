# AWOP-09-05-C1-I2 Rust 統合確認の実行Summary

- Worker: coordinator
- Attempt: 手動統合照会と DONE 条件の移植
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-11-26T05:17:46Z

## 実行結果

担当者は確認待ちの Task に Commit または Pull Request を指定して Runner に統合を照会できる。現行の実行・Session・世代・Snapshot・Repository を照合してから指示を保存する。同じ照会の結果が未解決なら既存の指示を返す。必須 Artifact が不足する場合は統合確認を確定しない。

## 変更Path

- `crates/awop-control-plane/src/browser_integration_{confirmation,confirm,request}.rs`
- `crates/awop-control-plane/src/{browser_dashboard,http,runner_lease_command,runner_session}.rs`
- `README.md`

## 検証

- 隔離 PostgreSQL で照会の保存、同じ依頼の再送、旧版番号と別 Repository の拒否、固定 Response 契約を確認した。
- 必須 Artifact 不足時は Task と版番号が変わらず、そろった後に Map 同期前でも DONE に進んだ。
- Rust の単体テストと DB を使わない HTTP 検証が成功した。

## Findings

- 手動照会の受付は WAITING として保存する。統合の確定には Runner の結果と検証 Snapshot の照合が必要。

## Follow-up

- 実 Runner の Remote 照会と結果返却、Finalizer の直接起動は現行の各契約に沿って別途検証する。
