# Backup Generationの限定確認

- GenerationとCaptureの既存unit・load testを実行し、16件成功、失敗・skipなし。
- Capture、Generationの契約・入力・永続化・転送・本体と直接テストを含む限定 `noEmit` 型検査が成功した。対象8ファイルのSHA-256は検査前後で一致した。
- `BackupGenerationError`、`BackupCaptureError` と旧predicateについて、Control Planeのsourceとtest全体に残存参照はなかった。
- 実DBと実際のバックアップ・復元、外部送信は実施していない。
