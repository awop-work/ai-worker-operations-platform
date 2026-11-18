# project-removal-native-error-20261103 実行Summary

- Task: project-removal-native-error-20261103
- Worker: slot-1
- Attempt: 94680ac4-4ece-4657-b971-d1622a0edaa5
- Outcome: partial
- Execution Repository: protocol
- Updated At: 2026-11-03T02:38:56.785Z

## 実行結果

旧カスタムエラーAPIを削除し、組み込みErrorへの置換とJSON処理・検証の分離を実装した。ただし、プロキシ入力が検証中に例外を投げる場合のシリアライズ時の機密性を維持できていないため、受入条件は未達。

## 変更Path

- browser-api/project-removal-contract.ts
- browser-api/project-removal-snapshot.ts
- tests/project-removal-contract.test.ts

## 検証

- npm run typecheck: 成功。
- npm run build && node --test --experimental-strip-types tests/project-removal-contract.test.ts: 隔離した一時コピーで成功。対象テスト10件すべて成功。初回は不正と想定したIDが実際には許容されるため1件失敗し、テスト入力を空文字に修正した。
- git diff --check: 成功。

## Findings

- 報告（未検証）: 指定された3ファイルの開始時ハッシュはすべて一致した。対象外の既存変更は保持した。
- 報告（未検証）: Protocolの対象範囲とControl Plane・Webのsrcを検索し、旧カスタムエラーAPIの利用は対象テスト以外に見つからなかった。
- 報告（未検証）: 検証をJSON処理のtryブロック外へ移した結果、リクエストまたは結果のプロキシ入力が検証中のプロパティアクセスで任意の例外を投げると、その例外がシリアライズ呼び出し元へ伝播し得る。以前は一般的なシリアライズエラーに変換されていたため、入力機密性と失敗動作の維持は未達。
- 報告（未検証）: 変更対象の構成を確認し、関連処理を既存ファイルに保持した。旧factory、guard、エラー専用wrapperと関連する旧テストを削除した。
- 報告（未検証）: Consumer側の型検査と全体テストは実行していない。

## Follow-up

- 検証エラーの安全なフィールド情報と評価順序を維持しつつ、リクエスト・結果の信頼できないプロパティアクセスから投げられた値を安全に処理する修正と回帰テストが必要。
