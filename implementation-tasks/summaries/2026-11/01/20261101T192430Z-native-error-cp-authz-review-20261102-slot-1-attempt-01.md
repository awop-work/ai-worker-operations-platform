# native-error-cp-authz-review-20261102 実行Summary

- Task: native-error-cp-authz-review-20261102
- Worker: slot-1
- Attempt: aded082c-73c6-4da4-92de-f800d9facca9
- Outcome: completed
- Execution Repository: control-plane
- Updated At: 2026-11-01T19:24:30.006Z

## 実行結果

具体的な回帰の指摘はありません。指定された変更前ソースのSHA-256を確認し、2ファイルの差分、呼び出し元、関連する単体テストを静的にレビューしました。変更はエラーのメタデータを通常のErrorへ置き換えるもので、確認した範囲では認可判定や拒否順序の変更はありません。

## 変更Path

- なし

## 検証

- shasum -a 256（指定された変更前の2ファイル）: 両ファイルのハッシュが指定された先頭値と一致。
- 変更前ソースとのdiffおよび呼び出し元・単体テストの静的確認: 完了。契約に従いテストや実装は実行していません。

## Findings

- 報告（未検証）: 確認した事実: src/control-server/authorization/project-scope.ts は発行済みprincipalのWeakSetによる識別、Project照合、generation検査と拒否順序を維持しています。tests/unit/project-scope.test.ts はprincipalの同一性、偽造principal、Project越境、古いgenerationを確認しています。
- 報告（未検証）: 確認した事実: BrowserとRunnerの認可アダプターは認証済み主体と現在のMembershipなどを確認し、対象parserの例外を共通の拒否へ変換します。role-permission-repository.ts はProject不一致を不変条件エラーへ変換し、roles/route-input.ts は不正入力を拒否します。削除されたエラー識別子の参照は指定されたsrcとtests/unit内に見つかりませんでした。
- 報告（未検証）: 確認した事実: src/control-server/authorization/role-permissions-contract.ts のAdmin safety floorとAdmin数の判定は変更されていません。固定権限の変更拒否を確認するテストはtests/unit/role-permission-mutation.test.tsにあります。
- 報告（未検証）: 未確認事項: 実行時のテスト結果や実DBでの競合・権限失効は、実行禁止のため確認していません。静的レビューだけでは実行環境での挙動を証明できません。

## Follow-up

- なし
