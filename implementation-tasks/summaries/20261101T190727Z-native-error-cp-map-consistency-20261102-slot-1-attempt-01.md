# native-error-cp-map-consistency-20261102 実行Summary

- Task: native-error-cp-map-consistency-20261102
- Worker: slot-1
- Attempt: 4becd9f0-f21d-43b4-ab30-2c94c646560b
- Outcome: partial
- Execution Repository: control-plane
- Updated At: 2026-11-01T19:07:27.862Z

## 実行結果

対象2系統のエラーを既存の安全なメッセージを使う Error に簡素化し、指定テストを更新した。lint と差分検査は通過したが、ユニットテストと型検査は完了していない。

## 変更Path

- src/control-server/analysis/map-node-rename-merge-split.ts
- src/control-server/analysis/incremental-consistency.ts
- tests/unit/awop-08-03-change-set-draft.test.ts
- tests/unit/awop-08-08-c1-node-rename-merge-split.test.ts
- tests/integration/awop-08-07-c1-baseline-apply.test.ts

## 検証

- npx eslint src/control-server/analysis/map-node-rename-merge-split.ts src/control-server/analysis/incremental-consistency.ts tests/unit/awop-08-03-change-set-draft.test.ts tests/unit/awop-08-08-c1-node-rename-merge-split.test.ts tests/integration/awop-08-07-c1-baseline-apply.test.ts: 通過。
- git diff --check: 通過。
- npm run typecheck:web:run: 失敗。ローカルの @awop/protocol の公開 entrypoint が解決できず、多数の型エラーが発生。
- npm run typecheck:control-plane-tests: 長時間終了せず中断。型検査は未完了。
- npm run build:control-plane-tests: TypeScript コンパイルが長時間終了せず中断。コンパイル済みテストは実行できなかった。
- node --import ./node_modules/jiti/lib/jiti-register.mjs --test tests/unit/awop-08-03-change-set-draft.test.ts tests/unit/awop-08-08-c1-node-rename-merge-split.test.ts tests/unit/awop-08-07-c1-incremental-consistency.test.ts: 失敗。ソース直接実行では既存の @/ import alias を解決できず、3ファイルともテスト本体に到達しなかった。

## Findings

- 報告（未検証）: 変更前の対象2ファイルの SHA-256 は契約の指定値と一致した。
- 報告（未検証）: src と tests の参照検索では、対象2エラーの factory、guard、code、field、name、identity を読む本番利用箇所は見つからなかった。両入口の別名を含め、本番 API・lifecycle・DB からの呼び出し参照も見つからなかった。
- 報告（未検証）: Incremental consistency の apply は入力検証後に repository の読み取りと baseline 処理を行い、それらの例外を retryable WAITING に変換する。Task Impact repository の汎用コード正規化は P2002/P2034 を照合し、対象エラーのコードとは一致しない。実 DB の原子性は未検証。
- 報告（未検証）: MapNodeLifecycle の identity-change code は rename の catch で実際に判定されるため保持し、識別子変更時の安全なメッセージを確認するテストを追加した。承認候補や待機結果の reason はエラーメタデータとは別の分類として保持した。
- 報告（未検証）: 不要になった対象 factory、guard、throw helper、ラベル引数と参照を削除した。対象実装は変更後それぞれ482行、950行で、今回の変更は既存処理の削減であるため分割しなかった。既存の他者差分は保持した。
- 報告（未検証）: 変更後 SHA-256: src/control-server/analysis/map-node-rename-merge-split.ts 819c7bbf36ffbd08f7d8d418b8efd05660478f394a3d082f60a29357e7f9e03f; src/control-server/analysis/incremental-consistency.ts 02afda754414fa00a3389d09bf5bb6616e0850e703680c603a95f49e020f4cb8; tests/unit/awop-08-03-change-set-draft.test.ts 0a38444fbc5d6dc09496b4bc6a5d13c794313b3152642423bef56233d1dbbe9c; tests/unit/awop-08-08-c1-node-rename-merge-split.test.ts 5bef15c8efca78ccbfd4ec89fcdefddc09fd76d379539a4e6f49aa30abc3da1e; tests/integration/awop-08-07-c1-baseline-apply.test.ts 08088b3d49d00f9bc86b1933fb8bb8753ab272f5b7fc048ce6f1e6fea0507ded。

## Follow-up

- Coordinator の一致する Protocol snapshot を使い、対象ユニットテストと型検査を実行して結果を確認してください。
- 既存の隔離テスト DB で baseline apply の統合テストを実行し、失敗時の永続状態と原子性を確認してください。DB テストの skip は成功として扱っていません。
