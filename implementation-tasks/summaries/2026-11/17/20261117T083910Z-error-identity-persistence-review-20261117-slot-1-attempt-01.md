# error-identity-persistence-review-20261117 実行Summary

- Task: error-identity-persistence-review-20261117
- Worker: slot-1
- Attempt: 6111a162-9adf-4017-8e38-334cc5a9fde3
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-11-17T08:39:10.925Z

## 実行結果

確認した範囲では、メッセージ、分類、処理順序、ロールバックおよびアクセス制御を維持して削除できるエラーラッパーやレジストリは特定できなかった。ただし、永続化ディレクトリ内の全エラー発行元について呼び出し経路とテストを追い切れていないため、全体について安全な簡素化がないとは結論できない。

## 変更Path

- なし

## 検証

- rg -n 'WeakSet' src: 永続化ディレクトリ内のエラー発行レジストリを列挙した。Project Contextの能力トークンと循環検出用WeakSetはレビュー対象から除外した。
- 関連する分類関数の参照検索とソース・テストの読み取り: 代表的な分類・再送出・変換経路と既存テストを確認した。契約に従いテストやサービスは実行していない。

## Findings

- 報告（未検証）: 観察: src/control-server/persistence/artifact-repository-errors.ts:209 は発行済みエラーだけを再送出し、それ以外をストレージ障害に変換する。tests/unit/awop-09-08-artifact-storage-contract.test.ts:59 は、偽装値やProxyを拒否し、未発行値のプロパティを読まないことを確認している。単純なErrorやcodeによる判定への置換は、分類と読み取り動作を維持しない。
- 報告（未検証）: 観察: src/control-server/persistence/command-outbox/command-result-repository-support.ts:107 はResult、Replay、Outboxの発行元を区別して再送出または変換する。tests/unit/awop-09-02-C1-result-replay-stale-guard.test.ts:1185 は各エラーがネイティブErrorであることと、同一のメタデータを持つ未発行値を拒否することを確認している。
- 報告（未検証）: 観察: src/control-server/persistence/cancel-revert-binding-repository.ts:945 は自ら発行したエラーをそのまま再送出し、別のEvidenceエラーは分類し直す。レジストリを外して全エラーを同じ経路に流すと、この区別を維持できるとは判断できない。
- 報告（未検証）: 観察: requirements/02-project-access.md:42 はRepository登録の競合時に安定した拒否と他Project情報の非開示を要求し、requirements/03-request-contract.md:177 は関連データの同一Transactionでの保存を要求する。エラー分類の変更はこれらの境界と失敗時の原子性を考慮する必要がある。
- 報告（未検証）: 提案: 確認済みの上記経路については、発行元の識別を単なるメッセージやcodeの比較に置き換えない。具体的に同値性を示せる削除案は今回提示できない。

## Follow-up

- 未完了: Request、Membership、Contract Draft、Task Contract Version／Approval、Task Group Dashboard、Remote Cancel Handoff、Task Plan、Human Gate、Repository Ownershipの各発行元について、全呼び出し元のcatch範囲、失敗順序、関連テストを個別に追跡する。Command Outbox／Result／Replay、Artifact、Cancel Revertについても代表経路以外の全経路は未確認。
