# AWOP-05-03-D2-R2: 再認証時の未完了Credential rotation迂回防止

- 状態：DONE
- 優先度：P0
- 見積もり：1人日（PRレビュー追補）
- 種別：受入レビュー追補
- 対応要件：`requirements/05-local-runner.md` 8.1、8.4、8.6、`requirements/10-deployment-and-quality.md` 18.3
- 対応AC：AC-17、20.1共通安全確認
- 親チケット：AWOP-05-03
- 対象Ticket：AWOP-05-03-D2
- 依存：AWOP-05-03-D2-R1、AWOP-05-05-C0のrotation境界契約追記

## 目的

Server／C0が`verifyReplacement()`で未完了のdurable rotation handleを返したとき、`reauthenticate()`がその状態を無視してKeychainを更新し、`AVAILABLE`へ遷移する経路を塞ぐ。未完了rotationはcurrentness／再接続の回復経路でFinalizeし、通常の再認証で迂回しない。

## Write Scope

- `src/local-runner/credential-lifecycle.ts`
- `tests/unit/awop-05-03-credential-lifecycle.test.ts`
- `implementation-tasks/summaries/tickets/05-local-runner/AWOP-05-03-D2-R2/`（新規Summaryのみ）

## 対象

- [x] `reauthenticate()`が`verifyReplacement()`からrotation handleを受け取った場合、Keychain save／updateと`AVAILABLE`遷移を行わず、安定した理由Codeでfail-closedにする
- [x] Lifecycle再生成後に未完了rotationがある状態で`inspect()`を経ずに`reauthenticate()`を呼んでも、pending rotationのFinalizeを迂回しない
- [x] rotation handleが存在しない通常の再認証は、既存どおりAuthority metadata検証後に同一Runner IDのKeychain save／updateを完了できる

## 対象外

- Server側rotation transactionのSchema／Migration、HTTPS／WSS、Runner Session、失効Wireの実装
- renewalのrotation handle／Finalizeとcurrentnessからの再起動回復（AWOP-05-03-D2-R1で受入済み）
- Backup／Restore実行、実macOS Keychain Evidence、PR Merge

## 受け入れ条件

- [x] `verifyReplacement()`が有効な未完了rotation handleを返す再認証は`PAUSED`／fail-closedとなり、Keychain update／saveと`AVAILABLE`遷移を行わない
- [x] Lifecycle再生成後の未完了rotationに対する直接`reauthenticate()`はpending rotationを完了扱いにせず、Finalizeまたは通常利用可能状態へ進めない
- [x] rotation handle不在の明示失効後／Restore後の再認証は、Authority metadataを正本としてKeychain save／update後に同一Runner IDで完了する
- [x] rotation handle不在・不正・Credential衝突を、Credential値その他の秘密情報を結果へ出さずにfail-closedにする

## 検証

- [x] Unit Test：rotation handleを含む`reauthenticate()`がKeychain更新と`AVAILABLE`遷移を行わず、Finalizeも呼ばない
- [x] Unit Test：Lifecycle再生成後にpending rotationがある状態で直接`reauthenticate()`を呼んでも回復を迂回しない
- [x] Unit Test：handleなし再認証の既存成功、Authority metadata正本、同一Runner ID維持を確認する
- [x] Unit Test：handle不在・不正・Credential衝突のfail-closedと秘密情報非開示を確認する
- [x] 変更PathのTypecheck、対象Lint、対象Unit Test、`git diff --check`

## 実装メモ

`rotationHandle`はServer／C0が耐久化した未完了rotationの存在を示す非Secret値であり、D2の再認証成功条件ではない。`reauthenticate()`はhandleなしの既存再認証だけを処理し、handleありの結果は`inspect()`／再接続回復へ返す。D2はCredential plaintext、metadata、Keychain queryをLocal stateへ保存しない。

## Coordinator Review

2026-09-01、PR #62の最新Reviewで、R1が`reauthenticate()`のhandleなし契約を復元した一方、`verifyReplacement()`が未完了rotation handleを返す場合も`reauthenticate()`が`AVAILABLE`へ遷移し、currentness／再接続Finalizeを迂回できることが指摘された。`requirements/05-local-runner.md` 8.1／8.4／8.6、`requirements/10-deployment-and-quality.md` 18.3、およびD0のCredential保存・失効順序に照らして修正が必要と判定した。併せて、rotation transactionと非Secret handle、idempotent Finalizeの所有責務をAWOP-05-05-C0の正式境界契約へ追記する。

## Coordinator Acceptance Evidence

2026-09-01、Report `completed` とSummaryを確認し、実差分がWrite Scope内であることを確認した。`reauthenticate()`はrotation handleを検出するとKeychain操作・`AVAILABLE`遷移・Finalizeより前に`PAUSED`へ収束し、Lifecycle再生成後の直接再認証もpending rotationを迂回しない。handleなしの通常再認証、Authority metadata正本、同一Runner ID維持も回帰確認済み。C0側のdurable rotation transaction／非Secret handle／idempotent Finalizeの責務は、依存する`AWOP-05-05-C0-transport-session.md`へ別途記録済みであり、本Ticketの対象外実装は含めていない。

Validation:

- `npm run typecheck:runner`
- `npm run typecheck:spikes`
- `npx eslint src/local-runner/credential-lifecycle.ts tests/unit/awop-05-03-credential-lifecycle.test.ts`
- `npm run build:runner:compiled`
- `npm run build:spikes:compiled`
- `node --test dist/spikes/tests/unit/awop-05-03-credential-lifecycle.test.js`（27 passed）
- `git diff --check`
