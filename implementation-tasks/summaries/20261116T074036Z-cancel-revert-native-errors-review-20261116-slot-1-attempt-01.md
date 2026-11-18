# cancel-revert-native-errors-review-20261116 実行Summary

- Task: cancel-revert-native-errors-review-20261116
- Worker: slot-1
- Attempt: 9c195f35-8cc1-413f-85e3-6e148bdf68e3
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-11-16T07:40:36.043Z

## 実行結果

候補パッチを現行実装と要件に照合した。内部の失敗コード変換、入力検証順序、readiness 判定、Revert の保護に変更は見当たらない。一方、送出される Error の外部から見えるフィールドと name は変わるため、その互換性は確認が必要である。

## 変更Path

- なし

## 検証

- 候補パッチ、指定された実装・テスト・要件の読み取り比較: 完了。指示に従い、テスト実行、DB 接続、ファイル変更、外部サービス接続は行っていない。

## Findings

- 報告（未検証）: 観察: candidate は直接送出される Error から own property の code と field を除き、name を CancelRevertEvidenceError から Error に変更し、field を cause として追加する。メッセージ生成関数は変わらない。現行契約は src/control-server/workflow/finalizer/cancel-revert-evidence-contract.ts:48 と :84 にある。既存の直接呼び出し元が error.code、error.field、error.name を読む場合、判定や診断の互換性が失われる。候補テストも従来のプロパティ検査を新しい lookup に置き換えている。対象 read scope 外の利用者の有無は未確認。
- 報告（未検証）: 観察: 発行済み Error の同一性による信頼は WeakSet から WeakMap に移り、偽造 Error や Proxy は認識されない。保存する code と field は凍結された別オブジェクトになり、Error の公開プロパティを変更しても判定値は変わらない。候補テストは直接 Revert 拒否について同一性、メッセージ、cause、凍結を確認する。
- 報告（未検証）: 観察: 各 fail 呼び出しのコードとフィールド、入力チェック順序、readiness の発行元判定と未知エラー時の INPUT_INVALID fallback、repository の各 evidence code と Prisma エラーの変換は差分上維持される。参照: src/control-server/workflow/finalizer/cancel-revert-evidence.ts:427、src/control-server/persistence/cancel-revert-binding-repository.ts:955。
- 報告（未検証）: 観察: source と post-Revert の Project、Task、Snapshot、Evidence、content 等の照合、直接 base-branch Revert の拒否、条件未充足時の readiness 保留、および transaction 内の更新後再検証は候補によって変更されない。参照: src/control-server/workflow/finalizer/cancel-revert-evidence-input.ts:812、src/control-server/persistence/cancel-revert-binding-repository.ts:619、:815、:1149、:1218。要件は対象 Ticket の受入条件 47–51 行に対応する。
- 報告（未検証）: テスト上の未確認事項: 追加 DB テストは source と post-Revert の無効化後にそれぞれ insert と update が残らないことを検査するが、実行結果は未確認。また削除される version-guard のテストに代わる別モジュールインスタンス間の発行元分離、各 code・field の repository 変換、未知 Error の readiness fallback を網羅する候補テストは示されていない。これらは候補の identity と変換の境界を直接検証する余地がある。

## Follow-up

- Error の公開プロパティと name の変更が許容されるか、許可された範囲で直接利用者を確認する。
- 実装担当側で候補の対象テストと専用テスト DB の Integration を実行し、必要に応じて発行元分離とエラー変換の回帰検証を追加する。
