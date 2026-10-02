# AWOP-05-10-R6-C5: 実Provisioning Profileの読取を修正する

- 状態：DONE
- 優先度：P1
- 見積もり：0.5人日
- 親：AWOP-05-10-R6
- 所有Repository：awop-runner
- 依存：AWOP-05-10-R6-C3（DONE）
- Group Branch：coordination/awop-runner-download-20261001
- Integration target：main（Runner）

## 目的・確認済み原因

Runner 0.1.1の署名準備で、有効なRunner用ProfileのCMS解析は成功したが、plutilによるProfile全文のJSON変換はInvalid object in plist for JSON formatで失敗した。Profileのdate／data型をJSONへ丸ごと変換している既存decodeProvisioningProfileを最小修正し、既存のApplication ID・Team・Keychain Group・有効期限検証へ正しく渡す。

## Write Scope

- `packaging/release.ts`
- `tests/unit/runner-release-entrypoint.test.ts`
- `tests/unit/awop-05-10-c0-distribution-signing.test.ts`
- `tests/integration/awop-05-10-c0-distribution-signing.test.ts`

## 制約

既存読取だけを修正し、署名検証・期限・Identityの条件を緩めない。新しい依存や一般plist parserは追加せず、macOS既存Toolで必要項目だけ読む方法を優先する。実Profileは秘密扱いで全文・証明書・識別値をログやFixtureへ転載しない。dateとdataを含む合成Fixtureによる再現を必要最小限で検証する。既存C3の7ファイル差分を保持する。WorkerはApple送信・Keychain読取・実署名・外部通信・Commitをしない。Coordinatorが実Profileの検証とApple公証を担当する。

## 受け入れ条件

- [x] date／data型を含むProfileを読め、期限は既存契約の文字列に正しく変換する
- [x] 不正Profile・期限切れ・Application ID不一致を拒否する既存検証を保持する
- [x] 型検査・必要最小限の対象検証・diff checkに成功する

## Handoff

Runner用Profileと公証Keychain設定は利用者から用意済みで、Apple公証・ローカル配布更新は承認済み。前提は揃っており、今回の失敗は実装不具合。製品Sourceは変更せず、packagingの読取修正だけ。生成済みunsigned 0.1.1を再Buildする必要はなく、署名Scriptの生成物を更新してCoordinatorへ返す。

## Coordinator受入

attempt 1の差分2ファイルを確認。必要項目抽出と日付の文字列化だけを変更し、既存Identity・期限検証は維持。型検査、合成date／data再現を含む対象15件（skip 0）、diff check成功を確認。実Profileと署名・公証の実行は親Gateとして継続する。
