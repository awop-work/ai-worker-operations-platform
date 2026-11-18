# remaining-web-guard-sweep-review-20261031 実行Summary

- Task: remaining-web-guard-sweep-review-20261031
- Worker: slot-1
- Attempt: 99c34da1-5c21-47e5-bf8e-547f7bb026f2
- Outcome: partial
- Execution Repository: web
- Updated At: 2026-10-31T00:09:15.716Z

## 実行結果

指定候補の条件を部分的に確認し、独立した判断が残る箇所を2件特定しました。変更された全production TypeScript/TSXと全候補の経路・テストは確認できていないため、レビューは未完了です。

## 変更Path

- なし

## 検証

- git status --short; git diff --name-only; git diff -- src/app src/browser: 作業ツリーと差分を読み取り専用で確認。差分出力は途中で切れたため、全変更の確認には至っていません。
- 指定7ファイルの条件検索、対象箇所と関連テストの読取: 7ファイルの条件を検索しましたが、出力の一部が切れ、全候補の詳細確認は未完了です。テストは依頼に従い実行していません。

## Findings

- 報告（未検証）: 【保守性】src/app/current-user/current-user-api.ts:645-647 の更新ガードは、操作種別の妥当性と楽観的更新用versionの妥当性を一式に混在させています。現在はactionを先に評価し、不正ならversionを評価せずINVALID_REQUESTを返します。両方が有効な場合だけclientの存在、CSRF、POSTの順に進みます（同:649-656）。tests/current-user/api.test.ts:509-517 は不正versionと送信抑止を確認しています。actionとversionを別ガードに分ければ、それぞれの変更理由が明確になります。評価順、共通エラー、CSRF取得・送信前の拒否を維持し、既存テストを確認してください。
- 報告（未検証）: 【保守性】src/app/project-maps/project-maps-logic.ts:777-783 および同:809-819 は、Draft IDとProject IDという別のスコープ照合をそれぞれ単一条件に残しています。parseDraftはDraft IDを先に読み、相違時はProject IDを読まず拒否します。parseHistoryはstatus検証後にProject IDを先に読み、相違時はDraft IDを読まず拒否します。tests/project-maps/logic.test.ts:77-100 に両レスポンスの対象fixtureがあります。各照合を独立したガードにすると、対象ごとの契約変更を追いやすくなります。各関数の現在の読取順、短絡、同じparse errorを維持し、対象parserの既存テストと読取順を確認してください。

## Follow-up

- 指定7ファイルの残る候補と、その他の変更されたproduction TypeScript/TSXについて、各経路・関連テスト・要件を続けて確認してください。
- 追加されたコードのファイル全体の責務・不要になった旧経路は網羅的に確認できていません。公開契約や動的参照を含めて確認してください。
