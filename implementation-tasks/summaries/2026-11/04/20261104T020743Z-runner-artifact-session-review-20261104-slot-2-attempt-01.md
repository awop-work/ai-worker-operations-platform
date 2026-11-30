# runner-artifact-session-review-20261104 実行Summary

- Task: runner-artifact-session-review-20261104
- Worker: slot-2
- Attempt: 5449473e-560f-475d-93fe-d8dac0215035
- Outcome: completed
- Execution Repository: runner
- Updated At: 2026-11-04T02:07:43.794Z

## 実行結果

読み取り専用レビューで、完了済みArtifactのCandidate再送に関する認証・照合上の欠陥を確認しました。Session無効化と通常の一時失敗の分岐はコード上で確認しましたが、実ソケットや外部サービスでの動作は検証していません。

## 変更Path

- なし

## 検証

- 指定範囲のソース、要件、正式Ticket、対象Unit Testの静的確認: 実施。テスト実行、ネットワーク接続、実ソケット、DB、ブラウザによる検証は契約に従い未実施。

## Findings

- 報告（未検証）: [P1] src/artifacts/artifact-secret-send-retry.ts:642 の rescanAndSend は、Candidateの実在確認や redaction.rescan より前に、呼出側が渡した artifactId、body、metadata だけで完了結果を返します。src/artifacts/artifact-secret-send-retry-support.ts:170 の candidate モードは candidateId、scanStatus、未知のフィールドを検証しません。一方、実際の再検査は src/artifacts/artifact-secret-redaction.ts:647 で保存済み candidateId を参照します。したがって、完了済みArtifactと同じ本文を付けた存在しないCandidate、または実際の保存済みCandidateとは異なる本文を付けたCandidateでも成功を返せます。Candidateの正本を解決してから、その実際の本文とメタデータを完了内容に照合する必要があります。存在しないIDと、保存済みCandidateの本文を偽装した再送の回帰テストが必要です。
- 報告（未検証）: [P1] src/artifacts/artifact-secret-send-retry.ts:579-594 の sendCandidate は、形だけPASSEDの sendableArtifact を parseCandidate で受けた後、Scannerの発行証明を検証する前に完了キャッシュを返します。src/artifacts/artifact-secret-send-retry-support.ts:396-421 は形状を検査するだけで、証明検証は通常の送信経路に委ねています。完了済みArtifactと同じバイト列・メタデータを持つ偽造Candidateは、その検証を通らず成功結果を得られます。完了キャッシュ経路でもCandidateの正当性を確認し、発行証明のない同一内容のCandidateを拒否するテストが必要です。
- 報告（未検証）: [P2] src/artifacts/artifact-secret-send-retry-support.ts:133-194 は Scanner の metadata 正規化と入力検証を別実装で複製し、candidate／通常入力の差を含む入れ子の三項演算子で照合値を決めています。対応する正本は src/artifacts/artifact-secret-scanner.ts:312-444 にあり、許容形式の変更時に両方の同期が必要です。両経路が共有できる正規化境界を検討し、文字列・構造化metadata、欠落／undefined、配列、異常なプロパティについてScannerとキャッシュの受理結果を比較するテストが必要です。
- 報告（未検証）: 確認した事実: src/transport/transport-session.ts:750-773 は無効化を伴う送信失敗時にSessionを退役させ、再送コールバックも停止します。src/artifacts/artifact-secret-send-retry.ts:401-403、886-901 は outcome mode で無効化失敗を停止し、非無効化失敗は試行上限まで再試行します。対象Unit Testは両Scanner経路の分岐を記述しています。
- 報告（未検証）: 確認した事実: 同一Artifactの処理は src/artifacts/artifact-secret-send-retry.ts:248-267 の所有権で直列化され、不確定な送信後は同じIDの再送を拒否します。対象範囲で、この変更により不要になった旧経路を確定できませんでした。ファイルの分割だけを理由とする追加指摘はありません。

## Follow-up

- Candidate正本・Scanner発行証明を完了キャッシュより前に確認し、偽造Candidateと保存済み内容の不一致を対象テストで検証してください。
- 修正後、実ソケットを含む接続断・Session退役と外部受信側の冪等性は、許可された環境で別途検証してください。
