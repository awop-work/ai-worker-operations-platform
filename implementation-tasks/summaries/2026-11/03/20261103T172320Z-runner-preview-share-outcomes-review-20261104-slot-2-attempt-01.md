# runner-preview-share-outcomes-review-20261104 実行Summary

- Task: runner-preview-share-outcomes-review-20261104
- Worker: slot-2
- Attempt: 991e5859-eb04-4abe-bbc6-8bf0ad1f6ea8
- Outcome: partial
- Execution Repository: runner
- Updated At: 2026-11-03T17:23:20.866Z

## 実行結果

直接呼び出す combined scanner では失敗分類が復元されていますが、実際の composition 経路では transport／configuration 失敗が scan-required に分類されます。受入条件を満たす修正としては未完了です。ファイル変更やテスト実行はしていません。

## 変更Path

- なし

## 検証

- shasum -a 256 src/artifacts/artifact-preview-share.ts tests/unit/awop-09-09-secret-scanner-composition.test.ts: 両ファイルの SHA256 は契約の指定値と一致。
- テスト実行: 契約により未実行。前回 Summary の成功報告は確認したが、独立には再検証していない。

## Findings

- 報告（未検証）: [P2] 実際の composition 経路でも送信失敗を分類できるようにする — src/artifacts/artifact-preview-share.ts:963。実際の ArtifactSecretCompositionAdapter.scanAndSend は callback を sendArtifact に渡し、artifact-secret-send-retry.ts:264-282 が callback の例外を失敗結果へ変換する。composition は送信されなかった結果を FAILED receipt に変換するため（artifact-secret-composition.ts:259-272、339-384）、preview 側の identity 比較には到達せず scan-required になる。transport 失敗と送信時 configuration 失敗の双方に影響する。tests/unit/awop-09-09-secret-scanner-composition.test.ts:233-264 は例外をそのまま再送出するスタブを使うため、この実経路を検証していない。これは既存の composition の結果変換によって残る問題であり、今回の Error identity 撤去だけで新たに生じたと断定しない。
- 報告（未検証）: 確認事項: 別々の scan／transport 経路では、PASSED と body・metadata digest の一致を確認し、送信直前に保存済み preview から再計算する。combined の実 composition では scanner に渡した body と metadata を sendable と照合する。検出、検査失敗、不一致の直接テストは送信ゼロを確認している。
- 報告（未検証）: 確認事項: preview 側は確認前の送信を防ぎ、送信中・送信済みの重複を拒否し、失敗時に sending を戻す。combined の直接テストは transport 失敗、configuration 失敗、再試行、成功後の重複拒否を検証するが、実 composition を通る同等のテストはない。
- 報告（未検証）: 確認事項: per-call に生成した Error の参照一致だけを伝播するため、同じ message や旧 code を偽装した scanner 例外は scan-required に、transport 例外は固定の transport 失敗にサニタイズされる。factory、code、field および error identity の公開契約撤去は依頼された変更として扱い、それ自体を指摘していない。

## Follow-up

- 実際の ArtifactSecretCompositionAdapter を使用し、transport 失敗と送信時 configuration 失敗の分類、再試行、blocked send を直接検証する。
