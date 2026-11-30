# Runner R2 登録継続と受領意思の互換検証

- Worker: Coordinator
- Attempt: ローカル独立検証
- Outcome: completed
- Execution Repository: runner
- Updated At: 2026-11-23T22:35:30Z

## 実行結果

Runner の基準版 `84ab9b88` と固定 Protocol `a716dbb4` に対し、ローカル Git identity、受領意思、App Pairing、非同期 Credential 更新の受入根拠を確認した。

## 変更Path

- 独立検証による製品変更なし。

## 検証

- Git identity の旧 Node と Rust の比較は合成19件で一致。BOM と U+0085、remote の query・fragment、認証情報を含む入力、基準 Branch を確認。
- 受領意思の旧 fixture 9件と Rust 比較を確認。受領を未確認状態から開始し、手動 PAUSED と混在する Repository 許可を保持。保留中の接続を失った後に結果が届いても受領を許可しない。
- Pairing の旧 fixture 4件と Rust の合成 transport／Keychain を確認。同一 Runner の登録継続、世代・origin・期限の拒否、状態保存失敗時の復元を確認。
- 非同期 Credential 更新の旧 fixture 12件と固定 Rust library の比較を確認。保留中の Authority と terminal ACK、Keychain 書込失敗、世代不一致、旧結果で公開状態を書き換えない境界を確認。
- 固定依存による Rust 1.99.1 の offline locked build、書式、差分検査に合格。

## Findings

- 受領意思、Pairing、非同期 Credential 更新は各 Worker の現行報告と独立比較を合わせて受入。これらの部品を使用する Runner 起動と App コマンドの横断検証は R2 の配線で行う。
- 根拠は `requirements/05-local-runner.md`、Runner `84ab9b88`、現行報告 `20261123T220632Z-rust-r2-runner-availability-slot-1-attempt-04.md`、`20261123T221109Z-rust-r2-runner-pairing-slot-1-attempt-02.md`、`20261123T221127Z-rust-r2-runner-credential-async-slot-2-attempt-02.md`。

## Follow-up

- 既存登録と受領停止を保持し、Runner の起動・再接続と App 側の配線を合成環境で確認する。
